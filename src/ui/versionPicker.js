import { i18n, localized } from '../i18n.js';
import { publicUrl } from '../publicUrl.js';
import { openAuthorization, votingAvailable } from './voteApi.js';
import { castVote, championFor, loadReelVotes, rankVersions, votePayload } from './reelVotes.js';
import '../styles/versions.css';

export { takeVoteReturn } from './voteApi.js';
const tr = (zh,en) => i18n.lang === 'zh' ? zh : en;
const nameOf = entry => entry.version === 'original' ? i18n.t('originalVersion') : localized(entry.displayName) || entry.version;
function el(tag, cls, text) {
  const node=document.createElement(tag);
  if (cls) node.className=cls;
  if (text) node.textContent=text;
  return node;
}
export function renderVersions(container, reel, current, select, returnStatus) {
  const { versions } = reel;
  container.dataset.version = current;
  const currentName=nameOf(versions.find(v=>v.version===current));
  const plate=(tag)=>{
    const node=el(tag,'slip-trigger');
    node.append(el('span','version-reel',reel.id),el('span','version-name',currentName));
    return node;
  };
  if (versions.length===1) {
    const fixed=plate('span');
    fixed.classList.add('is-static');
    container.replaceChildren(fixed);
    return;
  }
  const trigger=plate('button');
  trigger.type='button';
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.setAttribute('aria-label',i18n.t('workVersion')+' · '+currentName);
  container.replaceChildren(trigger);
  trigger.onclick=()=>openSlip(container,reel,select);
  if(returnStatus)openSlip(container,reel,select,returnStatus);
}
function openSlip(container,reel,select,returnStatus) {
  const { id, versions } = reel;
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
  dialog.addEventListener('close',()=>{dialog.remove();container.querySelector('.slip-trigger')?.focus();},{once:true});
  dialog.showModal();
  let state=votePayload(id) ?? {counts:{}}, busy=false;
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
    for (const v of rankVersions(versions,state.counts)){
      const row=el('li','slip-row');
      const author=v.author||{};
      const profile=author.profiles?.github;
      const avatar=profile ? el('a','slip-avatar') : el('span','slip-avatar');
      avatar.textContent=(author.name||'?')[0];
      if(profile){
        avatar.href=profile;
        avatar.target='_blank';
        avatar.rel='noopener noreferrer';
        avatar.setAttribute('aria-label', author.name||profile);
      }
      if(author.avatar || profile){
        const img=el('img');img.alt='';
        img.src=profile ? profile+'.png?size=64' : publicUrl(author.avatar);
        img.onerror=()=>img.remove();avatar.append(img);
      }
      const details=el('div','slip-details');
      const choose=action(details,'',()=>{dialog.close();select(v);},'slip-name');
      choose.title=tr('查看此版本','View this version');
      const title=el('span','slip-title',nameOf(v));
      if(v.version===container.dataset.version) title.append(el('small','',tr('当前','Viewing')));
      choose.append(title, el('span','slip-meta', author.name+' · '+(v.metadata?.model||'—')));
      const votes=el('div','slip-count');
      votes.append(el('b','',String(state.counts[v.version]??'—')),el('span','',tr(' 票',' votes')));
      if(state.authenticated){
        const voted=state.mine===v.version;
        action(votes,voted?tr('已投','Voted'):state.mine?tr('改投','Change vote'):tr('投票','Vote'),async()=>{
          const previous = championFor(reel, state.counts);
          state = await castVote(reel, v.version);
          const champion = championFor(reel, state.counts);
          if (champion.version !== previous.version) select(champion);
          if (dialog.open) draw();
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
    try {
      await openAuthorization(provider,id,container.dataset.version);
    } catch(error) {
      busy=false;
      draw();
      status.textContent=error.message;
    }
  }
  draw();
  if (!votingAvailable) return;
  loadReelVotes(reel, { refresh: Boolean(votePayload(id)) }).then(data=>{
    if (!dialog.open || !data) return;
    const same = state.authenticated === data.authenticated
      && state.mine === data.mine
      && state.providers?.join() === data.providers?.join()
      && JSON.stringify(state.counts) === JSON.stringify(data.counts);
    state=data;
    if (!same) draw();
    if(returnStatus==='ok' && state.authenticated)status.textContent=tr('已登录，可以投票','Signed in. You can vote now.');
    if(returnStatus==='cancel')status.textContent=tr('授权已取消','Authorization canceled');
    if(returnStatus==='error')status.textContent=tr('授权未完成，请重试登录','Authorization failed. Please sign in again.');
    if(data.exchangeFailed)status.textContent=tr('登录会话未建立，请重新授权','Could not start the voting session. Please sign in again.');
    const failure = /^error-(github|x)-(authorize|token|profile)(?:-([45][0-9]{2}))?$/.exec(returnStatus);
    if (failure) {
      const [, provider, stage, http] = failure;
      const name = provider === 'github' ? 'GitHub' : 'X';
      const action = {
        authorize: tr('授权', 'authorization'),
        token: tr('令牌交换', 'token exchange'),
        profile: tr('读取账号', 'account lookup'),
      }[stage];
      status.textContent = tr(`${name} ${action}失败`, `${name} ${action} failed`) + (http ? ` (HTTP ${http})` : '');
    }
  }).catch(e=>{status.textContent=e.message;});
}
