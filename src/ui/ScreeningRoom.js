import gsap from 'gsap';
import { META_KEYS, formatTimecode } from '../data/archiveData.js';

export class ScreeningRoom {
  constructor({ reduced = false, onEject, onSeek, onFold } = {}) {
    this.reduced = reduced;
    this.onEject = onEject;
    this.onSeek = onSeek;
    this.onFold = onFold;
    this.folded = false;
    this.entry = null;
    this.openState = false;
    this.currentPrompt = -1;
    this.promptNodes = [];
    this.copyTimer = 0;
    this.compactQuery = window.matchMedia('(max-width: 860px)');
    this.root = this.build();
    document.body.appendChild(this.root);
    gsap.set(this.root, { autoAlpha: 0, x: 36, y: 0 });
  }

  dur(seconds) {
    return this.reduced ? 0.01 : seconds;
  }

  build() {
    const root = document.createElement('aside');
    root.id = 'meta-script';
    root.setAttribute('aria-hidden', 'true');
    root.setAttribute('aria-label', 'Prompt script');

    root.innerHTML = `
      <div class="slate-bar">
        <button type="button" id="fold-btn">[ FOLD ]</button>
        <span>META_SCRIPT</span>
        <span class="slate-id" id="slate-id">01</span>
      </div>
      <div class="script-body">
        <h1 class="script-title" id="slate-title"></h1>
        <dl class="meta-grid" id="slate-meta"></dl>
        <div class="prompt-list" id="slate-prompts"></div>
      </div>
      <div class="script-actions">
        <button type="button" id="copy-btn">[ COPY PROMPT ]</button>
        <button type="button" id="eject-btn">[ EJECT / BACK ]</button>
      </div>
    `;

    root.querySelector('#copy-btn').addEventListener('click', () => this.copy());
    root.querySelector('#eject-btn').addEventListener('click', () => this.onEject?.());
    root.querySelector('#fold-btn').addEventListener('click', () => this.fold());
    this.tab = document.createElement('button');
    this.tab.type = 'button';
    this.tab.id = 'script-tab';
    this.tab.textContent = '[ SCRIPT ]';
    this.tab.hidden = true;
    this.tab.setAttribute('aria-expanded', 'false');
    this.tab.addEventListener('click', () => this.expand());
    document.body.appendChild(this.tab);
    this.copyBtn = root.querySelector('#copy-btn');
    this.titleEl = root.querySelector('#slate-title');
    this.idEl = root.querySelector('#slate-id');
    this.metaEl = root.querySelector('#slate-meta');
    this.promptsEl = root.querySelector('#slate-prompts');
    return root;
  }

  open(entry) {
    this.entry = entry;
    this.currentPrompt = -1;
    this.folded = false;
    if (this.tab) this.tab.hidden = true;
    this.render(entry);
    this.openState = true;
    this.root.setAttribute('aria-hidden', 'false');
    const compact = this.compactQuery.matches;
    gsap.killTweensOf(this.root);
    gsap.fromTo(
      this.root,
      { autoAlpha: 0, x: compact ? 0 : 40, y: compact ? 32 : 0 },
      {
        autoAlpha: 1,
        x: 0,
        y: 0,
        duration: this.dur(0.7),
        ease: 'expo.out',
        overwrite: 'auto',
      },
    );
  }

  fold() {
    if (!this.openState || this.folded) return;
    this.folded = true;
    const compact = this.compactQuery.matches;
    this.tab.hidden = false;
    this.tab.setAttribute('aria-expanded', 'false');
    gsap.killTweensOf(this.root);
    gsap.to(this.root, {
      autoAlpha: 0,
      x: compact ? 0 : 36,
      y: compact ? 28 : 0,
      duration: this.dur(0.55),
      ease: 'power3.out',
      overwrite: 'auto',
      onComplete: () => this.root.setAttribute('aria-hidden', 'true'),
    });
    this.onFold?.(true);
  }

  expand() {
    if (!this.openState || !this.folded) return;
    this.folded = false;
    this.tab.hidden = true;
    this.tab.setAttribute('aria-expanded', 'true');
    this.root.setAttribute('aria-hidden', 'false');
    gsap.killTweensOf(this.root);
    gsap.to(this.root, {
      autoAlpha: 1,
      x: 0,
      y: 0,
      duration: this.dur(0.6),
      ease: 'expo.out',
      overwrite: 'auto',
    });
    this.onFold?.(false);
  }

  close() {
    if (!this.openState && this.root.getAttribute('aria-hidden') === 'true') return;
    this.openState = false;
    this.folded = false;
    if (this.tab) this.tab.hidden = true;
    const compact = this.compactQuery.matches;
    gsap.killTweensOf(this.root);
    gsap.to(this.root, {
      autoAlpha: 0,
      x: compact ? 0 : 28,
      y: compact ? 24 : 0,
      duration: this.dur(0.45),
      ease: 'power3.out',
      overwrite: 'auto',
      onComplete: () => {
        this.root.setAttribute('aria-hidden', 'true');
      },
    });
  }

  render(entry) {
    this.idEl.textContent = entry.id;
    this.titleEl.textContent = entry.title;
    this.metaEl.replaceChildren();
    for (const [key, label] of META_KEYS) {
      const value = entry.metadata?.[key];
      if (value == null || value === '') continue;
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = String(value);
      this.metaEl.append(dt, dd);
    }

    this.promptsEl.replaceChildren();
    this.promptNodes = [];
    const fps = Number(entry.metadata?.fps) || 24;
    entry.prompts.forEach((prompt, index) => {
      const block = document.createElement('article');
      block.className = 'prompt';
      const jump = document.createElement('button');
      jump.type = 'button';
      jump.className = 'prompt-jump';
      const tc = document.createElement('span');
      tc.className = 'prompt-tc';
      tc.textContent = formatTimecode(prompt.t, fps);
      const slug = document.createElement('span');
      slug.className = 'prompt-slug';
      slug.textContent = prompt.slug;
      jump.append(tc, slug);
      jump.addEventListener('click', () => this.onSeek?.(prompt.t));
      const text = document.createElement('p');
      text.className = 'prompt-text';
      text.textContent = prompt.text;
      block.append(jump, text);
      this.promptsEl.append(block);
      this.promptNodes[index] = block;
    });
    this.resetCopy();
  }

  update(time) {
    if (!this.entry || !this.openState) return;
    const prompts = this.entry.prompts;
    let current = 0;
    for (let i = 0; i < prompts.length; i += 1) {
      if (prompts[i].t <= time + 0.04) current = i;
    }
    if (current === this.currentPrompt) return;
    this.currentPrompt = current;
    this.promptNodes.forEach((node, index) => {
      node.classList.toggle('is-now', index === current);
    });
  }

  plainText() {
    const entry = this.entry;
    if (!entry) return '';
    const fps = Number(entry.metadata?.fps) || 24;
    const lines = [entry.title, ''];
    for (const [key, label] of META_KEYS) {
      const value = entry.metadata?.[key];
      if (value == null || value === '') continue;
      lines.push(`${label}  ${value}`);
    }
    lines.push('');
    for (const prompt of entry.prompts) {
      lines.push(`[${formatTimecode(prompt.t, fps)}]  ${prompt.slug}`);
      lines.push(prompt.text);
      lines.push('');
    }
    return lines.join('\n').trim();
  }

  async copy() {
    const text = this.plainText();
    if (!text) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = this.copyFallback(text);
    }
    this.copyBtn.textContent = ok ? '[ COPIED ]' : '[ COPY FAILED ]';
    this.copyBtn.classList.toggle('is-copied', ok);
    window.clearTimeout(this.copyTimer);
    this.copyTimer = window.setTimeout(() => this.resetCopy(), 1600);
  }

  copyFallback(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }

  resetCopy() {
    if (!this.copyBtn) return;
    this.copyBtn.textContent = '[ COPY PROMPT ]';
    this.copyBtn.classList.remove('is-copied');
  }
}
