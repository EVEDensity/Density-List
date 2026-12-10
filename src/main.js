import { archive, pad, reelNumber, UNKNOWN_REEL } from './data/archiveData.js';
import { StageManager } from './scene/StageManager.js';
import { ArchiveIndex } from './ui/ArchiveIndex.js';
import { bindLeaderboard } from './ui/ChallengeLeaderboard.js';
import { ScreeningRoom } from './ui/ScreeningRoom.js';
import { takeVoteReturn } from './ui/versionPicker.js';
import { prefetchVotes } from './ui/reelVotes.js';
import { bindLocalPreview } from './ui/localPreview.js';
import { i18n, titleOf } from './i18n.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let returnVote = takeVoteReturn();
const totalLabel = archive.every((entry) => entry.published) ? pad(archive.length) : UNKNOWN_REEL;
const stampReel = document.getElementById('stamp-reel');
const focusCurrent = document.getElementById('focus-current');
const soundBtn = document.getElementById('sound-btn');
const stampName = document.getElementById('stamp-name');
const langSwitch = document.getElementById('lang-switch');
const tapeHint = document.getElementById('tape-hint');
const introPlay = document.getElementById('intro-play');
const introDrag = document.getElementById('intro-drag');

const index = new ArchiveIndex({
  archive,
  reduced,
  onSelect(position) {
    if (stage.mode === 'screening' && !archive[position]?.published) return;
    index.close();
    if (stage.mode === 'screening') stage.switchReel(position);
    else if (stage.mode === 'vault') stage.animateScrollTo(position);
  },
});

const leaderboard = bindLeaderboard({ archive, onOpen: () => index.close() });
prefetchVotes(archive);
index.toggle.addEventListener('click', () => leaderboard.close());

const room = new ScreeningRoom({
  reduced,
  onEject() {
    index.close();
    stage.eject();
  },
  onSeek: (time) => stage.seek(time),
  onPlaybackToggle: () => stage.togglePlayback(),
  onVersion: entry => stage.setScreeningVersion(entry),
  onFold: (folded) => stage.setSlateFolded(folded),
});

let shownFocus = -1;
const stage = new StageManager({
  canvas: document.getElementById('stage'),
  tapeHint,
  slate: room.root,
  playbackDeck: room.deck,
  archive,
  reduced,
  onScreening(entry) {
    index.close();
    const resume = returnVote?.reel === entry.id ? returnVote : undefined;
    if (resume) returnVote = undefined;
    room.open(entry, resume);
    return room.entry;
  },
  onEjected: () => room.close(),
  onFrame(state) {
    if (state.focus !== shownFocus) {
      shownFocus = state.focus;
      const id = reelNumber(state.entry);
      stampReel.textContent = `${id}/${totalLabel}`;
      focusCurrent.textContent = id;
      document.title = state.entry
        ? `${id} ${titleOf(state.entry)} — ${i18n.t('docTitle')}`
        : i18n.t('docTitle');
      index.setFocus(state.focus);
    }
    room.update(state.time);
    room.updatePlayback(state);
  },
  onSoundChange: syncSound,
});

const localPreview = bindLocalPreview({
  onSelect(url) {
    stage.setLocalMedia(url);
    if (stage.mode === 'vault') {
      const focused = stage.getFocus();
      stage.insert(archive[focused]?.published ? focused : archive.findIndex((entry) => entry.published));
    } else if (stage.mode === 'screening') {
      stage.playLocal();
    }
  },
  onClear: () => stage.clearLocalMedia(),
});

function syncSound(on) {
  soundBtn.textContent = on ? i18n.t('soundOn') : i18n.t('soundOff');
  soundBtn.setAttribute('aria-pressed', String(on));
}

function applyLanguage() {
  stampName.textContent = i18n.t('stamp');
  introPlay.textContent = i18n.t('introPlay');
  introDrag.textContent = i18n.t('introDrag');
  langSwitch.querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.lang === i18n.lang));
  });
  syncSound(stage.soundOn);
  index.refresh();
  leaderboard.refresh();
  localPreview.refresh();
  stage.refreshLabels();
  shownFocus = -1;
}

soundBtn.addEventListener('click', () => syncSound(stage.setSound(!stage.soundOn)));
langSwitch.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-lang]');
  if (button) i18n.set(button.dataset.lang);
});
introPlay.addEventListener('click', () => stage.insert(stage.getFocus()));

window.addEventListener('keydown', (event) => {
  if (document.querySelector('dialog[open]') || leaderboard.isOpen) return;
  if (event.key === 'Escape') {
    if (index.isOpen) index.close();
    else stage.eject();
    return;
  }
  if (event.target.closest('button, a, input, textarea, select, [contenteditable]')) return;
  if (event.key === 'ArrowRight') stage.nudge(1);
  if (event.key === 'ArrowLeft') stage.nudge(-1);
  if (event.key === 'Enter' && stage.mode === 'vault') stage.insert(stage.getFocus());
});

document.getElementById('focus-total').textContent = totalLabel;
stampReel.textContent = `${reelNumber(archive[0])}/${totalLabel}`;
i18n.on(applyLanguage);
applyLanguage();
stage.start().then(() => {
  const index = archive.findIndex(entry => entry.published && entry.id === returnVote?.reel);
  if (index !== -1) stage.insert(index);
});
