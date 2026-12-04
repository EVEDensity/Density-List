import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { modelConfig } from '../config/modelConfig.js';
import { loadModel } from './loadModel.js';

export async function createMonitor(anisotropy) {
  const rig = new THREE.Group();
  rig.name = 'pvm';
  const cfg = modelConfig.monitor;
  let usedGLB = false;
  if (modelConfig.useGLB) {
    try {
      const loaded = await loadModel(cfg.path, cfg.targetSize);
      loaded.rotation.fromArray(cfg.modelRotation || [0, 0, 0]);
      rig.add(loaded);
      usedGLB = true;
    } catch (error) {
      console.warn('PVM GLB unavailable, using procedural chassis.', error);
    }
  }
  const tally = usedGLB ? null : buildProceduralChassis(rig, anisotropy);
  const slotAnchor = new THREE.Object3D();
  slotAnchor.name = 'slot';
  slotAnchor.position.fromArray(modelConfig.slot.position);
  slotAnchor.rotation.fromArray(modelConfig.slot.rotation);
  rig.add(slotAnchor);

  if (modelConfig.guides) {
    slotAnchor.add(new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.5, 0.8),
      new THREE.MeshBasicMaterial({ color: 0xeae8e3, wireframe: true, transparent: true, opacity: 0.45 }),
    ));
  }

  rig.position.fromArray(cfg.position);
  rig.rotation.fromArray(cfg.rotation);
  return { rig, slotAnchor, tally };
}

function metalMaterial(color, roughness, metalness) {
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

function buildProceduralChassis(rig, anisotropy) {
  const { width: W, height: H, depth: D } = modelConfig.monitor.chassis;
  const sw = modelConfig.screen.width;
  const sh = modelConfig.screen.height;
  const sy = modelConfig.screen.position[1];
  const bodyMat = metalMaterial(0x141312, 0.58, 0.72);
  const bezelMat = metalMaterial(0x2a2724, 0.42, 0.64);
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x080808, roughness: 0.92, metalness: 0.04 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.96, metalness: 0 });

  const body = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 4, 0.028), bodyMat);
  rig.add(body);

  const recess = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.04, sh + 0.04, 0.08), darkMat);
  recess.position.set(0, sy, D / 2 - 0.02);
  rig.add(recess);

  const lip = 0.052;
  const frame = new THREE.Mesh(bezelFrame(W, H, sw, sh, sy, lip), bezelMat);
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
    metalMaterial(0x161514, 0.62, 0.55),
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
    metalMaterial(0x3a3834, 0.4, 0.7),
  );
  dial.rotation.x = Math.PI / 2;
  dial.position.set(0.62, deck.position.y, D / 2 + 0.14);
  rig.add(dial);

  const brand = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.07),
    new THREE.MeshStandardMaterial({
      map: brandTexture(anisotropy),
      roughness: 0.72,
      metalness: 0.18,
    }),
  );
  brand.position.set(-0.58, deck.position.y - deckH * 0.18, D / 2 + 0.132);
  rig.add(brand);

  const screwGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.012, 10);
  const screwMat = metalMaterial(0x6a655c, 0.34, 0.75);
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
    metalMaterial(0x3e3b37, 0.36, 0.7),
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
    metalMaterial(0x1c1b19, 0.5, 0.6),
  );
  housing.position.set(modelConfig.slot.position[0] - 0.02, modelConfig.slot.position[1], modelConfig.slot.position[2]);
  const hole = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.46, 0.72), darkMat);
  hole.position.copy(housing.position);
  hole.position.x += 0.012;
  rig.add(housing, hole);

  const tallyMat = new THREE.MeshStandardMaterial({
    color: 0x1a0705,
    emissive: 0xd9381e,
    emissiveIntensity: 0,
    roughness: 0.35,
    metalness: 0.1,
  });
  const tally = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 16), tallyMat);
  tally.rotation.x = Math.PI / 2;
  tally.position.set(0, sy + sh / 2 + 0.055, z + 0.03);
  rig.add(tally);
  const tallyLight = new THREE.PointLight(0xd9381e, 0, 0.32, 2);
  tallyLight.position.copy(tally.position);
  rig.add(tallyLight);
  return { material: tallyMat, light: tallyLight };
}

function bezelFrame(outerW, outerH, innerW, innerH, innerY, depth) {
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

function brandTexture(anisotropy) {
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
  texture.anisotropy = anisotropy;
  return texture;
}
