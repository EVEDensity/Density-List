import gsap from 'gsap';
import { renderVersions } from './versionPicker.js';
import { cachedChampion } from './reelVotes.js';
import { META_KEYS, formatTimecode } from '../data/archiveData.js';
import { i18n, titleOf, localized, metaLabel } from '../i18n.js';
import { showAvatar } from './authorAvatar.js';

export class ScreeningRoom {
  constructor({ reduced = false, onEject, onSeek, onFold, onPlaybackToggle, onVersion } = {}) {
    this.reduced = reduced;
    this.onEject = onEject;
    this.onSeek = onSeek;
    this.onFold = onFold;
    this.onPlaybackToggle = onPlaybackToggle;
    this.onVersion = onVersion;
    this.folded = false;
    this.entry = null;
    this.openState = false;
    this.currentPrompt = -1;
    this.promptNodes = [];
    this.paused = false;
    this.copyTimer = 0;
    this.sourceRequests = new Map();
    this.compactQuery = window.matchMedia('(max-width: 860px)');
    this.copyDialog = document.getElementById('copy-dialog');
    this.copyDialog.querySelector('.copy-dialog-close').addEventListener('click', () => this.copyDialog.close());
    this.copyDialog.addEventListener('click', (event) => {
      if (event.target === this.copyDialog) this.copyDialog.close();
    });
    this.root = this.build();
    document.body.appendChild(this.root);
    gsap.set(this.root, { autoAlpha: 0, x: 36, y: 0 });
  }

  applyChrome() {
    this.copyDialog.querySelectorAll('[data-copy-text]').forEach((node) => {
      node.textContent = i18n.t(node.dataset.copyText);
    });
    const rulesLink = this.copyDialog.querySelector('.copy-dialog-rules a');
    if (rulesLink) {
      rulesLink.href = i18n.lang === 'en' ? './challenge-rules.en.html' : './challenge-rules.html';
    }
    const socialLinks = this.copyDialog.querySelector('[data-copy-label]');
    socialLinks.setAttribute('aria-label', i18n.t(socialLinks.dataset.copyLabel));
    if (this.foldBtn) this.foldBtn.textContent = i18n.t('fold');
    if (this.metaLabel) this.metaLabel.textContent = i18n.t('meta');
    if (this.tab) this.tab.textContent = i18n.t('script');
    this.dockEject.textContent = i18n.t('ejectShort');
    this.deck.setAttribute('aria-label', i18n.t('playback'));
    this.seekBar.setAttribute('aria-label', i18n.t('position'));
    this.playToggle.textContent = i18n.t(this.paused ? 'play' : 'pause');
    if (this.copyBtn && !this.copyBtn.classList.contains('is-copied')) {
      this.copyBtn.textContent = i18n.t('copy');
    }
    this.experienceLink.textContent = i18n.t('experience');
    this.sourceSummary.textContent = i18n.t('sourcePrompt');
    this.timelineHeading.textContent = i18n.t('timelineNotes');
    const eject = this.root.querySelector('#eject-btn');
    if (eject) eject.textContent = i18n.t('eject');
  }

  dur(seconds) {
    return this.reduced ? 0.01 : seconds;
  }

  build() {
    const root = document.createElement('aside');
    this.root = root;
    root.id = 'meta-script';
    root.inert = true;
    root.setAttribute('aria-hidden', 'true');
    root.setAttribute('aria-label', 'Prompt script');

    root.innerHTML = `
      <div class="slate-bar">
        <button type="button" id="fold-btn"></button>
        <span id="slate-meta-label"></span>
        <span class="slate-id" id="slate-id">01</span>
      </div>
      <div class="script-body">
        <div class="script-head">
          <h1 class="script-title" id="slate-title"></h1>
          <div class="work-versions"></div>
        </div>
        <div class="reel-details">
          <dl class="meta-grid" id="slate-meta"></dl>
        </div>
        <details class="source-prompt" id="source-prompt" hidden>
          <summary></summary>
          <pre></pre>
        </details>
        <section class="timeline-notes" id="timeline-notes" aria-labelledby="timeline-heading">
          <h2 id="timeline-heading"></h2>
          <div class="prompt-list" id="slate-prompts"></div>
        </section>
      </div>
      <div class="script-actions">
        <button type="button" id="copy-btn">[ COPY PROMPT ]</button>
        <a id="open-experience" target="_blank" rel="noopener noreferrer" hidden></a>
        <button type="button" id="eject-btn">[ EJECT / BACK ]</button>
      </div>
    `;

    root.querySelector('#copy-btn').addEventListener('click', () => this.copy());
    root.querySelector('#eject-btn').addEventListener('click', () => this.onEject?.());
    root.querySelector('#fold-btn').addEventListener('click', () => this.fold());
    this.tab = document.createElement('button');
    this.tab.type = 'button';
    this.tab.id = 'script-tab';
    this.tab.setAttribute('aria-controls', root.id);
    this.foldBtn = root.querySelector('#fold-btn');
    this.metaLabel = root.querySelector('#slate-meta-label');
    this.copyBtn = root.querySelector('#copy-btn');
    this.experienceLink = root.querySelector('#open-experience');
    this.sourceDetails = root.querySelector('#source-prompt');
    this.sourceSummary = this.sourceDetails.querySelector('summary');
    this.sourceBody = this.sourceDetails.querySelector('pre');
    this.timeline = root.querySelector('#timeline-notes');
    this.timelineHeading = root.querySelector('#timeline-heading');
    this.sourceDetails.addEventListener('toggle', () => this.showSource());
    this.titleEl = root.querySelector('#slate-title');
    this.idEl = root.querySelector('#slate-id');
    this.metaEl = root.querySelector('#slate-meta');
    this.promptsEl = root.querySelector('#slate-prompts');
    this.tab.setAttribute('aria-expanded', 'false');
    this.tab.addEventListener('click', () => this.expand());
    this.dockEject = document.createElement('button');
    this.dockEject.type = 'button';
    this.dockEject.addEventListener('click', () => this.onEject?.());
    this.dock = document.createElement('div');
    this.dock.id = 'script-dock';
    this.dock.hidden = true;
    this.dock.append(this.tab, this.dockEject);

    this.deck = document.createElement('div');
    this.deck.id = 'playback-deck';
    this.deck.hidden = true;
    this.deck.setAttribute('role', 'group');
    this.deck.innerHTML = `
      <button id="playback-toggle" type="button"></button>
      <input id="playback-position" type="range" min="0" max="0" value="0" step="0.01">
    `;
    this.playToggle = this.deck.querySelector('#playback-toggle');
    this.seekBar = this.deck.querySelector('#playback-position');
    this.playToggle.addEventListener('click', () => this.onPlaybackToggle?.());
    this.seekBar.addEventListener('input', () => {
      this.onSeek?.(this.seekBar.valueAsNumber);
      this.paintProgress();
    });
    document.body.append(this.dock, this.deck);
    this.applyChrome();
    i18n.on(() => {
      this.applyChrome();
      if (this.entry && this.openState) {
        const time = this.lastTime || 0;
        this.currentPrompt = -1;
        this.render(this.entry);
        this.update(time);
      }
    });
    return root;
  }

  open(entry, returnVote) {
    this.reel = entry;
    const pinned = returnVote?.version
      ? entry.versions?.find(version => version.version === returnVote.version)
      : null;
    this.entry = pinned ?? cachedChampion(entry) ?? entry;
    this.returnStatus = returnVote?.status;
    this.opening = undefined;
    this.sourceDetails.open = false;
    if (this.entry.promptUrl) this.loadSource(this.entry.promptUrl).catch(() => {});
    this.currentPrompt = -1;
    const compact = this.compactQuery.matches;
    this.folded = compact;
    this.dock.hidden = !compact;
    this.render(this.entry);
    this.openState = true;
    gsap.killTweensOf(this.root);
    this.setSlateShown(!compact);
    if (compact) {
      gsap.set(this.root, { autoAlpha: 0, x: 0, y: 20 });
      return;
    }
    gsap.fromTo(
      this.root,
      { autoAlpha: 0, x: 32, y: 0 },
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

  selectVersion(entry) {
    if (!this.openState || this.reel.id !== entry.id) return;
    this.opening = undefined;
    if (this.entry.version === entry.version) return;
    this.entry = entry;
    this.onVersion?.(entry);
    this.currentPrompt = -1;
    this.render(entry);
    this.update(this.lastTime || 0);
  }

  fold() {
    if (!this.openState || this.folded) return;
    this.folded = true;
    const compact = this.compactQuery.matches;
    this.dock.hidden = false;
    const moveFocus = this.root.contains(document.activeElement);
    this.setSlateShown(false);
    if (moveFocus) this.tab.focus({ preventScroll: true });
    gsap.killTweensOf(this.root);
    gsap.to(this.root, {
      autoAlpha: 0,
      x: compact ? 0 : 36,
      y: compact ? 28 : 0,
      duration: this.dur(0.55),
      ease: 'power3.out',
      overwrite: 'auto',
    });
    this.onFold?.(true);
  }

  expand() {
    if (!this.openState || !this.folded) return;
    this.folded = false;
    const moveFocus = this.dock.contains(document.activeElement);
    this.dock.hidden = true;
    this.setSlateShown(true);
    gsap.killTweensOf(this.root);
    gsap.to(this.root, {
      autoAlpha: 1,
      x: 0,
      y: 0,
      duration: this.dur(0.6),
      ease: 'expo.out',
      overwrite: 'auto',
      onComplete: () => {
        if (moveFocus && this.openState && !this.folded) this.foldBtn.focus({ preventScroll: true });
      },
    });
    this.onFold?.(false);
  }

  close() {
    if (!this.openState && this.root.getAttribute('aria-hidden') === 'true') return;
    if (this.copyDialog.open) this.copyDialog.close();
    this.openState = false;
    this.folded = false;
    this.dock.hidden = true;
    this.deck.hidden = true;
    this.setSlateShown(false);
    const compact = this.compactQuery.matches;
    gsap.killTweensOf(this.root);
    gsap.to(this.root, {
      autoAlpha: 0,
      x: compact ? 0 : 28,
      y: compact ? 24 : 0,
      duration: this.dur(0.45),
      ease: 'power3.out',
      overwrite: 'auto',
    });
  }

  setSlateShown(shown) {
    this.root.inert = !shown;
    this.root.setAttribute('aria-hidden', String(!shown));
    this.tab.setAttribute('aria-expanded', String(shown));
  }

  updatePlayback({ mode, live, duration, paused, time }) {
    const visible = mode === 'screening' && live && duration > 0;
    if (this.deck.hidden === visible) this.deck.hidden = !visible;
    if (!visible) return;
    if (this.paused !== paused) {
      this.paused = paused;
      this.playToggle.textContent = i18n.t(paused ? 'play' : 'pause');
    }
    if (this.seekBar.max !== String(duration)) this.seekBar.max = duration;
    if (!this.seekBar.matches(':active')) this.seekBar.value = time;
    this.paintProgress();
  }

  paintProgress() {
    const percent = `${((this.seekBar.valueAsNumber / Number(this.seekBar.max)) * 100 || 0).toFixed(2)}%`;
    if (percent !== this.progress) {
      this.progress = percent;
      this.seekBar.style.setProperty('--position', percent);
    }
  }

  render(entry) {
    const returnStatus = this.returnStatus;
    this.returnStatus = undefined;
    renderVersions(this.root.querySelector('.work-versions'), this.reel, entry.version,
      version => this.selectVersion(version), returnStatus);
    this.metaLabel.textContent = i18n.t(entry.promptUrl ? 'meta' : 'filmInfo');
    this.tab.textContent = i18n.t(entry.promptUrl ? 'script' : 'filmTab');
    this.idEl.textContent = entry.id;
    this.titleEl.textContent = titleOf(entry);
    this.metaEl.replaceChildren();
    const metadata = META_KEYS.map((key) => [key, entry.metadata?.[key]]);
    metadata.push(['author', entry.author?.name, entry.author?.url ?? entry.author?.profiles?.github]);
    if (entry.promptIdea) {
      const { name, url } = entry.promptIdea;
      metadata.push(['promptIdea', i18n.lang === 'zh' ? `${name} 老师` : name, url]);
    }
    for (const [key, value, url] of metadata) {
      if (value == null || value === '') continue;
      const dt = document.createElement('dt');
      dt.dataset.field = key;
      dt.textContent = metaLabel(key);
      const dd = document.createElement('dd');
      dd.dataset.field = key;
      if (url) {
        const link = document.createElement('a');
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = value;
        dd.append(link);
      } else {
        dd.textContent = String(value);
      }
      this.metaEl.append(dt, dd);
    }
    this.renderCopyDialog(entry);

    this.sourceDetails.hidden = !entry.promptUrl;
    this.experienceLink.hidden = !entry.experienceUrl;
    if (entry.experienceUrl) this.experienceLink.href = this.reel.versions.length > 1
      ? `./scene.html?reel=${entry.id}&version=${encodeURIComponent(entry.version)}`
      : entry.experienceUrl;
    else this.experienceLink.removeAttribute('href');
    this.timeline.hidden = entry.notes.length === 0;
    this.copyBtn.hidden = !entry.promptUrl && entry.notes.length === 0;
    if (this.sourceDetails.open) this.showSource();
    else this.sourceBody.textContent = '';

    this.promptsEl.replaceChildren();
    this.promptNodes = [];
    const fps = Number(entry.metadata?.fps) || 24;
    entry.notes.forEach((prompt, index) => {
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
      slug.textContent = localized(prompt.slug);
      jump.append(tc, slug);
      jump.addEventListener('click', () => this.onSeek?.(prompt.t));
      const text = document.createElement('p');
      text.className = 'prompt-text';
      text.textContent = localized(prompt.text);
      block.append(jump, text);
      this.promptsEl.append(block);
      this.promptNodes[index] = block;
    });
    this.resetCopy();
  }

  renderCopyDialog(entry) {
    const { author } = entry;
    const dialog = this.copyDialog;
    dialog.querySelector('#copy-dialog-title span').textContent = i18n.t('copyDialogTitle')
      .replace('{work}', () => titleOf(entry));

    const attribution = dialog.querySelector('#copy-dialog-attribution');
    attribution.hidden = !author?.credit;
    attribution.textContent = author?.credit
      ? i18n.t('copyDialogAttribution').replace('{author}', () => author.credit)
      : '';

    const profile = dialog.querySelector('.copy-dialog-author');
    profile.hidden = !author?.name;
    profile.querySelector('.copy-dialog-name').textContent = author?.name ?? '';
    showAvatar(profile.querySelector('.copy-dialog-avatar'), author, 48);

    const socials = profile.querySelector('.copy-dialog-socials');
    const links = socials.querySelectorAll('[data-copy-profile]');
    for (const link of links) {
      const url = author?.profiles?.[link.dataset.copyProfile];
      link.hidden = !url;
      if (url) link.href = url;
      else link.removeAttribute('href');
    }
    socials.hidden = !socials.querySelector('a[href]');
  }

  update(time) {
    this.lastTime = time;
    if (!this.entry || !this.openState) return;
    const prompts = this.entry.notes;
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

  notesText(entry) {
    const fps = Number(entry.metadata?.fps) || 24;
    const lines = [titleOf(entry), ''];
    for (const key of META_KEYS) {
      const value = entry.metadata?.[key];
      if (value == null || value === '') continue;
      lines.push(`${metaLabel(key)}  ${value}`);
    }
    lines.push('');
    entry.notes.forEach((prompt) => {
      lines.push(`[${formatTimecode(prompt.t, fps)}]  ${localized(prompt.slug)}`);
      lines.push(localized(prompt.text));
      lines.push('');
    });
    return lines.join('\n').trim();
  }

  loadSource(url) {
    if (!this.sourceRequests.has(url)) {
      const request = fetch(url).then((response) => {
        if (!response.ok) throw new Error(`Prompt request failed (${response.status})`);
        return response.text();
      }).catch((error) => {
        this.sourceRequests.delete(url);
        throw error;
      });
      this.sourceRequests.set(url, request);
    }
    return this.sourceRequests.get(url);
  }

  async showSource() {
    const entry = this.entry;
    if (!entry?.promptUrl || !this.sourceDetails.open) return;
    this.sourceBody.textContent = i18n.t('sourceLoading');
    let text;
    try {
      text = await this.loadSource(entry.promptUrl);
    } catch {
      text = i18n.t('sourceFailed');
    }
    if (this.entry === entry && this.sourceDetails.open) this.sourceBody.textContent = text;
  }

  async copy() {
    const entry = this.entry;
    if (!entry) return;
    let ok = false;
    try {
      const text = entry.promptUrl ? await this.loadSource(entry.promptUrl) : this.notesText(entry);
      if (this.entry !== entry || !this.openState) return;
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch {
        ok = this.copyFallback(text);
      }
    } catch {
      // The same failure feedback applies when fetching the source file fails.
    }
    if (this.entry !== entry || !this.openState || this.folded) return;
    this.copyBtn.textContent = ok ? i18n.t('copied') : i18n.t('copyFailed');
    this.copyBtn.classList.toggle('is-copied', ok);
    window.clearTimeout(this.copyTimer);
    this.copyTimer = window.setTimeout(() => this.resetCopy(), 1600);
    if (ok && !this.copyDialog.open) this.copyDialog.showModal();
  }

  copyFallback(text) {
    const previousFocus = document.activeElement;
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
    previousFocus?.focus({ preventScroll: true });
    return ok;
  }

  resetCopy() {
    if (!this.copyBtn) return;
    this.copyBtn.textContent = i18n.t('copy');
    this.copyBtn.classList.remove('is-copied');
  }
}
