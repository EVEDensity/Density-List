import gsap from 'gsap';
import { reelNumber } from '../data/archiveData.js';
import { i18n, titleOf } from '../i18n.js';

export class ArchiveIndex {
  constructor({ archive, reduced, onSelect }) {
    this.archive = archive;
    this.reduced = reduced;
    this.onSelect = onSelect;
    this.isOpen = false;
    this.focus = -1;
    this.rows = [];
    this.toggle = document.getElementById('index-btn');
    this.panel = document.getElementById('index-panel');
    this.label = document.getElementById('index-label');
    this.list = document.getElementById('index-list');
    this.dismiss = document.getElementById('index-close');

    this.toggle.addEventListener('click', () => {
      if (this.isOpen) this.close();
      else this.open();
    });
    this.dismiss.addEventListener('click', () => this.close());
    gsap.set(this.panel, { autoAlpha: 0 });
  }

  refresh() {
    this.toggle.textContent = i18n.t('index');
    this.label.textContent = i18n.t('indexHead');
    this.dismiss.textContent = i18n.t('close');
    this.rows = this.archive.map((entry, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'index-row';
      button.classList.toggle('is-on', index === this.focus);
      if (!entry.published) button.setAttribute('aria-label', i18n.t('unreleasedReel'));
      const id = document.createElement('span');
      id.className = 'index-id';
      id.textContent = reelNumber(entry);
      const name = document.createElement('span');
      name.className = 'index-name';
      name.textContent = titleOf(entry);
      button.append(id, name);
      button.addEventListener('click', () => this.onSelect(index));
      return button;
    });
    this.list.replaceChildren(...this.rows);
  }

  setFocus(index) {
    this.rows[this.focus]?.classList.remove('is-on');
    this.rows[index]?.classList.add('is-on');
    this.focus = index;
  }

  open() {
    this.isOpen = true;
    this.toggle.setAttribute('aria-expanded', 'true');
    this.panel.setAttribute('aria-hidden', 'false');
    gsap.killTweensOf(this.panel);
    gsap.fromTo(
      this.panel,
      { autoAlpha: 0, y: -10 },
      { autoAlpha: 1, y: 0, duration: this.reduced ? 0.01 : 0.45, ease: 'power3.out' },
    );
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.toggle.setAttribute('aria-expanded', 'false');
    gsap.killTweensOf(this.panel);
    gsap.to(this.panel, {
      autoAlpha: 0,
      y: -8,
      duration: this.reduced ? 0.01 : 0.3,
      ease: 'power3.out',
      onComplete: () => this.panel.setAttribute('aria-hidden', 'true'),
    });
  }
}
