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
  const frame = document.querySelector('iframe');
  const recovery = document.querySelector('.scene-recovery');
  const headline = document.querySelector('#scene-recovery-title');
  const retry = document.querySelector('#scene-retry');
  let current;

  document.querySelector('.scene-home').hidden = true;
  headline.textContent = i18n.t('sceneUnavailable');
  document.querySelector('#scene-recovery-text').textContent = i18n.t('sceneUnavailableDetail');
  retry.textContent = i18n.t('sceneRetry');
  document.querySelector('#scene-back').textContent = i18n.t('sceneBack');
  retry.addEventListener('click', () => {
    show(current);
    frame.focus();
  });

  window.addEventListener('message', ({ source, origin, data }) => {
    // The sandbox gives the scene an opaque origin. A failure may only hide its own frame.
    if (source !== frame.contentWindow || origin !== 'null' || frame.hidden ||
        data?.type !== 'density-list:scene-unavailable' || data.path !== new URL(frame.src).pathname) return;

    const moveFocus = document.activeElement === frame;
    frame.hidden = true;
    frame.removeAttribute('src');
    recovery.hidden = false;
    if (moveFocus) retry.focus();
  });

  function show(entry, returnStatus) {
    current = entry;
    recovery.hidden = true;
    document.title = frame.title = titleOf(entry) + ' · ' + entry.version;
    if (frame.getAttribute('src') !== entry.experienceUrl) frame.src = entry.experienceUrl;
    frame.hidden = false;
    url.searchParams.set('version', entry.version);
    history.replaceState(null, '', url);
    renderVersions(document.querySelector('.work-versions'), sceneReel, entry.version, show, returnStatus);
  }
  const compat = document.getElementById('scene-compat');
  const compatDialog = document.getElementById('scene-compat-dialog');
  function applySceneHelp() {
    document.querySelectorAll('[data-scene-text]').forEach((node) => {
      node.textContent = i18n.t(node.dataset.sceneText);
    });
    compat.setAttribute('aria-label', i18n.t('sceneCompatTitle'));
  }
  applySceneHelp();
  i18n.on(applySceneHelp);
  compat.addEventListener('click', () => compatDialog.showModal());
  compatDialog.addEventListener('click', (event) => {
    if (event.target === compatDialog) compatDialog.close();
  });

  const requested = versions.find(item => item.version === url.searchParams.get('version'));
  if (requested) show(requested, returnVote?.status);
  else winningVersion(sceneReel).then(show);
} else {
  document.getElementById('scene-compat').hidden = true;
}
