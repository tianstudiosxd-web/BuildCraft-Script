import * as THREE from 'three';

function createPixelCanvas(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  return canvas;
}

function makeNearestTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Warm classic Minecraft Steve skin palette matching reference framing
const SKIN_BASE = '#a87153';
const SKIN_LIGHT = '#b67e5f';
const SKIN_MID = '#9c6649';
const SKIN_DARK = '#8d593e';
const SKIN_DEEP = '#7d4d34';
const SLEEVE_BASE = '#00a0a0';
const SLEEVE_DARK = '#008282';

function drawArmFace(ctx: CanvasRenderingContext2D, seed: number, shaded: boolean): void {
  // 4x12 texture: full warm skin forearm rising cleanly from the bottom edge of the screen
  for (let y = 0; y < 11; y++) {
    for (let x = 0; x < 4; x++) {
      const h = ((x * 31 + y * 17 + seed * 13) % 19) / 19;
      let col = shaded ? SKIN_DARK : SKIN_BASE;
      if (y === 0) {
        // Subtle fingertip/palm edge highlight
        col = shaded ? SKIN_MID : SKIN_LIGHT;
      } else if (y === 1 && (x === 1 || x === 2) && !shaded) {
        col = SKIN_LIGHT;
      } else if (y === 2 && x === 2 && !shaded) {
        col = SKIN_MID;
      } else if (y === 4 && x === 1 && !shaded) {
        col = SKIN_MID;
      } else if (h < 0.22) {
        col = shaded ? SKIN_DEEP : SKIN_MID;
      } else if (h > 0.80) {
        col = shaded ? SKIN_MID : SKIN_LIGHT;
      }
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  for (let x = 0; x < 4; x++) {
    ctx.fillStyle = x % 2 === 0 ? SLEEVE_BASE : SLEEVE_DARK;
    ctx.fillRect(x, 11, 1, 1);
  }
}

function drawCap(ctx: CanvasRenderingContext2D, isFist: boolean): void {
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const border = x === 0 || x === 3 || y === 0 || y === 3;
      if (isFist) {
        // Subtle open-palm pixel shading facing straight ahead (-Z)
        ctx.fillStyle = border
          ? SKIN_DEEP
          : y === 0
          ? SKIN_LIGHT
          : (x + y) % 2 === 0
          ? SKIN_MID
          : SKIN_BASE;
      } else {
        ctx.fillStyle = border ? SLEEVE_DARK : SLEEVE_BASE;
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

export interface FirstPersonHandController {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  triggerSwing: () => void;
  resetEquip: () => void;
  resize: (aspect: number) => void;
  update: (dt: number, moveSpeedRatio: number, isGrounded: boolean, isSneaking: boolean) => void;
  dispose: () => void;
}

const DEG2RAD = Math.PI / 180;
const SWING_DURATION = 0.28;
const HAND_CAM_FOV = 70;
const HAND_DEPTH = 0.72;
const TAN_HALF_FOV = Math.tan((HAND_CAM_FOV * 0.5) * DEG2RAD);

export function createFirstPersonHand(initialAspect: number): FirstPersonHandController {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(HAND_CAM_FOV, Math.max(initialAspect, 0.1), 0.05, 10);

  // Clean crisp directional shading (brighter top face, shaded inner left side)
  const hemi = new THREE.HemisphereLight('#f5efe8', '#68594f', 0.86);
  scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff5e4', 0.76);
  key.position.set(1.4, 2.6, 1.6);
  scene.add(key);

  const frontTex = makeNearestTexture(createPixelCanvas(4, 12, (ctx) => drawArmFace(ctx, 1, false)));
  const leftTex = makeNearestTexture(createPixelCanvas(4, 12, (ctx) => drawArmFace(ctx, 3, true)));
  const rightTex = makeNearestTexture(createPixelCanvas(4, 12, (ctx) => drawArmFace(ctx, 5, false)));
  const backTex = makeNearestTexture(createPixelCanvas(4, 12, (ctx) => drawArmFace(ctx, 7, true)));
  const topTex = makeNearestTexture(createPixelCanvas(4, 4, (ctx) => drawCap(ctx, true)));
  const bottomTex = makeNearestTexture(createPixelCanvas(4, 4, (ctx) => drawCap(ctx, false)));

  const matOpts = { roughness: 0.96, metalness: 0.0 };
  const materials = [
    new THREE.MeshStandardMaterial({ map: rightTex, ...matOpts }),  // +x outer
    new THREE.MeshStandardMaterial({ map: leftTex, ...matOpts }),   // -x inner (shaded left face)
    new THREE.MeshStandardMaterial({ map: topTex, ...matOpts }),    // +y open palm/tip facing forward (-Z)
    new THREE.MeshStandardMaterial({ map: bottomTex, ...matOpts }), // -y base (below bottom edge)
    new THREE.MeshStandardMaterial({ map: frontTex, ...matOpts }),  // +z upper broad face
    new THREE.MeshStandardMaterial({ map: backTex, ...matOpts }),   // -z underside
  ];

  // Classic chunky Minecraft right arm extended forward with slightly broader palm silhouette
  const armGeo = new THREE.BoxGeometry(0.25, 0.50, 0.22);
  const armMesh = new THREE.Mesh(armGeo, materials);
  armMesh.position.set(0, 0, 0);

  // Straight-forward rest angle: reaches truly ahead (-Z) from bottom edge, not sideways from corner
  const armPivot = new THREE.Group();
  armPivot.rotation.order = 'YXZ';
  armPivot.rotation.set(-1.24, 0.14, 0.06);
  armPivot.add(armMesh);

  const swingGroup = new THREE.Group();
  swingGroup.rotation.order = 'YXZ';
  swingGroup.add(armPivot);
  scene.add(swingGroup);

  let swingTime = 0;
  let isSwinging = false;
  let bobPhase = 0;
  let bobAmp = 0;
  let equipProgress = 0;
  let idleTime = 0;

  const applyPose = () => {
    const equipEase = 1 - Math.pow(1 - equipProgress, 3);
    const equipOffset = -(1 - equipEase) * 0.36;

    // Anchor along the BOTTOM edge (right of center), keeping identical framing on phone/tablet/desktop
    const halfH = HAND_DEPTH * TAN_HALF_FOV;
    const halfW = halfH * camera.aspect;
    const baseX = halfW * 0.56;
    const baseY = -halfH * 0.88;
    const armScale = Math.min(1, Math.max(0.72, camera.aspect / 1.15));
    armPivot.scale.setScalar(armScale);

    // Authentic Minecraft 6-tick swing curve (forward thrust, inward sweep, subtle dip)
    const p = isSwinging ? Math.min(1, swingTime / SWING_DURATION) : 0;
    const sqrtP = Math.sqrt(p);
    const f = Math.sin(sqrtP * Math.PI);
    const f2 = Math.sin(p * Math.PI);
    const f3 = Math.sin(p * p * Math.PI);

    const swingTx = -0.18 * f;
    const swingTy = 0.20 * Math.sin(sqrtP * Math.PI * 2) - 0.04 * f2;
    const swingTz = -0.24 * f2;

    const swingRotX = -0.34 * f;
    const swingRotY = 0.52 * f;
    const swingRotZ = -0.18 * f3;

    // Gentle walking bobbing synced to movement
    const bobX = -Math.sin(bobPhase) * 0.020 * bobAmp;
    const bobY = -Math.abs(Math.cos(bobPhase)) * 0.028 * bobAmp;
    const idleY = Math.sin(idleTime * 1.7) * 0.004;

    swingGroup.position.set(
      baseX + swingTx + bobX,
      baseY + equipOffset + swingTy + bobY + idleY,
      -HAND_DEPTH + swingTz,
    );
    swingGroup.rotation.set(swingRotX, swingRotY, swingRotZ);
  };

  applyPose();

  return {
    scene,
    camera,
    triggerSwing() {
      isSwinging = true;
      swingTime = 0;
    },
    resetEquip() {
      equipProgress = 0;
      isSwinging = false;
      swingTime = 0;
      bobPhase = 0;
      bobAmp = 0;
      applyPose();
    },
    resize(aspect: number) {
      camera.aspect = Math.max(aspect, 0.1);
      camera.updateProjectionMatrix();
      applyPose();
    },
    update(dt: number, moveSpeedRatio: number, isGrounded: boolean, isSneaking: boolean) {
      idleTime += dt;
      if (equipProgress < 1) {
        equipProgress = Math.min(1, equipProgress + dt * 4.2);
      }

      const targetBob = isGrounded ? Math.min(1, moveSpeedRatio) * (isSneaking ? 0.5 : 1) : 0;
      bobAmp = THREE.MathUtils.damp(bobAmp, targetBob, 10, dt);
      if (moveSpeedRatio > 0.05 && isGrounded) {
        bobPhase += dt * (isSneaking ? 5.0 : 9.2) * Math.min(1.25, moveSpeedRatio);
      }

      if (isSwinging) {
        swingTime += dt;
        if (swingTime >= SWING_DURATION) {
          isSwinging = false;
          swingTime = 0;
        }
      }

      applyPose();
    },
    dispose() {
      armGeo.dispose();
      materials.forEach((m) => m.dispose());
      frontTex.dispose();
      leftTex.dispose();
      rightTex.dispose();
      backTex.dispose();
      topTex.dispose();
      bottomTex.dispose();
    },
  };
}
