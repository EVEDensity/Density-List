import * as THREE from 'three';
import gsap from 'gsap';
import { modelConfig } from '../../config/modelConfig.js';
import { formatTimecode } from '../../data/archiveData.js';
import { i18n, titleOf } from '../../i18n.js';
import { matrix3d } from './projection.js';
import { drawFallback, drawIdle } from './screenArtwork.js';

export class CrtDisplay {
  constructor({ reduced, playbackDeck, onSoundChange }) {
    this.reduced = reduced;
    this.playbackDeck = playbackDeck;
    this.onSoundChange = onSoundChange;
    this.entry = null;
    this.standby = true;
    this.soundOn = false;
    this.localUrl = null;
    this.live = false;
    this.mediaMode = 'idle';
    this.mediaToken = 0;
    this.cancelLoad = null;
    this.virtualTime = 0;
    this.virtualPaused = false;
    this.plateOn = false;
    this.powerTl = null;
    this.scanProxy = { p: -0.3 };
    this.idleScan = 0;
    this.lastTc = '';
    this._clip = new THREE.Vector4();
  }

  dur(seconds) {
    return this.reduced ? 0.01 : seconds;
  }

  build(maxAniso, tally) {
    this.maxAniso = maxAniso;
    this.tally = tally;
    this.rig = this.buildScreen();
    return this.rig;
  }

  setStandby(standby) {
    this.standby = standby;
    this.drawIdle();
  }

  start(entry) {
    this.entry = entry;
    this.powerReady = this.powerOn();
    this.replaceMedia();
  }

  async replaceMedia() {
    const request = this.loadMedia(this.entry);
    const token = this.mediaToken;
    const [kind] = await Promise.all([request, this.powerReady]);
    if (token === this.mediaToken) this.reveal(kind);
  }

  reload() {
    if (!this.entry) return;
    this.stopMedia();
    this.replaceMedia();
  }

  showVersion(entry) {
    const changed = !this.localUrl && this.entry?.videoUrl !== entry.videoUrl;
    this.entry = entry;
    if (changed) this.reload();
  }

  stop() {
    this.stopMedia();
    this.powerOff();
    this.entry = null;
  }

  update(dt, camera, canvas) {
    if (this.mediaMode === 'fallback' && this.live && !this.virtualPaused) {
      this.virtualTime = (this.virtualTime + dt) % this.loopLength(this.entry);
      this.drawFallback(this.virtualTime);
    } else if (this.standby && !this.reduced) {
      this.idleScan += dt;
      if (this.idleScan > 0.05) {
        this.idleScan = 0;
        this.drawIdle();
      }
    }

    if (!this.plateOn) return;
    const fps = Number(this.entry?.metadata?.fps) || 24;
    const timecode = formatTimecode(this.playbackTime(), fps);
    if (timecode !== this.lastTc) {
      this.lastTc = timecode;
      this.burnTc.textContent = timecode;
    }
    this.paintPlaybackStatus(this.playbackPaused());
    this.projectPlate(camera, canvas.getBoundingClientRect());
  }

  curvedPlane(width, height, curvature) {
    const geo = new THREE.PlaneGeometry(width, height, 28, 8);
    const pos = geo.attributes.position;
    const half = width * 0.5;
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const nx = x / half;
      pos.setZ(i, curvature * (1 - nx * nx));
    }
    geo.computeVertexNormals();
    return geo;
  }

  buildScreen() {
    const { width, height, curvature, position, rotation } = modelConfig.screen;
    const rig = new THREE.Group();
    rig.name = 'ScreenOverlay';
    rig.position.set(position[0], position[1], position[2]);
    rig.rotation.set(rotation[0], rotation[1], rotation[2]);

    this.viewCanvas = document.createElement('canvas');
    this.viewCanvas.width = 1280;
    this.viewCanvas.height = 960;
    this.ctx = this.viewCanvas.getContext('2d', { alpha: false });
    this.drawIdle();
    this.idleMap = new THREE.CanvasTexture(this.viewCanvas);
    this.idleMap.colorSpace = THREE.SRGBColorSpace;
    this.idleMap.anisotropy = this.maxAniso;

    const geo = this.curvedPlane(width, height, curvature);
    const backing = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x070708, toneMapped: false }));
    backing.position.set(-0.01, -0.025, -0.006);
    backing.scale.set(1.15, 1.16, 1);
    rig.add(backing);
    this.screenSurface = new THREE.Group();
    rig.add(this.screenSurface);

    this.screenMat = new THREE.MeshBasicMaterial({
      map: this.idleMap,
      toneMapped: false,
      color: 0xffffff,
    });
    this.screenMesh = new THREE.Mesh(geo, this.screenMat);
    this.screenMesh.name = 'ScreenOverlay';
    this.screenMesh.renderOrder = 2;
    this.screenSurface.add(this.screenMesh);

    const glass = new THREE.Mesh(
      geo,
      new THREE.MeshPhysicalMaterial({
        color: 0xd8d4cc,
        transparent: true,
        opacity: 0.1,
        roughness: 0.06,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.4,
        depthWrite: false,
        transmission: 0,
      }),
    );
    glass.position.z = 0.012;
    glass.renderOrder = 4;
    this.screenSurface.add(glass);

    this.flashMat = new THREE.MeshBasicMaterial({
      color: 0xf4f1ea,
      transparent: true,
      opacity: 0,
      toneMapped: false,
      depthWrite: false,
    });
    const flash = new THREE.Mesh(geo, this.flashMat);
    flash.position.z = 0.02;
    flash.renderOrder = 5;
    this.screenSurface.add(flash);

    if (modelConfig.guides) {
      rig.add(new THREE.Mesh(
        new THREE.BoxGeometry(width, height, 0.02),
        new THREE.MeshBasicMaterial({ color: 0xeae8e3, wireframe: true, transparent: true, opacity: 0.4 }),
      ));
    }
    this.buildPlate();
    this.screenSize = { width, height };
    return rig;
  }

  buildPlate() {
    const plate = document.createElement('div');
    plate.id = 'screen-plate';
    plate.setAttribute('aria-hidden', 'true');
    const video = document.createElement('video');
    video.id = 'screen-video';
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.loop = true;
    video.preload = 'auto';
    video.style.opacity = '0';
    this.viewCanvas.id = 'screen-canvas';
    this.viewCanvas.style.opacity = '0';
    plate.append(video, this.viewCanvas);

    const raster = document.createElement('div');
    raster.className = 'crt-raster';
    const vignette = document.createElement('div');
    vignette.className = 'crt-vignette';
    const flash = document.createElement('div');
    flash.className = 'crt-flash';
    const scan = document.createElement('div');
    scan.className = 'crt-scan';
    const burnTop = document.createElement('div');
    burnTop.className = 'burn-top';
    const pip = document.createElement('span');
    pip.className = 'pip';
    const rec = document.createElement('span');
    rec.textContent = i18n.t('rec');
    this.recEl = rec;
    burnTop.append(pip, rec);
    const burnBottom = document.createElement('div');
    burnBottom.className = 'burn-bottom';
    const tc = document.createElement('span');
    tc.id = 'burn-tc';
    tc.textContent = '00:00:00:00';
    burnBottom.append(tc);
    plate.append(raster, vignette, flash, scan, burnTop, burnBottom);
    document.body.append(plate);
    i18n.on(() => {
      this.paintPlaybackStatus(this.playbackPaused());
      if (this.standby) this.drawIdle();
    });

    this.plate = plate;
    this.videoEl = video;
    this.plateFlash = flash;
    this.plateScan = scan;
    this.burnTop = burnTop;
    this.burnBottom = burnBottom;
    this.burnTc = tc;
    gsap.set(plate, { autoAlpha: 0 });
  }

  loopLength(entry) {
    if (!entry?.notes?.length) return 16;
    const last = entry.notes[entry.notes.length - 1].t || 0;
    return Math.max(14, last + 5);
  }

  playbackTime() {
    if (this.mediaMode === 'video' && this.videoEl && this.videoEl.readyState >= 2) {
      return this.videoEl.currentTime || 0;
    }
    return this.virtualTime || 0;
  }

  playbackDuration() {
    if (this.mediaMode === 'fallback') return this.loopLength(this.entry);
    const duration = this.videoEl?.duration;
    return this.mediaMode === 'video' && Number.isFinite(duration) ? duration : 0;
  }

  playbackPaused() {
    return this.mediaMode === 'video' ? this.videoEl.paused : this.virtualPaused;
  }

  paintPlaybackStatus(paused) {
    if (!this.recEl) return;
    const key = this.mediaMode === 'loading' ? 'videoLoading' : paused ? 'paused' : 'rec';
    const label = i18n.t(key);
    if (this.recEl.textContent !== label) this.recEl.textContent = label;
    this.plate.classList.toggle('is-paused', paused);
  }

  powerOn() {
    this.plateOn = true;
    this.plate.setAttribute('aria-hidden', 'false');
    gsap.set(this.plate, { autoAlpha: 1 });
    this.videoEl.style.opacity = '0';
    this.viewCanvas.style.opacity = '0';
    this.burnTop.style.opacity = '0';
    this.burnBottom.style.opacity = '0';
    this.plateFlash.style.opacity = this.reduced ? '0' : '0.92';
    this.flashMat.opacity = this.reduced ? 0 : 0.85;
    this.plateScan.style.opacity = this.reduced ? '0' : '1';
    this.scanProxy.p = -0.35;
    this.screenSurface.scale.set(1.05, this.reduced ? 1 : 0.045, 1);

    if (this.reduced) {
      this.screenSurface.scale.set(1, 1, 1);
      this.burnTop.style.opacity = '1';
      this.burnBottom.style.opacity = '1';
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      const finish = () => {
        this.powerTl = null;
        resolve();
      };
      this.powerTl = gsap.timeline({ onComplete: finish, onInterrupt: finish });
      this.powerTl.to(this.screenSurface.scale, { y: 1, duration: 0.24, ease: 'power3.out' }, 0);
      this.powerTl.to(this.screenSurface.scale, { x: 1, duration: 0.35, ease: 'expo.out' }, 0);
      this.powerTl.to(this.flashMat, { opacity: 0, duration: 0.35, ease: 'power3.out' }, 0);
      this.powerTl.to(this.plateFlash, { opacity: 0, duration: 0.35, ease: 'power3.out' }, 0);
      this.powerTl.to(this.scanProxy, {
        p: 1.2,
        duration: 0.35,
        ease: 'power3.out',
        onUpdate: () => {
          this.plateScan.style.transform = `translateY(${this.scanProxy.p * 280}%)`;
        },
      }, 0);
      this.powerTl.to(this.plateScan, { opacity: 0, duration: 0.12 }, 0.24);
      this.powerTl.to([this.burnTop, this.burnBottom], { opacity: 1, duration: 0.2, ease: 'power3.out' }, 0.16);
    });
  }

  powerOff() {
    this.powerTl?.kill();
    this.plateOn = false;
    this.screenSurface.scale.set(1, 1, 1);
    this.flashMat.opacity = 0;
    this.plate.classList.remove('is-live');
    gsap.to(this.plate, {
      autoAlpha: 0,
      duration: this.dur(0.22),
      ease: 'power3.out',
      overwrite: 'auto',
      onComplete: () => this.plate.setAttribute('aria-hidden', 'true'),
    });
  }

  tallyOn(on) {
    this.plate?.classList.toggle('is-live', on);
    if (!this.tally) return;
    gsap.to(this.tally.material, {
      emissiveIntensity: on ? 1.05 : 0,
      duration: this.dur(0.35),
      ease: 'power3.out',
      overwrite: 'auto',
    });
    if (this.tally.light) {
      gsap.to(this.tally.light, {
        intensity: on ? 0.04 : 0,
        duration: this.dur(0.35),
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }
  }

  loadMedia(entry) {
    const token = ++this.mediaToken;
    const url = this.localUrl || entry.videoUrl;
    return new Promise((resolve) => {
      let settled = false;
      const video = this.videoEl;
      const cleanup = () => {
        clearTimeout(timer);
        video.removeEventListener('error', onError);
        video.removeEventListener('loadeddata', onReady);
        if (this.cancelLoad === cancel) this.cancelLoad = null;
      };
      const finish = (kind) => {
        if (settled) return;
        settled = true;
        cleanup();
        if (token !== this.mediaToken) {
          resolve('cancelled');
          return;
        }
        if (kind === 'fallback') {
          video.pause();
          video.removeAttribute('src');
          video.load();
        }
        if (kind === 'video') this.attachVideoTexture();
        resolve(kind);
      };
      const cancel = () => finish('cancelled');
      this.cancelLoad = cancel;
      const onError = () => finish('fallback');
      const onReady = () => {
        if (settled || token !== this.mediaToken) return;
        video.muted = true;
        const started = video.play();
        const ready = () => finish('video');
        if (started && typeof started.then === 'function') {
          started
            .then(async () => {
              if (settled || token !== this.mediaToken) return;
              if (!this.soundOn) {
                ready();
                return;
              }
              video.muted = false;
              try {
                await video.play();
              } catch {
                if (settled || token !== this.mediaToken) return;
                video.muted = true;
                this.soundOn = false;
                this.onSoundChange?.(false);
              }
              ready();
            })
            .catch(() => finish('fallback'));
        } else ready();
      };
      const timer = setTimeout(() => {
        if (settled || token !== this.mediaToken) return;
        this.mediaMode = 'loading';
        this.videoEl.style.visibility = 'hidden';
        this.viewCanvas.style.visibility = 'visible';
        this.drawFallback(0);
        gsap.set(this.viewCanvas, { opacity: 1 });
        this.paintPlaybackStatus(false);
      }, 4500);
      if (!url) {
        finish('fallback');
        return;
      }
      video.addEventListener('error', onError);
      video.addEventListener('loadeddata', onReady);
      video.loop = true;
      video.muted = true;
      video.src = url;
      video.load();
    });
  }

  attachVideoTexture() {
    if (this.videoMap) this.videoMap.dispose();
    const texture = new THREE.VideoTexture(this.videoEl);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    this.videoMap = texture;
    this.screenMat.map = texture;
    this.screenMat.needsUpdate = true;
  }

  reveal(kind) {
    if (kind === 'cancelled') return;
    this.mediaMode = kind === 'video' ? 'video' : 'fallback';
    if (this.mediaMode === 'video') {
      this.viewCanvas.style.visibility = 'hidden';
      this.videoEl.style.visibility = 'visible';
      gsap.to(this.videoEl, { opacity: 1, duration: this.dur(0.18), ease: 'power3.out' });
    } else {
      this.videoEl.style.visibility = 'hidden';
      this.viewCanvas.style.visibility = 'visible';
      this.clearVideoTexture();
      gsap.to(this.viewCanvas, { opacity: 1, duration: this.dur(0.18), ease: 'power3.out' });
    }
    this.live = true;
    this.virtualTime = 0;
    this.virtualPaused = false;
    this.tallyOn(true);
    if (this.videoEl && this.entry) {
      this.videoEl.setAttribute('aria-label', titleOf(this.entry));
    }
  }

  stopMedia() {
    this.mediaToken += 1;
    this.cancelLoad?.();
    this.cancelLoad = null;
    this.live = false;
    this.mediaMode = 'idle';
    this.virtualPaused = false;
    this.tallyOn(false);
    if (this.videoEl) {
      this.videoEl.pause();
      this.videoEl.removeAttribute('src');
      this.videoEl.load();
    }
    this.clearVideoTexture();
    this.virtualTime = 0;
    this.drawIdle();
  }

  clearVideoTexture() {
    if (!this.videoMap) return;
    this.screenMat.map = this.idleMap;
    this.videoMap.dispose();
    this.videoMap = null;
  }

  seek(time) {
    const t = Math.max(0, Number(time) || 0);
    if (this.mediaMode === 'loading') {
      this.videoEl.currentTime = t;
      return;
    }
    if (!this.live) return;
    const duration = this.playbackDuration();
    const position = duration > 0 ? Math.min(t, Math.max(0, duration - 0.04)) : t;
    if (this.mediaMode === 'video') {
      this.videoEl.currentTime = position;
    } else if (this.mediaMode === 'fallback') {
      this.virtualTime = position;
      this.drawFallback(position);
    }
  }

  togglePlayback() {
    if (!this.live) return;
    if (this.mediaMode === 'video') {
      if (this.videoEl.paused) this.videoEl.play().catch(() => {});
      else this.videoEl.pause();
    } else if (this.mediaMode === 'fallback') {
      this.virtualPaused = !this.virtualPaused;
    }
  }

  setSound(on) {
    this.soundOn = Boolean(on);
    const token = this.mediaToken;
    if (this.videoEl && this.mediaMode === 'video') {
      this.videoEl.muted = !this.soundOn;
      if (this.soundOn && !this.videoEl.paused) {
        this.videoEl.play().catch(() => {
          if (token !== this.mediaToken || !this.soundOn) return;
          this.videoEl.muted = true;
          this.soundOn = false;
          this.onSoundChange?.(false);
        });
      }
    }
    return this.soundOn;
  }

  setLocalMedia(url) {
    if (this.localUrl && this.localUrl !== url) URL.revokeObjectURL(this.localUrl);
    this.localUrl = url;
  }

  drawIdle() {
    drawIdle(this.ctx, this.viewCanvas, this.standby);
    if (this.idleMap) this.idleMap.needsUpdate = true;
  }

  drawFallback(time) {
    drawFallback(this.ctx, this.viewCanvas, this.entry, time);
    this.idleMap.needsUpdate = true;
  }

  projectPlate(camera, rect) {
    if (!this.screenMesh || !this.plate) return;
    this.screenMesh.updateWorldMatrix(true, false);
    const w = this.screenSize.width;
    const h = this.screenSize.height;
    const locals = [
      [-w / 2, h / 2, 0],
      [w / 2, h / 2, 0],
      [w / 2, -h / 2, 0],
      [-w / 2, -h / 2, 0],
    ];
    const dest = [];
    for (const [x, y, z] of locals) {
      this._clip.set(x, y, z, 1);
      this._clip.applyMatrix4(this.screenMesh.matrixWorld);
      this._clip.applyMatrix4(camera.matrixWorldInverse);
      this._clip.applyMatrix4(camera.projectionMatrix);
      if (this._clip.w <= 0.05) return;
      const nx = this._clip.x / this._clip.w;
      const ny = this._clip.y / this._clip.w;
      dest.push({
        x: (nx * 0.5 + 0.5) * rect.width + rect.left,
        y: (-ny * 0.5 + 0.5) * rect.height + rect.top,
      });
    }
    const css = matrix3d(960, 720, dest);
    if (!css) return;
    this.plate.style.width = '960px';
    this.plate.style.height = '720px';
    this.plate.style.transform = css;
    if (this.playbackDeck && this.live) {
      const left = Math.min(...dest.map(({ x }) => x));
      const right = Math.max(...dest.map(({ x }) => x));
      const bottom = Math.max(...dest.map(({ y }) => y));
      this.playbackDeck.style.left = `${Math.round(left)}px`;
      this.playbackDeck.style.top = `${Math.round(bottom + 10)}px`;
      this.playbackDeck.style.width = `${Math.round(right - left)}px`;
    }
  }
}
