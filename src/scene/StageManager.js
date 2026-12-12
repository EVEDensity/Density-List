import * as THREE from 'three';
import gsap from 'gsap';
import { modelConfig } from '../config/modelConfig.js';
import { CassetteFactory } from './CassetteFactory.js';
import { createMonitor } from './monitorModel.js';
import { setupStageLighting } from './stageLighting.js';
import { CrtDisplay } from './crt/CrtDisplay.js';
import { cachedChampion, winningVersion } from '../ui/reelVotes.js';

function shortest(delta) {
  let d = delta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export class StageManager {
  constructor({
    canvas,
    tapeHint,
    slate,
    playbackDeck,
    archive,
    reduced = false,
    onScreening,
    onEjected,
    onFrame,
    onSoundChange,
  } = {}) {
    this.canvas = canvas;
    this.tapeHint = tapeHint;
    this.slate = slate;
    this.archive = archive;
    this.reduced = reduced;
    this.onScreening = onScreening;
    this.onEjected = onEjected;
    this.onFrame = onFrame;
    this.display = new CrtDisplay({ reduced, playbackDeck, onSoundChange });

    this.mode = 'vault';
    this.scrollState = { current: 0, target: 0 };
    this.tapes = [];
    this.pickables = [];
    this.hovered = -1;
    this.activeIndex = -1;
    this.activeEntry = null;
    this.pendingIndex = null;
    this.ejectQueued = false;
    this.posed = false;
    this.pointer = null;
    this.inspectedIndex = -1;
    this.inspectionRotation = new THREE.Quaternion();
    this.tapeOrientation = new THREE.Quaternion();
    this.dragRotation = new THREE.Quaternion();
    this.inverseView = new THREE.Quaternion();
    this.dragEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    this.hintDismissed = false;
    this.flight = null;
    this.tiltX = 0;
    this.tiltY = 0;

    this.cam = this.vaultFrame(1.6);
    this.parallax = { x: 0, y: 0 };
    this.ndc = new THREE.Vector2();
    this.raycaster = new THREE.Raycaster();
    this._pos = new THREE.Vector3();
    this._euler = new THREE.Euler();
    this._normal = new THREE.Vector3();
    this._corner = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.slateFolded = false;
    this.stillTime = 0;
  }

  dur(seconds) {
    return this.reduced ? 0.01 : seconds;
  }

  vaultFrame(aspect) {
    if (aspect < 0.85) {
      return { x: 0.08, y: 0.28, z: 7.0, lx: 0, ly: 0, lz: 0.18 };
    }
    if (aspect < 1.2) {
      return { x: 0.12, y: 0.48, z: 7.7, lx: -0.32, ly: 0.06, lz: 0 };
    }
    return { x: 0.05, y: 0.32, z: 5.05, lx: -0.18, ly: -0.02, lz: 0.1 };
  }

  async start() {
    try {
      await this.init();
      this._onTick = (_time, deltaMs) => {
        const dt = Math.min((deltaMs || 16) / 1000, 0.05);
        const vault = this.mode === 'vault';
        const playing = this.mode === 'screening' && this.display.live;
        const moving = gsap.isTweening(this.cam) || (vault && (
          this.pointer || gsap.isTweening(this.scrollState) || this.scrollState.current !== this.scrollState.target
        ));
        this.stillTime = (vault || playing) && !moving ? this.stillTime + dt : 0;
        // Allow hover, parallax and tally-light easing to settle. The DOM video
        // and its timecode keep running independently of the stationary 3D set.
        if (this.stillTime > 1.25) {
          this.display.update(dt);
          if (playing) this.emit();
          if (this.lastMapVersion === this.display.idleMap.version) return;
        } else {
          this.update(dt);
        }
        this.renderer.render(this.scene, this.camera);
        this.lastMapVersion = this.display.idleMap.version;
      };
      gsap.ticker.add(this._onTick);
    } catch (error) {
      this.fail(error);
    }
  }

  fail(error) {
    const node = document.getElementById('boot-error');
    if (!node) return;
    node.hidden = false;
    node.textContent = `The monitor could not start. ${error?.message || 'WebGL unavailable.'}`;
    console.error(error);
  }

  async init() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setClearColor(0x0b0b0c, 1);
    this.maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0b0c);
    this.scene.fog = new THREE.Fog(0x0b0b0c, 8.8, 18);
    if ('environmentIntensity' in this.scene) this.scene.environmentIntensity = 0.9;

    this.camera = new THREE.PerspectiveCamera(28, window.innerWidth / window.innerHeight, 0.08, 50);

    setupStageLighting(this.scene, this.renderer);
    this.cassettes = new CassetteFactory(this.maxAniso);
    const fonts = Promise.all([
      document.fonts?.load?.('500 72px "JetBrains Mono"').catch(() => {}),
      document.fonts?.load?.('500 64px "Cormorant Garamond"').catch(() => {}),
    ]);
    const [monitor, tapes] = await Promise.all([
      createMonitor(this.maxAniso),
      fonts.then(() => this.cassettes.build(this.archive)),
    ]);
    this.monitor = monitor.rig;
    this.slotAnchor = monitor.slotAnchor;
    this.monitor.add(this.display.build(this.maxAniso, monitor.tally));
    this.scene.add(this.monitor);
    this.tapes = tapes;
    this.pickables = this.cassettes.pickables;
    this.tapes.forEach((tape, index) => {
      Object.assign(tape, { index, locked: false, hover: 0, tiltX: 0, tiltY: 0, retreat: 0, fade: 1 });
      tape.group.scale.setScalar(this.ringScale(index, 0) * tape.restScale);
      this.computeRingPose(index, 0, tape.group.position, tape.group.rotation);
      this.scene.add(tape.group);
    });
    this.fitFrame();
    this.bindInput();
    window.addEventListener('resize', () => this.onResize());
    document.body.dataset.mode = 'vault';
  }

  refreshLabels() {
    this.stillTime = 0;
    this.cassettes?.refreshLabels(this.tapes);
  }

  ringHub(portrait = this.camera && this.camera.aspect < 0.85) {
    const count = Math.max(1, this.archive.length);
    return {
      radius: portrait ? 1.05 : 1.38,
      step: (Math.PI * 2) / count,
      cx: portrait ? 0.04 : 0.78,
      cy: portrait ? -0.99 : -0.18,
      cz: portrait ? 0.9 : 0.18,
    };
  }

  ringHubScreen() {
    const hub = this.ringHub();
    this._corner.set(hub.cx + hub.radius, hub.cy, hub.cz);
    this._corner.project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    return {
      x: (this._corner.x * 0.5 + 0.5) * rect.width + rect.left,
      y: (-this._corner.y * 0.5 + 0.5) * rect.height + rect.top,
    };
  }

  wrapIndex(value) {
    const count = Math.max(1, this.archive.length);
    let index = Math.round(value) % count;
    if (index < 0) index += count;
    return index;
  }

  ringDelta(index, scroll) {
    const count = Math.max(1, this.archive.length);
    let delta = index - scroll;
    delta -= Math.round(delta / count) * count;
    return delta;
  }

  ringScale(index, scroll) {
    const delta = this.ringDelta(index, scroll);
    const focus = Math.exp(-delta * delta * 1.7);
    const portrait = this.camera && this.camera.aspect < 0.85;
    const small = portrait ? 0.4 : 0.46;
    const large = portrait ? 0.86 : 1.28;
    return THREE.MathUtils.lerp(small, large, focus);
  }

  computeRingPose(index, scroll, pos, euler) {
    const portrait = this.camera && this.camera.aspect < 0.85;
    const delta = this.ringDelta(index, scroll);
    const hub = this.ringHub(portrait);
    const shown = delta * hub.step;
    const hide = THREE.MathUtils.clamp((Math.abs(shown) - 1.15) / 0.55, 0, 1);
    const near = Math.exp(-delta * delta * 2.4);
    const split = THREE.MathUtils.clamp(delta, -1, 1) * Math.exp(-delta * delta * 2.2) * (portrait ? 0.28 : 0.5);
    pos.set(
      hub.cx + hub.radius * (1 - Math.cos(shown)),
      hub.cy + hub.radius * Math.sin(shown),
      hub.cz + near * (portrait ? 0.3 : 0.7) + split - hide * (portrait ? 0.7 : 1.1),
    );
    euler.set(0, -0.12 - shown * 0.42, 0);
  }

  presenceFor(index) {
    const angle = Math.abs(this.ringDelta(index, this.scrollState.current)) * this.ringHub().step;
    if (angle < 0.18) return 1;
    if (angle > 1.55) return 0;
    return THREE.MathUtils.clamp(1 - (angle - 0.18) / 1.37, 0.28, 1);
  }

  applyPresence(tape, factor) {
    const f = THREE.MathUtils.clamp(factor, 0, 1.2);
    for (const slot of tape.slots) {
      const opacity = Math.min(1, slot.base * f);
      slot.mat.opacity = opacity;
      const fade = opacity < 0.999;
      if (slot.mat.transparent !== fade) slot.mat.transparent = fade;
      slot.mat.depthWrite = true;
      slot.mat.depthTest = true;
    }
  }

  update(dt) {
    if (!gsap.isTweening(this.scrollState)) {
      const k = 1 - Math.exp(-16 * dt);
      this.scrollState.current += (this.scrollState.target - this.scrollState.current) * k;
      if (Math.abs(this.scrollState.target - this.scrollState.current) < 0.0004) {
        this.scrollState.current = this.scrollState.target;
      }
    }
    const scroll = this.scrollState.current;
    const vault = this.mode === 'vault';
    const damp = this.posed ? 1 - Math.exp(-14 * dt) : 1;
    const focus = this.getFocus();
    if (this.inspectedIndex !== focus) this.inspectedIndex = -1;

    for (const tape of this.tapes) {
      if (tape.locked) continue;
      this.computeRingPose(tape.index, scroll, this._pos, this._euler);

      const goal = this.ringScale(tape.index, scroll) * tape.restScale;
      const scaleWeight = this.posed ? 1 - Math.exp(-12 * dt) : 1;
      tape.group.scale.setScalar(THREE.MathUtils.lerp(tape.group.scale.x, goal, scaleWeight));

      this._pos.z -= tape.retreat * 1.45;
      this._pos.y -= tape.retreat * 0.05;
      const hoverTarget = vault && this.hovered === tape.index && !this.pointer?.dragged ? 1 : 0;
      tape.hover += (hoverTarget - tape.hover) * (1 - Math.exp(-10 * dt));
      this._normal.set(0, 0, 1).applyEuler(this._euler);
      const along = Math.abs(this.ringDelta(tape.index, scroll));
      const focusPull = (1 - Math.min(1, along)) * 0.04;
      this._pos.addScaledVector(this._normal, tape.hover * 0.16 + focusPull);

      const tiltTargetX = hoverTarget ? this.tiltX : 0;
      const tiltTargetY = hoverTarget ? this.tiltY : 0;
      tape.tiltX += (tiltTargetX - tape.tiltX) * (1 - Math.exp(-8 * dt));
      tape.tiltY += (tiltTargetY - tape.tiltY) * (1 - Math.exp(-8 * dt));

      const bulk = Math.max(0, tape.group.scale.x / tape.restScale - 0.55);
      this._pos.z += bulk * 0.34;
      const order = 20 + Math.round(this._pos.z * 8);
      if (tape.group.renderOrder !== order) {
        tape.group.renderOrder = order;
        tape.group.traverse((obj) => {
          if (obj.isMesh) obj.renderOrder = order;
        });
      }
      tape.group.position.lerp(this._pos, damp);
      const inspecting = tape.index === this.inspectedIndex;
      if (!inspecting) {
        this._euler.x += tape.tiltX * tape.hover;
        this._euler.y += tape.tiltY * tape.hover;
      }
      this.tapeOrientation.setFromEuler(this._euler);
      if (inspecting) this.tapeOrientation.premultiply(this.inspectionRotation);
      const direct = this.reduced || (inspecting && this.pointer?.dragged);
      tape.group.quaternion.slerp(this.tapeOrientation, direct ? 1 : damp);

      this._corner.copy(tape.group.position);
      this._corner.y += tape.group.scale.y * 0.31;
      this._corner.project(this.camera);
      const top = (1 - this._corner.y) * this.viewport.height * 0.5;
      const headerFade = THREE.MathUtils.smoothstep(top, 55, this.viewport.compact ? 145 : 136);
      const factor = this.presenceFor(tape.index) * (1 - tape.retreat * 0.88) * headerFade;
      this.applyPresence(tape, factor);
      tape.group.visible = factor > 0.05;
    }
    this.posed = true;

    const amp = vault && !this.reduced ? 1 : 0;
    const pk = 1 - Math.exp(-4 * dt);
    if (!(this.pointer?.inspect && this.pointer.dragged)) {
      this.parallax.x += (this.ndc.x * 0.16 * amp - this.parallax.x) * pk;
      this.parallax.y += (this.ndc.y * 0.08 * amp - this.parallax.y) * pk;
    }
    this.camera.position.set(
      this.cam.x + this.parallax.x,
      this.cam.y + this.parallax.y,
      this.cam.z,
    );
    this.look.set(this.cam.lx, this.cam.ly, this.cam.lz);
    this.camera.lookAt(this.look);
    this.camera.updateMatrixWorld();

    this.updateTapeHint(vault ? this.tapes[focus] : null);
    this.display.update(dt, this.camera, this.canvas);
    this.emit();
  }

  updateTapeHint(tape) {
    if (!this.tapeHint) return;
    const visible = Boolean(tape?.entry.published && !this.hintDismissed && !this.pointer?.dragged && tape.group.visible);
    if (this.tapeHint.inert === visible) {
      this.tapeHint.classList.toggle('is-visible', visible);
      this.tapeHint.inert = !visible;
    }
    if (!visible) return;
    this._corner.copy(tape.group.position);
    this._corner.y -= tape.group.scale.y * 0.32;
    this._corner.project(this.camera);
    const { width, height, compact } = this.viewport;
    const top = Math.min((1 - this._corner.y) * height * 0.5 + 12, height - (compact ? 86 : 56));
    this.tapeHint.style.left = `${Math.round((this._corner.x + 1) * width * 0.5)}px`;
    this.tapeHint.style.top = `${Math.round(top)}px`;
  }

  emit() {
    const focus = this.getFocus();
    this.onFrame?.({
      mode: this.mode,
      focus,
      time: this.mode === 'vault' ? 0 : this.display.playbackTime(),
      duration: this.display.playbackDuration(),
      paused: this.display.playbackPaused(),
      live: this.display.live,
      entry: this.mode === 'vault' ? this.archive[focus] : this.activeEntry,
      soundOn: this.display.soundOn,
    });
  }

  get soundOn() {
    return this.display.soundOn;
  }

  setSound(on) {
    return this.display.setSound(on);
  }

  seek(time) {
    if (this.mode === 'screening') this.display.seek(time);
  }

  togglePlayback() {
    if (this.mode === 'screening') this.display.togglePlayback();
  }

  setLocalMedia(url) {
    this.display.setLocalMedia(url);
  }

  clearLocalMedia() {
    this.display.setLocalMedia(null);
    this.playLocal();
  }

  playLocal() {
    if (this.mode === 'screening') this.display.reload();
  }

  getFocus() {
    if (!this.archive.length) return 0;
    if (this.mode !== 'vault' && this.activeIndex >= 0) return this.activeIndex;
    return this.wrapIndex(this.scrollState.current);
  }

  animateScrollTo(index) {
    if (this.mode !== 'vault' || !this.archive[index]) return;
    const current = this.scrollState.current + this.ringDelta(index, this.scrollState.current);
    gsap.killTweensOf(this.scrollState);
    gsap.to(this.scrollState, {
      current,
      target: current,
      duration: this.dur(0.9),
      ease: 'expo.out',
      overwrite: 'auto',
    });
  }

  nudge(dir) {
    if (this.mode !== 'vault' || this.pointer?.dragged) return;
    gsap.killTweensOf(this.scrollState);
    this.scrollState.target = Math.round(this.scrollState.target) + dir;
  }

  bindInput() {
    window.addEventListener('pointerdown', (event) => this.onPointerDown(event));
    window.addEventListener('pointermove', (event) => this.onPointerMove(event));
    window.addEventListener('pointerup', (event) => this.onPointerUp(event));
    window.addEventListener('pointercancel', (event) => this.finishPointer(event));
    window.addEventListener('blur', () => this.finishPointer());
    this.canvas.addEventListener('lostpointercapture', (event) => this.finishPointer(event));
    window.addEventListener('wheel', (event) => this.onWheel(event), { passive: false });
    this.canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      this.fail(new Error('The graphics context was lost. Reload the page.'));
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      this.stillTime = 0;
      const node = document.getElementById('boot-error');
      if (node) {
        node.hidden = true;
        node.textContent = '';
      }
    });
  }

  uiTarget(event) {
    return event.target.closest?.('button, a, input, #meta-script, #index-panel, #leaderboard-panel, #local-cluster');
  }

  onPointerDown(event) {
    if (this.mode !== 'vault' || this.pointer || event.isPrimary === false || event.button !== 0) return;
    if (this.uiTarget(event)) return;
    const { clientX, clientY, pointerId } = event;
    this.pickAt(clientX, clientY);
    this.pointer = {
      id: pointerId,
      x: clientX,
      y: clientY,
      tape: this.hovered,
      inspect: this.canInspect(this.hovered),
      angle: this.pointerAngle(clientX, clientY),
      dragged: false,
    };
  }

  onPointerMove(event) {
    if (this.mode === 'vault') this.stillTime = 0;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    const pointer = this.pointer;
    if (pointer && pointer.id !== event.pointerId) return;
    if (this.mode !== 'vault') {
      this.hovered = -1;
      document.body.style.cursor = '';
      return;
    }
    if (pointer) {
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      if (pointer.dragged || dx * dx + dy * dy > 36) this.dragTapeRack(event, pointer, dx, dy, rect);
      return;
    }
    this.pickAt(event.clientX, event.clientY);
    if (this.hovered >= 0) {
      const center = this.tapes[this.hovered].group.position.clone();
      center.project(this.camera);
      this.tiltY = THREE.MathUtils.clamp((this.ndc.x - center.x) * 0.35, -0.12, 0.12);
      this.tiltX = THREE.MathUtils.clamp((center.y - this.ndc.y) * 0.25, -0.1, 0.1);
    }
    this.updateTapeCursor();
  }

  dragTapeRack(event, pointer, dx, dy, rect) {
    if (!pointer.dragged) {
      pointer.dragged = true;
      this.canvas.setPointerCapture(pointer.id);
      window.clearTimeout(this.wheelSnap);
      gsap.killTweensOf(this.scrollState);
      pointer.inspect = pointer.inspect && this.canInspect(pointer.tape);
      if (pointer.inspect) {
        this.scrollState.target = this.scrollState.current;
        if (this.inspectedIndex !== pointer.tape) {
          this.inspectedIndex = pointer.tape;
          this.inspectionRotation.identity();
        }
        if (this.tapes[pointer.tape].entry.published) this.hintDismissed = true;
      }
    }
    if (pointer.inspect) {
      const sensitivity = Math.PI * 2 / THREE.MathUtils.clamp(rect.width * 0.4, 240, 420);
      this.dragEuler.set(dy * sensitivity, dx * sensitivity, 0);
      this.inverseView.copy(this.camera.quaternion).invert();
      this.dragRotation.setFromEuler(this.dragEuler).premultiply(this.camera.quaternion).multiply(this.inverseView);
      this.inspectionRotation.premultiply(this.dragRotation).normalize();
    } else {
      const angle = this.pointerAngle(event.clientX, event.clientY);
      const spin = shortest(angle - pointer.angle) / this.ringHub().step;
      pointer.angle = angle;
      this.scrollState.target += spin;
      this.scrollState.current += spin;
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    this.hovered = -1;
    document.body.style.cursor = 'grabbing';
  }

  finishPointer(event) {
    const pointer = this.pointer;
    if (!pointer || (event && pointer.id !== event.pointerId)) return null;
    this.pointer = null;
    if (this.canvas.hasPointerCapture(pointer.id)) this.canvas.releasePointerCapture(pointer.id);
    if (pointer.dragged) this.armWheelSnap();
    document.body.style.cursor = '';
    return pointer;
  }

  onPointerUp(event) {
    const pointer = this.finishPointer(event);
    if (!pointer || pointer.dragged || this.mode !== 'vault') return;
    if (this.uiTarget(event)) return;
    this.pickAt(event.clientX, event.clientY);
    this.updateTapeCursor();
    if (this.hovered >= 0 && this.hovered === pointer.tape) this.insert(this.hovered);
  }

  canInspect(index) {
    return index >= 0 && index === this.getFocus();
  }

  updateTapeCursor() {
    const onTape = this.hovered >= 0;
    document.body.style.cursor = this.canInspect(this.hovered) ? 'grab' : onTape ? 'pointer' : '';
  }

  pickAt(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, false);
    const hit = hits.find((item) => this.tapes[item.object.userData.tapeIndex]?.group.visible);
    this.hovered = hit ? hit.object.userData.tapeIndex : -1;
  }

  onWheel(event) {
    if (this.mode !== 'vault') return;
    if (event.target.closest?.('#meta-script, #index-panel, #leaderboard-panel')) return;
    event.preventDefault();
    if (this.pointer?.dragged) return;
    let steps = event.deltaY;
    if (event.deltaMode === 0) steps /= 100;
    else if (event.deltaMode === 2) steps = Math.sign(event.deltaY) || 0;
    if (Math.abs(steps) < 0.08) return;
    const step = THREE.MathUtils.clamp(steps, -1.15, 1.15);
    gsap.killTweensOf(this.scrollState);
    this.scrollState.target += step;
    this.armWheelSnap();
  }

  pointerAngle(clientX, clientY) {
    const hub = this.ringHubScreen();
    return Math.atan2(clientY - hub.y, clientX - hub.x);
  }

  armWheelSnap() {
    window.clearTimeout(this.wheelSnap);
    this.wheelSnap = window.setTimeout(() => {
      if (this.mode !== 'vault') return;
      const landed = Math.round(this.scrollState.target);
      gsap.killTweensOf(this.scrollState);
      gsap.to(this.scrollState, {
        target: landed,
        duration: this.dur(0.28),
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }, 80);
  }

  slotPose() {
    this.slotAnchor.updateWorldMatrix(true, false);
    const position = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    this.slotAnchor.getWorldPosition(position);
    this.slotAnchor.getWorldQuaternion(quaternion);
    const outward = new THREE.Vector3(0, 0, 1).applyQuaternion(quaternion).normalize();
    return { position, quaternion, outward };
  }

  insert(index) {
    if (this.mode !== 'vault') return;
    const tape = this.tapes[index];
    if (!tape) return;
    if (!tape.entry.published) {
      this.animateScrollTo(index);
      return;
    }
    this.finishPointer();
    this.inspectedIndex = -1;
    this.mode = 'inserting';
    this.slateFolded = this.viewport.compact;
    this.hintDismissed = true;
    document.body.dataset.mode = 'inserting';
    this.activeIndex = index;
    this.activeEntry = this.archive[index];
    this.pendingChampion = winningVersion(this.activeEntry);
    this.hovered = -1;
    this.display.setStandby(false);
    tape.locked = true;
    tape.fade = 1;
    this.applyPresence(tape, 1);
    gsap.killTweensOf(tape);
    gsap.killTweensOf(this.cam);

    const pose = this.slotPose();
    const approach = pose.position.clone().addScaledVector(pose.outward, 1.05);
    approach.y += 0.14;
    const deep = pose.position.clone().addScaledVector(pose.outward, -0.28);
    const qStart = tape.group.quaternion.clone();
    const qEnd = pose.quaternion.clone();
    const spin = { t: 0 };
    const fly = this.dur(0.62);
    const slide = this.dur(0.34);

    this.flight = gsap.timeline({ onComplete: () => this.onInsertDone() });
    gsap.killTweensOf(tape.group.scale);
    this.flight.to(tape.group.scale, {
      x: tape.restScale,
      y: tape.restScale,
      z: tape.restScale,
      duration: fly,
      ease: 'expo.out',
    }, 0);
    this.flight.to(tape.group.position, {
      x: approach.x,
      y: approach.y,
      z: approach.z,
      duration: fly,
      ease: 'expo.out',
    }, 0);
    this.flight.to(spin, {
      t: 1,
      duration: fly,
      ease: 'power3.out',
      onUpdate: () => tape.group.quaternion.slerpQuaternions(qStart, qEnd, spin.t),
    }, 0);
    this.flight.to(tape.group.position, {
      x: deep.x,
      y: deep.y,
      z: deep.z,
      duration: slide,
      ease: 'power3.out',
    }, fly * 0.78);
    this.flight.to(tape, {
      fade: 0,
      duration: slide,
      ease: 'power3.out',
      onUpdate: () => this.applyPresence(tape, tape.fade),
    }, fly * 0.78);

    this.tapes.forEach((other) => {
      if (other === tape) return;
      gsap.killTweensOf(other);
      gsap.to(other, {
        retreat: 1,
        duration: this.dur(0.8),
        ease: 'power3.out',
        delay: Math.min(0.2, Math.abs(other.index - index) * 0.012),
      });
    });

    const shot = this.slateFolded ? this.frames.watch : this.frames.screen;
    gsap.to(this.cam, { ...shot, duration: this.dur(1.05), ease: 'power3.out', overwrite: 'auto' });
  }

  onInsertDone() {
    const tape = this.tapes[this.activeIndex];
    if (tape) tape.group.visible = false;
    if (this.ejectQueued) {
      this.ejectQueued = false;
      this.mode = 'screening';
      this.beginEject();
      return;
    }
    this.beginScreening();
  }

  beginScreening() {
    const token = this.screenToken = (this.screenToken ?? 0) + 1;
    this.mode = 'screening';
    document.body.dataset.mode = 'screening';
    this.setSlateFolded(this.viewport.compact);
    const reveal = () => {
      if (token !== this.screenToken || this.mode !== 'screening') return;
      this.activeEntry = this.onScreening?.(this.activeEntry) ?? this.activeEntry;
      this.display.start(this.activeEntry);
    };
    if (cachedChampion(this.activeEntry)) {
      reveal();
      return;
    }
    Promise.resolve(this.pendingChampion).then(reveal);
  }

  setScreeningVersion(entry) {
    if (this.mode !== 'screening' || this.activeEntry.id !== entry.id) return;
    this.activeEntry = entry;
    this.display.showVersion(entry);
  }

  eject() {
    if (this.mode === 'vault') {
      this.stillTime = 0;
      this.finishPointer();
      this.inspectedIndex = -1;
      return;
    }
    if (this.mode === 'ejecting') return;
    if (this.mode === 'inserting') {
      this.ejectQueued = true;
      return;
    }
    this.beginEject();
  }

  switchReel(index) {
    if (this.mode !== 'screening' || !this.archive[index]?.published) return;
    if (index === this.activeIndex) return;
    this.pendingIndex = index;
    this.beginEject();
  }

  beginEject() {
    const tape = this.tapes[this.activeIndex];
    if (!tape || this.mode === 'ejecting') return;
    this.screenToken = (this.screenToken ?? 0) + 1;
    this.mode = 'ejecting';
    document.body.dataset.mode = 'ejecting';
    this.slateFolded = false;
    this.display.stop();
    this.onEjected?.();
    gsap.killTweensOf(this.cam);

    const pose = this.slotPose();
    const approach = pose.position.clone().addScaledVector(pose.outward, 1.05);
    approach.y += 0.14;
    const deep = pose.position.clone().addScaledVector(pose.outward, -0.28);
    const formPos = new THREE.Vector3();
    const formEuler = new THREE.Euler();
    this.computeRingPose(tape.index, this.scrollState.current, formPos, formEuler);
    const qRack = new THREE.Quaternion().setFromEuler(formEuler);
    const qDeep = pose.quaternion.clone();
    const spin = { t: 0 };
    const land = this.presenceFor(tape.index);
    const landScale = this.ringScale(tape.index, this.scrollState.current) * tape.restScale;

    tape.group.visible = true;
    tape.group.position.copy(deep);
    tape.group.quaternion.copy(qDeep);
    tape.locked = true;
    tape.fade = 0;
    this.applyPresence(tape, 0);

    this.flight = gsap.timeline({
      onComplete: () => {
        tape.locked = false;
        tape.fade = land;
        tape.group.position.copy(formPos);
        tape.group.quaternion.copy(qRack);
        this.applyPresence(tape, land);
        this.finishEject();
      },
    });
    this.flight.to(tape.group.position, {
      x: approach.x,
      y: approach.y,
      z: approach.z,
      duration: this.dur(0.28),
      ease: 'power3.out',
    }, 0);
    this.flight.to(tape, {
      fade: 1,
      duration: this.dur(0.22),
      ease: 'power3.out',
      onUpdate: () => this.applyPresence(tape, tape.fade),
    }, 0);
    this.flight.to(tape.group.position, {
      x: formPos.x,
      y: formPos.y,
      z: formPos.z,
      duration: this.dur(0.72),
      ease: 'expo.out',
    }, 0.2);
    this.flight.to(spin, {
      t: 1,
      duration: this.dur(0.72),
      ease: 'power3.out',
      onUpdate: () => tape.group.quaternion.slerpQuaternions(qDeep, qRack, spin.t),
    }, 0.2);
    gsap.killTweensOf(tape.group.scale);
    this.flight.to(tape.group.scale, {
      x: landScale,
      y: landScale,
      z: landScale,
      duration: this.dur(0.72),
      ease: 'expo.out',
    }, 0.2);
    this.flight.to(tape, {
      fade: land,
      duration: this.dur(0.35),
      ease: 'power3.out',
      onUpdate: () => this.applyPresence(tape, tape.fade),
    }, 0.55);

    this.tapes.forEach((other) => {
      if (other === tape) return;
      gsap.to(other, { retreat: 0, duration: this.dur(0.8), ease: 'power3.out', overwrite: 'auto' });
    });
    gsap.to(this.cam, {
      ...this.frames.vault,
      duration: this.dur(0.9),
      ease: 'power3.out',
      overwrite: 'auto',
    });
  }

  finishEject() {
    const next = this.pendingIndex;
    this.pendingIndex = null;
    this.activeIndex = -1;
    this.activeEntry = null;
    this.mode = 'vault';
    document.body.dataset.mode = 'vault';
    this.display.setStandby(true);
    if (next != null) {
      this.scrollState.current = next;
      this.scrollState.target = next;
      this.insert(next);
    }
  }

  setSlateFolded(folded) {
    if (this.slateFolded === folded) return;
    this.stillTime = 0;
    this.slateFolded = folded;
    if (this.mode !== 'screening' && this.mode !== 'inserting') return;
    const shot = folded ? this.frames.watch : this.frames.screen;
    if (!shot) return;
    gsap.killTweensOf(this.cam);
    gsap.to(this.cam, {
      ...shot,
      duration: this.dur(0.9),
      ease: 'power3.out',
      overwrite: 'auto',
    });
  }

  screeningFrame(folded) {
    const { width, height, compact } = this.viewport;
    const sidebar = !folded && !compact ? this.slate.offsetWidth : 0;
    const sheet = !folded && compact ? this.slate.offsetHeight : 0;
    const availableWidth = width - sidebar;
    const top = compact ? THREE.MathUtils.clamp(height * 0.11, 62, 94) : 70;
    const bottom = compact
      ? folded ? Math.min(height * 0.67, height - 92) : height - sheet - 66
      : height - 92;
    const margin = compact ? 28 : Math.min(116, availableWidth * 0.13);
    const pictureWidth = Math.max(48, availableWidth - margin * 2);
    const pictureHeight = Math.max(48, bottom - top);
    const centerX = availableWidth / 2;
    const centerY = top + pictureHeight / 2;

    // Fit the projected CRT inside the visible area, then aim its center at that area.
    const tangent = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const screen = this.display.screenSize;
    const distance = (height / (2 * tangent)) * Math.max(screen.width / pictureWidth, screen.height / pictureHeight);
    const unitsPerPixel = (2 * tangent * distance) / height;
    const rotation = this.display.rig.getWorldQuaternion(new THREE.Quaternion());
    const center = this.display.rig.getWorldPosition(new THREE.Vector3());
    const offset = new THREE.Vector3(width / 2 - centerX, centerY - height / 2, 0)
      .multiplyScalar(unitsPerPixel).applyQuaternion(rotation);
    const aim = center.add(offset);
    const eye = new THREE.Vector3(0, 0, distance).applyQuaternion(rotation).add(aim);
    return { x: eye.x, y: eye.y, z: eye.z, lx: aim.x, ly: aim.y, lz: aim.z };
  }

  fitFrame() {
    const width = window.innerWidth;
    const height = Math.max(window.innerHeight, 1);
    const aspect = width / height;
    this.viewport = { width, height, compact: width <= 860 };
    this.camera.fov = aspect < 0.85 ? 36 : aspect < 1.2 ? 32 : 28;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.monitor.position.fromArray(modelConfig.monitor.position);
    if (aspect < 0.85) {
      this.monitor.position.x += 1.05;
      this.monitor.position.y += 0.91;
    }
    this.frames = {
      vault: this.vaultFrame(aspect),
      screen: this.screeningFrame(false),
      watch: this.screeningFrame(true),
    };
    gsap.killTweensOf(this.cam);
    const showingPicture = this.mode === 'inserting' || this.mode === 'screening';
    Object.assign(this.cam, showingPicture ? this.frames[this.slateFolded ? 'watch' : 'screen'] : this.frames.vault);
  }

  onResize() {
    this.stillTime = 0;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(window.innerWidth, Math.max(window.innerHeight, 1));
    this.fitFrame();
  }
}
