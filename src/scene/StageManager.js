import * as THREE from 'three';
import gsap from 'gsap';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { modelConfig, normalizeModel } from '../config/modelConfig.js';
import { formatTimecode } from '../data/archiveData.js';
import { i18n, titleOf } from '../i18n.js';

const FOCUS = new THREE.Vector3(0.42, -0.1, 0.36);
const FORMATIONS = new Set(['skewed', 'wave', 'shelf', 'arc']);

function shortest(delta) {
  let d = delta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function lerpEuler(out, from, to, t) {
  out.set(
    from.x + shortest(to.x - from.x) * t,
    from.y + shortest(to.y - from.y) * t,
    from.z + shortest(to.z - from.z) * t,
  );
  return out;
}

function solveLinear(matrix, vector) {
  const n = vector.length;
  const m = matrix.map((row, index) => row.concat(vector[index]));
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < n; row += 1) {
      if (Math.abs(m[row][col]) > Math.abs(m[pivot][col])) pivot = row;
    }
    if (Math.abs(m[pivot][col]) < 1e-8) return null;
    const hold = m[col];
    m[col] = m[pivot];
    m[pivot] = hold;
    const div = m[col][col];
    for (let k = col; k <= n; k += 1) m[col][k] /= div;
    for (let row = 0; row < n; row += 1) {
      if (row === col) continue;
      const factor = m[row][col];
      for (let k = col; k <= n; k += 1) m[row][k] -= factor * m[col][k];
    }
  }
  return m.map((row) => row[n]);
}

function homography(src, dst) {
  const rows = [];
  const target = [];
  for (let i = 0; i < 4; i += 1) {
    const s = src[i];
    const d = dst[i];
    rows.push([s.x, s.y, 1, 0, 0, 0, -s.x * d.x, -s.y * d.x]);
    target.push(d.x);
    rows.push([0, 0, 0, s.x, s.y, 1, -s.x * d.y, -s.y * d.y]);
    target.push(d.y);
  }
  return solveLinear(rows, target);
}

function matrix3d(width, height, dest) {
  const src = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ];
  const h = homography(src, dest);
  if (!h || h.some((n) => !Number.isFinite(n))) return null;
  const [h00, h01, h02, h10, h11, h12, h20, h21] = h;
  const values = [h00, h10, 0, h20, h01, h11, 0, h21, 0, 0, 1, 0, h02, h12, 0, 1];
  if (values.some((n) => !Number.isFinite(n))) return null;
  return `matrix3d(${values.join(',')})`;
}

export class StageManager {
  constructor({
    canvas,
    archive,
    reduced = false,
    onScreening,
    onEjected,
    onFrame,
    onSoundChange,
  } = {}) {
    this.canvas = canvas;
    this.archive = archive;
    this.reduced = reduced;
    this.onScreening = onScreening;
    this.onEjected = onEjected;
    this.onFrame = onFrame;
    this.onSoundChange = onSoundChange;

    this.mode = 'vault';
    this.formation = 'skewed';
    this.blend = { t: 1 };
    this.scrollState = { current: 0, target: 0 };
    this.maxScroll = Math.max(0, archive.length - 1);
    this.tapes = [];
    this.pickables = [];
    this.hovered = -1;
    this.activeIndex = -1;
    this.activeEntry = null;
    this.pendingIndex = null;
    this.ejectQueued = false;
    this.posed = false;
    this.dragging = false;
    this.pressing = false;
    this.soundOn = false;
    this.localUrl = null;
    this.mediaMode = 'idle';
    this.mediaToken = 0;
    this.cancelLoad = null;
    this.live = false;
    this.virtualTime = 0;
    this.plateOn = false;
    this.flight = null;
    this.powerTl = null;
    this.lastTc = '';
    this.lastFocus = -1;
    this.idleScan = 0;
    this.tiltX = 0;
    this.tiltY = 0;

    this.cam = { x: 0.18, y: 0.34, z: 6.45, lx: -0.42, ly: 0.02, lz: 0 };
    this.frames = this.frameFor(1.6);
    Object.assign(this.cam, this.frames.vault);
    this.parallax = { x: 0, y: 0 };
    this.ndc = new THREE.Vector2();
    this.raycaster = new THREE.Raycaster();
    this._pos = new THREE.Vector3();
    this._euler = new THREE.Euler();
    this._eulerB = new THREE.Euler();
    this._normal = new THREE.Vector3();
    this._clip = new THREE.Vector4();
    this._corner = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.scanProxy = { p: -0.3 };
    this.slateFolded = false;
  }

  dur(seconds) {
    return this.reduced ? 0.01 : seconds;
  }

  frameFor(aspect) {
    if (aspect < 0.85) {
      return {
        vault: { x: -0.02, y: 0.24, z: 6.85, lx: -0.22, ly: 0.0, lz: 0.16 },
        screen: { x: 0.05, y: 0.12, z: 6.2, lx: -0.2, ly: -0.02, lz: 0.04 },
        watch: { x: -0.15, y: 0.08, z: 5.4, lx: -0.55, ly: 0.0, lz: 0.1 },
      };
    }
    if (aspect < 1.2) {
      return {
        vault: { x: 0.12, y: 0.48, z: 7.7, lx: -0.32, ly: 0.06, lz: 0 },
        screen: { x: -0.28, y: 0.26, z: 5.2, lx: -1.1, ly: 0.14, lz: 0 },
        watch: { x: -1.05, y: 0.16, z: 4.2, lx: -1.2, ly: 0.06, lz: 0.1 },
      };
    }
    return {
      vault: { x: 0.05, y: 0.32, z: 5.05, lx: -0.18, ly: -0.02, lz: 0.1 },
        screen: { x: -0.42, y: 0.18, z: 3.35, lx: -1.05, ly: 0.06, lz: 0.08 },
        watch: { x: -1.18, y: 0.08, z: 2.85, lx: -1.22, ly: 0.04, lz: 0.14 },
    };
  }

  async start() {
    try {
      await this.init();
      this._onTick = (_time, deltaMs) => {
        const dt = Math.min((deltaMs || 16) / 1000, 0.05);
        this.update(dt);
        this.renderer.render(this.scene, this.camera);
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
    this.frames = this.frameFor(window.innerWidth / Math.max(window.innerHeight, 1));
    Object.assign(this.cam, this.frames.vault);

    try {
      RectAreaLightUniformsLib.init();
    } catch (error) {
      console.warn('Rect area lights unavailable.', error);
    }

    this.buildEnvironment();
    this.buildLights();
    await document.fonts?.load?.('500 72px "JetBrains Mono"').catch(() => {});
    await document.fonts?.load?.('500 64px "Cormorant Garamond"').catch(() => {});
    await this.buildMonitor();
    await this.buildTapes();
    this.fitFrame();
    this.bindInput();
    window.addEventListener('resize', () => this.onResize());
    document.body.dataset.mode = 'vault';
  }

  buildEnvironment() {
    const env = new THREE.Scene();
    env.background = new THREE.Color(0x09090a);
    const add = (w, h, x, y, z, color) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }),
      );
      mesh.position.set(x, y, z);
      mesh.lookAt(0, 0.4, 0);
      env.add(mesh);
    };
    add(0.45, 6.2, -2.4, 1.4, 4.6, 0xf4f1ea);
    add(0.28, 4.8, 3.8, 1.7, 3.4, 0xd7d3cb);
    add(7.2, 0.22, 0.2, 4.6, 0.4, 0xe7e2d8);
    add(0.2, 3.4, -5.2, 0.6, -1.2, 0x9aa3ab);
    add(2.4, 1.2, 1.2, -1.8, 4.2, 0x1a1a1c);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(env, 0.018).texture;
    pmrem.dispose();
    env.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.geometry.dispose();
      obj.material.dispose();
    });
  }

  buildLights() {
    this.scene.add(new THREE.AmbientLight(0x2a261f, 0.16));
    this.scene.add(new THREE.HemisphereLight(0xc8c2b6, 0x050505, 0.24));

    const key = new THREE.DirectionalLight(0xfff4e8, 1.7);
    key.position.set(-2.6, 4.8, 6.2);
    this.scene.add(key);

    const front = new THREE.DirectionalLight(0xf3eee6, 0.45);
    front.position.set(0.4, 0.5, 7);
    this.scene.add(front);

    const rim = new THREE.DirectionalLight(0xfff8f0, 3.4);
    rim.position.set(-6.4, 4.2, -2.4);
    this.scene.add(rim);

    const kick = new THREE.DirectionalLight(0xd7dee6, 1.35);
    kick.position.set(5.2, 1.6, 3.2);
    this.scene.add(kick);

    const barL = new THREE.RectAreaLight(0xf4f0e8, 20, 0.28, 4.6);
    barL.position.set(-3.6, 2.5, 2.8);
    barL.lookAt(-1.05, 0.25, 0);
    this.scene.add(barL);

    const barR = new THREE.RectAreaLight(0xe4e8ee, 14, 0.18, 3.2);
    barR.position.set(3.4, 1.15, 2.2);
    barR.lookAt(0.7, -0.05, 0.2);
    this.scene.add(barR);

    const top = new THREE.RectAreaLight(0xf7f4ee, 7, 2.8, 0.14);
    top.position.set(-0.3, 3.8, 1.2);
    top.lookAt(-0.3, 0, 0);
    this.scene.add(top);
  }

  async loadTemplate(path, targetSize) {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(path);
    return normalizeModel(gltf.scene, targetSize);
  }

  async buildMonitor() {
    const rig = new THREE.Group();
    rig.name = 'pvm';
    const cfg = modelConfig.monitor;
    let usedGLB = false;
    if (modelConfig.useGLB) {
      try {
        const loaded = await this.loadTemplate(cfg.path, cfg.targetSize);
        const spin = cfg.modelRotation || [0, 0, 0];
        loaded.rotation.set(spin[0], spin[1], spin[2]);
        rig.add(loaded);
        usedGLB = true;
      } catch (error) {
        console.warn('PVM GLB unavailable, using procedural chassis.', error);
      }
    }
    if (!usedGLB) this.buildProceduralChassis(rig);

    this.screenRig = this.buildScreen();
    rig.add(this.screenRig);

    this.slotAnchor = new THREE.Object3D();
    this.slotAnchor.name = 'slot';
    this.slotAnchor.position.set(
      modelConfig.slot.position[0],
      modelConfig.slot.position[1],
      modelConfig.slot.position[2],
    );
    this.slotAnchor.rotation.set(
      modelConfig.slot.rotation[0],
      modelConfig.slot.rotation[1],
      modelConfig.slot.rotation[2],
    );
    rig.add(this.slotAnchor);

    if (modelConfig.guides) {
      const screenBox = new THREE.Mesh(
        new THREE.BoxGeometry(modelConfig.screen.width, modelConfig.screen.height, 0.02),
        new THREE.MeshBasicMaterial({ color: 0xeae8e3, wireframe: true, transparent: true, opacity: 0.4 }),
      );
      this.screenRig.add(screenBox);
      const slotBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.5, 0.8),
        new THREE.MeshBasicMaterial({ color: 0xeae8e3, wireframe: true, transparent: true, opacity: 0.45 }),
      );
      this.slotAnchor.add(slotBox);
    }

    rig.position.set(cfg.position[0], cfg.position[1], cfg.position[2]);
    rig.rotation.set(cfg.rotation[0], cfg.rotation[1], cfg.rotation[2]);
    this.scene.add(rig);
    this.monitor = rig;
  }

  metalMaterial(color, roughness, metalness) {
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness,
      metalness,
      clearcoat: 0.22,
      clearcoatRoughness: 0.42,
      envMapIntensity: 0.75,
      transmission: 0,
    });
  }

  buildProceduralChassis(rig) {
    const { width: W, height: H, depth: D } = modelConfig.monitor.chassis;
    const sw = modelConfig.screen.width;
    const sh = modelConfig.screen.height;
    const sy = modelConfig.screen.position[1];
    const bodyMat = this.metalMaterial(0x141312, 0.58, 0.72);
    const bezelMat = this.metalMaterial(0x2a2724, 0.42, 0.64);
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x080808, roughness: 0.92, metalness: 0.04 });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.96, metalness: 0 });

    const body = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 4, 0.028), bodyMat);
    rig.add(body);

    const recess = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.04, sh + 0.04, 0.08), darkMat);
    recess.position.set(0, sy, D / 2 - 0.02);
    rig.add(recess);

    const lip = 0.052;
    const frame = new THREE.Mesh(this.bezelFrame(W, H, sw, sh, sy, lip), bezelMat);
    frame.position.z = D / 2 - 0.002;
    rig.add(frame);
    const z = frame.position.z + lip;
    const sideX = sw / 2 + 0.055;
    const sideH = sh;
    const chinH = 0.05;
    const deckTop = sy - sh / 2 - chinH + 0.01;
    const deckBottom = -H / 2 + 0.06;
    const deckH = Math.max(0.12, deckTop - deckBottom);
    const deck = new THREE.Mesh(
      new RoundedBoxGeometry(W - 0.1, deckH, 0.16, 2, 0.012),
      this.metalMaterial(0x161514, 0.62, 0.55),
    );
    deck.position.set(0, (deckTop + deckBottom) / 2, D / 2 + 0.05);
    rig.add(deck);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.42, deckH * 0.55, 0.02), darkMat);
    grille.position.set(-0.42, deck.position.y, D / 2 + 0.125);
    rig.add(grille);

    const buttonGeo = new THREE.BoxGeometry(0.045, 0.028, 0.02);
    const buttonMat = new THREE.MeshStandardMaterial({ color: 0x1a1918, roughness: 0.55, metalness: 0.35 });
    for (let i = 0; i < 5; i += 1) {
      const button = new THREE.Mesh(buttonGeo, buttonMat);
      button.position.set(0.18 + i * 0.07, deck.position.y + 0.02, D / 2 + 0.13);
      rig.add(button);
    }
    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.03, 24),
      this.metalMaterial(0x3a3834, 0.4, 0.7),
    );
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0.62, deck.position.y, D / 2 + 0.14);
    rig.add(dial);

    const brand = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.07),
      new THREE.MeshStandardMaterial({
        map: this.brandTexture(),
        roughness: 0.72,
        metalness: 0.18,
      }),
    );
    brand.position.set(-0.58, deck.position.y - deckH * 0.18, D / 2 + 0.132);
    rig.add(brand);

    const screwGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.012, 10);
    const screwMat = this.metalMaterial(0x6a655c, 0.34, 0.75);
    const screws = [
      [-sideX, sy + sideH / 2 - 0.04, z + 0.02],
      [sideX, sy + sideH / 2 - 0.04, z + 0.02],
      [-sideX, sy - sideH / 2 + 0.04, z + 0.02],
      [sideX, sy - sideH / 2 + 0.04, z + 0.02],
    ];
    for (const [x, y, sz] of screws) {
      const screw = new THREE.Mesh(screwGeo, screwMat);
      screw.rotation.x = Math.PI / 2;
      screw.position.set(x, y, sz);
      rig.add(screw);
    }

    const ventGeo = new THREE.BoxGeometry(0.012, 0.09, 0.28);
    for (let i = 0; i < 7; i += 1) {
      const vent = new THREE.Mesh(ventGeo, darkMat);
      vent.position.set(-W / 2 - 0.004, 0.28 - i * 0.1, 0.02);
      rig.add(vent);
    }

    const grip = new THREE.Mesh(
      new RoundedBoxGeometry(0.72, 0.042, 0.07, 3, 0.018),
      this.metalMaterial(0x3e3b37, 0.36, 0.7),
    );
    grip.position.set(0, H / 2 + 0.075, -0.02);
    const postGeo = new THREE.BoxGeometry(0.04, 0.08, 0.04);
    const postL = new THREE.Mesh(postGeo, bodyMat);
    const postR = new THREE.Mesh(postGeo, bodyMat);
    postL.position.set(-0.28, H / 2 + 0.03, -0.02);
    postR.position.set(0.28, H / 2 + 0.03, -0.02);
    rig.add(grip, postL, postR);

    const footGeo = new RoundedBoxGeometry(0.24, 0.04, 0.42, 2, 0.01);
    const footL = new THREE.Mesh(footGeo, rubber);
    const footR = new THREE.Mesh(footGeo, rubber);
    footL.position.set(-0.48, -H / 2 - 0.012, 0.06);
    footR.position.set(0.48, -H / 2 - 0.012, 0.06);
    rig.add(footL, footR);

    const housing = new THREE.Mesh(
      new RoundedBoxGeometry(0.08, 0.56, 0.86, 2, 0.012),
      this.metalMaterial(0x1c1b19, 0.5, 0.6),
    );
    housing.position.set(modelConfig.slot.position[0] - 0.02, modelConfig.slot.position[1], modelConfig.slot.position[2]);
    const hole = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.46, 0.72), darkMat);
    hole.position.copy(housing.position);
    hole.position.x += 0.012;
    rig.add(housing, hole);

    this.tallyMat = new THREE.MeshStandardMaterial({
      color: 0x1a0705,
      emissive: 0xd9381e,
      emissiveIntensity: 0,
      roughness: 0.35,
      metalness: 0.1,
    });
    const tally = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 16), this.tallyMat);
    tally.rotation.x = Math.PI / 2;
    tally.position.set(0, sy + sh / 2 + 0.055, z + 0.03);
    rig.add(tally);
    this.tallyLight = new THREE.PointLight(0xd9381e, 0, 0.32, 2);
    this.tallyLight.position.copy(tally.position);
    rig.add(this.tallyLight);
  }

  bezelFrame(outerW, outerH, innerW, innerH, innerY, depth) {
    const shape = new THREE.Shape();
    const hw = outerW / 2;
    const hh = outerH / 2;
    shape.moveTo(-hw, -hh);
    shape.lineTo(hw, -hh);
    shape.lineTo(hw, hh);
    shape.lineTo(-hw, hh);
    shape.lineTo(-hw, -hh);
    const hole = new THREE.Path();
    const iw = innerW / 2;
    const ih = innerH / 2;
    hole.moveTo(-iw, innerY - ih);
    hole.lineTo(-iw, innerY + ih);
    hole.lineTo(iw, innerY + ih);
    hole.lineTo(iw, innerY - ih);
    hole.lineTo(-iw, innerY - ih);
    shape.holes.push(hole);
    return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
  }

  brandTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#121110';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = 'rgba(234,232,227,0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#EAE8E3';
    ctx.font = '500 54px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PVM-20', 256, 66);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = this.maxAniso;
    return texture;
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
    this.screenMat = new THREE.MeshBasicMaterial({
      map: this.idleMap,
      toneMapped: false,
      color: 0xffffff,
    });
    this.screenMesh = new THREE.Mesh(geo, this.screenMat);
    this.screenMesh.name = 'ScreenOverlay';
    this.screenMesh.renderOrder = 2;
    rig.add(this.screenMesh);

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
    rig.add(glass);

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
    rig.add(flash);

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
      if (this.recEl) this.recEl.textContent = i18n.t('rec');
    });

    this.plate = plate;
    this.videoEl = video;
    this.plateFlash = flash;
    this.plateScan = scan;
    this.burn = burnTop.parentElement;
    this.burnTop = burnTop;
    this.burnBottom = burnBottom;
    this.burnTc = tc;
    gsap.set(plate, { autoAlpha: 0 });
  }

  smokeMaterial(color, opacity) {
    return new THREE.MeshPhysicalMaterial({
      color,
      transparent: true,
      opacity,
      roughness: 0.2,
      metalness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.6,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      transmission: 0,
    });
  }

  async buildTapes() {
    this.geos = {
      shell: new RoundedBoxGeometry(0.74, 0.46, 0.125, 3, 0.016),
      body: new RoundedBoxGeometry(0.62, 0.36, 0.06, 2, 0.01),
      reel: new THREE.CylinderGeometry(0.1, 0.1, 0.026, 28),
      hub: new THREE.CylinderGeometry(0.028, 0.028, 0.03, 16),
      ring: new THREE.TorusGeometry(0.058, 0.006, 8, 24),
      label: new THREE.PlaneGeometry(0.64, 0.15),
      tab: new THREE.BoxGeometry(0.045, 0.03, 0.02),
    };
    let template = null;
    if (modelConfig.useGLB) {
      try {
        template = await this.loadTemplate(modelConfig.tape.path, modelConfig.tape.targetSize);
      } catch (error) {
        console.warn('Betacam GLB unavailable, using procedural cassettes.', error);
      }
    }
    this.archive.forEach((entry, index) => {
      const built = template ? this.tapeFromTemplate(template, entry, index) : this.tapeProcedural(entry, index);
      built.index = index;
      built.locked = false;
      built.hover = 0;
      built.tiltX = 0;
      built.tiltY = 0;
      built.retreat = 0;
      built.fade = 1;
      built.baked = false;
      built.bakePos = new THREE.Vector3();
      built.bakeEuler = new THREE.Euler();
      built.formPos = new THREE.Vector3();
      built.formEuler = new THREE.Euler();
      built.restScale = template ? 1 : 1.16;
      built.bakeScale = built.restScale;
      built.group.scale.setScalar(built.restScale);
      this.computeForm(this.formation, index, 0, built.formPos, built.formEuler);
      built.group.position.copy(built.formPos);
      built.group.rotation.set(built.formEuler.x, built.formEuler.y, built.formEuler.z);
      this.scene.add(built.group);
      this.tapes.push(built);
    });
  }

  tapeFromTemplate(template, entry, index) {
    const group = new THREE.Group();
    const model = template.clone(true);
    const spin = modelConfig.tape.modelRotation || [0, 0, 0];
    model.rotation.set(spin[0], spin[1], spin[2]);
    group.add(model);
    group.name = `tape-${entry.id}`;
    const slots = [];
    model.traverse((obj) => {
      if (!obj.isMesh) return;
      const source = Array.isArray(obj.material) ? obj.material : [obj.material];
      const cloned = source.map((mat) => {
        if (modelConfig.tape.forceSmoke) return this.smokeMaterial(0x514e48, 0.5);
        const next = mat.clone();
        next.transmission = 0;
        if (next.opacity == null) next.opacity = 1;
        next.transparent = next.opacity < 0.999;
        return next;
      });
      obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
      cloned.forEach((mat) => slots.push({ mat, base: mat.opacity }));
      obj.userData.tapeIndex = index;
      this.pickables.push(obj);
    });
    const fitted = model.userData.size || { x: 0.9, y: 0.606, z: 0.155 };
    const label = this.spineLabelMesh(entry, index, fitted);
    group.add(label.mesh);
    slots.push({ mat: label.mat, base: 1 });
    return { group, slots, labelMat: label.mat, entry };
  }

  tapeProcedural(entry, index) {
    const tints = [0x3a3834, 0x45423c, 0x322f2c, 0x4c4842, 0x2e2c29];
    const group = new THREE.Group();
    group.name = `tape-${entry.id}`;
    const slots = [];
    const shellOpacity = 0.55 + (index % 5) * 0.03;
    const shellMat = this.smokeMaterial(tints[index % tints.length], shellOpacity);
    const shell = new THREE.Mesh(this.geos.shell, shellMat);
    shell.renderOrder = 3;
    shell.userData.tapeIndex = index;
    this.pickables.push(shell);
    group.add(shell);
    slots.push({ mat: shellMat, base: shellOpacity });

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x0c0c0b,
      roughness: 0.78,
      metalness: 0.08,
      transparent: true,
      opacity: 1,
    });
    const body = new THREE.Mesh(this.geos.body, bodyMat);
    body.position.z = -0.006;
    body.renderOrder = 1;
    group.add(body);
    slots.push({ mat: bodyMat, base: 1 });

    const reelMat = new THREE.MeshStandardMaterial({
      color: 0x070707,
      roughness: 0.55,
      metalness: 0.25,
      transparent: true,
      opacity: 1,
    });
    const hubMat = new THREE.MeshStandardMaterial({
      color: 0xe4e0d8,
      roughness: 0.32,
      metalness: 0.72,
      transparent: true,
      opacity: 1,
    });
    for (const x of [-0.16, 0.16]) {
      const reel = new THREE.Mesh(this.geos.reel, reelMat);
      reel.rotation.x = Math.PI / 2;
      reel.position.set(x, 0.045, 0.012);
      reel.renderOrder = 1;
      const hub = new THREE.Mesh(this.geos.hub, hubMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(x, 0.045, 0.012);
      hub.renderOrder = 1;
      const ring = new THREE.Mesh(this.geos.ring, hubMat);
      ring.position.set(x, 0.045, 0.02);
      ring.renderOrder = 1;
      group.add(reel, hub, ring);
    }
    slots.push({ mat: reelMat, base: 1 }, { mat: hubMat, base: 1 });

    const labelTex = this.labelTexture(entry);
    const labelMat = new THREE.MeshBasicMaterial({ map: labelTex, toneMapped: false, transparent: true, opacity: 1 });
    const label = new THREE.Mesh(this.geos.label, labelMat);
    label.position.set(0, -0.12, 0.066);
    label.renderOrder = 2;
    label.userData.tapeIndex = index;
    this.pickables.push(label);
    group.add(label);
    slots.push({ mat: labelMat, base: 1 });

    const tab = new THREE.Mesh(
      this.geos.tab,
      new THREE.MeshStandardMaterial({ color: 0x1a100e, roughness: 0.6, metalness: 0.2 }),
    );
    tab.position.set(0.3, 0.19, 0.04);
    group.add(tab);
    return { group, slots, labelMat, entry };
  }

  spineLabelMesh(entry, index, fitted) {
    const width = fitted.x * 0.98;
    const height = fitted.y * 0.52;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({
        map: this.spineLabel(entry),
        transparent: false,
        toneMapped: false,
        depthWrite: true,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    mesh.position.set(0, fitted.y * 0.5 - height * 0.5 - fitted.y * 0.012, fitted.z * 0.5 + 0.032);
    mesh.renderOrder = 0;
    mesh.userData.tapeIndex = index;
    this.pickables.push(mesh);
    return { mesh, mat: mesh.material };
  }

  spineLabel(entry) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 280;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f3f0e8';
    ctx.fillRect(0, 0, 1024, 280);
    ctx.fillStyle = '#c5362b';
    ctx.fillRect(28, 28, 968, 8);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1c1b19';
    ctx.font = '500 118px "JetBrains Mono", "Microsoft YaHei", sans-serif';
    const id = entry.id;
    ctx.fillText(id, 40, 168);
    const titleX = 40 + ctx.measureText(`${id}   `).width;
    const title = titleOf(entry);
    let size = 52;
    const max = 860 - titleX;
    ctx.font = `500 ${size}px "JetBrains Mono", "Microsoft YaHei", sans-serif`;
    while (size > 30 && ctx.measureText(title).width > max) {
      size -= 2;
      ctx.font = `500 ${size}px "JetBrains Mono", "Microsoft YaHei", sans-serif`;
    }
    let shown = title;
    if (ctx.measureText(shown).width > max) {
      while (shown.length > 1 && ctx.measureText(`${shown}…`).width > max) shown = shown.slice(0, -1);
      shown = `${shown}…`;
    }
    ctx.fillText(shown, titleX, 172);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = this.maxAniso;
    return texture;
  }

  refreshLabels() {
    for (const tape of this.tapes) {
      if (!tape.labelMat || !tape.entry) continue;
      const next = tape.labelMat.map?.image?.width === 1024
        ? this.spineLabel(tape.entry)
        : this.labelTexture(tape.entry);
      tape.labelMat.map?.dispose();
      tape.labelMat.map = next;
      tape.labelMat.needsUpdate = true;
    }
  }

  labelTexture(entry) {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 150;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#141311';
    ctx.fillRect(0, 0, 640, 150);
    ctx.strokeStyle = 'rgba(234,232,227,0.4)';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, 624, 134);
    ctx.fillStyle = '#EAE8E3';
    ctx.font = '500 78px "JetBrains Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(entry.id, 28, 78);
    ctx.fillStyle = '#6E6D6A';
    ctx.font = '400 20px "JetBrains Mono", monospace';
    const title = titleOf(entry).toUpperCase();
    ctx.fillText(title.length > 28 ? `${title.slice(0, 27)}...` : title, 150, 58);
    ctx.fillStyle = '#EAE8E3';
    ctx.font = '400 16px "JetBrains Mono", monospace';
    ctx.fillText('BETACAM SP', 150, 98);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = this.maxAniso;
    return texture;
  }

  ringHub(portrait = this.camera && this.camera.aspect < 0.85) {
    const count = Math.max(1, this.archive.length);
    return {
      radius: portrait ? 1.05 : 1.38,
      step: (Math.PI * 2) / count,
      cx: portrait ? 0.14 : 0.78,
      cy: portrait ? -0.02 : -0.18,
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

  computeForm(name, index, scroll, pos, euler) {
    const d = index - scroll;
    const f = FOCUS;
    const portrait = this.camera && this.camera.aspect < 0.85;
    const ax = portrait ? 0.22 : f.x;
    const ay = f.y;
    const az = portrait ? 1.15 : f.z;
    const squeeze = portrait ? 0.38 : 1;
    if (name === 'wave') {
      const w = d * 0.7;
      pos.set(ax + d * 0.78 * squeeze, ay + Math.sin(w) * 0.42, az + Math.cos(w) * 0.12);
      euler.set(Math.cos(w) * 0.08, -0.42, Math.sin(w) * 0.06);
      return;
    }
    if (name === 'shelf') {
      pos.set(ax + d * 1.02 * squeeze, ay, az);
      euler.set(0, -0.18, 0);
      return;
    }
    if (name === 'arc') {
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
      return;
    }
    pos.set(ax + d * 0.22 * squeeze, ay - d * 0.012, az - d * (portrait ? 0.46 : 0.34));
    euler.set(0.07, -0.72, -0.02);
  }

  setFormation(name) {
    if (!FORMATIONS.has(name)) return;
    if (this.mode !== 'vault') return;
    if (name === this.formation && this.blend.t >= 0.999 && !this.tapes.some((tape) => tape.baked)) return;
    for (const tape of this.tapes) {
      tape.bakePos.copy(tape.formPos);
      tape.bakeEuler.copy(tape.formEuler);
      tape.bakeScale = tape.group.scale.x;
      tape.baked = true;
    }
    this.formation = name;
    gsap.killTweensOf(this.blend);
    this.blend.t = 0;
    gsap.to(this.blend, {
      t: 1,
      duration: this.dur(1.15),
      ease: 'power3.out',
      onComplete: () => {
        for (const tape of this.tapes) tape.baked = false;
      },
    });
  }

  presenceFor(index) {
    let dist = Math.abs(index - this.scrollState.current);
    if (this.formation === 'arc') {
      const angle = Math.abs(this.ringDelta(index, this.scrollState.current)) * this.ringHub().step;
      if (angle < 0.18) return 1;
      if (angle > 1.55) return 0;
      return THREE.MathUtils.clamp(1 - (angle - 0.18) / 1.37, 0.28, 1);
    }
    let factor = THREE.MathUtils.clamp(1.05 - dist / 8, 0.16, 1);
    if (dist < 0.4) factor = 1;
    return factor;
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
    if (gsap.isTweening(this.scrollState)) {
      /* programmatic reel change owns the scroll */
    } else {
      const follow = this.formation === 'arc' ? 16 : 7.5;
      const k = 1 - Math.exp(-follow * dt);
      this.scrollState.current += (this.scrollState.target - this.scrollState.current) * k;
      if (Math.abs(this.scrollState.target - this.scrollState.current) < 0.0004) {
        this.scrollState.current = this.scrollState.target;
      }
    }
    if (this.formation !== 'arc') {
      this.scrollState.current = THREE.MathUtils.clamp(this.scrollState.current, 0, this.maxScroll);
      this.scrollState.target = THREE.MathUtils.clamp(this.scrollState.target, 0, this.maxScroll);
    }

    const scroll = this.scrollState.current;
    const vault = this.mode === 'vault';
    const damp = this.posed ? 1 - Math.exp(-14 * dt) : 1;

    for (const tape of this.tapes) {
      this.computeForm(this.formation, tape.index, scroll, this._pos, this._euler);
      if (tape.baked && this.blend.t < 1) {
        this._pos.lerpVectors(tape.bakePos, this._pos, this.blend.t);
        lerpEuler(this._eulerB, tape.bakeEuler, this._euler, this.blend.t);
        this._euler.copy(this._eulerB);
      }
      tape.formPos.copy(this._pos);
      tape.formEuler.copy(this._euler);
      if (tape.locked) continue;

      const goal = (this.formation === 'arc' ? this.ringScale(tape.index, scroll) : 1) * tape.restScale;
      const shown = tape.baked ? THREE.MathUtils.lerp(tape.bakeScale, goal, this.blend.t) : goal;
      if (tape.baked || !this.posed) tape.group.scale.setScalar(shown);
      else {
        const sk = 1 - Math.exp(-12 * dt);
        tape.group.scale.setScalar(tape.group.scale.x + (shown - tape.group.scale.x) * sk);
      }

      this._pos.z -= tape.retreat * 1.45;
      this._pos.y -= tape.retreat * 0.05;
      const hoverTarget = vault && this.hovered === tape.index && !this.dragging ? 1 : 0;
      tape.hover += (hoverTarget - tape.hover) * (1 - Math.exp(-10 * dt));
      this._normal.set(0, 0, 1).applyEuler(this._euler);
      const along = this.formation === 'arc'
        ? Math.abs(this.ringDelta(tape.index, scroll))
        : Math.abs(tape.index - scroll);
      const focusPull = (1 - Math.min(1, along)) * 0.04;
      this._pos.addScaledVector(this._normal, tape.hover * 0.16 + focusPull);

      const tiltTargetX = hoverTarget ? this.tiltX : 0;
      const tiltTargetY = hoverTarget ? this.tiltY : 0;
      tape.tiltX += (tiltTargetX - tape.tiltX) * (1 - Math.exp(-8 * dt));
      tape.tiltY += (tiltTargetY - tape.tiltY) * (1 - Math.exp(-8 * dt));

      if (this.formation === 'arc') {
        const bulk = Math.max(0, tape.group.scale.x / (tape.restScale || 1) - 0.55);
        this._pos.z += bulk * 0.34;
        const order = 20 + Math.round(this._pos.z * 8);
        tape.group.renderOrder = order;
        tape.group.traverse((obj) => {
          if (obj.isMesh) obj.renderOrder = order;
        });
      }
      tape.group.position.lerp(this._pos, damp);
      tape.group.rotation.x += (this._euler.x + tape.tiltX * tape.hover - tape.group.rotation.x) * damp;
      tape.group.rotation.y += (this._euler.y + tape.tiltY * tape.hover - tape.group.rotation.y) * damp;
      tape.group.rotation.z += (this._euler.z - tape.group.rotation.z) * damp;

      const factor = this.presenceFor(tape.index) * (1 - tape.retreat * 0.88);
      this.applyPresence(tape, factor);
      const show = this.formation !== 'arc' || factor > 0.05;
      if (tape.group.visible !== show) tape.group.visible = show;
    }
    this.posed = true;

    const amp = this.mode === 'vault' ? 1 : 0.2;
    const pk = 1 - Math.exp(-4 * dt);
    this.parallax.x += (this.ndc.x * 0.16 * amp - this.parallax.x) * pk;
    this.parallax.y += (this.ndc.y * 0.08 * amp - this.parallax.y) * pk;
    this.camera.position.set(
      this.cam.x + this.parallax.x,
      this.cam.y + this.parallax.y,
      this.cam.z,
    );
    this.look.set(this.cam.lx, this.cam.ly, this.cam.lz);
    this.camera.lookAt(this.look);
    this.camera.updateMatrixWorld();

    if (this.mediaMode === 'fallback' && this.live) {
      this.virtualTime += dt;
      const loop = this.loopLength(this.activeEntry);
      if (this.virtualTime >= loop) this.virtualTime -= loop;
    }
    if (this.mode === 'vault') {
      this.idleScan += dt;
      if (this.idleScan > 0.05) {
        this.idleScan = 0;
        this.drawIdle();
        this.idleMap.needsUpdate = true;
      }
    } else if (this.mediaMode === 'fallback' && this.live && this.activeEntry) {
      this.drawFallback(this.playbackTime());
      this.idleMap.needsUpdate = true;
    }

    if (this.screenRig) this.screenRig.visible = this.mode !== 'vault';
    if (this.plateOn) this.projectPlate();
    this.emit();
  }

  loopLength(entry) {
    if (!entry?.prompts?.length) return 16;
    const last = entry.prompts[entry.prompts.length - 1].t || 0;
    return Math.max(14, last + 5);
  }

  playbackTime() {
    if (this.mediaMode === 'video' && this.videoEl && this.videoEl.readyState >= 2) {
      return this.videoEl.currentTime || 0;
    }
    return this.virtualTime || 0;
  }

  emit() {
    const focus = this.getFocus();
    const time = this.mode === 'vault' ? 0 : this.playbackTime();
    if (this.burnTc && this.mode !== 'vault') {
      const fps = Number(this.activeEntry?.metadata?.fps) || 24;
      const tc = formatTimecode(time, fps);
      if (tc !== this.lastTc) {
        this.burnTc.textContent = tc;
        this.lastTc = tc;
      }
    }
    this.onFrame?.({
      mode: this.mode,
      focus,
      time,
      live: this.live,
      entry: this.mode === 'vault' ? this.archive[focus] : this.activeEntry,
      formation: this.formation,
      soundOn: this.soundOn,
    });
    this.lastFocus = focus;
  }

  getFocus() {
    if (!this.archive.length) return 0;
    if (this.mode !== 'vault' && this.activeIndex >= 0) return this.activeIndex;
    if (this.formation === 'arc') return this.wrapIndex(this.scrollState.current);
    return THREE.MathUtils.clamp(Math.round(this.scrollState.current), 0, this.maxScroll);
  }

  animateScrollTo(index) {
    if (this.mode !== 'vault') return;
    let current = THREE.MathUtils.clamp(index, 0, this.maxScroll);
    let target = current;
    if (this.formation === 'arc') {
      const count = this.archive.length;
      let delta = index - this.scrollState.current;
      delta -= Math.round(delta / count) * count;
      current = this.scrollState.current + delta;
      target = current;
    }
    gsap.killTweensOf(this.scrollState);
    gsap.to(this.scrollState, {
      current,
      target,
      duration: this.dur(0.9),
      ease: 'expo.out',
      overwrite: 'auto',
    });
  }

  nudge(dir) {
    if (this.mode !== 'vault') return;
    gsap.killTweensOf(this.scrollState);
    const next = this.formation === 'arc'
      ? Math.round(this.scrollState.target) + dir
      : THREE.MathUtils.clamp(Math.round(this.scrollState.target) + dir, 0, this.maxScroll);
    this.scrollState.target = next;
  }

  bindInput() {
    window.addEventListener('pointerdown', (event) => this.onPointerDown(event));
    window.addEventListener('pointermove', (event) => this.onPointerMove(event));
    window.addEventListener('pointerup', (event) => this.onPointerUp(event));
    window.addEventListener('pointercancel', () => {
      this.pressing = false;
      this.dragging = false;
    });
    window.addEventListener('wheel', (event) => this.onWheel(event), { passive: false });
    this.canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      this.fail(new Error('The graphics context was lost. Reload the page.'));
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      const node = document.getElementById('boot-error');
      if (node) {
        node.hidden = true;
        node.textContent = '';
      }
    });
  }

  uiTarget(event) {
    return event.target.closest?.('button, a, input, #meta-script, #index-panel, #local-cluster');
  }

  onPointerDown(event) {
    if (event.button != null && event.button !== 0) return;
    if (this.uiTarget(event)) return;
    this.pressing = true;
    this.dragging = false;
    this.downX = event.clientX;
    this.downY = event.clientY;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    if (this.formation === 'arc') this.lastAngle = this.pointerAngle(event.clientX, event.clientY);
  }

  onPointerMove(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    if (this.pressing && !this.dragging) {
      const dx = event.clientX - this.downX;
      const dy = event.clientY - this.downY;
      if (dx * dx + dy * dy > 36) this.dragging = true;
    }
    if (this.dragging && this.mode === 'vault') {
      window.clearTimeout(this.wheelSnap);
      gsap.killTweensOf(this.scrollState);
      if (this.formation === 'arc') {
        const angle = this.pointerAngle(event.clientX, event.clientY);
        let turn = angle - (this.lastAngle || angle);
        if (turn > Math.PI) turn -= Math.PI * 2;
        if (turn < -Math.PI) turn += Math.PI * 2;
        this.lastAngle = angle;
        const spin = (turn / (Math.PI * 2)) * this.archive.length;
        this.scrollState.target += spin;
        this.scrollState.current += spin;
      } else {
        const dx = event.clientX - this.lastX;
        this.scrollState.target = THREE.MathUtils.clamp(
          this.scrollState.target - dx * (8 / Math.max(rect.width, 1)),
          0,
          this.maxScroll,
        );
      }
      this.lastX = event.clientX;
      this.lastY = event.clientY;
      this.hovered = -1;
      document.body.style.cursor = 'grabbing';
      return;
    }
    if (this.mode !== 'vault') {
      this.hovered = -1;
      document.body.style.cursor = '';
      return;
    }
    this.pickAt(event.clientX, event.clientY);
    if (this.hovered >= 0) {
      const center = this.tapes[this.hovered].group.position.clone();
      center.project(this.camera);
      this.tiltY = THREE.MathUtils.clamp((this.ndc.x - center.x) * 0.35, -0.12, 0.12);
      this.tiltX = THREE.MathUtils.clamp((center.y - this.ndc.y) * 0.25, -0.1, 0.1);
    }
    document.body.style.cursor = this.hovered >= 0 ? 'pointer' : '';
  }

  onPointerUp(event) {
    const wasDrag = this.dragging;
    this.pressing = false;
    this.dragging = false;
    if (wasDrag || this.mode !== 'vault') {
      document.body.style.cursor = '';
      if (wasDrag && this.formation === 'arc') this.armWheelSnap();
      return;
    }
    if (this.uiTarget(event)) return;
    this.pickAt(event.clientX, event.clientY);
    document.body.style.cursor = this.hovered >= 0 ? 'pointer' : '';
    if (this.hovered >= 0) this.insert(this.hovered);
  }

  pickAt(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, false);
    const hit = hits.find((item) => item.object.userData.tapeIndex != null);
    this.hovered = hit ? hit.object.userData.tapeIndex : -1;
  }

  onWheel(event) {
    if (this.mode !== 'vault') return;
    if (event.target.closest?.('#meta-script, #index-panel')) return;
    event.preventDefault();
    let steps = event.deltaY;
    if (event.deltaMode === 0) steps /= 100;
    else if (event.deltaMode === 2) steps = Math.sign(event.deltaY) || 0;
    if (Math.abs(steps) < 0.08) return;
    const wheel = this.formation === 'arc';
    const gain = wheel ? 1 : 0.7;
    const cap = wheel ? 1.15 : 2.2;
    const step = Math.sign(steps) * Math.min(Math.abs(steps) * gain, cap);
    gsap.killTweensOf(this.scrollState);
    this.scrollState.target = wheel
      ? this.scrollState.target + step
      : THREE.MathUtils.clamp(this.scrollState.target + step, 0, this.maxScroll);
    if (wheel) this.armWheelSnap();
  }

  pointerAngle(clientX, clientY) {
    const hub = this.ringHubScreen();
    return Math.atan2(clientY - hub.y, clientX - hub.x);
  }

  armWheelSnap() {
    window.clearTimeout(this.wheelSnap);
    this.wheelSnap = window.setTimeout(() => {
      if (this.mode !== 'vault' || this.formation !== 'arc') return;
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
    this.mode = 'inserting';
    document.body.dataset.mode = 'inserting';
    this.activeIndex = index;
    this.activeEntry = this.archive[index];
    this.hovered = -1;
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

    const shot = this.frames.screen;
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
    this.mode = 'screening';
    document.body.dataset.mode = 'screening';
    const entry = this.archive[this.activeIndex];
    this.activeEntry = entry;
    this.virtualTime = 0;
    this.onScreening?.(entry);
    const mediaPromise = this.loadMedia(entry);
    this.powerOn().then(async () => {
      if (this.mode !== 'screening') return;
      const kind = await mediaPromise;
      if (this.mode !== 'screening') return;
      this.reveal(kind);
    });
  }

  eject() {
    if (this.mode === 'vault' || this.mode === 'ejecting') return;
    if (this.mode === 'inserting') {
      this.ejectQueued = true;
      return;
    }
    this.beginEject();
  }

  switchReel(index) {
    if (this.mode !== 'screening') return;
    if (index === this.activeIndex) return;
    this.pendingIndex = index;
    this.beginEject();
  }

  beginEject() {
    const tape = this.tapes[this.activeIndex];
    if (!tape || this.mode === 'ejecting') return;
    this.mode = 'ejecting';
    document.body.dataset.mode = 'ejecting';
    this.slateFolded = false;
    this.live = false;
    this.powerTl?.kill();
    this.stopMedia();
    this.powerOff();
    this.onEjected?.();
    gsap.killTweensOf(this.cam);

    const pose = this.slotPose();
    const approach = pose.position.clone().addScaledVector(pose.outward, 1.05);
    approach.y += 0.14;
    const deep = pose.position.clone().addScaledVector(pose.outward, -0.28);
    const formPos = new THREE.Vector3();
    const formEuler = new THREE.Euler();
    this.computeForm(this.formation, tape.index, this.scrollState.current, formPos, formEuler);
    const qRack = new THREE.Quaternion().setFromEuler(formEuler);
    const qDeep = pose.quaternion.clone();
    const spin = { t: 0 };
    const land = this.presenceFor(tape.index);
    const landScale = (this.formation === 'arc' ? this.ringScale(tape.index, this.scrollState.current) : 1) * tape.restScale;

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
    if (next != null) {
      this.scrollState.current = next;
      this.scrollState.target = next;
      this.insert(next);
    }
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
    this.screenRig.scale.set(1.05, this.reduced ? 1 : 0.045, 1);

    if (this.reduced) {
      this.screenRig.scale.set(1, 1, 1);
      this.burnTop.style.opacity = '1';
      this.burnBottom.style.opacity = '1';
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      this.powerTl = gsap.timeline({
        onComplete: () => {
          this.powerTl = null;
          resolve();
        },
      });
      this.powerTl.to(this.screenRig.scale, { y: 1, duration: 0.24, ease: 'power3.out' }, 0);
      this.powerTl.to(this.screenRig.scale, { x: 1, duration: 0.35, ease: 'expo.out' }, 0);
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
    this.plateOn = false;
    this.screenRig.scale.set(1, 1, 1);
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
    if (!this.tallyMat) return;
    gsap.to(this.tallyMat, {
      emissiveIntensity: on ? 1.05 : 0,
      duration: this.dur(0.35),
      ease: 'power3.out',
      overwrite: 'auto',
    });
    if (this.tallyLight) {
      gsap.to(this.tallyLight, {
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
        resolve(kind);
      };
      const cancel = () => finish('cancelled');
      this.cancelLoad = cancel;
      const onError = () => finish('fallback');
      const onReady = () => {
        video.muted = true;
        const started = video.play();
        const ready = () => {
          this.attachVideoTexture();
          finish('video');
        };
        if (started && typeof started.then === 'function') {
          started
            .then(async () => {
              if (!this.soundOn) {
                ready();
                return;
              }
              video.muted = false;
              try {
                await video.play();
              } catch {
                video.muted = true;
                this.soundOn = false;
                this.onSoundChange?.(false);
              }
              ready();
            })
            .catch(() => finish('fallback'));
        } else ready();
      };
      const timer = setTimeout(() => finish('fallback'), 4500);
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
      if (this.videoMap) {
        this.screenMat.map = this.idleMap;
        this.videoMap.dispose();
        this.videoMap = null;
      }
      gsap.to(this.viewCanvas, { opacity: 1, duration: this.dur(0.18), ease: 'power3.out' });
    }
    this.live = true;
    this.virtualTime = 0;
    this.tallyOn(true);
    if (this.videoEl && this.activeEntry) {
      this.videoEl.setAttribute('aria-label', titleOf(this.activeEntry));
    }
  }

  stopMedia() {
    this.mediaToken += 1;
    this.cancelLoad?.();
    this.cancelLoad = null;
    this.live = false;
    this.mediaMode = 'idle';
    this.tallyOn(false);
    if (this.videoEl) {
      this.videoEl.pause();
      this.videoEl.removeAttribute('src');
      this.videoEl.load();
    }
    if (this.videoMap) {
      this.screenMat.map = this.idleMap;
      this.videoMap.dispose();
      this.videoMap = null;
    }
    this.drawIdle();
    this.idleMap.needsUpdate = true;
  }

  seek(time) {
    const t = Math.max(0, Number(time) || 0);
    this.virtualTime = t;
    if (this.mediaMode === 'video' && this.videoEl && Number.isFinite(this.videoEl.duration)) {
      const max = Math.max(0, this.videoEl.duration - 0.04);
      this.videoEl.currentTime = Math.min(t, max);
    } else if (this.videoEl && this.mediaMode === 'video') {
      this.videoEl.currentTime = t;
    }
  }

  setSound(on) {
    this.soundOn = Boolean(on);
    if (this.videoEl && this.mediaMode === 'video') {
      this.videoEl.muted = !this.soundOn;
      if (this.soundOn) {
        this.videoEl.play().catch(() => {
          this.videoEl.muted = true;
          this.soundOn = false;
        });
      }
    }
    return this.soundOn;
  }

  setLocalMedia(url) {
    if (this.localUrl && this.localUrl !== url) URL.revokeObjectURL(this.localUrl);
    this.localUrl = url;
  }

  clearLocalMedia() {
    if (this.localUrl) URL.revokeObjectURL(this.localUrl);
    this.localUrl = null;
    if (this.mode === 'screening' && this.activeEntry) {
      this.stopMedia();
      this.loadMedia(this.activeEntry).then((kind) => {
        if (this.mode === 'screening') this.reveal(kind);
      });
    }
  }

  async playLocal() {
    if (this.mode !== 'screening' || !this.activeEntry) return;
    this.stopMedia();
    const kind = await this.loadMedia(this.activeEntry);
    if (this.mode === 'screening') this.reveal(kind);
  }

  drawIdle() {
    const ctx = this.ctx;
    const w = this.viewCanvas.width;
    const h = this.viewCanvas.height;
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(234,232,227,0.045)';
    for (let i = 0; i < 48; i += 1) {
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 1);
    }
    const y = (performance.now() * 0.05) % h;
    ctx.fillStyle = 'rgba(234,232,227,0.05)';
    ctx.fillRect(0, y, w, 3);
    const vg = ctx.createRadialGradient(w / 2, h / 2, w * 0.08, w / 2, h / 2, w * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }

  drawFallback(time) {
    const ctx = this.ctx;
    const w = this.viewCanvas.width;
    const h = this.viewCanvas.height;
    const entry = this.activeEntry;
    ctx.fillStyle = '#070708';
    ctx.fillRect(0, 0, w, h);

    const x1 = w * (0.38 + Math.sin(time * 0.17) * 0.16);
    const y1 = h * (0.46 + Math.cos(time * 0.13) * 0.1);
    const g1 = ctx.createRadialGradient(x1, y1, 20, x1, y1, w * 0.55);
    g1.addColorStop(0, 'rgba(196,168,126,0.42)');
    g1.addColorStop(0.5, 'rgba(92,64,42,0.14)');
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, h);

    const x2 = w * (0.68 + Math.sin(time * 0.09 + 1.7) * 0.08);
    const y2 = h * (0.32 + Math.cos(time * 0.11) * 0.08);
    const g2 = ctx.createRadialGradient(x2, y2, 10, x2, y2, w * 0.32);
    g2.addColorStop(0, 'rgba(160,176,184,0.16)');
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(234,232,227,0.05)';
    ctx.fillRect(0, h * (0.42 + Math.sin(time * 0.23) * 0.28), w, 2);

    const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.18, w / 2, h / 2, h * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.7)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#EAE8E3';
    ctx.font = '500 68px "Cormorant Garamond", serif';
    this.wrapTitle(ctx, titleOf(entry), w / 2, h * 0.46, w * 0.72);
    ctx.font = '400 18px "JetBrains Mono", monospace';
    ctx.fillStyle = '#6E6D6A';
    ctx.fillText(i18n.t('procedural'), w / 2, h * 0.78);
    ctx.fillText(entry?.videoUrl || '', w / 2, h * 0.84);
  }

  wrapTitle(ctx, title, x, y, maxWidth) {
    const words = title.includes(' ') ? title.split(' ') : [...title];
    const joiner = title.includes(' ') ? ' ' : '';
    const lines = [];
    let line = '';
    for (const word of words) {
      const test = line ? `${line}${joiner}${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = test;
    }
    if (line) lines.push(line);
    const lineHeight = 74;
    const start = y - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach((text, i) => ctx.fillText(text, x, start + i * lineHeight));
  }

  projectPlate() {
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
    const rect = this.renderer.domElement.getBoundingClientRect();
    const dest = [];
    for (const [x, y, z] of locals) {
      this._clip.set(x, y, z, 1);
      this._clip.applyMatrix4(this.screenMesh.matrixWorld);
      this._clip.applyMatrix4(this.camera.matrixWorldInverse);
      this._clip.applyMatrix4(this.camera.projectionMatrix);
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
  }

  setSlateFolded(folded) {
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

  fitFrame() {
    const width = window.innerWidth;
    const height = Math.max(window.innerHeight, 1);
    const aspect = width / height;
    this.frames = this.frameFor(aspect);
    this.camera.fov = aspect < 0.85 ? 36 : aspect < 1.2 ? 32 : 28;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    if (this.mode === 'vault') Object.assign(this.cam, this.frames.vault);
    else if (this.slateFolded && this.frames.watch) Object.assign(this.cam, this.frames.watch);
    else Object.assign(this.cam, this.frames.screen);
  }

  onResize() {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(window.innerWidth, Math.max(window.innerHeight, 1));
    this.fitFrame();
  }
}
