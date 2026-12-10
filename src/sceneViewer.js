import { archive } from './data/archiveData.js';
import { titleOf } from './i18n.js';
import { renderVersions, winningVersion, takeVoteReturn } from './ui/versionPicker.js';

const returnVote = takeVoteReturn();
const url = new URL(location.href);
const reel = archive.find(item => item.published && item.id === url.searchParams.get('reel'));
if (reel?.experienceUrl) {
  const versions = reel.versions.filter(item => item.experienceUrl);
  const frame = document.querySelector('iframe');
  document.querySelector('a').hidden = true;
  frame.hidden = false;
  function show(entry, returnStatus) {
    document.title = frame.title = titleOf(entry) + ' · ' + entry.version;
    frame.src = entry.experienceUrl;
    url.searchParams.set('version', entry.version);
    history.replaceState(null, '', url);
    renderVersions(document.querySelector('header'), versions, entry.version, show, returnStatus);
  }
  const requested = versions.find(item => item.version === url.searchParams.get('version'));
  if (requested) show(requested, returnVote?.status);
  else winningVersion(reel).then(show);
}
