import * as THREE from 'three';
import { buildBlockObject, getBlockConnectMap } from './blocks';
import { subscribeRealTextureUpdates } from './mcRealTextures';
import { parseBlockKey } from './scriptGenerator';
import type { StructureTemplate } from './templates';

const PREVIEW_WIDTH = 420;
const PREVIEW_HEIGHT = 280;

const previewCache = new Map<string, string>();
const listeners = new Set<() => void>();
let renderTimer: number | null = null;
let texUnsub: (() => void) | null = null;
let activeTemplates: readonly StructureTemplate[] = [];
let webglFailed = false;

function fitCameraToBox(
  camera: THREE.PerspectiveCamera,
  box: THREE.Box3,
  viewDir: [number, number, number],
  padding = 1.1,
) {
  const center = new THREE.Vector3();
  box.getCenter(center);
  const size = new THREE.Vector3();
  box.getSize(size);

  const forward = new THREE.Vector3(viewDir[0], viewDir[1], viewDir[2]).normalize();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(worldUp, forward).normalize();
  const up = new THREE.Vector3().crossVectors(forward, right).normalize();

  const corners = [
    new THREE.Vector3(box.min.x, box.min.y, box.min.z),
    new THREE.Vector3(box.min.x, box.min.y, box.max.z),
    new THREE.Vector3(box.min.x, box.max.y, box.min.z),
    new THREE.Vector3(box.min.x, box.max.y, box.max.z),
    new THREE.Vector3(box.max.x, box.min.y, box.min.z),
    new THREE.Vector3(box.max.x, box.min.y, box.max.z),
    new THREE.Vector3(box.max.x, box.max.y, box.min.z),
    new THREE.Vector3(box.max.x, box.max.y, box.max.z),
  ];

  const halfFovV = THREE.MathUtils.degToRad(camera.fov * 0.5);
  const tanV = Math.tan(halfFovV);
  const tanH = tanV * camera.aspect;

  let requiredDist = 1;
  const rel = new THREE.Vector3();
  for (const c of corners) {
    rel.subVectors(c, center);
    const px = Math.abs(rel.dot(right));
    const py = Math.abs(rel.dot(up));
    const pz = rel.dot(forward);
    const distV = (py * padding) / tanV + pz;
    const distH = (px * padding) / tanH + pz;
    if (distV > requiredDist) requiredDist = distV;
    if (distH > requiredDist) requiredDist = distH;
  }

  camera.position.copy(center).addScaledVector(forward, requiredDist);
  camera.lookAt(center);
  camera.near = Math.max(0.25, requiredDist - size.length() * 1.5);
  camera.far = requiredDist + size.length() * 2.5 + 40;
  camera.updateProjectionMatrix();
}

function notifyListeners() {
  for (const cb of listeners) {
    cb();
  }
}

function renderBatch(templates: readonly StructureTemplate[]) {
  if (webglFailed || templates.length === 0) return;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'default',
    });
  } catch {
    webglFailed = true;
    notifyListeners();
    return;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.82;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(1);
  renderer.setSize(PREVIEW_WIDTH, PREVIEW_HEIGHT, false);
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);

  try {
    for (const template of templates) {
      const scene = new THREE.Scene();

      const camera = new THREE.PerspectiveCamera(34, PREVIEW_WIDTH / PREVIEW_HEIGHT, 0.25, 300);

      const hemi = new THREE.HemisphereLight('#d6eaff', '#5c6b50', 0.72);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight('#fff0d2', 1.05);
      keyLight.position.set(22, 34, 24);
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight('#9bc1ec', 0.44);
      fillLight.position.set(-20, 16, -18);
      scene.add(fillLight);

      const backLight = new THREE.DirectionalLight('#d7e7f9', 0.28);
      backLight.position.set(-14, 12, 22);
      scene.add(backLight);

      const blocksGroup = new THREE.Group();
      const connectMap = getBlockConnectMap(template.blocks);
      for (const [key, rawId] of Object.entries(template.blocks)) {
        const [x, y, z] = parseBlockKey(key);
        const connect = connectMap.get(key) ?? 'none';
        const obj = buildBlockObject(rawId, key, x, y, z, maxAniso, false, connect);
        blocksGroup.add(obj);
      }
      scene.add(blocksGroup);
      blocksGroup.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(blocksGroup);
      if (box.isEmpty()) {
        box.set(new THREE.Vector3(-4, 0, -4), new THREE.Vector3(4, 6, 4));
      }

      const footprint = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
      const padCenter = new THREE.Vector3();
      box.getCenter(padCenter);
      const padGeo = new THREE.CylinderGeometry(footprint * 0.56, footprint * 0.59, 0.16, 28);
      const padMat = new THREE.MeshBasicMaterial({
        color: '#5a8354',
        transparent: true,
        opacity: 0.3,
      });
      const padMesh = new THREE.Mesh(padGeo, padMat);
      padMesh.position.set(padCenter.x, box.min.y - 0.1, padCenter.z);
      scene.add(padMesh);

      fitCameraToBox(camera, box, template.previewViewDir, 1.08);

      renderer.clear();
      renderer.render(scene, camera);
      const url = renderer.domElement.toDataURL('image/png');
      previewCache.set(template.id, url);

      padGeo.dispose();
      padMat.dispose();
      scene.remove(blocksGroup);
    }
  } finally {
    renderer.dispose();
    try {
      renderer.getContext().getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      // Ignore context loss helper errors
    }
  }

  notifyListeners();
}

let rerenderCount = 0;
const MAX_TEXTURE_RERENDERS = 12;

function scheduleRerender() {
  if (activeTemplates.length === 0) return;
  if (rerenderCount >= MAX_TEXTURE_RERENDERS) return;
  if (renderTimer !== null) {
    window.clearTimeout(renderTimer);
  }
  renderTimer = window.setTimeout(() => {
    renderTimer = null;
    rerenderCount += 1;
    renderBatch(activeTemplates);
  }, 280);
}

export function ensureTemplatePreviews(templates: readonly StructureTemplate[]) {
  activeTemplates = templates;

  const missing = templates.filter((t) => !previewCache.has(t.id));
  if (missing.length > 0) {
    rerenderCount = 0;
    renderBatch(missing);
    scheduleRerender();
  }

  if (!texUnsub) {
    texUnsub = subscribeRealTextureUpdates(() => {
      if (listeners.size === 0) return;
      scheduleRerender();
    });
  }
}

export function getTemplatePreviewUrl(templateId: string): string | null {
  return previewCache.get(templateId) ?? null;
}

export function hasTemplatePreviewFailed(): boolean {
  return webglFailed;
}

export function subscribeTemplatePreviews(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
