import * as THREE from 'three';

type SurfaceKind = 'hempcrete' | 'wood' | 'soil' | 'stone' | 'dark-fabric' | 'hemp-linen' | 'thatch' | 'cannabis-flower' | 'cannabis-leaf';

interface SurfaceMaps {
  color: THREE.Texture;
  roughness: THREE.Texture;
  height: THREE.Texture;
}

const mapCache = new Map<SurfaceKind, SurfaceMaps>();
const materialCache = new Map<SurfaceKind, THREE.MeshStandardMaterial>();
const SIZE = 256;

/** Clamp all cached procedural maps to the real renderer limit after WebGL
 * context creation. This keeps module-level material caches safe on low-end GPUs. */
export function applyProceduralTextureCapabilities(maxAnisotropy: number): void {
  const safeMaximum = Number.isFinite(maxAnisotropy) && maxAnisotropy >= 1
    ? Math.floor(maxAnisotropy)
    : 1;
  for (const maps of mapCache.values()) {
    for (const texture of [maps.color, maps.roughness, maps.height]) {
      const next = Math.min(texture.anisotropy || 1, safeMaximum);
      if (texture.anisotropy !== next) {
        texture.anisotropy = next;
        texture.needsUpdate = true;
      }
    }
  }
}

function seeded(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

function makeCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context unavailable for procedural material generation');
  return { canvas, context };
}

function fallbackTexture(r: number, g: number, b: number, colorMap = false) {
  const texture = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1, THREE.RGBAFormat);
  if (colorMap) texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function neutralMaps(): SurfaceMaps {
  return {
    color: fallbackTexture(150, 145, 125, true),
    roughness: fallbackTexture(232, 232, 232),
    height: fallbackTexture(128, 128, 128),
  };
}

function buildMaps(kind: SurfaceKind): SurfaceMaps {
  const cached = mapCache.get(kind);
  if (cached) return cached;

  // Keep the module safe in SSR, tests and tooling where a DOM canvas is not available.
  if (typeof document === 'undefined') {
    const neutral = neutralMaps();
    mapCache.set(kind, neutral);
    return neutral;
  }

  // Some embedded browsers expose document/canvas but deny a 2D context.
  // Falling back to neutral DataTextures is preferable to throwing during
  // module import and crashing the entire React Three Fiber scene.
  let color: ReturnType<typeof makeCanvas>;
  let roughness: ReturnType<typeof makeCanvas>;
  let height: ReturnType<typeof makeCanvas>;
  try {
    color = makeCanvas();
    roughness = makeCanvas();
    height = makeCanvas();
  } catch (error) {
    console.warn('[GANJA DYNASTY] Canvas 2D indisponible, textures PBR neutres utilisées.', error);
    const neutral = neutralMaps();
    mapCache.set(kind, neutral);
    return neutral;
  }
  const random = seeded(kind.length * 7919 + SIZE * 17);
  const palettes: Record<SurfaceKind, { base: string; fiber: string; shade: string; rough: number }> = {
    hempcrete: { base: '#a99b78', fiber: '#d1c29b', shade: '#73684f', rough: 232 },
    wood: { base: '#76583c', fiber: '#a27a50', shade: '#3e2d20', rough: 218 },
    soil: { base: '#3d4230', fiber: '#697047', shade: '#252a20', rough: 246 },
    stone: { base: '#777568', fiber: '#aaa894', shade: '#49483f', rough: 246 },
    'dark-fabric': { base: '#111713', fiber: '#303a31', shade: '#080b09', rough: 236 },
    'hemp-linen': { base: '#b9ae91', fiber: '#e1d6b8', shade: '#81775e', rough: 246 },
    thatch: { base: '#686747', fiber: '#a29a65', shade: '#3d402c', rough: 242 },
    'cannabis-flower': { base: '#526f36', fiber: '#a0ae63', shade: '#273f25', rough: 226 },
    'cannabis-leaf': { base: '#315f2e', fiber: '#76964a', shade: '#1d3d24', rough: 238 },
  };
  const palette = palettes[kind];

  color.context.fillStyle = palette.base;
  color.context.fillRect(0, 0, SIZE, SIZE);
  roughness.context.fillStyle = `rgb(${palette.rough},${palette.rough},${palette.rough})`;
  roughness.context.fillRect(0, 0, SIZE, SIZE);
  height.context.fillStyle = 'rgb(128,128,128)';
  height.context.fillRect(0, 0, SIZE, SIZE);

  if (kind === 'cannabis-flower') {
    // Fine bracts, capillary-like veins and frosty gland specks break the plastic look.
    for (let i = 0; i < 5200; i += 1) {
      const x = random() * SIZE;
      const y = random() * SIZE;
      const radius = 0.35 + random() * 1.65;
      const warm = random() > 0.88;
      color.context.globalAlpha = 0.12 + random() * 0.42;
      color.context.fillStyle = warm ? '#c08a45' : (random() > 0.52 ? palette.fiber : palette.shade);
      color.context.beginPath();
      color.context.ellipse(x, y, radius * (0.65 + random() * 0.8), radius, random() * Math.PI, 0, Math.PI * 2);
      color.context.fill();

      const bump = Math.round(92 + random() * 104);
      height.context.globalAlpha = 0.28 + random() * 0.42;
      height.context.fillStyle = `rgb(${bump},${bump},${bump})`;
      height.context.beginPath();
      height.context.arc(x, y, radius * 0.8, 0, Math.PI * 2);
      height.context.fill();
      const rough = Math.round(175 + random() * 76);
      roughness.context.globalAlpha = 0.22;
      roughness.context.fillStyle = `rgb(${rough},${rough},${rough})`;
      roughness.context.fillRect(x, y, 2, 2);
    }
    // Sparse amber pistil fibres; restrained so the surface remains predominantly green.
    for (let i = 0; i < 92; i += 1) {
      const x = random() * SIZE;
      const y = random() * SIZE;
      color.context.globalAlpha = 0.3 + random() * 0.45;
      color.context.strokeStyle = random() > 0.35 ? '#c47b3e' : '#dfa65a';
      color.context.lineWidth = 0.6 + random() * 1.1;
      color.context.beginPath();
      color.context.moveTo(x, y);
      color.context.quadraticCurveTo(x + (random() - 0.5) * 7, y - 4, x + (random() - 0.5) * 13, y - 8 - random() * 8);
      color.context.stroke();
    }
  } else if (kind === 'cannabis-leaf') {
    // Longitudinal midrib and delicate branching veins for leaflets.
    color.context.globalAlpha = 0.48;
    color.context.strokeStyle = '#9fb66c';
    color.context.lineWidth = 1.2;
    color.context.beginPath();
    color.context.moveTo(SIZE * 0.5, SIZE * 0.96);
    color.context.quadraticCurveTo(SIZE * 0.46, SIZE * 0.5, SIZE * 0.5, SIZE * 0.04);
    color.context.stroke();
    for (let i = 0; i < 22; i += 1) {
      const y = SIZE * (0.12 + i * 0.035);
      const side = i % 2 ? 1 : -1;
      color.context.globalAlpha = 0.2 + random() * 0.2;
      color.context.strokeStyle = palette.fiber;
      color.context.lineWidth = 0.45 + random() * 0.45;
      color.context.beginPath();
      color.context.moveTo(SIZE * 0.5, y);
      color.context.quadraticCurveTo(SIZE * (0.5 + side * 0.16), y - 5, SIZE * (0.5 + side * 0.3), y - 10);
      color.context.stroke();
    }
    for (let i = 0; i < 750; i += 1) {
      const x = random() * SIZE;
      const y = random() * SIZE;
      color.context.globalAlpha = 0.12;
      color.context.fillStyle = random() > 0.5 ? palette.fiber : palette.shade;
      color.context.fillRect(x, y, 1 + random() * 2, 1 + random() * 2);
      height.context.globalAlpha = 0.3;
      height.context.fillStyle = `rgb(${Math.round(100 + random() * 65)},${Math.round(100 + random() * 65)},${Math.round(100 + random() * 65)})`;
      height.context.fillRect(x, y, 2, 2);
    }
  } else if (kind === 'stone') {
    for (let i = 0; i < 1450; i += 1) {
      const x = random() * SIZE;
      const y = random() * SIZE;
      const radius = 0.7 + random() * 3.2;
      color.context.globalAlpha = 0.12 + random() * 0.18;
      color.context.fillStyle = random() > 0.5 ? palette.fiber : palette.shade;
      color.context.beginPath();
      color.context.ellipse(x, y, radius * 1.4, radius, random() * Math.PI, 0, Math.PI * 2);
      color.context.fill();
      const value = Math.round(112 + random() * 48);
      height.context.globalAlpha = 0.28;
      height.context.fillStyle = `rgb(${value},${value},${value})`;
      height.context.fillRect(x, y, 2, 2);
    }
  } else if (kind === 'wood' || kind === 'thatch') {
    for (let i = 0; i < 165; i += 1) {
      const y = random() * SIZE;
      const x = random() * SIZE;
      const length = 20 + random() * 180;
      const tone = random() > 0.5 ? palette.fiber : palette.shade;
      color.context.strokeStyle = tone;
      color.context.globalAlpha = 0.12 + random() * 0.24;
      color.context.lineWidth = kind === 'wood' ? 0.5 + random() * 2.2 : 1 + random() * 3.2;
      color.context.beginPath();
      color.context.moveTo(x, y);
      color.context.bezierCurveTo(x + length * 0.25, y - 2, x + length * 0.7, y + 2, x + length, y + (random() - 0.5) * 5);
      color.context.stroke();
      const gray = Math.round(92 + random() * 105);
      height.context.strokeStyle = `rgb(${gray},${gray},${gray})`;
      height.context.globalAlpha = 0.55;
      height.context.lineWidth = color.context.lineWidth;
      height.context.beginPath();
      height.context.moveTo(x, y);
      height.context.lineTo(x + length, y);
      height.context.stroke();
      const rough = Math.round(170 + random() * 75);
      roughness.context.strokeStyle = `rgb(${rough},${rough},${rough})`;
      roughness.context.globalAlpha = 0.5;
      roughness.context.lineWidth = 1;
      roughness.context.beginPath();
      roughness.context.moveTo(x, y);
      roughness.context.lineTo(x + length, y);
      roughness.context.stroke();
    }
  } else {
    const count = kind === 'dark-fabric' ? 1700 : (kind === 'hemp-linen' ? 1150 : 680);
    for (let i = 0; i < count; i += 1) {
      const x = random() * SIZE;
      const y = random() * SIZE;
      const length = kind === 'dark-fabric' ? 2 + random() * 5 : (kind === 'hemp-linen' ? 4 + random() * 10 : 3 + random() * 16);
      const angle = kind === 'dark-fabric'
        ? (i % 2 ? Math.PI / 2 : 0)
        : (kind === 'hemp-linen' ? (i % 2 ? Math.PI / 2 : 0) + (random() - 0.5) * 0.16 : random() * Math.PI);
      const tone = random() > 0.5 ? palette.fiber : palette.shade;
      color.context.strokeStyle = tone;
      color.context.globalAlpha = kind === 'dark-fabric' ? 0.12 : (kind === 'hemp-linen' ? 0.13 + random() * 0.12 : 0.2 + random() * 0.22);
      color.context.lineWidth = kind === 'dark-fabric' ? 0.45 : (kind === 'hemp-linen' ? 0.45 + random() * 0.7 : 0.5 + random() * 1.4);
      color.context.beginPath();
      color.context.moveTo(x, y);
      color.context.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
      color.context.stroke();
      const bump = Math.round(92 + random() * 76);
      height.context.fillStyle = `rgb(${bump},${bump},${bump})`;
      height.context.globalAlpha = 0.45;
      height.context.fillRect(x, y, kind === 'dark-fabric' ? 1 : 2, kind === 'dark-fabric' ? 1 : 2);
    }
  }

  color.context.globalAlpha = 1;
  roughness.context.globalAlpha = 1;
  height.context.globalAlpha = 1;
  const colorTexture = new THREE.CanvasTexture(color.canvas);
  colorTexture.colorSpace = THREE.SRGBColorSpace;
  const roughnessTexture = new THREE.CanvasTexture(roughness.canvas);
  const heightTexture = new THREE.CanvasTexture(height.canvas);
  for (const texture of [colorTexture, roughnessTexture, heightTexture]) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    // These generated canvas maps are not periodic; do not repeat them inside a face.
    // Repeating a non-tileable texture creates visible seams across the material.
    texture.repeat.set(1, 1);
    texture.anisotropy = 4;
    texture.needsUpdate = true;
  }
  const result = { color: colorTexture, roughness: roughnessTexture, height: heightTexture };
  mapCache.set(kind, result);
  return result;
}

function material(kind: SurfaceKind, options: { color?: string; roughness?: number; bumpScale?: number; metalness?: number } = {}) {
  const cacheKey = kind;
  if (!options.color && materialCache.has(cacheKey)) return materialCache.get(cacheKey)!;
  const maps = buildMaps(kind);
  const result = new THREE.MeshStandardMaterial({
    color: options.color ?? '#ffffff',
    map: maps.color,
    roughnessMap: maps.roughness,
    bumpMap: maps.height,
    bumpScale: options.bumpScale ?? 0.025,
    roughness: options.roughness ?? 0.92,
    metalness: options.metalness ?? 0,
  });
  if (!options.color) materialCache.set(cacheKey, result);
  return result;
}

/** Shared, deterministic small-scale PBR surfaces. These are an interim web-native pipeline,
 * not a substitute for scanned production texture sets. */
export const hempcreteMaterial = material('hempcrete', { bumpScale: 0.035, roughness: 0.96 });
export const agedWoodMaterial = material('wood', { bumpScale: 0.045, roughness: 0.9 });
export const darkFabricMaterial = material('dark-fabric', { bumpScale: 0.012, roughness: 0.98 });
export const hempLinenMaterial = material('hemp-linen', { bumpScale: 0.014, roughness: 0.99 });
export const soilMaterial = material('soil', { bumpScale: 0.025, roughness: 1 });
export const stoneMaterial = material('stone', { bumpScale: 0.02, roughness: 0.98 });
export const thatchMaterial = material('thatch', { bumpScale: 0.04, roughness: 0.98 });
export const cannabisFlowerMaterial = material('cannabis-flower', { bumpScale: 0.018, roughness: 0.92 });
export const cannabisLeafMaterial = material('cannabis-leaf', { bumpScale: 0.012, roughness: 0.9 });
cannabisLeafMaterial.side = THREE.DoubleSide;
cannabisLeafMaterial.needsUpdate = true;
export const villageGlassMaterial = new THREE.MeshPhysicalMaterial({
  color: '#91a98a', roughness: 0.3, metalness: 0.04, transmission: 0.08,
  transparent: true, opacity: 0.78, depthWrite: false, side: THREE.DoubleSide,
});
