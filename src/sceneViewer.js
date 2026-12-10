import { archive } from './data/archiveData.js';
import { titleOf } from './i18n.js';
import { renderVersions, takeVoteReturn } from './ui/versionPicker.js';
import { winningVersion } from './ui/reelVotes.js';

const returnVote = takeVoteReturn();
const url = new URL(location.href);
const reel = archive.find(item => item.published && item.id === url.searchParams.get('reel'));
if (reel?.experienceUrl) {
  const versions = reel.versions.filter(item => item.experienceUrl);
  const sceneReel = { ...reel, versions };
  const frame = document.querySelector('iframe');
  document.querySelector('a').hidden = true;
  frame.hidden = false;
  function show(entry, returnStatus) {
    document.title = frame.title = titleOf(entry) + ' · ' + entry.version;
    if (frame.getAttribute('src') !== entry.experienceUrl) frame.src = entry.experienceUrl;
    url.searchParams.set('version', entry.version);
    history.replaceState(null, '', url);
    renderVersions(document.querySelector('header'), sceneReel, entry.version, show, returnStatus);
  }
  const requested = versions.find(item => item.version === url.searchParams.get('version'));
  if (requested) show(requested, returnVote?.status);
  else winningVersion(sceneReel).then(show);
}
