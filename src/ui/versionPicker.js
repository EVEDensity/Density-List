import { i18n, localized } from '../i18n.js';
import { publicUrl } from '../publicUrl.js';
import '../styles/versions.css';

const tr = (zh,en) => i18n.lang === 'zh' ? zh : en;
const nameOf = entry => entry.version === 'original' ? i18n.t('originalVersion') : localized(entry.displayName) || entry.version;
function el(tag, cls, text) {
  const node=document.createElement(tag);
  if (cls) node.className=cls;
  if (text) node.textContent=text;
  return node;
}
async function api(path, method='GET'){
  const r=await fetch('/api/votes'+path,{method,cache:'no-store',signal:AbortSignal.timeout(17000)});
  if (!r.headers.get('Content-Type')?.includes('application/json')) throw Error(tr('当前站点未开启投票','Voting is unavailable'));
  const state=await r.json();
  if (!r.ok) throw Error(state.error);
  return state;
}
function ranked(versions,counts) {
  return [...versions].sort((a,b)=>(counts[b.version]||0)-(counts[a.version]||0));
}
export async function winningVersion(reel) {
  if (reel.versions.length<2 || !onVotingHost()) return reel;
  try {
    const {counts}=await api('/?reel='+reel.id);
    const [top]=ranked(reel.versions,counts);
    return (counts[top.version]||0)>(counts[reel.version]||0) ? top : reel;
  } catch { return reel; }
}
function onVotingHost() {
  return location.hostname !== 'evedensity.github.io';
}
export function takeVoteReturn() {
  const url = new URL(location.href);
  if (!url.searchParams.has('voteAuth')) return;
  const vote = {
    reel: url.searchParams.get('voteReel'),
    version: url.searchParams.get('voteVersion'),
    status: url.searchParams.get('voteAuth'),
  };
  for (const key of ['voteReel','voteVersion','voteAuth']) url.searchParams.delete(key);
  history.replaceState(history.state, '', url);
  return vote;
}
export function renderVersions(container, versions, current, select, returnStatus) {
  const label = el('span','version-label',i18n.t('workVersion'));
  const currentName=nameOf(versions.find(v=>v.version===current));
  if (versions.length===1) { container.replaceChildren(label,el('span','',currentName)); return; }
  const trigger=el('button','slip-trigger');
  const name=el('span','version-name',currentName);
  const arrow=el('span','version-chevron');
  arrow.setAttribute('aria-hidden','true');
  trigger.append(label,name,arrow);
  trigger.type='button';
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.setAttribute('aria-label',i18n.t('workVersion')+' · '+currentName);
  container.replaceChildren(trigger);
  trigger.onclick=()=>openSlip(trigger,versions,current,select);
  if(returnStatus)openSlip(trigger,versions,current,select,returnStatus);
}
function openSlip(trigger,versions,current,select,returnStatus) {
  const id=versions[0].id, endpoint='/?reel='+id;
  const dialog=el('dialog','vote-slip');
  const machine=el('div','slip-machine');
  machine.append(el('span','','DENSITY  /  REEL '+id));
  const close=el('button','slip-close','×');
  close.setAttribute('aria-label',tr('关闭','Close'));
  machine.append(close);
  const paper=el('div','slip-paper');
  const title=el('h2','',tr('版本选票','Version ballot'));
  dialog.setAttribute('aria-label',title.textContent);
  const list=el('ol','slip-list');
  const status=el('p','slip-status');
  status.setAttribute('role','status');
  const auth=el('div','slip-auth');
  paper.append(title,list,status,auth);
  dialog.append(machine,paper);document.body.append(dialog);
  close.onclick=()=>dialog.close();
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const bounds=dialog.getBoundingClientRect();
    if(event.clientX<bounds.left || event.clientX>bounds.right ||
       event.clientY<bounds.top || event.clientY>bounds.bottom)dialog.close();
  });
  dialog.addEventListener('close',()=>{dialog.remove();if(trigger.isConnected)trigger.focus();},{once:true});
  dialog.showModal();
  let state={counts:{}}, busy=false;
  function action(parent,label,fn,cls='') {
    const button=el('button',cls,label);
    button.type='button';
    button.onclick=async()=>{
      if(busy)return;
      busy=true;
      try {await fn();} catch(e){status.textContent=e.message;} finally{busy=false;}
    };
    parent.append(button);return button;
  }
  function draw(){
    list.replaceChildren();auth.replaceChildren();
    for (const v of ranked(versions,state.counts)){
      const row=el('li','slip-row');
      const author=v.author||{};
      const avatar=el('span','slip-avatar',(author.name||'?')[0]);
      const profile=author.profiles?.github;
      if(author.avatar || profile){
        const img=el('img');img.alt='';
        img.src=author.avatar ? publicUrl(author.avatar) : profile+'.png?size=64';
        img.onerror=()=>img.remove();avatar.append(img);
      }
      const details=el('div','slip-details');
      const choose=action(details,nameOf(v),()=>{dialog.close();select(v);},'slip-name');
      choose.title=tr('查看此版本','View this version');
      if(v.version===current) choose.append(el('small','',tr('当前','Viewing')));
      details.append(el('span','',author.name+' · '+(v.metadata?.model||'—')));
      const votes=el('div','slip-count');
      votes.append(el('b','',String(state.counts[v.version]??0)),el('span','',tr(' 票',' votes')));
      if(state.authenticated){
        const voted=state.mine===v.version;
        action(votes,voted?tr('已投','Voted'):state.mine?tr('改投','Change vote'):tr('投票','Vote'),async()=>{
          state=await api(endpoint+'&version='+encodeURIComponent(v.version),'POST');draw();
        }).disabled=voted;
      }
      row.append(avatar,details,votes);list.append(row);
    }
    status.textContent='';
    if(state.authenticated || !state.providers)return;
    for (const [provider, label] of [
      ['github', tr('使用 GitHub 登录','Sign in with GitHub')],
      ['x', tr('使用 X 登录','Sign in with X')],
    ]) {
      const button=el('button', 'slip-sign-in', label);
      button.type='button';
      button.disabled=!state.providers.includes(provider);
      button.onclick=()=>beginRedirect(provider);
      auth.append(button);
    }
    if (!state.providers.length) status.textContent=tr('投票登录尚未启用','Voting sign-in is unavailable');
  }
  async function beginRedirect(provider) {
    if(busy)return;
    busy=true;
    status.textContent=tr('正在打开授权页面…','Opening authorization…');
    const params = new URLSearchParams({
      reel:id, version:current,
      scene:location.pathname.endsWith('/scene.html') ? '1' : '0',
    });
    try {
      const target=await api('/authorize/'+provider+'?'+params,'POST');
      location.assign(target.url);
    } catch(error) {
      busy=false;
      draw();
      status.textContent=error.message;
    }
  }
  draw();
  if (!onVotingHost()) {
    const votingUrl = import.meta.env.VITE_VOTING_URL;
    if (votingUrl) {
      const target = new URL(votingUrl);
      if (target.protocol !== 'https:') return;
      target.search = new URLSearchParams({voteReel:id,voteVersion:current,voteAuth:'open'});
      const link = el('a','slip-sign-in',tr('前往投票','Open voting'));
      link.href = target.href;
      auth.append(link);
    }
    return;
  }
  api(endpoint).then(data=>{
    state=data;draw();
    if(returnStatus==='ok' && state.authenticated)status.textContent=tr('已登录，可以投票','Signed in. You can vote now.');
    if(returnStatus==='cancel')status.textContent=tr('授权已取消','Authorization canceled');
    if(returnStatus==='error')status.textContent=tr('授权未完成，请重试登录','Authorization failed. Please sign in again.');
  }).catch(e=>{status.textContent=e.message;});
}
