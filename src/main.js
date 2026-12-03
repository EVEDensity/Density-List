import './style.css';
import gsap from 'gsap';
import { archive, pad } from './data/archiveData.js';
import { StageManager } from './scene/StageManager.js';
import { ScreeningRoom } from './ui/ScreeningRoom.js';
import { i18n, titleOf } from './i18n.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const totalLabel = pad(archive.length);

const stampReel = document.getElementById('stamp-reel');
const focusCurrent = document.getElementById('focus-current');
const focusTotal = document.getElementById('focus-total');
const soundBtn = document.getElementById('sound-btn');
const indexBtn = document.getElementById('index-btn');
const indexLabel = document.getElementById('index-label');
const stampName = document.getElementById('stamp-name');
const langSwitch = document.getElementById('lang-switch');
const indexPanel = document.getElementById('index-panel');
const indexList = document.getElementById('index-list');
const indexClose = document.getElementById('index-close');
const formationBar = document.getElementById('formation-bar');
const localBtn = document.getElementById('local-btn');
const localClear = document.getElementById('local-clear');
const fileInput = document.getElementById('file-input');
const dropVeil = document.getElementById('drop-veil');

focusTotal.textContent = totalLabel;
stampReel.textContent = `01/${totalLabel}`;

let indexOpen = false;
let shownFocus = '';

const room = new ScreeningRoom({
  reduced,
  onEject() {
    closeIndex();
    stage.eject();
  },
  onSeek(time) {
    stage.seek(time);
  },
  onFold(folded) {
    stage.setSlateFolded(folded);
  },
});

const stage = new StageManager({
  canvas: document.getElementById('stage'),
  archive,
  reduced,
  onScreening(entry) {
    closeIndex();
    room.open(entry);
  },
  onEjected() {
    room.close();
  },
  onFrame(state) {
    const label = `${pad(state.focus + 1)}/${totalLabel}`;
    if (label !== shownFocus) {
      shownFocus = label;
      stampReel.textContent = label;
      focusCurrent.textContent = pad(state.focus + 1);
      document.title = state.entry
        ? `${pad(state.focus + 1)} ${titleOf(state.entry)} — ${i18n.t('docTitle')}`
        : i18n.t('docTitle');
      indexList.querySelectorAll('.index-row').forEach((row) => {
        row.classList.toggle('is-on', Number(row.dataset.index) === state.focus);
      });
    }
    room.update(state.time);
  },
  onSoundChange(on) {
    syncSound(on);
  },
});

function syncSound(on) {
  soundBtn.textContent = on ? i18n.t('soundOn') : i18n.t('soundOff');
  soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
}

function setFormation(name) {
  stage.setFormation(name);
  formationBar.querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-selected', button.dataset.formation === name ? 'true' : 'false');
  });
}

formationBar.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-formation]');
  if (!button) return;
  setFormation(button.dataset.formation);
});

soundBtn.addEventListener('click', () => {
  const next = stage.setSound(!stage.soundOn);
  syncSound(next);
});

function buildIndex() {
  indexList.replaceChildren();
  archive.forEach((entry, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'index-row';
    button.dataset.index = String(index);
    const id = document.createElement('span');
    id.className = 'index-id';
    id.textContent = entry.id;
    const name = document.createElement('span');
    name.className = 'index-name';
    name.textContent = titleOf(entry);
    button.append(id, name);
    button.addEventListener('click', () => pickIndex(index));
    indexList.append(button);
  });
}

function openIndex() {
  if (indexOpen) return;
  indexOpen = true;
  indexBtn.setAttribute('aria-expanded', 'true');
  indexPanel.setAttribute('aria-hidden', 'false');
  gsap.killTweensOf(indexPanel);
  gsap.fromTo(
    indexPanel,
    { autoAlpha: 0, y: -10 },
    { autoAlpha: 1, y: 0, duration: reduced ? 0.01 : 0.45, ease: 'power3.out' },
  );
}

function closeIndex() {
  if (!indexOpen) return;
  indexOpen = false;
  indexBtn.setAttribute('aria-expanded', 'false');
  gsap.killTweensOf(indexPanel);
  gsap.to(indexPanel, {
    autoAlpha: 0,
    y: -8,
    duration: reduced ? 0.01 : 0.3,
    ease: 'power3.out',
    onComplete: () => indexPanel.setAttribute('aria-hidden', 'true'),
  });
}

function pickIndex(index) {
  closeIndex();
  if (stage.mode === 'screening') stage.switchReel(index);
  else if (stage.mode === 'vault') stage.animateScrollTo(index);
}

indexBtn.addEventListener('click', () => {
  if (indexOpen) closeIndex();
  else openIndex();
});
indexClose.addEventListener('click', closeIndex);

let localName = '';

function paintLocal() {
  localClear.textContent = i18n.t('clear');
  if (!localName) {
    localBtn.textContent = i18n.t('test');
    localClear.hidden = true;
    return;
  }
  const short = localName.length > 22 ? `${localName.slice(0, 20)}...` : localName;
  localBtn.textContent = i18n.local(short);
  localClear.hidden = false;
}

function applyLanguage() {
  stampName.textContent = i18n.t('stamp');
  indexBtn.textContent = i18n.t('index');
  indexLabel.textContent = i18n.t('indexHead');
  indexClose.textContent = i18n.t('close');
  dropVeil.textContent = i18n.t('drop');
  formationBar.setAttribute('aria-label', i18n.t('formationLabel'));
  formationBar.querySelectorAll('button[data-formation]').forEach((button) => {
    button.textContent = i18n.t('formations')[button.dataset.formation] || button.dataset.formation;
  });
  langSwitch.querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.lang === i18n.lang ? 'true' : 'false');
  });
  syncSound(stage.soundOn);
  paintLocal();
  buildIndex();
  stage.refreshLabels();
  shownFocus = '';
}

langSwitch.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-lang]');
  if (!button) return;
  i18n.set(button.dataset.lang);
});
i18n.on(applyLanguage);

function useFile(file) {
  if (!file || !file.type.startsWith('video/')) return;
  const url = URL.createObjectURL(file);
  stage.setLocalMedia(url);
  localName = file.name;
  paintLocal();
  if (stage.mode === 'vault') stage.insert(stage.getFocus());
  else if (stage.mode === 'screening') stage.playLocal();
}

localBtn.addEventListener('click', () => fileInput.click());
localClear.addEventListener('click', () => {
  stage.clearLocalMedia();
  localName = '';
  paintLocal();
  fileInput.value = '';
});
fileInput.addEventListener('change', () => {
  const file = fileInput.files?.[0];
  if (file) useFile(file);
});

let dragDepth = 0;
function hasFiles(event) {
  return [...(event.dataTransfer?.types || [])].includes('Files');
}
window.addEventListener('dragenter', (event) => {
  if (!hasFiles(event)) return;
  dragDepth += 1;
  dropVeil.hidden = false;
});
window.addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) dropVeil.hidden = true;
});
window.addEventListener('dragover', (event) => {
  if (!hasFiles(event)) return;
  event.preventDefault();
});
window.addEventListener('drop', (event) => {
  if (!hasFiles(event)) return;
  event.preventDefault();
  dragDepth = 0;
  dropVeil.hidden = true;
  const file = [...event.dataTransfer.files].find((item) => item.type.startsWith('video/'));
  if (file) useFile(file);
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (indexOpen) closeIndex();
    else stage.eject();
    return;
  }
  if (event.target.closest('input, textarea')) return;
  if (event.key === 'ArrowRight') stage.nudge(1);
  if (event.key === 'ArrowLeft') stage.nudge(-1);
  if (event.key === 'Enter' && stage.mode === 'vault') stage.insert(stage.getFocus());
});

gsap.set(indexPanel, { autoAlpha: 0 });
try {
  applyLanguage();
} catch (error) {
  console.error(error);
}
stage.start();
