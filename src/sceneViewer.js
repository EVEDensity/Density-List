import { archive } from './data/archiveData.js';
import { i18n, titleOf } from './i18n.js';
import { renderVersions, takeVoteReturn } from './ui/versionPicker.js';
import { winningVersion } from './ui/reelVotes.js';
import './styles/base.css';

const returnVote = takeVoteReturn();
const url = new URL(location.href);
const reel = archive.find(item => item.published && item.id === url.searchParams.get('reel'));
if (reel?.experienceUrl) {
  const versions = reel.versions.filter(item => item.experienceUrl);
  const sceneReel = { ...reel, versions };
  const original = versions.find(item => item.version === 'original');
  const frame = document.querySelector('iframe');
  const recovery = document.querySelector('.scene-recovery');
  const headline = document.querySelector('#scene-recovery-title');
  const status = document.querySelector('#scene-recovery-text');
  const demo = recovery.querySelector('.scene-demo');
  const video = demo.querySelector('video');
  const playDemo = document.querySelector('#scene-play-demo');
  const openOriginal = document.querySelector('#scene-original');
  const retry = document.querySelector('#scene-retry');
  let current;

  document.querySelector('.scene-home').hidden = true;
  headline.textContent = i18n.t('sceneUnavailable');
  playDemo.textContent = i18n.t('scenePlayDemo');
  openOriginal.textContent = i18n.t('scenePlayOriginal');
  retry.textContent = i18n.t('sceneRetry');
  document.querySelector('#scene-back').textContent = i18n.t('sceneBack');
  openOriginal.addEventListener('click', () => show(original));
  retry.addEventListener('click', () => {
    show(current);
    frame.focus();
  });

  function showVideoError() {
    if (recovery.hidden) return;
    const moveFocus = demo.contains(document.activeElement);
    demo.hidden = true;
    status.textContent = `${i18n.t('sceneUnavailableDetail')} ${i18n.t('sceneDemoFailed')}`;
    if (moveFocus) (openOriginal.hidden ? retry : openOriginal).focus();
  }

  playDemo.addEventListener('click', () => {
    const source = video.src;
    video.play().catch(error => {
      if (error.name !== 'AbortError' && video.src === source) showVideoError();
    });
  });
  video.addEventListener('error', showVideoError);
  video.addEventListener('play', () => {
    const moveFocus = document.activeElement === playDemo;
    playDemo.hidden = true;
    if (moveFocus) video.focus();
  });

  window.addEventListener('message', ({ source, origin, data }) => {
    // The sandbox gives the scene an opaque origin. A failure may only hide its own frame.
    if (source !== frame.contentWindow || origin !== 'null' || frame.hidden ||
        data?.type !== 'density-list:scene-unavailable' || data.path !== new URL(frame.src).pathname) return;

    const moveFocus = document.activeElement === frame;
    frame.hidden = true;
    frame.removeAttribute('src');
    const demoUrl = current.version === 'original' ? current.videoUrl : current.demoVideoUrl;
    status.textContent = i18n.t('sceneUnavailableDetail');
    if (demoUrl) video.src = demoUrl;
    demo.hidden = playDemo.hidden = !demoUrl;
    openOriginal.hidden = !original || current.version === 'original';
    recovery.hidden = false;
    if (moveFocus) recovery.querySelector('button:not([hidden])')?.focus();
  });

  function show(entry, returnStatus) {
    current = entry;
    recovery.hidden = true;
    if (video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
    document.title = frame.title = titleOf(entry) + ' · ' + entry.version;
    if (frame.getAttribute('src') !== entry.experienceUrl) frame.src = entry.experienceUrl;
    frame.hidden = false;
    url.searchParams.set('version', entry.version);
    history.replaceState(null, '', url);
    renderVersions(document.querySelector('header'), sceneReel, entry.version, show, returnStatus);
  }
  const requested = versions.find(item => item.version === url.searchParams.get('version'));
  if (requested) show(requested, returnVote?.status);
  else winningVersion(sceneReel).then(show);
}
