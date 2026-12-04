import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export async function loadModel(path, targetSize) {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(path);
  return normalizeModel(gltf.scene, targetSize);
}

/**
 * 把任意 GLB 根节点包进一个组：几何中心落到原点，最大边缩放到 targetSize。
 * 返回的组可以直接摆位，不必再猜模型原始尺寸。
 */
function normalizeModel(object, targetSize) {
  const sizeTarget = Number(targetSize);
  const safeTarget = Number.isFinite(sizeTarget) && sizeTarget > 0 ? sizeTarget : 1;
  const inner = new THREE.Group();
  inner.add(object);

  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  object.position.sub(center);

  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  inner.scale.setScalar(safeTarget / maxDim);

  const outer = new THREE.Group();
  outer.name = 'normalized';
  outer.add(inner);
  inner.updateWorldMatrix(true, true);

  const fitted = new THREE.Box3().setFromObject(inner);
  const fittedCenter = fitted.getCenter(new THREE.Vector3());
  inner.position.sub(fittedCenter);

  const fittedSize = fitted.getSize(new THREE.Vector3());
  outer.userData.size = {
    x: fittedSize.x,
    y: fittedSize.y,
    z: fittedSize.z,
  };
  return outer;
}
