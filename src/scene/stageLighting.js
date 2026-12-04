import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

export function setupStageLighting(scene, renderer) {
  try {
    RectAreaLightUniformsLib.init();
  } catch (error) {
    console.warn('Rect area lights unavailable.', error);
  }
  buildEnvironment(scene, renderer);
  buildLights(scene);
}

function buildEnvironment(scene, renderer) {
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

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(env, 0.018).texture;
  pmrem.dispose();
  env.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.geometry.dispose();
    obj.material.dispose();
  });
}

function buildLights(scene) {
  scene.add(new THREE.AmbientLight(0x2a261f, 0.16));
  scene.add(new THREE.HemisphereLight(0xc8c2b6, 0x050505, 0.24));

  const key = new THREE.DirectionalLight(0xfff4e8, 1.7);
  key.position.set(-2.6, 4.8, 6.2);
  scene.add(key);

  const front = new THREE.DirectionalLight(0xf3eee6, 0.45);
  front.position.set(0.4, 0.5, 7);
  scene.add(front);

  const rim = new THREE.DirectionalLight(0xfff8f0, 3.4);
  rim.position.set(-6.4, 4.2, -2.4);
  scene.add(rim);

  const kick = new THREE.DirectionalLight(0xd7dee6, 1.35);
  kick.position.set(5.2, 1.6, 3.2);
  scene.add(kick);

  const barL = new THREE.RectAreaLight(0xf4f0e8, 20, 0.28, 4.6);
  barL.position.set(-3.6, 2.5, 2.8);
  barL.lookAt(-1.05, 0.25, 0);
  scene.add(barL);

  const barR = new THREE.RectAreaLight(0xe4e8ee, 14, 0.18, 3.2);
  barR.position.set(3.4, 1.15, 2.2);
  barR.lookAt(0.7, -0.05, 0.2);
  scene.add(barR);

  const top = new THREE.RectAreaLight(0xf7f4ee, 7, 2.8, 0.14);
  top.position.set(-0.3, 3.8, 1.2);
  top.lookAt(-0.3, 0, 0);
  scene.add(top);
}
