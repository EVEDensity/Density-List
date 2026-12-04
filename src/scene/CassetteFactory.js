import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { modelConfig } from '../config/modelConfig.js';
import { reelNumber } from '../data/archiveData.js';
import { titleOf } from '../i18n.js';
import { loadModel } from './loadModel.js';
import { makeTapePaper } from './tapePaper.js';

export class CassetteFactory {
  constructor(maxAniso) {
    this.maxAniso = maxAniso;
    this.pickables = [];
  }

  async build(archive) {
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
        template = await loadModel(modelConfig.tape.path, modelConfig.tape.targetSize);
      } catch (error) {
        console.warn('Betacam GLB unavailable, using procedural cassettes.', error);
      }
    }
    if (template) {
      this.tapePaper = makeTapePaper(this.maxAniso);
      this.tapeLabel = this.tapeLabelProjection(template);
    }
    return archive.map((entry, index) => {
      const tape = template ? this.tapeFromTemplate(template, entry, index) : this.tapeProcedural(entry, index);
      tape.restScale = template ? 1 : 1.16;
      return tape;
    });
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

  tapeFromTemplate(template, entry, index) {
    const group = new THREE.Group();
    const model = template.clone(true);
    const spin = modelConfig.tape.modelRotation || [0, 0, 0];
    model.rotation.set(spin[0], spin[1], spin[2]);
    group.add(model);
    group.name = `tape-${entry.id}`;
    const slots = [];
    const labelMap = this.tapeLabel ? this.paintPaperLabel(entry) : null;
    model.traverse((obj) => {
      if (!obj.isMesh) return;
      const source = Array.isArray(obj.material) ? obj.material : [obj.material];
      const cloned = source.map((mat) => {
        const next = modelConfig.tape.forceSmoke ? this.smokeMaterial(0x514e48, 0.5) : mat.clone();
        next.transmission = 0;
        if (next.opacity == null) next.opacity = 1;
        next.transparent = next.opacity < 0.999;
        if (obj.geometry === this.tapeLabel?.geometry) this.projectPaperLabel(next, labelMap);
        return next;
      });
      obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
      cloned.forEach((mat) => slots.push({ mat, base: mat.opacity }));
      obj.userData.tapeIndex = index;
      this.pickables.push(obj);
    });
    return { group, slots, labelMap, entry };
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

  tapeLabelProjection(template) {
    const fitted = template.userData.size;
    const { widthRatio, centerXRatio, centerYRatio } = modelConfig.tape.label;
    const centerX = fitted.x * centerXRatio;
    const centerY = fitted.y * centerYRatio;
    const width = fitted.x * widthRatio;
    const paper = this.tapePaper.canvas;
    const height = width * paper.height / paper.width;
    template.updateMatrixWorld(true);
    const front = new THREE.Raycaster(
      new THREE.Vector3(centerX, centerY, fitted.z),
      new THREE.Vector3(0, 0, -1),
    ).intersectObject(template, true)[0];
    if (!front) return null;

    const transform = front.object.matrixWorld.clone();
    return {
      geometry: front.object.geometry,
      transform,
      frontNormal: new THREE.Vector3(0, 0, 1)
        .applyMatrix3(new THREE.Matrix3().setFromMatrix4(transform).transpose())
        .normalize(),
      bounds: new THREE.Vector4(centerX - width / 2, centerY - height / 2, width, height),
      minDepth: front.point.z - fitted.z * 0.18,
    };
  }

  projectPaperLabel(material, labelMap) {
    const { transform, frontNormal, bounds, minDepth } = this.tapeLabel;
    // Shade the label directly on the shell, including while the whole cassette fades.
    material.onBeforeCompile = (shader) => {
      shader.uniforms.tapeLabelMap = { value: labelMap };
      shader.uniforms.tapePaperRelief = { value: this.tapePaper.relief };
      shader.uniforms.tapeLabelTransform = { value: transform };
      shader.uniforms.tapeLabelFrontNormal = { value: frontNormal };
      shader.uniforms.tapeLabelBounds = { value: bounds };
      shader.uniforms.tapeLabelMinDepth = { value: minDepth };
      shader.vertexShader = `
        uniform mat4 tapeLabelTransform;
        uniform vec3 tapeLabelFrontNormal;
        varying vec3 vTapeLabelPosition;
        varying vec4 vTapeLabelFront;
        ${shader.vertexShader}
      `.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vTapeLabelPosition = (tapeLabelTransform * vec4(transformed, 1.0)).xyz;
        vTapeLabelFront = vec4(normalize(normalMatrix * tapeLabelFrontNormal), dot(objectNormal, tapeLabelFrontNormal));
      `);
      shader.fragmentShader = `
        uniform sampler2D tapeLabelMap;
        uniform sampler2D tapePaperRelief;
        uniform vec4 tapeLabelBounds;
        uniform float tapeLabelMinDepth;
        varying vec3 vTapeLabelPosition;
        varying vec4 vTapeLabelFront;
        ${shader.fragmentShader}
      `.replace('#include <map_fragment>', `
        #include <map_fragment>
        vec2 tapeLabelUv = (vTapeLabelPosition.xy - tapeLabelBounds.xy) / tapeLabelBounds.zw;
        vec4 paper = texture2D(tapeLabelMap, tapeLabelUv);
        float paperCoverage = 0.0;
        if (vTapeLabelPosition.z > tapeLabelMinDepth && vTapeLabelFront.w > 0.0
            && all(greaterThanEqual(tapeLabelUv, vec2(0.0)))
            && all(lessThanEqual(tapeLabelUv, vec2(1.0)))) {
          paperCoverage = paper.a;
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, paper.rgb, paperCoverage);
      `).replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.94, paperCoverage);
      `).replace('#include <metalnessmap_fragment>', `
        #include <metalnessmap_fragment>
        metalnessFactor *= 1.0 - paperCoverage;
      `).replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        // Light the paper's relief independently of the old molded lettering underneath.
        vec3 flatPaperNormal = normalize(vTapeLabelFront.xyz);
        float paperHeight = texture2D(tapePaperRelief, tapeLabelUv).r;
        vec3 paperX = dFdx(-vViewPosition);
        vec3 paperY = dFdy(-vViewPosition);
        vec3 paperU = cross(paperY, flatPaperNormal);
        vec3 paperV = cross(flatPaperNormal, paperX);
        float paperDet = dot(paperX, paperU);
        vec3 paperSlope = sign(paperDet) * (paperU * dFdx(paperHeight) + paperV * dFdy(paperHeight));
        vec3 paperNormal = normalize(max(abs(paperDet), 1e-8) * flatPaperNormal - paperSlope * 0.0022);
        normal = normalize(mix(normal, paperNormal, paperCoverage));
        nonPerturbedNormal = normalize(mix(nonPerturbedNormal, flatPaperNormal, paperCoverage));
      `);
    };
  }

  paintPaperLabel(entry, texture) {
    const canvas = texture?.image || document.createElement('canvas');
    const paper = this.tapePaper.canvas;
    canvas.width = paper.width;
    canvas.height = paper.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(paper, 0, 0);
    ctx.fillStyle = 'rgba(130, 48, 34, 0.83)';
    ctx.fillRect(36, 36, canvas.width - 72, 8);
    ctx.fillStyle = 'rgba(60, 47, 33, 0.28)';
    ctx.fillRect(195, 82, 2, 118);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(32, 26, 20, 0.94)';
    ctx.font = '500 108px "JetBrains Mono", monospace';
    ctx.fillText(reelNumber(entry), 36, 146);
    const titleX = 226;
    const title = titleOf(entry);
    let size = 64;
    const max = canvas.width - titleX - 36;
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
    ctx.fillText(shown, titleX, 146);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.roundRect(0, 0, canvas.width, canvas.height, 13);
    ctx.fill();

    const map = texture || new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = this.maxAniso;
    map.needsUpdate = true;
    return map;
  }

  refreshLabels(tapes) {
    for (const tape of tapes) {
      if (tape.labelMap) this.paintPaperLabel(tape.entry, tape.labelMap);
      else if (tape.labelMat) {
        tape.labelMat.map.dispose();
        tape.labelMat.map = this.labelTexture(tape.entry);
        tape.labelMat.needsUpdate = true;
      }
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
    ctx.fillText(reelNumber(entry), 28, 78);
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
}
