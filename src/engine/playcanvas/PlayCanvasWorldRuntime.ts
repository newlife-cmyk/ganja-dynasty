import { getUnmaskedRenderer, isSoftwareRenderer, requiresLowTierProfile, resolvePlayCanvasPixelRatio } from './deviceInfo';
import type { PlayCanvasWorldSnapshot } from './playCanvasWorldSnapshot';
import {
  getScultaCourierCartCargoLocalPosition,
  getScultaCourierCartCargoMarkerLocalScale,
  getScultaIndustryOutputContainerIds,
  resolveScultaCourierCartVisualPose,
  resolveScultaWorkstationModelKey,
  SCULTA_INDUSTRIAL_VISUAL_PROFILES,
  type ScultaIndustrialModelKey,
} from './playCanvasScultaProfiles';
import { SCULTA_MODEL_ASSETS, type ScultaModelAssetKey } from '../../systems/assets/scultaModelManifest';
import { buildPlayCanvasRegionalWorldLayout } from './playCanvasWorldLayout';
import { PLAYCANVAS_GREENHOUSE_LAYOUT } from './playCanvasGreenhouseLayout';
import { getPlayCanvasShipmentPose } from './playCanvasShipmentPath';
import { advancePlayCanvasResidentMotion, createPlayCanvasResidentMotion, type PlayCanvasResidentMotion } from './playCanvasResidentMotion';
import { createWorldForestLayout } from '../../world/forestLayout';
import { getVillageArrival } from '../../world/travelRoutes';
import { getPlayCanvasCameraYawForLocation } from './playCanvasCameraOrientation';
import {
  PLAYER_COLLIDER,
  BUD_VISUAL_SCALE,
  PLAYER_MOVEMENT,
  PLAYER_ROOT_SPAWN_Y,
  WORLD_SURFACE_Y,
} from '../../systems/assets/worldScaleConstants';
import {
  clearInput,
  createInputState,
  pressInput,
  releaseInput,
} from '../../systems/input/inputState';
import { shortestAngleDelta } from '../../entities/player/movement';
import { getBudGaitPose } from '../../entities/player/budRig';
import { crossedPortal, WORLD_PORTALS } from '../../world/worldNavigation';
import {
  calculatePlayCanvasPlayerVelocity,
  createPlayCanvasPlayerMotionState,
} from './playCanvasPlayerMovement';
import type {
  AppBase,
  Entity as PlayCanvasEntity,
  StandardMaterial as PcStandardMaterial,
  Texture as PcTexture,
} from 'playcanvas';

export type RenderQuality = 'low' | 'balanced' | 'high';
export type RendererStatus = {
  phase: 'starting' | 'device-ready' | 'loading-world' | 'warming-up' | 'ready' | 'error';
  message: string;
  backend?: string;
  gpu?: string;
  fps?: number;
  quality?: RenderQuality;
  pixelRatio?: number;
  targetPixelRatio?: number;
  drawCalls?: number;
  primitiveCount?: number;
  frameP95Ms?: number;
  cpuRenderMs?: number;
  gpuFrameMs?: number;
  gpuMemoryMb?: number;
  gpuTextureMemoryMb?: number;
  loadedAssets?: number;
  totalAssets?: number;
  warmupFrames?: number;
  runtimeConstrained?: boolean;
};

export type PlayCanvasInteractionTarget =
  | { kind: 'item'; id: string }
  | { kind: 'resident'; id: string }
  | { kind: 'container'; id: string }
  | { kind: 'workstation'; id: string }
  | { kind: 'crop'; id: string; plotId: string; stage: PlayCanvasWorldSnapshot['crops'][number]['stage'] }
  | { kind: 'greenhouse-valve'; id: 'serre7-greenhouse-valve' };

export type PlayCanvasWorldHandle = {
  app: AppBase;
  setQuality: (quality: RenderQuality) => void;
  setCameraYaw: (yawRadians: number) => void;
  updateWorld: (snapshot: PlayCanvasWorldSnapshot) => void;
  destroy: () => void;
};

const QUALITY = {
  low: {
    pixelRatio: 1,
    shadowResolution: 1024,
    cascades: 1,
    shadowType: 'pcf1',
    shadowDistance: 86,
    renderScale: 0.82,
    ssao: false,
    ssaoSamples: 4,
    ssaoIntensity: 0.22,
    taa: true,
    bloom: 0.002,
    volumetricClouds: false,
  },
  balanced: {
    pixelRatio: 1.15,
    shadowResolution: 2048,
    cascades: 2,
    shadowType: 'pcf3',
    shadowDistance: 132,
    renderScale: 0.94,
    ssao: true,
    ssaoSamples: 8,
    ssaoIntensity: 0.3,
    taa: true,
    bloom: 0.006,
    volumetricClouds: false,
  },
  high: {
    pixelRatio: 1.5,
    shadowResolution: 2048,
    cascades: 4,
    shadowType: 'pcf5',
    shadowDistance: 178,
    renderScale: 1,
    ssao: true,
    ssaoSamples: 16,
    ssaoIntensity: 0.38,
    taa: true,
    bloom: 0.01,
    volumetricClouds: true,
  },
} as const;



type RuntimePc = typeof import('playcanvas');
type DynamicSkyRuntime = {
  light: unknown;
  azimuth: number;
  elevation: number;
  sunIntensity: number;
  cloudType: string;
  cloudCoverage: number;
  cloudQuality: number;
  atlasSize: number;
  cloudHeight: number;
  cloudThickness: number;
  cloudResolution: number;
  haze: boolean;
  hazeDensity: number;
  hazeHeight: number;
  hazeBaseHeight: number;
  lighting: boolean;
  lightingInterpolation: boolean;
  lightingResolution: number;
  destroy: () => void;
};
type RenderContainer = {
  instantiateRenderEntity: (options?: { castShadows?: boolean; receiveShadows?: boolean }) => PlayCanvasEntity;
};

type SurfaceMaps = {
  packedEarthColor: PcTexture;
  packedEarthNormal: PcTexture;
  packedEarthRoughness: PcTexture;
  cobbleColor: PcTexture;
  cobbleNormal: PcTexture;
  cobbleRoughness: PcTexture;
  gravelColor: PcTexture;
  gravelNormal: PcTexture;
  gravelRoughness: PcTexture;
  stoneColor: PcTexture;
  stoneNormal: PcTexture;
  stoneRoughness: PcTexture;
  timberColor: PcTexture;
  timberNormal: PcTexture;
  timberRoughness: PcTexture;
  thatchColor: PcTexture;
  thatchNormal: PcTexture;
  thatchRoughness: PcTexture;
  hempPlasterColor: PcTexture;
  hempPlasterNormal: PcTexture;
  hempPlasterRoughness: PcTexture;
  ironColor: PcTexture;
  ironNormal: PcTexture;
  ironRoughness: PcTexture;
  serviceTrackColor: PcTexture;
  serviceTrackNormal: PcTexture;
  serviceTrackRoughness: PcTexture;
};

function colour(pc: RuntimePc, hex: string) {
  const value = Number.parseInt(hex.replace('#', ''), 16);
  return new pc.Color(((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255);
}

function makeMaterial(pc: RuntimePc, hex: string, gloss = 0.08): PcStandardMaterial {
  const material = new pc.StandardMaterial();
  material.diffuse = colour(pc, hex);
  material.gloss = gloss;
  material.update();
  return material;
}

function makeMappedMaterial(
  pc: RuntimePc,
  hex: string,
  diffuseMap: PcTexture,
  normalMap: PcTexture,
  roughnessMap: PcTexture,
  tiling: [number, number],
  metalness = 0,
): PcStandardMaterial {
  const material = makeMaterial(pc, hex, 1);
  material.useMetalness = true;
  material.metalness = metalness;
  material.diffuseMap = diffuseMap;
  material.normalMap = normalMap;
  material.glossMap = roughnessMap;
  material.glossInvert = true;
  material.diffuseMapTiling = new pc.Vec2(tiling[0], tiling[1]);
  material.normalMapTiling = new pc.Vec2(tiling[0], tiling[1]);
  material.glossMapTiling = new pc.Vec2(tiling[0], tiling[1]);
  material.bumpiness = 0.62;
  material.update();
  return material;
}

function loadTexture(
  pc: RuntimePc,
  app: AppBase,
  name: string,
  url: string,
  srgb: boolean,
): Promise<PcTexture> {
  return new Promise((resolve, reject) => {
    const asset = new pc.Asset(name, 'texture', { url }, { srgb, mipmaps: true });
    app.assets.add(asset);
    asset.once('load', () => {
      const texture = asset.resource as PcTexture | null;
      if (!texture) {
        reject(new Error(`Texture ${name} chargée sans ressource GPU.`));
        return;
      }
      texture.name = name;
      texture.addressU = pc.ADDRESS_REPEAT;
      texture.addressV = pc.ADDRESS_REPEAT;
      texture.anisotropy = 4;
      resolve(texture);
    });
    asset.once('error', (error: unknown) => reject(error instanceof Error ? error : new Error(`Impossible de charger ${url}`)));
    app.assets.load(asset);
  });
}

async function loadSurfaceMaps(pc: RuntimePc, app: AppBase, onProgress: (loaded: number, total: number) => void): Promise<SurfaceMaps> {
  // Complete PBR manifest: base color (sRGB), normal and roughness (linear).
  // Roughness maps are fed through PlayCanvas glossInvert rather than being
  // mistaken for gloss maps. Every source map is decoded before the scene starts.
  type SurfaceMapManifestEntry = readonly [key: keyof SurfaceMaps, name: string, url: string, srgb: boolean];
  const manifest: readonly SurfaceMapManifestEntry[] = [
    ['packedEarthColor', 'Packed earth · color', '/textures/village/roads/packed-earth-color.png', true],
    ['packedEarthNormal', 'Packed earth · normal', '/textures/village/roads/packed-earth-normal.png', false],
    ['packedEarthRoughness', 'Packed earth · roughness', '/textures/village/roads/packed-earth-roughness.png', false],
    ['cobbleColor', 'Cobble · color', '/textures/village/roads/cobble-color.png', true],
    ['cobbleNormal', 'Cobble · normal', '/textures/village/roads/cobble-normal.png', false],
    ['cobbleRoughness', 'Cobble · roughness', '/textures/village/roads/cobble-roughness.png', false],
    ['gravelColor', 'Gravel · color', '/textures/village/roads/gravel-color.png', true],
    ['gravelNormal', 'Gravel · normal', '/textures/village/roads/gravel-normal.png', false],
    ['gravelRoughness', 'Gravel · roughness', '/textures/village/roads/gravel-roughness.png', false],
    ['serviceTrackColor', 'Service track · color', '/textures/village/roads/service-track-color.png', true],
    ['serviceTrackNormal', 'Service track · normal', '/textures/village/roads/service-track-normal.png', false],
    ['serviceTrackRoughness', 'Service track · roughness', '/textures/village/roads/service-track-roughness.png', false],
    ['stoneColor', 'Stone · color', '/textures/village/stone.png', true],
    ['stoneNormal', 'Stone · normal', '/textures/village/stone-normal.png', false],
    ['stoneRoughness', 'Stone · roughness', '/textures/village/stone-roughness.png', false],
    ['timberColor', 'Weathered timber · color', '/textures/village/weathered-wood.png', true],
    ['timberNormal', 'Weathered timber · normal', '/textures/village/weathered-wood-normal.png', false],
    ['timberRoughness', 'Weathered timber · roughness', '/textures/village/weathered-wood-roughness.png', false],
    ['thatchColor', 'Thatch · color', '/textures/village/thatch.png', true],
    ['thatchNormal', 'Thatch · normal', '/textures/village/thatch-normal.png', false],
    ['thatchRoughness', 'Thatch · roughness', '/textures/village/thatch-roughness.png', false],
    ['hempPlasterColor', 'Hemp plaster · color', '/textures/village/hemp-plaster.png', true],
    ['hempPlasterNormal', 'Hemp plaster · normal', '/textures/village/hemp-plaster-normal.png', false],
    ['hempPlasterRoughness', 'Hemp plaster · roughness', '/textures/village/hemp-plaster-roughness.png', false],
    ['ironColor', 'Iron · color', '/textures/village/iron.png', true],
    ['ironNormal', 'Iron · normal', '/textures/village/iron-normal.png', false],
    ['ironRoughness', 'Iron · roughness', '/textures/village/iron-roughness.png', false],
  ] as const;

  let loaded = 0;
  const values = await Promise.all(manifest.map(async ([key, name, url, srgb]) => {
    const texture = await loadTexture(pc, app, name, url, srgb);
    loaded += 1;
    onProgress(loaded, manifest.length);
    return [key, texture] as const;
  }));
  return Object.fromEntries(values) as SurfaceMaps;
}

function loadContainer(app: AppBase, url: string, name: string): Promise<RenderContainer> {
  return new Promise((resolve, reject) => {
    app.assets.loadFromUrlAndFilename(url, name, 'container', (error, asset) => {
      if (error || !asset?.resource) {
        reject(error ?? new Error(`Le modèle ${name} ne possède pas de ressource.`));
        return;
      }
      resolve(asset.resource as RenderContainer);
    });
  });
}

function addPrimitive(
  pc: RuntimePc,
  app: AppBase,
  name: string,
  type: 'box' | 'plane' | 'sphere' | 'cylinder' | 'cone' | 'torus',
  position: [number, number, number],
  scale: [number, number, number],
  material: PcStandardMaterial,
  shadows: { cast?: boolean; receive?: boolean } = {},
  batchGroupId?: number,
  parent?: PlayCanvasEntity,
): PlayCanvasEntity {
  const entity = new pc.Entity(name);
  entity.addComponent('render', {
    type,
    material,
    castShadows: shadows.cast ?? false,
    receiveShadows: shadows.receive ?? true,
  });
  if (batchGroupId !== undefined && entity.render) entity.render.batchGroupId = batchGroupId;
  entity.setLocalPosition(position[0], position[1], position[2]);
  entity.setLocalScale(scale[0], scale[1], scale[2]);
  (parent ?? app.root).addChild(entity);
  return entity;
}

function addStaticBoxCollider(
  pc: RuntimePc,
  app: AppBase,
  id: string,
  position: [number, number, number],
  halfExtents: [number, number, number],
  parent?: PlayCanvasEntity,
): PlayCanvasEntity {
  const collider = new pc.Entity(`Physics · ${id}`);
  collider.setLocalPosition(position[0], position[1], position[2]);
  collider.addComponent('collision', {
    type: 'box',
    halfExtents: new pc.Vec3(halfExtents[0], halfExtents[1], halfExtents[2]),
  });
  collider.addComponent('rigidbody', { type: 'static', friction: 0.82, restitution: 0 });
  (parent ?? app.root).addChild(collider);
  return collider;
}

function createCamera(pc: RuntimePc, app: AppBase) {
  const camera = new pc.Entity('Main Camera');
  camera.addComponent('camera', {
    clearColor: new pc.Color(0.55, 0.68, 0.72),
    farClip: 420,
    nearClip: 0.08,
    fov: 56,
    frustumCulling: true,
  });
  app.root.addChild(camera);
  return camera;
}

function createSun(pc: RuntimePc, app: AppBase) {
  const sun = new pc.Entity('Sun · directional key light');
  sun.addComponent('light', {
    type: 'directional',
    color: new pc.Color(1, 0.88, 0.72),
    intensity: 1.55,
    castShadows: true,
    shadowResolution: 2048,
    shadowType: pc.SHADOW_PCF3_32F,
    numCascades: 2,
    cascadeDistribution: 0.42,
    shadowDistance: 145,
    normalOffsetBias: 0.035,
    shadowBias: 0.00035,
  });
  sun.setLocalEulerAngles(48, 28, -24);
  app.root.addChild(sun);
  return sun;
}

function addAuthoredRegionalWorld(
  pc: RuntimePc,
  app: AppBase,
  maps: SurfaceMaps,
  staticBatchGroupId: number,
  cottageModel: RenderContainer,
  treeModel: RenderContainer,
  sceneRoot: PlayCanvasEntity,
) {
  const layout = buildPlayCanvasRegionalWorldLayout();
  const bounds = layout.bounds;
  const minX = bounds.minX;
  const maxX = bounds.maxX;
  const minZ = bounds.minZ;
  const maxZ = bounds.maxZ;
  const centreX = (minX + maxX) / 2;
  const centreZ = (minZ + maxZ) / 2;

  const grass = makeMaterial(pc, '#536d42', 0.035);
  const packedEarth = makeMappedMaterial(pc, '#a18c6c', maps.packedEarthColor, maps.packedEarthNormal, maps.packedEarthRoughness, [24, 20]);
  const cobble = makeMappedMaterial(pc, '#c4bba9', maps.cobbleColor, maps.cobbleNormal, maps.cobbleRoughness, [5, 4]);
  const serviceTrack = makeMappedMaterial(pc, '#9c896d', maps.serviceTrackColor, maps.serviceTrackNormal, maps.serviceTrackRoughness, [3, 16]);
  const stone = makeMappedMaterial(pc, '#aaa596', maps.stoneColor, maps.stoneNormal, maps.stoneRoughness, [2.4, 2.4]);
  const timber = makeMappedMaterial(pc, '#b89d78', maps.timberColor, maps.timberNormal, maps.timberRoughness, [2.2, 1.5]);
  const plaster = makeMappedMaterial(pc, '#d5c7a9', maps.hempPlasterColor, maps.hempPlasterNormal, maps.hempPlasterRoughness, [2.8, 2]);
  const thatch = makeMappedMaterial(pc, '#bfa36e', maps.thatchColor, maps.thatchNormal, maps.thatchRoughness, [2.1, 2]);
  const plotSoil = makeMappedMaterial(pc, '#80694b', maps.packedEarthColor, maps.packedEarthNormal, maps.packedEarthRoughness, [2.1, 2.1]);

  // One regional ground plane covers the authored world bounds. The current
  // source terrain is deliberately flat; heightfield chunks are a later port.
  addPrimitive(
    pc, app, 'Open world terrain · authored bounds', 'plane',
    [centreX, WORLD_SURFACE_Y, centreZ], [bounds.width, 1, bounds.depth], grass,
    { receive: true }, staticBatchGroupId, sceneRoot,
  );
  addStaticBoxCollider(
    pc, app, 'world-ground',
    [centreX, WORLD_SURFACE_Y - 0.17, centreZ],
    [bounds.width * 0.5, 0.17, bounds.depth * 0.5],
    sceneRoot,
  );
  addStaticBoxCollider(
    pc, app, 'world-boundary-west',
    [minX - 0.5, WORLD_SURFACE_Y + 2.4, centreZ],
    [0.5, 2.4, bounds.depth * 0.5 + 1],
    sceneRoot,
  );
  addStaticBoxCollider(
    pc, app, 'world-boundary-east',
    [maxX + 0.5, WORLD_SURFACE_Y + 2.4, centreZ],
    [0.5, 2.4, bounds.depth * 0.5 + 1],
    sceneRoot,
  );
  addStaticBoxCollider(
    pc, app, 'world-boundary-north',
    [centreX, WORLD_SURFACE_Y + 2.4, minZ - 0.5],
    [bounds.width * 0.5 + 1, 2.4, 0.5],
    sceneRoot,
  );
  addStaticBoxCollider(
    pc, app, 'world-boundary-south',
    [centreX, WORLD_SURFACE_Y + 2.4, maxZ + 0.5],
    [bounds.width * 0.5 + 1, 2.4, 0.5],
    sceneRoot,
  );
  for (const obstacle of layout.obstacles) {
    addStaticBoxCollider(
      pc, app, obstacle.id,
      [obstacle.x, obstacle.y, obstacle.z],
      [obstacle.halfWidth, obstacle.halfHeight, obstacle.halfDepth],
      sceneRoot,
    );
  }

  // Draw every authoritative road polyline, preserving its source ID, width,
  // material class and world-space control points from the gameplay road graph.
  for (const road of layout.roads) {
    const material = road.surface === 'stone' ? cobble : road.surface === 'service' ? serviceTrack : packedEarth;
    for (let index = 1; index < road.points.length; index += 1) {
      const from = road.points[index - 1];
      const to = road.points[index];
      const dx = to[0] - from[0];
      const dz = to[1] - from[1];
      const length = Math.hypot(dx, dz);
      if (length < 0.05) continue;
      const segment = addPrimitive(
        pc, app, `Road ${road.id} · segment ${index}`, 'plane',
        [(from[0] + to[0]) / 2, -0.052 + (road.surface === 'stone' ? 0.004 : 0), (from[1] + to[1]) / 2],
        [road.width, 1, length + 0.03], material,
        { receive: true }, staticBatchGroupId, sceneRoot,
      );
      segment.setLocalEulerAngles(0, Math.atan2(dx, dz) * 180 / Math.PI, 0);
    }
  }

  // Actual authored agricultural parcels: visible soil fields use the same
  // plot IDs and dimensions as the simulation/navigation layout.
  for (const plot of layout.cropPlots) {
    addPrimitive(
      pc, app, `Crop plot · ${plot.id}`, 'plane',
      [plot.x, -0.038, plot.z], [plot.columns * 0.82, 1, plot.rows * 0.9],
      plotSoil, { receive: true }, staticBatchGroupId, sceneRoot,
    );
  }

  // All 13 homes are instances of the existing cottage asset at their actual
  // validated world placements, including scale and authored road-facing yaw.
  for (const building of layout.buildings) {
    if (building.kind === 'home') {
      instantiateContainer(
        cottageModel,
        app,
        `Home · ${building.id}`,
        [building.x, 0, building.z],
        building.scale,
        building.yaw * 180 / Math.PI,
        staticBatchGroupId,
        sceneRoot,
      );
      continue;
    }

    // Specialized yards use dimensioned visual shells at the real placement;
    // their machines, buffers and physical equipment are projected separately
    // from PhysicalWorkstation / ContainerEntity snapshots.
    const width = building.halfWidth * 2;
    const depth = building.halfDepth * 2;
    const baseY = -0.02;
    const yardFooting = addPrimitive(
      pc, app, `Industrial yard footing · ${building.id}`, 'box',
      [building.x, baseY + 0.18, building.z], [width, 0.36, depth],
      stone, { cast: true, receive: true }, staticBatchGroupId, sceneRoot,
    );
    yardFooting.setLocalEulerAngles(0, building.yaw * 180 / Math.PI, 0);
    const walls = addPrimitive(
      pc, app, `Industrial yard shell · ${building.id}`, 'box',
      [building.x, baseY + 1.55, building.z], [Math.max(1, width - 0.35), 2.45, Math.max(1, depth - 0.35)],
      plaster, { cast: true, receive: true }, staticBatchGroupId, sceneRoot,
    );
    walls.setLocalEulerAngles(0, building.yaw * 180 / Math.PI, 0);
    const roof = addPrimitive(
      pc, app, `Industrial yard roof · ${building.id}`, 'box',
      [building.x, baseY + 2.88, building.z], [width + 0.22, 0.28, depth + 0.22],
      building.kind === 'teilleuse' ? timber : thatch,
      { cast: true, receive: true }, staticBatchGroupId, sceneRoot,
    );
    roof.setLocalEulerAngles(0, building.yaw * 180 / Math.PI, 0);
  }

  // The four staffed Basse-Rive workshops use their measured footprints and
  // loading-frontage yaw; the corresponding physical workstation snapshots
  // supply live condition and buffer proxies.
  for (const workshop of layout.workshops) {
    const width = workshop.halfWidth * 2;
    const depth = workshop.halfDepth * 2;
    const base = addPrimitive(
      pc, app, `Workshop footing · ${workshop.id}`, 'box',
      [workshop.x, 0.18, workshop.z], [width, 0.36, depth], stone,
      { cast: true, receive: true }, staticBatchGroupId, sceneRoot,
    );
    base.setLocalEulerAngles(0, workshop.yaw * 180 / Math.PI, 0);
    const shell = addPrimitive(
      pc, app, `Workshop shell · ${workshop.id}`, 'box',
      [workshop.x, 1.7, workshop.z], [width - 0.32, 2.65, depth - 0.32], plaster,
      { cast: true, receive: true }, staticBatchGroupId, sceneRoot,
    );
    shell.setLocalEulerAngles(0, workshop.yaw * 180 / Math.PI, 0);
    const roof = addPrimitive(
      pc, app, `Workshop roof · ${workshop.id}`, 'box',
      [workshop.x, 3.15, workshop.z], [width + 0.12, 0.25, depth + 0.12], thatch,
      { cast: true, receive: true }, staticBatchGroupId, sceneRoot,
    );
    roof.setLocalEulerAngles(0, workshop.yaw * 180 / Math.PI, 0);
  }

  // The forest belt is generated by the same deterministic layout used by the
  // Three renderer and navigation spacing contract. It avoids road corridors
  // and the 3 settlement centres; the visual LOD may change, its coordinates do not.
  const forestTrees = createWorldForestLayout();
  for (const tree of forestTrees) {
    instantiateContainer(
      treeModel,
      app,
      `Forest tree · ${tree.id} · species ${tree.species}`,
      [tree.x, 0, tree.z],
      tree.scale,
      tree.yaw * 180 / Math.PI,
      staticBatchGroupId,
      sceneRoot,
    );
  }

  return {
    buildingCount: layout.buildings.length,
    workshopCount: layout.workshops.length,
    plotCount: layout.cropPlots.length,
    roadCount: layout.roads.length,
    obstacleCount: layout.obstacles.length,
    forestCount: forestTrees.length,
  };
}


function addAuthoredGreenhouseWorld(
  pc: RuntimePc,
  app: AppBase,
  maps: SurfaceMaps,
  staticBatchGroupId: number,
  sceneRoot: PlayCanvasEntity,
) {
  const soil = makeMappedMaterial(
    pc, '#80694b', maps.packedEarthColor, maps.packedEarthNormal, maps.packedEarthRoughness, [6, 6],
  );
  const frame = makeMaterial(pc, '#53675a', 0.11);
  const darkFrame = makeMaterial(pc, '#34483a', 0.07);
  const stem = makeMaterial(pc, '#526b38', 0.04);
  const foliage = makeMaterial(pc, '#668747', 0.08);
  const bedSoil = makeMaterial(pc, '#68796a', 0.03);
  const capsuleGlow = makeMaterial(pc, '#b8e99a', 0.22);
  const valveMetal = makeMaterial(pc, '#9baf9c', 0.65);
  const valveActive = makeMaterial(pc, '#78c879', 0.6);

  const layout = PLAYCANVAS_GREENHOUSE_LAYOUT;
  addPrimitive(
    pc, app, 'Serre 7 · sol de culture', 'plane',
    [...layout.floor.center], [layout.bounds.width, 1, layout.bounds.depth], soil,
    { receive: true }, staticBatchGroupId, sceneRoot,
  );
  addStaticBoxCollider(
    pc, app, 'serre7-floor',
    [layout.floor.center[0], layout.floor.center[1] - layout.floor.halfExtents[1], layout.floor.center[2]],
    [...layout.floor.halfExtents],
    sceneRoot,
  );

  // Three physical walls only; the south side stays open for the authored portal.
  for (const wall of layout.walls) {
    addStaticBoxCollider(
      pc, app, `serre7-${wall.id}-wall`,
      [...wall.position], [...wall.halfExtents], sceneRoot,
    );
  }

  addPrimitive(pc, app, 'Serre 7 · paroi nord', 'box',
    [0, WORLD_SURFACE_Y + 3, -8], [18, 6, 0.22], darkFrame,
    { cast: false, receive: true }, staticBatchGroupId, sceneRoot);
  for (const x of [-8, 8]) {
    addPrimitive(pc, app, `Serre 7 · paroi latérale ${x}`, 'box',
      [x, WORLD_SURFACE_Y + 2, 0], [0.22, 4, 18], frame,
      { cast: false, receive: true }, staticBatchGroupId, sceneRoot);
  }

  // Structure tubulaire et traverses métalliques de la serre.
  for (const z of [-7, -3, 1, 5]) {
    const beam = addPrimitive(pc, app, `Serre 7 · arceau longitudinal ${z}`, 'cylinder',
      [0, 4.25, z], [0.08, 8, 0.08], frame, { cast: true }, staticBatchGroupId, sceneRoot);
    beam.setLocalEulerAngles(0, 0, 90);
  }
  for (const x of [-6, -2, 2, 6]) {
    const beam = addPrimitive(pc, app, `Serre 7 · traverse ${x}`, 'cylinder',
      [x, 4.55, 0], [0.06, 18, 0.06], frame, { cast: true }, staticBatchGroupId, sceneRoot);
    beam.setLocalEulerAngles(90, 0, 0);
  }

  // Plant positions are shared with the source greenhouse layout contract.
  for (const plant of layout.plants) {
    const { id, x, z, scale } = plant;
    addPrimitive(pc, app, `Serre 7 · tige ${id}`, 'cylinder',
      [x, WORLD_SURFACE_Y + 0.005 + 0.42 * scale, z],
      [0.065 * scale, 0.85 * scale, 0.065 * scale], stem,
      { cast: true, receive: true }, staticBatchGroupId, sceneRoot);
    for (let leaf = 0; leaf < 5; leaf += 1) {
      const angle = leaf * 1.25;
      const node = addPrimitive(pc, app, `Serre 7 · feuille ${plant.index + 1}-${leaf + 1}`, 'sphere',
        [
          x + Math.cos(angle) * 0.22 * scale,
          WORLD_SURFACE_Y + 0.005 + (0.3 + leaf * 0.14) * scale,
          z + Math.sin(angle) * 0.22 * scale,
        ],
        [0.22 * scale, 0.055 * scale, 0.095 * scale],
        foliage, { cast: true, receive: true }, staticBatchGroupId, sceneRoot);
      node.setLocalEulerAngles(0, angle * 180 / Math.PI, leaf % 2 ? -40 : 40);
    }
  }

  const seedBed = addPrimitive(pc, app, 'Serre 7 · bac de culture',
    'cylinder', [...layout.plantBed], [0.5, 0.08, 0.5],
    bedSoil, { cast: false, receive: true }, staticBatchGroupId, sceneRoot);
  const seedlingRoot = new pc.Entity('Serre 7 · pousse du tutoriel');
  seedlingRoot.setLocalPosition(layout.plantBed[0], WORLD_SURFACE_Y + 0.05, layout.plantBed[2]);
  seedlingRoot.enabled = false;
  sceneRoot.addChild(seedlingRoot);
  addPrimitive(pc, app, 'Serre 7 · pousse principale', 'cone',
    [0, 0.42, 0], [0.12, 0.84, 0.12], stem, { cast: true }, staticBatchGroupId, seedlingRoot);
  for (const side of [-1, 1]) {
    addPrimitive(pc, app, 'Serre 7 · première feuille', 'sphere',
      [side * 0.18, 0.32, 0], [0.22, 0.045, 0.095], foliage,
      { cast: true }, staticBatchGroupId, seedlingRoot).setLocalEulerAngles(0, 0, side * -28);
  }

  const valveRoot = new pc.Entity('entityId:greenhouse-valve:serre7');
  valveRoot.setLocalPosition(...layout.valve);
  valveRoot.addComponent('collision', {
    type: 'box',
    halfExtents: new pc.Vec3(0.42, 0.42, 0.42),
  });
  valveRoot.addComponent('rigidbody', { type: 'kinematic', friction: 0.5, restitution: 0 });
  sceneRoot.addChild(valveRoot);
  const valveBody = addPrimitive(pc, app, 'Serre 7 · corps de vanne', 'cylinder',
    [0, 0, 0], [0.13, 0.42, 0.13], valveMetal, { cast: true }, undefined, valveRoot);
  valveBody.setLocalEulerAngles(0, 0, 90);
  const valveHandle = addPrimitive(pc, app, 'Serre 7 · poignée de vanne', 'box',
    [0, 0, 0], [0.09, 0.72, 0.09], valveMetal, { cast: true }, undefined, valveRoot);
  valveHandle.setLocalEulerAngles(0, 0, 90);

  // The open south-facing exit uses the same portal coordinates as worldNavigation.ts.
  for (const x of layout.exit.pillarsX) {
    addPrimitive(pc, app, `Serre 7 · montant de sortie ${x}`, 'box',
      [x, WORLD_SURFACE_Y + layout.exit.pillarY, layout.exit.center[2]],
      [layout.exit.pillarHalfExtents[0] * 2, layout.exit.pillarHalfExtents[1] * 2, layout.exit.pillarHalfExtents[2] * 2],
      frame, { cast: true, receive: true }, staticBatchGroupId, sceneRoot);
  }
  addPrimitive(pc, app, 'Serre 7 · linteau de sortie', 'box',
    [layout.exit.center[0], WORLD_SURFACE_Y + layout.exit.lintelY, layout.exit.center[2]],
    [layout.exit.lintelHalfExtents[0] * 2, layout.exit.lintelHalfExtents[1] * 2, layout.exit.lintelHalfExtents[2] * 2],
    frame, { cast: true, receive: true }, staticBatchGroupId, sceneRoot);
  const exitRing = addPrimitive(pc, app, 'Serre 7 · arche lumineuse de sortie', 'torus',
    [layout.exit.center[0], WORLD_SURFACE_Y + 0.035, 9.5], [1.28, 1.28, 0.06], capsuleGlow,
    { cast: false, receive: true }, staticBatchGroupId, sceneRoot);
  exitRing.setLocalEulerAngles(90, 0, 0);

  const pointLight = new pc.Entity('Serre 7 · lumière horticole');
  pointLight.setLocalPosition(0, 3, -5);
  pointLight.addComponent('light', {
    type: 'point',
    color: new pc.Color(0.60, 0.86, 0.60),
    intensity: 4.2,
    range: 14,
    castShadows: false,
  });
  sceneRoot.addChild(pointLight);

  return { seedBed, seedlingRoot, valveRoot, valveBody, valveHandle, valveMetal, valveActive, capsuleGlow };
}

function instantiateContainer(
  container: RenderContainer,
  app: AppBase,
  name: string,
  position: [number, number, number],
  scale = 1,
  yawDegrees = 0,
  batchGroupId?: number,
  parent?: PlayCanvasEntity,
): PlayCanvasEntity {
  const entity = container.instantiateRenderEntity({ castShadows: true, receiveShadows: true });
  if (batchGroupId !== undefined) {
    for (const render of entity.findComponents('render')) render.batchGroupId = batchGroupId;
  }
  entity.name = name;
  entity.setLocalPosition(position[0], position[1], position[2]);
  entity.setLocalEulerAngles(0, yawDegrees, 0);
  entity.setLocalScale(scale, scale, scale);
  (parent ?? app.root).addChild(entity);
  return entity;
}

function updateCameraOrbit(
  camera: PlayCanvasEntity,
  yaw: number,
  pitch: number,
  distance: number,
  targetX: number,
  targetY: number,
  targetZ: number,
) {
  const horizontal = Math.cos(pitch) * distance;
  camera.setLocalPosition(
    targetX + Math.sin(yaw) * horizontal,
    targetY + Math.sin(pitch) * distance,
    targetZ + Math.cos(yaw) * horizontal,
  );
  camera.lookAt(targetX, targetY, targetZ);
}

export async function createPlayCanvasWorld(
  canvas: HTMLCanvasElement,
  onStatus: (status: RendererStatus) => void,
  initialSnapshot: PlayCanvasWorldSnapshot,
  onPlayerPosition: (position: [number, number, number]) => void,
  onInteractTarget: (target: PlayCanvasInteractionTarget) => boolean,
  onZoneTransition: (zone: PlayCanvasWorldSnapshot['zone'], position: [number, number, number]) => void,
): Promise<PlayCanvasWorldHandle> {
  const pc = await import('playcanvas');
  onStatus({ phase: 'starting', message: 'Chargement d’Ammo, puis initialisation du périphérique WebGPU / WebGL2…' });
  // sync-ammo 0.1.2 documents a default ESM export but does not ship
  // a matching declaration file; keep the assertion narrow and avoid any.
  const ammoModule = await import('sync-ammo') as unknown as { default: object };
  (globalThis as typeof globalThis & { Ammo?: object }).Ammo = ammoModule.default;

  const deviceOptions = {
    // CameraFrame TAA is the primary anti-aliasing path. Avoid a second MSAA
    // attachment on the canvas; the HUD is DOM and does not need stencil.
    antialias: false,
    alpha: false,
    stencil: false,
    powerPreference: 'high-performance' as const,
  };
  // Ask the engine for WebGPU first. When WebGPU is unavailable or creation
  // fails, PlayCanvas appends/uses WebGL2 on the SAME canvas itself. Do not
  // perform a second createGraphicsDevice call here: a failed getContext('webgpu')
  // can lock the canvas context type, making a manual WebGL retry unsafe.
  const device = await pc.createGraphicsDevice(canvas, {
    ...deviceOptions,
    deviceTypes: [pc.DEVICETYPE_WEBGPU],
  });
  const backend: 'WebGPU' | 'WebGL 2' = device.deviceType === pc.DEVICETYPE_WEBGPU ? 'WebGPU' : 'WebGL 2';
  const gpu = getUnmaskedRenderer(device) ?? 'GPU non exposé par le navigateur';
  // Enable asynchronous GPU frame timings when the backend exposes a timer
  // profiler (WebGL timer-query / WebGPU timestamp-query). Unsupported devices
  // simply keep gpuFrameTime undefined; CPU and draw-call counters still work.
  if (device.gpuProfiler) device.gpuProfiler.enabled = true;
  // Software renderers need an explicit compatibility profile; unknown GPU strings
  // are classified from sustained frame times after the first completed frames.
  let runtimeConstrained = isSoftwareRenderer(gpu);
  let quality: RenderQuality = requiresLowTierProfile(gpu) ? 'low' : 'balanced';

  const options = new pc.AppOptions();
  options.graphicsDevice = device;
  // AppBase creates no BatchManager unless the constructor is supplied in AppOptions.
  // The regional scene relies on spatial groups to keep static meshes batched per 128 m cell.
  if (typeof pc.BatchManager !== 'function') {
    throw new Error('BatchManager absent du package PlayCanvas : le batching spatial ne peut pas être initialisé.');
  }
  options.batchManager = pc.BatchManager;
  options.componentSystems = [
    pc.RenderComponentSystem,
    pc.CameraComponentSystem,
    pc.LightComponentSystem,
    pc.CollisionComponentSystem,
    pc.RigidBodyComponentSystem,
  ];
  options.resourceHandlers = [pc.TextureHandler, pc.ContainerHandler];

  const app = new pc.AppBase(canvas);
  app.init(options);
  if (!app.batcher) {
    app.destroy();
    throw new Error('AppBase n’a pas initialisé le BatchManager malgré sa déclaration dans AppOptions.');
  }
  type AmmoReadyRigidBodySystem = NonNullable<typeof app.systems.rigidbody> & {
    dispatcher?: unknown;
    onLibraryLoaded?: () => void;
  };
  const physicsSystem = app.systems.rigidbody as AmmoReadyRigidBodySystem | undefined;
  if (physicsSystem && !physicsSystem.dispatcher) physicsSystem.onLibraryLoaded?.();
  if (!physicsSystem?.physicsWorld) {
    app.destroy();
    throw new Error('Le backend Ammo n’a pas initialisé le monde physique PlayCanvas.');
  }
  physicsSystem.gravity.set(0, -18, 0);

  // These nodes are visual projections only. Their IDs always point back to
  // the authoritative PhysicalWorld records; no renderer entity owns stock,
  // position, jobs or resident schedules.
  const regionalSceneRoot = new pc.Entity('Scene root · Zone Verte');
  const greenhouseSceneRoot = new pc.Entity('Scene root · Serre 7');
  regionalSceneRoot.enabled = initialSnapshot.zone === 'zone_verte';
  greenhouseSceneRoot.enabled = initialSnapshot.zone === 'serre7';
  app.root.addChild(regionalSceneRoot);
  app.root.addChild(greenhouseSceneRoot);
  const projectionRoot = new pc.Entity('Authoritative gameplay projections');
  app.root.addChild(projectionRoot);
  let greenhouseScene: ReturnType<typeof addAuthoredGreenhouseWorld> | null = null;
  let activeZone: PlayCanvasWorldSnapshot['zone'] = initialSnapshot.zone;
  const playerMarkerMaterial = makeMaterial(pc, '#d5b17a', 0.12);
  const playerActor = initialSnapshot.actors.find(actor => actor.kind === 'player');
  if (!playerActor) {
    app.destroy();
    throw new Error('Le snapshot du monde ne contient pas l’acteur joueur persistant bud.');
  }
  const playerEntity = new pc.Entity('entityId:actor:bud · Ammo capsule');
  playerEntity.setLocalPosition(playerActor.position.x, playerActor.position.y, playerActor.position.z);
  playerEntity.addComponent('collision', {
    type: 'capsule',
    axis: 1,
    radius: PLAYER_COLLIDER.radius,
    height: PLAYER_COLLIDER.halfHeight * 2 + PLAYER_COLLIDER.radius * 2,
    linearOffset: new pc.Vec3(0, PLAYER_COLLIDER.centerY, 0),
  });
  playerEntity.addComponent('rigidbody', {
    type: 'dynamic',
    mass: 74,
    friction: 0.12,
    restitution: 0,
    linearDamping: 0.04,
    angularDamping: 1,
  });
  if (!playerEntity.rigidbody) {
    app.destroy();
    throw new Error('Le corps physique Ammo de Bud n’a pas pu être créé.');
  }
  playerEntity.rigidbody.angularFactor = new pc.Vec3(0, 0, 0);
  playerEntity.rigidbody.gravityScale = PLAYER_MOVEMENT.gravity / 18;
  app.root.addChild(playerEntity);

  // PlayCanvas-native Bud avatar: metre-based botanical head, fabric hoodie,
  // articulated arms/legs, face, headset, hands and layered sneakers.
  const armRigs: { shoulder: PlayCanvasEntity; elbow: PlayCanvasEntity }[] = [];
  const budVisual = new pc.Entity('Bud · PlayCanvas botanical character rig');
  budVisual.setLocalPosition(0, PLAYER_MOVEMENT.visualRootOffset, 0);
  budVisual.setLocalScale(BUD_VISUAL_SCALE, BUD_VISUAL_SCALE, BUD_VISUAL_SCALE);
  playerEntity.addChild(budVisual);

  const budCloth = makeMaterial(pc, '#596b4a', 0.08);
  const budClothDark = makeMaterial(pc, '#354536', 0.035);
  const budClothLight = makeMaterial(pc, '#7b8960', 0.06);
  const budLeather = makeMaterial(pc, '#171c19', 0.03);
  const budRubber = makeMaterial(pc, '#080c0a', 0.02);
  const budSole = makeMaterial(pc, '#d0d0c2', 0.04);
  const budSkin = makeMaterial(pc, '#bd8b69', 0.05);
  const budSkinShadow = makeMaterial(pc, '#98694f', 0.035);
  const budLeafDark = makeMaterial(pc, '#285b2d', 0.06);
  const budLeaf = makeMaterial(pc, '#4c873d', 0.075);
  const budLeafLight = makeMaterial(pc, '#85a94f', 0.08);
  const budFlower = makeMaterial(pc, '#c2d4a2', 0.16);
  const budPistil = makeMaterial(pc, '#d7a34c', 0.18);
  const budEye = makeMaterial(pc, '#151a16', 0.025);
  const budMouth = makeMaterial(pc, '#25100f', 0.02);
  const budNeon = makeMaterial(pc, '#72e43c', 0.32);
  const budMetal = makeMaterial(pc, '#778879', 0.72);
  const budHeadsetBand = makeMaterial(pc, '#1c2920', 0.045);

  // Core silhouette and hoodie construction.
  const torso = new pc.Entity('Bud rig · torso animation node');
  torso.setLocalPosition(0, 0, 0);
  budVisual.addChild(torso);
  addPrimitive(pc, app, 'Bud · hoodie torso', 'cylinder', [0, 0.69, 0], [0.355, 0.68, 0.285], budCloth, { cast: true }, undefined, torso);
  addPrimitive(pc, app, 'Bud · hoodie hem', 'torus', [0, 0.37, 0], [0.30, 0.045, 0.245], budClothDark, { cast: true }, undefined, torso);
  addPrimitive(pc, app, 'Bud · front kangaroo pocket', 'box', [0, 0.55, 0.264], [0.34, 0.19, 0.045], budClothDark, { cast: true }, undefined, torso);
  addPrimitive(pc, app, 'Bud · hood behind head', 'sphere', [0, 1.17, -0.09], [0.275, 0.31, 0.23], budClothDark, { cast: true }, undefined, torso);
  for (const side of [-1, 1] as const) {
    const cord = addPrimitive(pc, app, `Bud · hoodie drawcord ${side}`, 'cylinder',
      [side * 0.095, 0.89, 0.274], [0.012, 0.22, 0.012], budSole, { cast: true }, undefined, torso);
    cord.setLocalEulerAngles(0, 0, side * 5);
    addPrimitive(pc, app, `Bud · drawcord tip ${side}`, 'sphere',
      [side * 0.095, 0.775, 0.274], [0.022, 0.025, 0.022], budMetal, { cast: true }, undefined, torso);
  }
  addPrimitive(pc, app, 'Bud · hoodie chest panel', 'box',
    [0, 0.93, 0.279], [0.27, 0.055, 0.022], budClothLight, { cast: true }, undefined, torso);
  addPrimitive(pc, app, 'Bud · hoodie chest badge', 'sphere',
    [0, 0.79, 0.291], [0.075, 0.075, 0.025], budNeon, { cast: true }, undefined, torso);

  // Articulated upper/lower limbs: joint transforms are updated from the shared gait model.
  const legRigs: { hip: PlayCanvasEntity; knee: PlayCanvasEntity }[] = [];
  for (const side of [-1, 1] as const) {
    const hip = new pc.Entity(`Bud rig · ${side < 0 ? 'left' : 'right'} hip pivot`);
    hip.setLocalPosition(side * 0.125, 0.39, 0);
    torso.addChild(hip);
    addPrimitive(pc, app, `Bud · ${side < 0 ? 'left' : 'right'} trouser leg`, 'cylinder',
      [0, -0.105, 0], [0.105, 0.255, 0.115], budClothDark, { cast: true }, undefined, hip);
    const knee = new pc.Entity(`Bud rig · ${side < 0 ? 'left' : 'right'} knee pivot`);
    knee.setLocalPosition(0, -0.22, 0);
    hip.addChild(knee);
    addPrimitive(pc, app, `Bud · ${side < 0 ? 'left' : 'right'} lower leg`, 'cylinder',
      [0, -0.105, 0], [0.08, 0.22, 0.09], budLeather, { cast: true }, undefined, knee);
    addPrimitive(pc, app, `Bud · ${side < 0 ? 'left' : 'right'} sneaker upper`, 'sphere',
      [0, -0.17, 0.075], [0.12, 0.075, 0.19], budLeather, { cast: true }, undefined, knee);
    addPrimitive(pc, app, `Bud · ${side < 0 ? 'left' : 'right'} sneaker sole`, 'box',
      [0, -0.22, 0.075], [0.238, 0.045, 0.34], budRubber, { cast: true }, undefined, knee);
    addPrimitive(pc, app, `Bud · ${side < 0 ? 'left' : 'right'} sneaker midsole`, 'box',
      [0, -0.197, 0.075], [0.226, 0.025, 0.328], budSole, { cast: true }, undefined, knee);
    addPrimitive(pc, app, `Bud · ${side < 0 ? 'left' : 'right'} neon sneaker stripe`, 'box',
      [side * 0.085, -0.208, 0.084], [0.018, 0.025, 0.20], budNeon, { cast: true }, undefined, knee);
    legRigs.push({ hip, knee });

    const shoulder = new pc.Entity(`Bud rig · ${side < 0 ? 'left' : 'right'} shoulder pivot`);
    shoulder.setLocalPosition(side * 0.315, 0.99, 0);
    torso.addChild(shoulder);
    const sleeve = addPrimitive(pc, app, `Bud · ${side < 0 ? 'left' : 'right'} hoodie sleeve`, 'cylinder',
      [side * 0.025, -0.19, 0], [0.13, 0.29, 0.135], budCloth, { cast: true }, undefined, shoulder);
    sleeve.setLocalEulerAngles(0, 0, side * -7);
    const elbow = new pc.Entity(`Bud rig · ${side < 0 ? 'left' : 'right'} elbow pivot`);
    elbow.setLocalPosition(side * 0.045, -0.39, 0.015);
    shoulder.addChild(elbow);
    addPrimitive(pc, app, `Bud · ${side < 0 ? 'left' : 'right'} forearm`, 'cylinder',
      [side * 0.015, -0.115, 0.018], [0.085, 0.20, 0.09], budSkin, { cast: true }, undefined, elbow);
    addPrimitive(pc, app, `Bud · ${side < 0 ? 'left' : 'right'} cuff`, 'torus',
      [side * 0.015, -0.205, 0.018], [0.086, 0.025, 0.086], budClothDark, { cast: true }, undefined, elbow);
    addPrimitive(pc, app, `Bud · ${side < 0 ? 'left' : 'right'} palm`, 'sphere',
      [side * 0.015, -0.255, 0.055], [0.07, 0.07, 0.05], budSkin, { cast: true }, undefined, elbow);
    for (let finger = 0; finger < 4; finger += 1) {
      addPrimitive(pc, app, `Bud · ${side < 0 ? 'left' : 'right'} finger ${finger}`, 'cylinder',
        [side * 0.015 + (finger - 1.5) * 0.028, -0.315, 0.075],
        [0.014, 0.065, 0.014], budSkin, { cast: true }, undefined, elbow);
    }
    addPrimitive(pc, app, `Bud · ${side < 0 ? 'left' : 'right'} thumb`, 'sphere',
      [side * 0.08, -0.27, 0.07], [0.025, 0.045, 0.025], budSkinShadow, { cast: true }, undefined, elbow);
    armRigs.push({ shoulder, elbow });
  }

  // Botanical head, facial features and headset.
  const head = new pc.Entity('Bud rig · head and expression node');
  head.setLocalPosition(0, 1.18, 0);
  torso.addChild(head);
  addPrimitive(pc, app, 'Bud · botanical face', 'sphere', [0, 0, 0.015], [0.245, 0.255, 0.22], budSkin, { cast: true }, undefined, head);
  addPrimitive(pc, app, 'Bud · jaw shadow', 'sphere', [0, -0.13, 0.06], [0.16, 0.09, 0.17], budSkinShadow, { cast: true }, undefined, head);
  for (const side of [-1, 1] as const) {
    addPrimitive(pc, app, `Bud · eye ${side}`, 'sphere',
      [side * 0.088, 0.018, 0.206], [0.035, 0.044, 0.022], budEye, { cast: true }, undefined, head);
    addPrimitive(pc, app, `Bud · eye glint ${side}`, 'sphere',
      [side * 0.096, 0.032, 0.225], [0.009, 0.011, 0.006], budSole, { cast: true }, undefined, head);
    addPrimitive(pc, app, `Bud · headset cup ${side}`, 'cylinder',
      [side * 0.255, 0.005, -0.015], [0.09, 0.15, 0.15], budHeadsetBand, { cast: true }, undefined, head);
    addPrimitive(pc, app, `Bud · headset pad ${side}`, 'torus',
      [side * 0.255, 0.005, 0.005], [0.095, 0.095, 0.045], budMetal, { cast: true }, undefined, head);
  }
  const headsetArc = addPrimitive(pc, app, 'Bud · headset crown band', 'torus',
    [0, 0.17, -0.005], [0.235, 0.235, 0.035], budHeadsetBand, { cast: true }, undefined, head);
  headsetArc.setLocalEulerAngles(90, 0, 0);
  addPrimitive(pc, app, 'Bud · mouth aperture', 'sphere',
    [0, -0.105, 0.195], [0.055, 0.028, 0.014], budMouth, { cast: true }, undefined, head);
  addPrimitive(pc, app, 'Bud · lower lip', 'sphere',
    [0, -0.139, 0.197], [0.046, 0.012, 0.012], budSkinShadow, { cast: true }, undefined, head);

  // Seven cannabis flower clusters with toothed leaflets, pale trichomes and amber pistils.
  const crown = new pc.Entity('Bud rig · seven-cluster cannabis crown');
  crown.setLocalPosition(0, 0.16, -0.02);
  head.addChild(crown);
  addPrimitive(pc, app, 'Bud · central flower core', 'sphere',
    [0, 0.045, 0], [0.115, 0.16, 0.11], budLeafDark, { cast: true }, undefined, crown);
  for (let cluster = 0; cluster < 7; cluster += 1) {
    const angle = cluster / 7 * Math.PI * 2;
    const x = Math.cos(angle) * 0.115;
    const z = Math.sin(angle) * 0.095;
    addPrimitive(pc, app, `Bud · flower cluster ${cluster + 1}`, 'sphere',
      [x, 0.055 + (cluster % 3) * 0.018, z], [0.075, 0.095, 0.072],
      cluster % 2 ? budLeaf : budLeafDark, { cast: true }, undefined, crown);
    for (let leaflet = 0; leaflet < 5; leaflet += 1) {
      const leafAngle = angle + (leaflet - 2) * 0.29;
      const height = 0.02 + leaflet * 0.018;
      const leaf = addPrimitive(pc, app, `Bud · serrated leaflet ${cluster + 1}-${leaflet + 1}`, 'sphere',
        [x + Math.cos(leafAngle) * 0.095, height, z + Math.sin(leafAngle) * 0.072],
        [0.045, 0.095, 0.014], leaflet % 2 ? budLeafLight : budLeaf,
        { cast: true }, undefined, crown);
      leaf.setLocalEulerAngles(0, leafAngle * 180 / Math.PI, (leaflet - 2) * 12);
    }
    for (let pistil = 0; pistil < 3; pistil += 1) {
      addPrimitive(pc, app, `Bud · amber pistil ${cluster + 1}-${pistil + 1}`, 'cylinder',
        [x + (pistil - 1) * 0.025, 0.11 + (pistil % 2) * 0.02, z],
        [0.004, 0.045, 0.004], budPistil, { cast: true }, undefined, crown);
    }
  }
  for (let trichome = 0; trichome < 18; trichome += 1) {
    const angle = trichome * 2.399963;
    const radius = 0.055 + (trichome % 4) * 0.016;
    addPrimitive(pc, app, `Bud · flower trichome ${trichome + 1}`, 'sphere',
      [Math.cos(angle) * radius, 0.13 + (trichome % 5) * 0.009, Math.sin(angle) * radius],
      [0.009, 0.014, 0.009], budFlower, { cast: true }, undefined, crown);
  }
  let lastReportedPlayerPosition: [number, number, number] = [
    playerActor.position.x, playerActor.position.y, playerActor.position.z,
  ];
  const actorMarkerMaterial = makeMaterial(pc, '#9a8060', 0.1);
  const itemMarkerMaterial = makeMaterial(pc, '#d3bd7c', 0.14);
  const containerMarkerMaterial = makeMaterial(pc, '#70543b', 0.12);
  const workstationMarkerMaterial = makeMaterial(pc, '#6d765e', 0.16);
  const failedWorkstationMarkerMaterial = makeMaterial(pc, '#8d4d42', 0.12);
  const actorNodes = new Map<string, PlayCanvasEntity>();
  const itemNodes = new Map<string, PlayCanvasEntity>();
  const itemEntityIds = new WeakMap<PlayCanvasEntity, string>();
  const worldEntityTargets = new WeakMap<PlayCanvasEntity, PlayCanvasInteractionTarget>();
  const containerNodes = new Map<string, PlayCanvasEntity>();
  const workstationNodes = new Map<string, PlayCanvasEntity>();
  const containerScultaFallbackNodes = new WeakMap<PlayCanvasEntity, PlayCanvasEntity>();
  const containerScultaVisualAttached = new WeakSet<PlayCanvasEntity>();
  const workstationScultaFallbackNodes = new WeakMap<PlayCanvasEntity, PlayCanvasEntity>();
  const workstationScultaVisualAttached = new WeakSet<PlayCanvasEntity>();
  const residentNodes = new Map<string, PlayCanvasEntity>();
  const residentMotionById = new Map<string, PlayCanvasResidentMotion>();
  const residentVisuals = new Map<string, { body: PlayCanvasEntity; leftArm: PlayCanvasEntity; rightArm: PlayCanvasEntity; leftLeg: PlayCanvasEntity; rightLeg: PlayCanvasEntity }>();
  let activeResidentsById = new Map<string, PlayCanvasWorldSnapshot['residents'][number]>();
  const cropNodes = new Map<string, PlayCanvasEntity>();
  const residentSkinMaterial = makeMaterial(pc, '#bd8b69', 0.06);
  const residentProfessionMaterials = new Map<string, PcStandardMaterial>();
  const residentProfessionColors: Readonly<Record<string, string>> = {
    cultivateur: '#6f8553', teilleur: '#82905a', papetier: '#a18c67', meunier: '#8b7757',
    boulanger: '#9a6848', fileuse: '#8b7660', tisserand: '#586e60', cordier: '#8b815e',
    tailleur: '#76677a', carrier: '#70695b', macon: '#827a69', tavernier: '#76513e',
    marchand: '#65796a', herboriste: '#647a55', pressier: '#a28a62', artisan: '#566b61',
    mendiant: '#796d5d',
  };
  const cropStageMaterials = new Map<string, PcStandardMaterial>();
  const getResidentMaterial = (profession: string) => {
    let material = residentProfessionMaterials.get(profession);
    if (!material) {
      material = makeMaterial(pc, residentProfessionColors[profession] ?? '#6b765d', 0.04);
      residentProfessionMaterials.set(profession, material);
    }
    return material;
  };
  const getCropStageMaterial = (stage: string) => {
    let material = cropStageMaterials.get(stage);
    if (!material) {
      const color = stage === 'withered' ? '#897650' : stage === 'mature' ? '#b6a25e' : stage === 'flowering' ? '#8fa55e' : '#637d49';
      material = makeMaterial(pc, color, 0.02);
      cropStageMaterials.set(stage, material);
    }
    return material;
  };

  const synchronizeProjection = <T extends { id: string }>(
    existing: Map<string, PlayCanvasEntity>,
    entries: readonly T[],
    create: (entry: T) => PlayCanvasEntity,
    update: (entity: PlayCanvasEntity, entry: T) => void,
  ) => {
    const seen = new Set<string>();
    for (const entry of entries) {
      seen.add(entry.id);
      let entity = existing.get(entry.id);
      if (!entity) {
        entity = create(entry);
        existing.set(entry.id, entity);
      }
      update(entity, entry);
    }
    for (const [id, entity] of existing) {
      if (seen.has(id)) continue;
      entity.destroy();
      existing.delete(id);
    }
  };

  let activeWorldItems: PlayCanvasWorldSnapshot['items'] = initialSnapshot.items
    .filter(item => item.zoneId === initialSnapshot.zone);
  let cartModel: RenderContainer | null = null;
  let scultaCourierCartModel: RenderContainer | null = null;
  let scultaIndustrialModels: Partial<Record<ScultaIndustrialModelKey, RenderContainer>> = {};
  const shipmentNodes = new Map<string, PlayCanvasEntity>();
  const physicalCartNodes = new Map<string, {
    root: PlayCanvasEntity;
    visualRoot: PlayCanvasEntity;
    usesSculta: boolean;
    cargoMarkerLocalScale: [number, number, number];
    cargoNodes: Map<string, PlayCanvasEntity>;
    currentPosition: [number, number, number];
    targetPosition: [number, number, number];
    currentHeading: number;
    targetHeading: number;
  }>();

  const synchronizeShipmentCarts = (snapshot: PlayCanvasWorldSnapshot) => {
    const shipments = snapshot.zone === 'zone_verte' ? snapshot.shipments : [];
    const seen = new Set<string>();
    if (cartModel) {
      for (const shipment of shipments) {
        const pose = getPlayCanvasShipmentPose(shipment, WORLD_SURFACE_Y + 0.10);
        if (!pose) continue;
        seen.add(shipment.id);
        let cart = shipmentNodes.get(shipment.id);
        if (!cart) {
          cart = instantiateContainer(
            cartModel,
            app,
            `entityId:shipment:${shipment.id}`,
            [pose.x, pose.y, pose.z],
            0.82,
            pose.yaw * 180 / Math.PI,
            undefined,
            projectionRoot,
          );
          cart.name = `entityId:shipment:${shipment.id} · ${shipment.good} × ${shipment.amount}`;
          shipmentNodes.set(shipment.id, cart);
        } else {
          cart.setLocalPosition(pose.x, pose.y, pose.z);
          cart.setLocalEulerAngles(0, pose.yaw * 180 / Math.PI, 0);
          cart.enabled = true;
          cart.name = `entityId:shipment:${shipment.id} · ${shipment.good} × ${shipment.amount} · ${shipment.returning ? 'retour' : 'livraison'}`;
        }
      }
    }
    for (const [id, cart] of shipmentNodes) {
      if (seen.has(id)) continue;
      cart.destroy();
      shipmentNodes.delete(id);
    }
    canvas.dataset.playcanvasShipmentCount = String(shipmentNodes.size);
  };

  const synchronizePhysicalCartContainers = (snapshot: PlayCanvasWorldSnapshot) => {
    const carts = snapshot.zone === 'zone_verte'
      ? snapshot.containers.filter(container => container.kind === 'cart')
      : [];
    const seen = new Set<string>();
    let cargoItemCount = 0;
    let cargoQuantityTotal = 0;
    let cargoOverflowCount = 0;
    const activeScultaModel = scultaCourierCartModel;
    const fallbackCartModel = cartModel;

    if (activeScultaModel || fallbackCartModel) {
      for (const cart of carts) {
        seen.add(cart.id);
        let visual = physicalCartNodes.get(cart.id);
        if (!visual) {
          const targetHeading = Number.isFinite(cart.heading) ? (cart.heading ?? 0) : 0;
          const targetPosition: [number, number, number] = [cart.position.x, cart.position.y, cart.position.z];
          const root = new pc.Entity(`entityId:container:${cart.id}`);
          root.setLocalPosition(...targetPosition);
          root.setLocalEulerAngles(0, targetHeading * 180 / Math.PI, 0);
          projectionRoot.addChild(root);

          // Gameplay collision remains a stable independent proxy. The old
          // visual root sat 0.10 m above the ContainerEntity with a 0.28 m
          // collider offset; this moves the root to the true ground pivot and
          // preserves the same world-space collider centre (0.38 m).
          root.addComponent('collision', {
            type: 'box',
            halfExtents: new pc.Vec3(0.52, 0.38, 0.62),
            linearOffset: new pc.Vec3(0, 0.38, 0),
          });
          root.addComponent('rigidbody', { type: 'kinematic', mass: 80, friction: 0.85, restitution: 0 });

          const usesSculta = activeScultaModel !== null;
          const model = activeScultaModel ?? fallbackCartModel!;
          const scultaPose = usesSculta
            ? resolveScultaCourierCartVisualPose(cart.position, targetHeading)
            : null;
          const visualRoot = instantiateContainer(
            model,
            app,
            usesSculta ? `visual:sculta-handcart:${cart.id}` : `visual:legacy-cart:${cart.id}`,
            usesSculta
              ? [0, scultaPose!.localGroundOffsetY, 0]
              : [0, 0.10, 0],
            usesSculta ? scultaPose!.scale : 0.82,
            usesSculta ? (scultaPose!.yawRadians - targetHeading) * 180 / Math.PI : 0,
            undefined,
            root,
          );
          worldEntityTargets.set(root, { kind: 'container', id: cart.id });
          visual = {
            root,
            visualRoot,
            usesSculta,
            cargoMarkerLocalScale: usesSculta
              ? getScultaCourierCartCargoMarkerLocalScale(scultaPose!.scale)
              : [0.19, 0.18, 0.20],
            cargoNodes: new Map(),
            currentPosition: [...targetPosition],
            targetPosition: [...targetPosition],
            currentHeading: targetHeading,
            targetHeading,
          };
          physicalCartNodes.set(cart.id, visual);
        }

        visual.root.enabled = true;
        visual.visualRoot.enabled = true;
        visual.root.name = `entityId:container:${cart.id} · cart · ${cart.haulingJob?.phase ?? 'idle'} · ${cart.items.length} stacks`;
        const nextPosition: [number, number, number] = [cart.position.x, cart.position.y, cart.position.z];
        if (Math.hypot(
          nextPosition[0] - visual.currentPosition[0],
          nextPosition[2] - visual.currentPosition[2],
        ) > 6) {
          visual.currentPosition = [...nextPosition];
        }
        visual.targetPosition = nextPosition;
        visual.targetHeading = Number.isFinite(cart.heading) ? (cart.heading ?? 0) : 0;

        const cargoSeen = new Set<string>();
        cart.items.forEach((item, index) => {
          cargoSeen.add(item.id);
          cargoItemCount += 1;
          cargoQuantityTotal += item.quantity;
          let cargo = visual!.cargoNodes.get(item.id);
          const legacySlot = index % 8;
          const legacyLayer = Math.floor(index / 8);
          const legacyColumn = legacySlot % 4;
          const legacyRow = Math.floor(legacySlot / 4);
          const localPosition = visual!.usesSculta
            ? getScultaCourierCartCargoLocalPosition(index)
            : [
              (legacyColumn - 1.5) * 0.19,
              0.58 + legacyLayer * 0.16,
              (legacyRow - 0.5) * 0.22,
            ] as [number, number, number];
          if (!localPosition) {
            cargoOverflowCount += 1;
            if (cargo) cargo.enabled = false;
            return;
          }
          if (!cargo) {
            cargo = addPrimitive(
              pc,
              app,
              `entityId:cargo:${cart.id}:${item.id}`,
              'box',
              localPosition,
              visual!.cargoMarkerLocalScale,
              itemMarkerMaterial,
              { cast: true, receive: true },
              undefined,
              visual!.visualRoot,
            );
            visual!.cargoNodes.set(item.id, cargo);
          }
          cargo.enabled = true;
          cargo.name = `entityId:cargo:${cart.id}:${item.id} · ${item.definitionId} × ${item.quantity} · réservé ${item.reservedQuantity}`;
          cargo.setLocalPosition(localPosition[0], localPosition[1], localPosition[2]);
        });

        for (const [itemId, cargo] of visual.cargoNodes) {
          if (cargoSeen.has(itemId)) continue;
          itemEntityIds.delete(cargo);
          worldEntityTargets.delete(cargo);
          cargo.destroy();
          visual.cargoNodes.delete(itemId);
        }
      }
    }

    for (const [cartId, visual] of physicalCartNodes) {
      if (seen.has(cartId)) continue;
      worldEntityTargets.delete(visual.root);
      for (const cargo of visual.cargoNodes.values()) {
        itemEntityIds.delete(cargo);
        worldEntityTargets.delete(cargo);
      }
      visual.root.destroy();
      physicalCartNodes.delete(cartId);
    }
    canvas.dataset.playcanvasPhysicalCartCount = String(physicalCartNodes.size);
    canvas.dataset.playcanvasPhysicalCartCargoItemCount = String(cargoItemCount);
    canvas.dataset.playcanvasPhysicalCartCargoQuantity = String(cargoQuantityTotal);
    canvas.dataset.playcanvasPhysicalCartCargoOverflowCount = String(cargoOverflowCount);
    canvas.dataset.playcanvasPhysicalCartActiveHaulCount = String(carts.filter(cart => !!cart.haulingJob).length);
    canvas.dataset.playcanvasPhysicalCartCollisionCount = String([...physicalCartNodes.values()]
      .filter(visual => !!visual.root.collision && visual.root.rigidbody?.type === 'kinematic').length);
    canvas.dataset.playcanvasPhysicalCartScultaVisualCount = String([...physicalCartNodes.values()]
      .filter(visual => visual.usesSculta).length);
    canvas.dataset.playcanvasPhysicalCartFallbackVisualCount = String([...physicalCartNodes.values()]
      .filter(visual => !visual.usesSculta).length);
    canvas.dataset.playcanvasPhysicalCartVisualProfile = activeScultaModel ? 'sculta-courier-handcart-v1' : 'legacy-cart-fallback';
  };

  const updateWorld = (snapshot: PlayCanvasWorldSnapshot) => {
    activeZone = snapshot.zone;
    activeResidentsById = new Map<string, PlayCanvasWorldSnapshot['residents'][number]>((snapshot.zone === 'zone_verte' ? snapshot.residents : []).map(resident => [resident.id, resident] as const));
    for (const id of residentMotionById.keys()) {
      if (!activeResidentsById.has(id)) {
        residentMotionById.delete(id);
        residentVisuals.delete(id);
      }
    }
    synchronizeShipmentCarts(snapshot);
    synchronizePhysicalCartContainers(snapshot);
    regionalSceneRoot.enabled = snapshot.zone === 'zone_verte';
    greenhouseSceneRoot.enabled = snapshot.zone === 'serre7';
    activeWorldItems = snapshot.items.filter(item => item.zoneId === snapshot.zone);
    if (greenhouseScene) {
      greenhouseScene.seedlingRoot.enabled = snapshot.greenhouse.seedPlanted;
      const valveMaterial = snapshot.greenhouse.valveActivated
        ? greenhouseScene.valveActive
        : greenhouseScene.valveMetal;
      if (greenhouseScene.valveBody.render) {
        greenhouseScene.valveBody.render.material = valveMaterial;
      }
      if (greenhouseScene.valveHandle.render) {
        greenhouseScene.valveHandle.render.material = valveMaterial;
      }
    }
    const playerSnapshot = snapshot.actors.find(actor => actor.kind === 'player');
    if (playerSnapshot) {
      const externalDisplacement = Math.hypot(
        playerSnapshot.position.x - lastReportedPlayerPosition[0],
        playerSnapshot.position.y - lastReportedPlayerPosition[1],
        playerSnapshot.position.z - lastReportedPlayerPosition[2],
      );
      // Large out-of-band moves represent a save load, zone transition or
      // authoritative recovery. Normal physics samples are never teleported.
      if (externalDisplacement > 0.45) {
        playerEntity.rigidbody?.teleport(
          playerSnapshot.position.x,
          playerSnapshot.position.y,
          playerSnapshot.position.z,
        );
        lastReportedPlayerPosition = [playerSnapshot.position.x, playerSnapshot.position.y, playerSnapshot.position.z];
      }
      if (playerSnapshot.heading !== undefined) {
        budVisual.setLocalEulerAngles(0, playerSnapshot.heading * 180 / Math.PI, 0);
      }
    }
    synchronizeProjection(
      actorNodes,
      snapshot.zone === 'zone_verte' ? snapshot.actors.filter(actor => actor.kind !== 'player') : [],
      actor => addPrimitive(
        pc, app, `Gameplay actor · ${actor.id}`, 'sphere',
        [actor.position.x, actor.position.y + 0.78, actor.position.z],
        actor.kind === 'player' ? [0.42, 0.78, 0.34] : [0.32, 0.62, 0.28],
        actor.kind === 'player' ? playerMarkerMaterial : actorMarkerMaterial,
        { cast: true, receive: true }, undefined, projectionRoot,
      ),
      (entity, actor) => {
        entity.name = `entityId:actor:${actor.id}`;
        entity.setLocalPosition(actor.position.x, actor.position.y + 0.78, actor.position.z);
        if (actor.heading !== undefined) entity.setLocalEulerAngles(0, actor.heading * 180 / Math.PI, 0);
      },
    );

    synchronizeProjection(
      itemNodes,
      activeWorldItems,
      item => {
        const entity = addPrimitive(
          pc, app, `World item · ${item.id}`, 'box',
          [item.position.x, item.position.y + 0.16, item.position.z],
          [0.28, 0.28, 0.28], itemMarkerMaterial,
          { cast: true, receive: true }, undefined, projectionRoot,
        );
        entity.addComponent('collision', {
          type: 'box',
          halfExtents: new pc.Vec3(0.18, 0.18, 0.18),
        });
        entity.addComponent('rigidbody', {
          type: 'kinematic',
          friction: 0.45,
          restitution: 0,
        });
        itemEntityIds.set(entity, item.id);
        worldEntityTargets.set(entity, { kind: 'item', id: item.id });
        return entity;
      },
      (entity, item) => {
        entity.name = `entityId:item:${item.id} · ${item.definitionId} × ${item.quantity}`;
        entity.setLocalPosition(item.position.x, item.position.y + 0.16, item.position.z);
      },
    );

    const regionalWorkstations = snapshot.zone === 'zone_verte' ? snapshot.workstations : [];
    const scultaOutputContainerIds = getScultaIndustryOutputContainerIds(regionalWorkstations);

    synchronizeProjection(
      containerNodes,
      snapshot.zone === 'zone_verte' ? snapshot.containers.filter(container => container.kind !== 'cart') : [],
      container => {
        const root = new pc.Entity(`entityId:container:${container.id}`);
        root.setLocalPosition(container.position.x, container.position.y, container.position.z);
        root.addComponent('collision', {
          type: 'box',
          halfExtents: new pc.Vec3(0.38, 0.36, 0.30),
          linearOffset: new pc.Vec3(0, 0.34, 0),
        });
        root.addComponent('rigidbody', { type: 'kinematic' });
        projectionRoot.addChild(root);

        const crateModel = scultaOutputContainerIds.has(container.id)
          ? scultaIndustrialModels.hempStorageCrate
          : undefined;
        if (crateModel) {
          const crateProfile = SCULTA_INDUSTRIAL_VISUAL_PROFILES.hempStorageCrate;
          instantiateContainer(
            crateModel,
            app,
            `visual:sculta-storage-crate:${container.id}`,
            [0, 0, 0],
            crateProfile.scale,
            crateProfile.yawOffsetRadians * 180 / Math.PI,
            undefined,
            root,
          );
          containerScultaVisualAttached.add(root);
        } else {
          const marker = addPrimitive(
            pc, app, `Physical container marker · ${container.id}`, 'box',
            [0, 0.34, 0],
            [0.72, 0.68, 0.58], containerMarkerMaterial,
            { cast: true, receive: true }, undefined, root,
          );
          if (scultaOutputContainerIds.has(container.id)) containerScultaFallbackNodes.set(root, marker);
        }
        worldEntityTargets.set(root, { kind: 'container', id: container.id });
        return root;
      },
      (entity, container) => {
        const crateModel = scultaOutputContainerIds.has(container.id)
          ? scultaIndustrialModels.hempStorageCrate
          : undefined;
        if (crateModel && !containerScultaVisualAttached.has(entity)) {
          containerScultaFallbackNodes.get(entity)?.destroy();
          const crateProfile = SCULTA_INDUSTRIAL_VISUAL_PROFILES.hempStorageCrate;
          instantiateContainer(
            crateModel,
            app,
            `visual:sculta-storage-crate:${container.id}`,
            [0, 0, 0],
            crateProfile.scale,
            crateProfile.yawOffsetRadians * 180 / Math.PI,
            undefined,
            entity,
          );
          containerScultaVisualAttached.add(entity);
        }
        entity.name = `entityId:container:${container.id} · ${container.itemCount} stacks`;
        entity.setLocalPosition(container.position.x, container.position.y, container.position.z);
      },
    );

    const scultaWorkstationBindings = regionalWorkstations.flatMap(station => {
      const modelKey = resolveScultaWorkstationModelKey(station.tags);
      return modelKey ? [{ stationId: station.id, modelKey, outputContainerId: station.outputContainerId }] : [];
    });

    synchronizeProjection(
      workstationNodes,
      regionalWorkstations,
      station => {
        const root = new pc.Entity(`entityId:workstation:${station.id}`);
        root.setLocalPosition(station.position.x, station.position.y, station.position.z);
        root.addComponent('collision', {
          type: 'box',
          halfExtents: new pc.Vec3(0.30, 0.50, 0.30),
          linearOffset: new pc.Vec3(0, 0.48, 0),
        });
        root.addComponent('rigidbody', { type: 'kinematic' });
        projectionRoot.addChild(root);

        const modelKey = resolveScultaWorkstationModelKey(station.tags);
        const model = modelKey ? scultaIndustrialModels[modelKey] : undefined;
        if (modelKey && model) {
          const modelProfile = SCULTA_INDUSTRIAL_VISUAL_PROFILES[modelKey];
          instantiateContainer(
            model,
            app,
            `visual:sculta:${modelKey}:${station.id}`,
            [0, 0, 0],
            modelProfile.scale,
            modelProfile.yawOffsetRadians * 180 / Math.PI,
            undefined,
            root,
          );
          workstationScultaVisualAttached.add(root);
        } else {
          const marker = addPrimitive(
            pc, app, `Physical workstation marker · ${station.id}`, 'cylinder',
            [0, 0.48, 0],
            [0.52, 0.96, 0.52],
            station.operationalStatus === 'failed' ? failedWorkstationMarkerMaterial : workstationMarkerMaterial,
            { cast: true, receive: true }, undefined, root,
          );
          if (modelKey) workstationScultaFallbackNodes.set(root, marker);
        }
        worldEntityTargets.set(root, { kind: 'workstation', id: station.id });
        return root;
      },
      (entity, station) => {
        const modelKey = resolveScultaWorkstationModelKey(station.tags);
        const model = modelKey ? scultaIndustrialModels[modelKey] : undefined;
        if (modelKey && model && !workstationScultaVisualAttached.has(entity)) {
          workstationScultaFallbackNodes.get(entity)?.destroy();
          const modelProfile = SCULTA_INDUSTRIAL_VISUAL_PROFILES[modelKey];
          instantiateContainer(
            model,
            app,
            `visual:sculta:${modelKey}:${station.id}`,
            [0, 0, 0],
            modelProfile.scale,
            modelProfile.yawOffsetRadians * 180 / Math.PI,
            undefined,
            entity,
          );
          workstationScultaVisualAttached.add(entity);
        }
        entity.name = `entityId:workstation:${station.id} · ${station.operationalStatus ?? 'legacy'} · ${Math.round(station.condition)}%`;
        entity.setLocalPosition(station.position.x, station.position.y, station.position.z);
      },
    );

    const scultaOutputContainerCount = [...scultaOutputContainerIds]
      .filter(id => snapshot.containers.some(container => container.id === id)).length;
    const scultaLoadedMachineCount = scultaWorkstationBindings
      .filter(binding => !!scultaIndustrialModels[binding.modelKey]).length;
    const scultaLoadedCrateCount = scultaIndustrialModels.hempStorageCrate ? scultaOutputContainerCount : 0;
    canvas.dataset.playcanvasScultaIndustryBindings = JSON.stringify(scultaWorkstationBindings);
    canvas.dataset.playcanvasScultaIndustryVisualCount = String(scultaLoadedMachineCount + scultaLoadedCrateCount);
    canvas.dataset.playcanvasScultaIndustryFallbackCount = String(
      (scultaWorkstationBindings.length - scultaLoadedMachineCount)
      + (scultaOutputContainerCount - scultaLoadedCrateCount),
    );

    synchronizeProjection(
      residentNodes,
      snapshot.zone === 'zone_verte' ? snapshot.residents : [],
      resident => {
        const root = new pc.Entity(`Resident · ${resident.id}`);
        projectionRoot.addChild(root);
        root.addComponent('collision', { type: 'box', halfExtents: new pc.Vec3(0.18, 0.68, 0.18) });
        root.addComponent('rigidbody', { type: 'kinematic' });
        worldEntityTargets.set(root, { kind: 'resident', id: resident.id });
        const body = addPrimitive(pc, app, `Resident body · ${resident.profession}`, 'cylinder',
          [0, 0.72, 0], [0.30, 0.72, 0.27], getResidentMaterial(resident.profession),
          { cast: true, receive: true }, undefined, root);
        addPrimitive(pc, app, 'Resident head', 'sphere',
          [0, 1.20, 0], [0.21, 0.23, 0.20], residentSkinMaterial,
          { cast: true, receive: true }, undefined, root);
        addPrimitive(pc, app, 'Resident belt', 'box',
          [0, 0.47, 0], [0.34, 0.075, 0.29], actorMarkerMaterial,
          { cast: false }, undefined, root);
        const leftArm = addPrimitive(pc, app, 'Resident left arm', 'cylinder',
          [-0.22, 0.76, 0], [0.12, 0.54, 0.12], residentSkinMaterial,
          { cast: true, receive: true }, undefined, root);
        const rightArm = addPrimitive(pc, app, 'Resident right arm', 'cylinder',
          [0.22, 0.76, 0], [0.12, 0.54, 0.12], residentSkinMaterial,
          { cast: true, receive: true }, undefined, root);
        const leftLeg = addPrimitive(pc, app, 'Resident left leg', 'cylinder',
          [-0.10, 0.25, 0], [0.14, 0.50, 0.14], getResidentMaterial('artisan'),
          { cast: true, receive: true }, undefined, root);
        const rightLeg = addPrimitive(pc, app, 'Resident right leg', 'cylinder',
          [0.10, 0.25, 0], [0.14, 0.50, 0.14], getResidentMaterial('artisan'),
          { cast: true, receive: true }, undefined, root);
        residentVisuals.set(resident.id, { body, leftArm, rightArm, leftLeg, rightLeg });
        const motion = createPlayCanvasResidentMotion(resident);
        residentMotionById.set(resident.id, motion);
        const initialPose = advancePlayCanvasResidentMotion(motion, resident, 0);
        root.setLocalPosition(initialPose.x, WORLD_SURFACE_Y, initialPose.z);
        root.setLocalEulerAngles(0, initialPose.yaw * 180 / Math.PI, 0);
        return root;
      },
      (entity, resident) => {
        entity.name = `entityId:resident:${resident.id} · ${resident.profession} · ${resident.workforceState ?? resident.activity}`;
        const motion = residentMotionById.get(resident.id);
        if (!motion) {
          const created = createPlayCanvasResidentMotion(resident);
          residentMotionById.set(resident.id, created);
        }
        // Updating the snapshot may change the destination, job phase or
        // assigned workplace. A zero-delta step synchronizes route identity
        // without advancing time or mutating the authoritative resident.
        const currentMotion = residentMotionById.get(resident.id);
        if (currentMotion) advancePlayCanvasResidentMotion(currentMotion, resident, 0);
      },
    );

    canvas.dataset.playcanvasResidentCount = String(residentNodes.size);

    synchronizeProjection(
      cropNodes,
      snapshot.zone === 'zone_verte' ? snapshot.crops.filter(crop => crop.stage !== 'harvested') : [],
      crop => {
        const root = new pc.Entity(`Crop · ${crop.id}`);
        projectionRoot.addChild(root);
        root.addComponent('collision', { type: 'box', halfExtents: new pc.Vec3(0.28, 0.48, 0.28) });
        root.addComponent('rigidbody', { type: 'kinematic' });
        worldEntityTargets.set(root, { kind: 'crop', id: crop.id, plotId: crop.plotId, stage: crop.stage });
        const height = crop.stage === 'seedling' ? 0.22
          : crop.stage === 'vegetative' ? 0.48
          : crop.stage === 'flowering' ? 0.70
          : crop.stage === 'mature' ? 0.82 : 0.34;
        for (const offset of [-0.12, 0, 0.12]) {
          addPrimitive(pc, app, `Hemp stalk · ${crop.id}`, 'cone',
            [offset, height * 0.5, Math.abs(offset) * 0.5],
            [0.10, height, 0.10], getCropStageMaterial(crop.stage),
            { cast: true, receive: true }, undefined, root);
        }
        return root;
      },
      (entity, crop) => {
        entity.name = `entityId:crop:${crop.id} · ${crop.cultivarId} · ${crop.stage} · qualité ${Math.round(crop.quality)}%`;
        entity.setLocalPosition(crop.position.x, crop.position.y, crop.position.z);
        const height = crop.stage === 'seedling' ? 0.70
          : crop.stage === 'vegetative' ? 1.0
          : crop.stage === 'flowering' ? 1.25
          : crop.stage === 'mature' ? 1.42 : 0.55;
        entity.setLocalScale(1, height, 1);
      },
    );
  };
  // AppBase initialization applies its own default canvas settings. Set the
  // adaptive DPR only after init, then resize the back buffer so the first
  // rendered frame cannot inherit the browser's uncapped devicePixelRatio.
  device.maxPixelRatio = Math.min(window.devicePixelRatio || 1, QUALITY[quality].pixelRatio);
  // Static batching is split spatially (128 m cells) and by material/shadow
  // state. This keeps the static settlement cheap without merging the whole
  // region into one uncullable megamesh.
  const staticBatchGroup = app.batcher.addGroup('Ganja Dynasty · static regional chunks', false, 128);
  const greenhouseBatchGroup = app.batcher.addGroup('Ganja Dynasty · Serre 7 static geometry', false, 64);
  app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
  app.setCanvasResolution(pc.RESOLUTION_AUTO);
  // Outdoor PBR is lit by a physically coherent sky + one sun. Keep the
  // ambient fill restrained; a flat ambient tint would wash out the materials.
  app.scene.ambientLight = new pc.Color(0.16, 0.19, 0.23);
  app.scene.exposure = 1.0;
  app.scene.fog.type = pc.FOG_NONE; // DynamicSkyEffect provides height-aware aerial haze.

  const totalAssets = 35; // 27 used PBR texture maps + 3 legacy GLBs + 5 Sculta GLBs.
  onStatus({ phase: 'device-ready', message: 'Périphérique prêt. Préchargement du quartier, des transports, des machines et des matériaux PBR…', backend, gpu, quality, pixelRatio: device.maxPixelRatio, loadedAssets: 0, totalAssets });
  onStatus({ phase: 'loading-world', message: 'Préchargement des 27 cartes PBR, des modèles du village, des machines et équipements Sculta…', backend, gpu, quality, pixelRatio: device.maxPixelRatio, loadedAssets: 0, totalAssets });
  const scultaAssetDatasetKeys: Record<ScultaModelAssetKey, string> = {
    courierHandcart: 'playcanvasScultaCartAsset',
    hempSeedOilPress: 'playcanvasScultaOilPressAsset',
    hempFiberDecorticator: 'playcanvasScultaDecorticatorAsset',
    hempDryingRack: 'playcanvasScultaDryingRackAsset',
    hempStorageCrate: 'playcanvasScultaStorageCrateAsset',
  };
  for (const datasetKey of Object.values(scultaAssetDatasetKeys)) canvas.dataset[datasetKey] = 'loading';

  let loadedAssets = 0;
  const reportAsset = () => {
    loadedAssets += 1;
    onStatus({
      phase: 'loading-world',
      message: `Préchargement du monde régional : ${loadedAssets}/${totalAssets} ressources GPU.`,
      backend,
      gpu,
      quality,
      pixelRatio: device.maxPixelRatio,
      loadedAssets,
      totalAssets,
    });
  };

  const cleanupListeners: Array<() => void> = [];
  let cameraFrame: InstanceType<typeof pc.CameraFrame> | null = null;
  let dynamicSky: DynamicSkyRuntime | null = null;
  try {
    updateWorld(initialSnapshot);
    // All regional source assets are decoded before the scene is started. The
    // previous Three.js renderer remains the production fallback until this
    // PlayCanvas scene passes the browser and gameplay migration gates.
    const texturePromise = loadSurfaceMaps(pc, app, () => {
      // Report every decoded source map; progress is not a single opaque stage.
      reportAsset();
    });
    const modelUrls = [
      ['/models/hemp-village-cottage.glb', 'hemp-village-cottage.glb'],
      ['/models/engine-preview/oak-tree.glb', 'oak-tree.glb'],
      ['/models/engine-preview/medieval-cart.glb', 'medieval-cart.glb'],
    ] as const;
    const modelPromises = modelUrls.map(async ([url, name]) => {
      const model = await loadContainer(app, url, name);
      reportAsset();
      return model;
    });
    const loadOptionalScultaModel = async (key: ScultaModelAssetKey) => {
      const dataKey = scultaAssetDatasetKeys[key];
      try {
        const model = await loadContainer(app, SCULTA_MODEL_ASSETS[key].url, `sculta-${SCULTA_MODEL_ASSETS[key].id}.glb`);
        canvas.dataset[dataKey] = 'loaded';
        reportAsset();
        return model;
      } catch (error) {
        // Sculta is a visual-only enhancement. The physical entity and its
        // collider remain usable with the established primitive/legacy fallback.
        canvas.dataset[dataKey] = 'fallback';
        canvas.dataset[`${dataKey}Error`] = error instanceof Error ? error.message.slice(0, 240) : 'GLB unavailable';
        return null;
      }
    };
    const [
      loadedScultaCartModel,
      loadedScultaOilPressModel,
      loadedScultaDecorticatorModel,
      loadedScultaDryingRackModel,
      loadedScultaStorageCrateModel,
    ] = await Promise.all([
      loadOptionalScultaModel('courierHandcart'),
      loadOptionalScultaModel('hempSeedOilPress'),
      loadOptionalScultaModel('hempFiberDecorticator'),
      loadOptionalScultaModel('hempDryingRack'),
      loadOptionalScultaModel('hempStorageCrate'),
    ]);
    const [maps, [cottageModel, treeModel, loadedCartModel]] = await Promise.all([
      texturePromise,
      Promise.all(modelPromises),
    ]);
    cartModel = loadedCartModel;
    scultaCourierCartModel = loadedScultaCartModel;
    scultaIndustrialModels = {
      hempSeedOilPress: loadedScultaOilPressModel ?? undefined,
      hempFiberDecorticator: loadedScultaDecorticatorModel ?? undefined,
      hempDryingRack: loadedScultaDryingRackModel ?? undefined,
      hempStorageCrate: loadedScultaStorageCrateModel ?? undefined,
    };

    const camera = createCamera(pc, app);
    const sun = createSun(pc, app);
    const authoredWorld = addAuthoredRegionalWorld(
      pc, app, maps, staticBatchGroup.id, cottageModel, treeModel, regionalSceneRoot,
    );
    greenhouseScene = addAuthoredGreenhouseWorld(pc, app, maps, greenhouseBatchGroup.id, greenhouseSceneRoot);
    worldEntityTargets.set(greenhouseScene.valveRoot, { kind: 'greenhouse-valve', id: 'serre7-greenhouse-valve' });
    onStatus({
      phase: 'loading-world',
      message: `Monde PlayCanvas : ${authoredWorld.buildingCount} bâtiments, ${authoredWorld.workshopCount} ateliers, ${authoredWorld.plotCount} parcelles, ${authoredWorld.roadCount} routes, ${authoredWorld.forestCount} arbres · Serre 7 et ses 34 plants chargés.`,
      backend, gpu, quality, loadedAssets, totalAssets,
    });
    app.batcher.generate([staticBatchGroup.id, greenhouseBatchGroup.id]);
    updateWorld(initialSnapshot);

    camera.camera!.gammaCorrection = pc.GAMMA_SRGB;
    cameraFrame = new pc.CameraFrame(app, camera.camera!);
    cameraFrame.rendering.toneMapping = pc.TONEMAP_AGX;
    const qualityLight = sun.light!;

    // DynamicSkyEffect supplies the physically based sky gradient, sun/sky
    // balance, IBL atlas and aerial perspective. Keep volumetric cloud raymarch
    // for the ultra profile; low/balanced use the cheaper flat cloud layer.
    const SkyEffectCtor = (pc as RuntimePc & { DynamicSkyEffect?: new (graphicsDevice: AppBase['graphicsDevice']) => DynamicSkyRuntime }).DynamicSkyEffect;
    if (!SkyEffectCtor) {
      throw new Error('DynamicSkyEffect absent du package PlayCanvas 2.24.4 : impossible de garantir le ciel atmosphérique et l’IBL.');
    }
    const activeDynamicSky = new SkyEffectCtor(device);
    dynamicSky = activeDynamicSky;
    activeDynamicSky.light = qualityLight;
    activeDynamicSky.azimuth = 132;
    activeDynamicSky.elevation = 28;
    activeDynamicSky.sunIntensity = 1.65;
    activeDynamicSky.cloudCoverage = 0.43;
    activeDynamicSky.cloudHeight = 1850;
    activeDynamicSky.cloudThickness = 1250;
    activeDynamicSky.cloudQuality = 0.42;
    activeDynamicSky.haze = true;
    activeDynamicSky.hazeDensity = 0.00022;
    activeDynamicSky.hazeHeight = 240;
    activeDynamicSky.hazeBaseHeight = 0;
    activeDynamicSky.lighting = true;
    activeDynamicSky.lightingInterpolation = false;
    cameraFrame.addEffect(activeDynamicSky as never);

    const applyQuality = (next: RenderQuality) => {
      quality = next;
      const preset = QUALITY[next];
      device.maxPixelRatio = resolvePlayCanvasPixelRatio(window.devicePixelRatio || 1, preset.pixelRatio, runtimeConstrained);
      app.setCanvasResolution(pc.RESOLUTION_AUTO);
      app.resizeCanvas();
      qualityLight.castShadows = !runtimeConstrained;
      qualityLight.shadowResolution = preset.shadowResolution;
      qualityLight.shadowDistance = preset.shadowDistance;
      qualityLight.numCascades = preset.cascades;
      qualityLight.shadowType = preset.shadowType === 'pcf1' ? pc.SHADOW_PCF1_32F : preset.shadowType === 'pcf5' ? pc.SHADOW_PCF5_32F : pc.SHADOW_PCF3_32F;
      if (dynamicSky) {
        dynamicSky.cloudType = preset.volumetricClouds ? pc.CLOUDTYPE_VOLUMETRIC : pc.CLOUDTYPE_FLAT;
        dynamicSky.cloudResolution = preset.volumetricClouds ? 0.45 : 0.25;
        dynamicSky.cloudQuality = runtimeConstrained ? 0.12 : next === 'high' ? 0.62 : next === 'balanced' ? 0.42 : 0.28;
        dynamicSky.atlasSize = runtimeConstrained ? 64 : next === 'high' ? 512 : next === 'balanced' ? 384 : 256;
        // PlayCanvas recommends generating sky lighting well above atlas size.
        dynamicSky.lightingResolution = runtimeConstrained ? 64 : next === 'high' ? 1024 : next === 'balanced' ? 768 : 512;
        dynamicSky.lighting = !runtimeConstrained;
        dynamicSky.haze = !runtimeConstrained;
      }
      cameraFrame!.rendering.renderTargetScale = runtimeConstrained ? 0.42 : preset.renderScale;
      cameraFrame!.rendering.samples = 1;
      cameraFrame!.rendering.sharpness = next === 'low' ? 0.22 : 0.12;
      cameraFrame!.taa.enabled = preset.taa && !runtimeConstrained;
      // SsaoEffect is controlled by its type, not an `enabled` boolean.
      // COMBINE applies AO to the linear HDR scene before tone mapping.
      cameraFrame!.ssao.type = preset.ssao ? pc.SSAOTYPE_COMBINE : pc.SSAOTYPE_NONE;
      cameraFrame!.ssao.blurEnabled = true;
      cameraFrame!.ssao.samples = preset.ssaoSamples;
      cameraFrame!.ssao.intensity = preset.ssaoIntensity;
      cameraFrame!.ssao.radius = next === 'high' ? 22 : 14;
      cameraFrame!.bloom.intensity = runtimeConstrained ? 0 : preset.bloom;
      cameraFrame!.bloom.threshold = 1.2;
      cameraFrame!.vignette.intensity = next === 'low' ? 0.025 : 0.045;
      cameraFrame!.update();
      onStatus({
        phase: 'warming-up',
        message: `Profil ${next.toUpperCase()}${runtimeConstrained ? ' · compatibilité logicielle' : ''} appliqué · DPR cible ${device.maxPixelRatio.toFixed(2)} · ${runtimeConstrained ? 'ombres et post-effets lourds désactivés' : 'ombres solaires conservées'}.`,
        backend,
        gpu,
        quality: next,
        pixelRatio: canvas.clientWidth > 0 ? device.width / canvas.clientWidth : device.maxPixelRatio,
        targetPixelRatio: device.maxPixelRatio,
        loadedAssets,
        totalAssets,
      });
    };
    applyQuality(quality);

    // Prepare the canvas now, but do not start the RAF/update loop until every
    // runtime callback (including player input and physics updates) is attached.
    app.resizeCanvas();
    const resize = () => app.resizeCanvas();
    window.addEventListener('resize', resize);
    cleanupListeners.push(() => window.removeEventListener('resize', resize));

    let fps = 0;
    let frameP95Ms: number | undefined;
    let frameWindowStart = performance.now();
    let renderedFramesInWindow = 0;
    const frameSamplesMs: number[] = [];
    let warmupFrames = 0;
    let warmupComplete = false;
    let slowFrameWindows = 0;
    let frameEndCount = 0;
    canvas.dataset.playcanvasFrameEndCount = '0';
    canvas.dataset.playcanvasRuntimeStarted = 'false';
    canvas.dataset.playcanvasRuntimeDestroyed = 'false';
    canvas.dataset.playcanvasDocumentVisibility = document.visibilityState;
    // frameend is emitted after the application has completed its render.
    // Counting update() callbacks would unlock the game even if the canvas had
    // not produced a single visible frame (e.g. background tab / lost context).
    const onFrameEnd = () => {
      // Re-publish interaction targets after PlayCanvas has rendered the latest
      // camera transform. updateCamera() also publishes eagerly during update,
      // when cached view matrices may still describe the preceding frame.
      updatePickTargetTelemetry();
      frameEndCount += 1;
      canvas.dataset.playcanvasFrameEndCount = String(frameEndCount);
      canvas.dataset.playcanvasLastFrameEndAt = performance.now().toFixed(1);
      canvas.dataset.playcanvasDocumentVisibility = document.visibilityState;
      canvas.dataset.playcanvasWindowFocused = String(document.hasFocus());
      warmupFrames += 1;
      renderedFramesInWindow += 1;
      const now = performance.now();
      const playerPosition = playerEntity.getPosition();
      const movedSinceStoreSync = Math.hypot(
        playerPosition.x - lastReportedPlayerPosition[0],
        playerPosition.y - lastReportedPlayerPosition[1],
        playerPosition.z - lastReportedPlayerPosition[2],
      );
      if (movedSinceStoreSync >= 0.065) {
        lastReportedPlayerPosition = [playerPosition.x, playerPosition.y, playerPosition.z];
        onPlayerPosition([...lastReportedPlayerPosition]);
      }
      const observedFrameMs = app.stats.frameTime;
      if (Number.isFinite(observedFrameMs) && observedFrameMs > 0 && observedFrameMs < 1000) {
        frameSamplesMs.push(observedFrameMs);
        if (frameSamplesMs.length > 180) frameSamplesMs.shift();
      }
      if (now - frameWindowStart < 1000) return;
      fps = Math.round(renderedFramesInWindow * 1000 / Math.max(1, now - frameWindowStart));
      if (frameSamplesMs.length) {
        const ordered = [...frameSamplesMs].sort((a, b) => a - b);
        frameP95Ms = ordered[Math.min(ordered.length - 1, Math.ceil(ordered.length * 0.95) - 1)];
      }
      frameSamplesMs.length = 0;
      renderedFramesInWindow = 0;
      frameWindowStart = now;
      // A hidden GPU string must not trap a slow software renderer in Balanced.
      if (!runtimeConstrained && warmupFrames >= 8) {
        const slowWindow = fps <= 10 && (frameP95Ms ?? 1000 / Math.max(1, fps)) >= 80;
        slowFrameWindows = slowWindow ? slowFrameWindows + 1 : 0;
        if (slowFrameWindows >= 2) {
          runtimeConstrained = true;
          applyQuality('low');
        }
      }
      warmupComplete = warmupFrames >= 45;
      const actualPixelRatio = canvas.clientWidth > 0 ? device.width / canvas.clientWidth : device.maxPixelRatio;
      const stats = app.stats;
      const gpuFrameMs = stats.gpuFrameTime;
      onStatus({
        phase: warmupComplete ? 'ready' : 'warming-up',
        message: warmupComplete
          ? `Monde prêt · ${loadedAssets}/${totalAssets} ressources · ${stats.drawCallCount} draw calls · ${runtimeConstrained ? 'profil de compatibilité logicielle' : 'ciel IBL PBR et ombres actives'}.`
          : `Préchauffage GPU · ${warmupFrames}/45 images réellement terminées.`,
        backend,
        gpu,
        fps,
        quality,
        pixelRatio: actualPixelRatio,
        targetPixelRatio: device.maxPixelRatio,
        drawCalls: stats.drawCallCount,
        primitiveCount: typeof stats.primitiveCount === 'number' ? stats.primitiveCount : undefined,
        frameP95Ms,
        cpuRenderMs: stats.cpuRenderTime,
        gpuFrameMs: typeof gpuFrameMs === 'number' ? gpuFrameMs : undefined,
        gpuMemoryMb: stats.vramTotalBytes / (1024 * 1024),
        gpuTextureMemoryMb: stats.vramTextureBytes / (1024 * 1024),
        loadedAssets,
        totalAssets,
        warmupFrames,
        runtimeConstrained,
      });
    };
    app.on('frameend', onFrameEnd);
    cleanupListeners.push(() => app.off('frameend', onFrameEnd));

    const onDeviceLost = () => {
      warmupFrames = 0;
      warmupComplete = false;
      onStatus({ phase: 'error', message: 'Périphérique GPU perdu. Le moteur tente sa restauration ; ne ferme pas la session.', backend, gpu, quality, loadedAssets, totalAssets, warmupFrames, runtimeConstrained });
    };
    const onDeviceRestored = () => {
      warmupFrames = 0;
      warmupComplete = false;
      frameSamplesMs.length = 0;
      frameP95Ms = undefined;
      frameWindowStart = performance.now();
      renderedFramesInWindow = 0;
      onStatus({ phase: 'warming-up', message: 'Périphérique GPU restauré. Recompilation des shaders et réchauffement du rendu…', backend, gpu, quality, loadedAssets, totalAssets, warmupFrames, runtimeConstrained });
    };
    const onDeviceRestoreFailed = (error: Error) => {
      onStatus({ phase: 'error', message: `Le navigateur n’a pas pu restaurer le périphérique GPU : ${error.message}`, backend, gpu, quality, loadedAssets, totalAssets, warmupFrames, runtimeConstrained });
    };
    device.on('devicelost', onDeviceLost);
    device.on('devicerestored', onDeviceRestored);
    device.on('devicerestorefailed', onDeviceRestoreFailed);
    cleanupListeners.push(() => device.off('devicelost', onDeviceLost));
    cleanupListeners.push(() => device.off('devicerestored', onDeviceRestored));
    cleanupListeners.push(() => device.off('devicerestorefailed', onDeviceRestoreFailed));

    let yaw = getPlayCanvasCameraYawForLocation(initialSnapshot.zone, playerActor.position);
    let pitch = 0.32;
    let distance = 5.2;
    let playerFacingYaw = playerActor.heading ?? 0;
    let dragging = false;
    let pointerStartX = 0;
    let pointerStartY = 0;
    let pointerMoved = false;
    let lastX = 0;
    let lastY = 0;
    const input = createInputState();
    const playerMotionState = createPlayCanvasPlayerMotionState();
    const controlledKeys = new Set([
      'KeyW', 'KeyA', 'KeyS', 'KeyD',
      'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
      'Space', 'ShiftLeft', 'ShiftRight',
    ]);
    let interactAtCenter: (() => void) | null = null;
    const isEditableTarget = (target: EventTarget | null) => {
      const element = target as HTMLElement | null;
      return !!element && (
        element.isContentEditable
        || element.tagName === 'INPUT'
        || element.tagName === 'TEXTAREA'
        || element.tagName === 'SELECT'
      );
    };
    const keyDown = (event: KeyboardEvent) => {
      canvas.dataset.playcanvasLastKeyDown = event.code;
      canvas.dataset.playcanvasLastKeyTarget = (event.target as HTMLElement | null)?.tagName ?? 'unknown';
      const editableTarget = isEditableTarget(event.target);
      canvas.dataset.playcanvasLastKeyBlocked = String(editableTarget);
      if (editableTarget) return;
      if (event.code === 'KeyE') {
        event.preventDefault();
        if (!event.repeat) interactAtCenter?.();
        return;
      }
      if (!controlledKeys.has(event.code)) return;
      if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
      pressInput(input, event.code, event.repeat);
      canvas.dataset.playcanvasPressedKeys = [...input.pressed].sort().join(',');
    };
    const keyUp = (event: KeyboardEvent) => {
      if (controlledKeys.has(event.code)) releaseInput(input, event.code);
      canvas.dataset.playcanvasPressedKeys = [...input.pressed].sort().join(',');
    };
    const resetInput = () => {
      clearInput(input);
      canvas.dataset.playcanvasPressedKeys = '';
    };
    const visibilityChanged = () => {
      canvas.dataset.playcanvasDocumentVisibility = document.visibilityState;
      if (document.visibilityState !== 'visible') resetInput();
    };
    window.addEventListener('keydown', keyDown, { passive: false });
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', resetInput);
    document.addEventListener('visibilitychange', visibilityChanged);
    cleanupListeners.push(() => window.removeEventListener('keydown', keyDown));
    cleanupListeners.push(() => window.removeEventListener('keyup', keyUp));
    cleanupListeners.push(() => window.removeEventListener('blur', resetInput));
    cleanupListeners.push(() => document.removeEventListener('visibilitychange', visibilityChanged));

    const updatePickTargetTelemetry = () => {
      const cameraComponent = camera.camera;
      const rect = canvas.getBoundingClientRect();
      const projectedPhysicalCarts: {
        id: string; x: number; y: number; worldX: number; worldY: number; worldZ: number;
        viewZ: number; inFront: boolean; inViewport: boolean; usesSculta: boolean;
      }[] = [];
      if (cameraComponent && rect.width > 0 && rect.height > 0) {
        const cartViewPosition = new pc.Vec3();
        for (const [id, visual] of physicalCartNodes) {
          const rootPosition = visual.root.getPosition();
          const worldPosition = new pc.Vec3(rootPosition.x, rootPosition.y + 0.38, rootPosition.z);
          cameraComponent.viewMatrix.transformPoint(worldPosition, cartViewPosition);
          const screenPosition = cameraComponent.worldToScreen(worldPosition, undefined, rect.width, rect.height);
          const inFront = cartViewPosition.z < -cameraComponent.nearClip;
          const inViewport = inFront && Number.isFinite(screenPosition.x) && Number.isFinite(screenPosition.y)
            && screenPosition.x >= 12 && screenPosition.x <= rect.width - 12
            && screenPosition.y >= 12 && screenPosition.y <= rect.height - 12;
          // Keep off-screen carts in the diagnostic list too. Omitting them
          // made an empty array look like a missing entity rather than a camera
          // framing issue, and prevented the browser evidence from aiming a
          // clean screenshot at the actual visual projection.
          projectedPhysicalCarts.push({
            id,
            x: Number.isFinite(screenPosition.x) ? Number(screenPosition.x.toFixed(2)) : 0,
            y: Number.isFinite(screenPosition.y) ? Number(screenPosition.y.toFixed(2)) : 0,
            worldX: Number(rootPosition.x.toFixed(3)),
            worldY: Number(rootPosition.y.toFixed(3)),
            worldZ: Number(rootPosition.z.toFixed(3)),
            viewZ: Number(cartViewPosition.z.toFixed(3)),
            inFront,
            inViewport,
            usesSculta: visual.usesSculta,
          });
        }
      }
      canvas.dataset.playcanvasProjectedPhysicalCarts = JSON.stringify(
        projectedPhysicalCarts.sort((left, right) => left.id.localeCompare(right.id, 'en')),
      );
      if (!cameraComponent || rect.width <= 0 || rect.height <= 0 || activeWorldItems.length === 0) {
        delete canvas.dataset.playcanvasPickTargetId;
        delete canvas.dataset.playcanvasPickTargetX;
        delete canvas.dataset.playcanvasPickTargetY;
        canvas.dataset.playcanvasProjectedWorldItems = '[]';
        return;
      }

      canvas.dataset.playcanvasActiveWorldItemCount = String(activeWorldItems.length);
      const centerX = rect.width * 0.5;
      const centerY = rect.height * 0.5;
      let target: { id: string; x: number; y: number; score: number } | null = null;
      const projectedWorldItems: { id: string; x: number; y: number }[] = [];
      const projectionDiagnostics: {
        id: string; viewZ: number; screenX: number; screenY: number;
        inFront: boolean; inBounds: boolean;
      }[] = [];
      const viewPosition = new pc.Vec3();
      for (const item of activeWorldItems) {
        const worldPosition = new pc.Vec3(item.position.x, item.position.y + 0.16, item.position.z);
        cameraComponent.viewMatrix.transformPoint(worldPosition, viewPosition);
        const screenPosition = cameraComponent.worldToScreen(worldPosition, undefined, rect.width, rect.height);
        const inFront = viewPosition.z < -cameraComponent.nearClip;
        const inBounds = Number.isFinite(screenPosition.x) && Number.isFinite(screenPosition.y)
          && screenPosition.x >= 12 && screenPosition.x <= rect.width - 12
          && screenPosition.y >= 12 && screenPosition.y <= rect.height - 12;
        projectionDiagnostics.push({
          id: item.id,
          viewZ: Number(viewPosition.z.toFixed(4)),
          screenX: Number(screenPosition.x.toFixed(2)),
          screenY: Number(screenPosition.y.toFixed(2)),
          inFront,
          inBounds,
        });
        if (!inFront || !inBounds) continue;
        projectedWorldItems.push({ id: item.id, x: screenPosition.x, y: screenPosition.y });
        const score = Math.hypot(screenPosition.x - centerX, screenPosition.y - centerY);
        if (!target || score < target.score) {
          target = { id: item.id, x: screenPosition.x, y: screenPosition.y, score };
        }
      }

      // Screen-space projections are diagnostic only. They let browser QA
      // click an exact authoritative ItemEntity without steering the camera
      // until it happens to be the single closest item to the crosshair.
      canvas.dataset.playcanvasProjectionDiagnostics = JSON.stringify(projectionDiagnostics);
      canvas.dataset.playcanvasProjectedWorldItems = JSON.stringify(
        projectedWorldItems.sort((left, right) => left.id.localeCompare(right.id, 'en')),
      );

      if (target) {
        canvas.dataset.playcanvasPickTargetId = target.id;
        canvas.dataset.playcanvasPickTargetX = target.x.toFixed(2);
        canvas.dataset.playcanvasPickTargetY = target.y.toFixed(2);
      } else {
        delete canvas.dataset.playcanvasPickTargetId;
        delete canvas.dataset.playcanvasPickTargetX;
        delete canvas.dataset.playcanvasPickTargetY;
      }
    };

    const updateCamera = () => {
      const position = playerEntity.getPosition();
      const targetY = position.y - 0.015;
      const horizontal = Math.cos(pitch) * distance;
      const desiredX = position.x + Math.sin(yaw) * horizontal;
      const desiredY = targetY + Math.sin(pitch) * distance;
      const desiredZ = position.z + Math.cos(yaw) * horizontal;
      const cameraHit = physicsSystem.raycastFirst(
        new pc.Vec3(position.x, targetY, position.z),
        new pc.Vec3(desiredX, desiredY, desiredZ),
        { filterCallback: (entity: PlayCanvasEntity) => {
          const target = worldEntityTargets.get(entity);
          return entity !== playerEntity && target?.kind !== 'resident'
            && !(target?.kind === 'container' && physicalCartNodes.has(target.id));
        } },
      );
      const actualDistance = cameraHit
        ? Math.max(0.85, distance * cameraHit.hitFraction - 0.18)
        : distance;
      updateCameraOrbit(camera, yaw, pitch, actualDistance, position.x, targetY, position.z);
      canvas.dataset.playcanvasCameraYaw = yaw.toFixed(4);
      canvas.dataset.playcanvasCameraPitch = pitch.toFixed(4);
      canvas.dataset.playcanvasCameraDistance = actualDistance.toFixed(3);
      updatePickTargetTelemetry();
    };

    const setCameraYaw = (nextYaw: number) => {
      if (!Number.isFinite(nextYaw)) return;
      yaw = nextYaw;
      updateCamera();
    };

    let playerUpdateCount = 0;
    const playerUpdate = (deltaSeconds: number) => {
      playerUpdateCount += 1;
      canvas.dataset.playcanvasPlayerUpdateCount = String(playerUpdateCount);
      canvas.dataset.playcanvasLastPlayerUpdateAt = performance.now().toFixed(1);
      const body = playerEntity.rigidbody;
      if (!body) return;
      const residentDelta = Number.isFinite(deltaSeconds) ? Math.max(0, Math.min(0.1, deltaSeconds)) : 0;
      const cartSmoothing = 1 - Math.exp(-residentDelta * 8);
      for (const visual of physicalCartNodes.values()) {
        visual.currentPosition[0] += (visual.targetPosition[0] - visual.currentPosition[0]) * cartSmoothing;
        visual.currentPosition[1] += (visual.targetPosition[1] - visual.currentPosition[1]) * cartSmoothing;
        visual.currentPosition[2] += (visual.targetPosition[2] - visual.currentPosition[2]) * cartSmoothing;
        visual.currentHeading += shortestAngleDelta(visual.currentHeading, visual.targetHeading) * cartSmoothing;
        visual.root.setLocalPosition(visual.currentPosition[0], visual.currentPosition[1], visual.currentPosition[2]);
        visual.root.setLocalEulerAngles(0, visual.currentHeading * 180 / Math.PI, 0);
      }
      const residentAnimationTime = performance.now() / 1000;
      let walkingResidents = 0;
      let carryingResidents = 0;
      let workingResidents = 0;
      let blockedResidents = 0;
      let restingResidents = 0;
      let idleResidents = 0;
      for (const [residentId, resident] of activeResidentsById) {
        const entity = residentNodes.get(residentId);
        const motion = residentMotionById.get(residentId);
        const visual = residentVisuals.get(residentId);
        if (!entity || !motion || !visual) continue;
        const pose = advancePlayCanvasResidentMotion(motion, resident, residentDelta);
        const current = entity.getLocalPosition();
        const smoothing = 1 - Math.exp(-residentDelta * 6.5);
        const moving = pose.visualState === 'walking';
        const working = pose.visualState === 'working';
        const carrying = pose.visualState === 'carrying';
        if (moving) walkingResidents += 1;
        else if (carrying) carryingResidents += 1;
        else if (working) workingResidents += 1;
        else if (pose.visualState === 'blocked') blockedResidents += 1;
        else if (pose.visualState === 'resting') restingResidents += 1;
        else idleResidents += 1;
        const gaitRate = moving ? 9.2 : working ? 3.2 : carrying ? 2.4 : 1.7;
        const gaitAmplitude = moving ? 0.48 : working ? 0.18 : carrying ? 0.12 : 0.035;
        const gait = Math.sin(residentAnimationTime * gaitRate) * gaitAmplitude;
        const bob = moving ? Math.abs(Math.sin(residentAnimationTime * gaitRate * 2)) * 0.018 : working ? Math.sin(residentAnimationTime * 2.2) * 0.008 : 0;
        entity.setLocalPosition(
          current.x + (pose.x - current.x) * smoothing,
          WORLD_SURFACE_Y,
          current.z + (pose.z - current.z) * smoothing,
        );
        const yawDelta = shortestAngleDelta(
          entity.getLocalEulerAngles().y * Math.PI / 180,
          pose.yaw,
        );
        entity.setLocalEulerAngles(0, (entity.getLocalEulerAngles().y * Math.PI / 180 + yawDelta * smoothing) * 180 / Math.PI, 0);
        visual.body.setLocalPosition(0, 0.72 + bob, 0);
        visual.leftArm.setLocalEulerAngles((carrying ? -0.62 : gait) * 180 / Math.PI, 0, carrying ? -12 : 0);
        visual.rightArm.setLocalEulerAngles((carrying ? -0.62 : -gait) * 180 / Math.PI, 0, carrying ? 12 : 0);
        visual.leftLeg.setLocalEulerAngles(-gait * 0.72 * 180 / Math.PI, 0, 0);
        visual.rightLeg.setLocalEulerAngles(gait * 0.72 * 180 / Math.PI, 0, 0);
      }
      canvas.dataset.playcanvasResidentWalkingCount = String(walkingResidents);
      canvas.dataset.playcanvasResidentCarryingCount = String(carryingResidents);
      canvas.dataset.playcanvasResidentWorkingCount = String(workingResidents);
      canvas.dataset.playcanvasResidentBlockedCount = String(blockedResidents);
      canvas.dataset.playcanvasResidentRestingCount = String(restingResidents);
      canvas.dataset.playcanvasResidentIdleCount = String(idleResidents);
      const position = playerEntity.getPosition();
      const cameraPosition = camera.getPosition();
      const cameraForward = {
        x: position.x - cameraPosition.x,
        z: position.z - cameraPosition.z,
      };
      const currentVelocity = body.linearVelocity;
      const footRayStart = new pc.Vec3(
        position.x,
        position.y + PLAYER_COLLIDER.centerY - PLAYER_COLLIDER.halfHeight - PLAYER_COLLIDER.radius + 0.16,
        position.z,
      );
      const footRayEnd = new pc.Vec3(footRayStart.x, footRayStart.y - 0.28, footRayStart.z);
      const groundHit = physicsSystem.raycastFirst(footRayStart, footRayEnd, {
        filterCallback: (entity: PlayCanvasEntity) => entity !== playerEntity,
      });
      const grounded = !!groundHit && groundHit.normal.y >= Math.cos(Math.PI / 4) && currentVelocity.y <= 0.35;
      const velocity = calculatePlayCanvasPlayerVelocity(
        input,
        playerMotionState,
        cameraForward,
        { x: currentVelocity.x, y: currentVelocity.y, z: currentVelocity.z },
        deltaSeconds,
        grounded,
      );
      body.linearVelocity = new pc.Vec3(velocity.x, velocity.y, velocity.z);
      canvas.dataset.playcanvasMotionAxes = [
        Number(playerMotionState.movementInput.forward),
        Number(playerMotionState.movementInput.backward),
        Number(playerMotionState.movementInput.left),
        Number(playerMotionState.movementInput.right),
      ].join(',');
      canvas.dataset.playcanvasMotionVelocity = [velocity.x, velocity.y, velocity.z].map(value => value.toFixed(4)).join(',');
      canvas.dataset.playcanvasGrounded = String(grounded);
      canvas.dataset.playcanvasJumpBufferSeconds = playerMotionState.jumpBufferSeconds.toFixed(3);
      canvas.dataset.playcanvasJumpTriggered = String(velocity.y >= PLAYER_MOVEMENT.jumpSpeed - 0.001);
      canvas.dataset.playcanvasBodyVelocity = [body.linearVelocity.x, body.linearVelocity.y, body.linearVelocity.z]
        .map(value => value.toFixed(4)).join(',');
      canvas.dataset.playcanvasPlayerUpdatePressedKeys = [...input.pressed].sort().join(',');

      if (Math.hypot(velocity.x, velocity.z) > 0.045) {
        const desiredFacingYaw = Math.atan2(velocity.x, velocity.z);
        playerFacingYaw += shortestAngleDelta(playerFacingYaw, desiredFacingYaw)
          * (1 - Math.exp(-PLAYER_MOVEMENT.turnResponsiveness * Math.max(0, deltaSeconds)));
        budVisual.setLocalEulerAngles(0, playerFacingYaw * 180 / Math.PI, 0);
      }
      const animationTime = performance.now() / 1000;
      const gaitLeft = getBudGaitPose(animationTime, velocity.motionRatio, -1);
      const gaitRight = getBudGaitPose(animationTime, velocity.motionRatio, 1);
      legRigs[0].hip.setLocalEulerAngles(gaitLeft.hip * 180 / Math.PI, 0, 0);
      legRigs[0].knee.setLocalEulerAngles(gaitLeft.knee * 180 / Math.PI, 0, 0);
      legRigs[1].hip.setLocalEulerAngles(gaitRight.hip * 180 / Math.PI, 0, 0);
      legRigs[1].knee.setLocalEulerAngles(gaitRight.knee * 180 / Math.PI, 0, 0);
      const armSwing = Math.sin(animationTime * (velocity.motionRatio > 0.08 ? 10 : 2.2)) * velocity.motionRatio;
      armRigs[0].shoulder.setLocalEulerAngles(-armSwing * 18, 0, -8);
      armRigs[1].shoulder.setLocalEulerAngles(armSwing * 18, 0, 8);
      armRigs[0].elbow.setLocalEulerAngles(Math.max(0, armSwing) * 14, 0, 0);
      armRigs[1].elbow.setLocalEulerAngles(Math.max(0, -armSwing) * 14, 0, 0);
      budVisual.setLocalPosition(
        0,
        PLAYER_MOVEMENT.visualRootOffset + Math.abs(Math.sin(animationTime * (velocity.motionRatio > 0.08 ? 20 : 2.4))) * velocity.motionRatio * 0.012,
        0,
      );
      head.setLocalEulerAngles(
        Math.sin(animationTime * 0.82) * 1.8,
        Math.sin(animationTime * 0.48) * 2.2,
        Math.sin(animationTime * 1.1) * 0.8,
      );
      crown.setLocalEulerAngles(
        Math.sin(animationTime * 1.1) * 2.5,
        Math.sin(animationTime * 0.72) * 1.6,
        Math.sin(animationTime * 0.9) * 1.8,
      );

      if (activeZone === 'serre7'
          && crossedPortal({ x: position.x, z: position.z }, WORLD_PORTALS.greenhouseExit)) {
        const arrival: [number, number, number] = [0, PLAYER_ROOT_SPAWN_Y, 2.0];
        body.teleport(arrival[0], arrival[1], arrival[2]);
        lastReportedPlayerPosition = arrival;
        activeZone = 'zone_verte';
        yaw = getVillageArrival('basse_rive').cameraYaw;
        onZoneTransition('zone_verte', arrival);
        updateCamera();
        return;
      }

      if (activeZone === 'zone_verte'
          && crossedPortal({ x: position.x, z: position.z }, WORLD_PORTALS.villageReturn)) {
        const arrival: [number, number, number] = [0, PLAYER_ROOT_SPAWN_Y, 5.2];
        body.teleport(arrival[0], arrival[1], arrival[2]);
        lastReportedPlayerPosition = arrival;
        activeZone = 'serre7';
        yaw = Math.PI;
        onZoneTransition('serre7', arrival);
        updateCamera();
        return;
      }

      updateCamera();
    };
    app.on('update', playerUpdate);
    cleanupListeners.push(() => app.off('update', playerUpdate));

    const pickWorldTarget = (clientX: number, clientY: number): PlayCanvasInteractionTarget | null => {
      const rect = canvas.getBoundingClientRect();
      const screenX = clientX - rect.left;
      const screenY = clientY - rect.top;
      if (screenX < 0 || screenY < 0 || screenX > rect.width || screenY > rect.height) return null;
      const cameraComponent = camera.camera;
      if (!cameraComponent) return null;
      const from = camera.getPosition();
      const to = cameraComponent.screenToWorld(
        screenX,
        screenY,
        cameraComponent.farClip,
        undefined,
        rect.width,
        rect.height,
      );
      const allHits = physicsSystem.raycastAll(from, to, { sort: true });
      const hitDiagnostics = allHits.slice(0, 24).map(hit => {
        const entity = hit.entity as PlayCanvasEntity;
        const target = worldEntityTargets.get(entity);
        return {
          name: entity.name,
          targetKind: target?.kind ?? null,
          targetId: target?.id ?? null,
          distance: hit.point.distance(from),
          hasCollision: !!entity.collision,
          rigidbodyType: entity.rigidbody?.type ?? null,
          enabled: entity.enabled,
        };
      });
      canvas.dataset.playcanvasLastPickCoordinates = JSON.stringify({ clientX, clientY, screenX, screenY });
      canvas.dataset.playcanvasLastPickRay = JSON.stringify({
        from: { x: from.x, y: from.y, z: from.z },
        to: { x: to.x, y: to.y, z: to.z },
      });
      canvas.dataset.playcanvasLastRaycastHits = JSON.stringify(hitDiagnostics);
      const hit = allHits.find(result => {
        if (result.entity === playerEntity) return false;
        // Only mapped domain roots are interactive. Unmapped GLB child meshes,
        // static scenery and decorative cargo remain non-pickable.
        return worldEntityTargets.has(result.entity as PlayCanvasEntity);
      });
      const target = hit ? worldEntityTargets.get(hit.entity as PlayCanvasEntity) ?? null : null;
      canvas.dataset.playcanvasLastPickResult = JSON.stringify({
        targetKind: target?.kind ?? null,
        targetId: target?.id ?? null,
        hitName: hit?.entity.name ?? null,
        hitPoint: hit ? { x: hit.point.x, y: hit.point.y, z: hit.point.z } : null,
      });
      return target;
    };

    interactAtCenter = () => {
      const rect = canvas.getBoundingClientRect();
      const target = pickWorldTarget(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5);
      canvas.dataset.playcanvasLastInteractTargetKind = target?.kind ?? 'none';
      canvas.dataset.playcanvasLastInteractTargetId = target?.id ?? '';
      if (target) onInteractTarget(target);
    };

    const pointerDown = (event: PointerEvent) => {
      canvas.dataset.playcanvasLastPointerDown = JSON.stringify({
        button: event.button,
        pointerId: event.pointerId,
        clientX: event.clientX,
        clientY: event.clientY,
        targetIsCanvas: event.target === canvas,
        currentTargetIsCanvas: event.currentTarget === canvas,
      });
      if (event.button !== 0) return;
      dragging = true;
      pointerMoved = false;
      pointerStartX = event.clientX;
      pointerStartY = event.clientY;
      lastX = event.clientX;
      lastY = event.clientY;
      canvas.setPointerCapture?.(event.pointerId);
    };
    const pointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      if (Math.hypot(event.clientX - pointerStartX, event.clientY - pointerStartY) > 8) pointerMoved = true;
      yaw -= (event.clientX - lastX) * 0.004;
      pitch = Math.max(0.12, Math.min(1.05, pitch + (event.clientY - lastY) * 0.003));
      lastX = event.clientX;
      lastY = event.clientY;
      updateCamera();
    };
    const pointerUp = (event: PointerEvent) => {
      const shouldPick = dragging && !pointerMoved && event.button === 0;
      canvas.dataset.playcanvasLastPointerUp = JSON.stringify({
        button: event.button,
        pointerId: event.pointerId,
        clientX: event.clientX,
        clientY: event.clientY,
        targetIsCanvas: event.target === canvas,
        currentTargetIsWindow: event.currentTarget === window,
        dragging,
        pointerMoved,
        shouldPick,
      });
      if (shouldPick) {
        const target = pickWorldTarget(event.clientX, event.clientY);
        canvas.dataset.playcanvasLastInteractTargetKind = target?.kind ?? 'none';
        canvas.dataset.playcanvasLastInteractTargetId = target?.id ?? '';
        if (target) onInteractTarget(target);
      }
      dragging = false;
    };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      distance = Math.max(2.8, Math.min(8.5, distance + event.deltaY * 0.0035));
      updateCamera();
    };
    canvas.addEventListener('pointerdown', pointerDown);
    canvas.addEventListener('pointermove', pointerMove);
    window.addEventListener('pointerup', pointerUp);
    canvas.addEventListener('wheel', wheel, { passive: false });
    cleanupListeners.push(() => canvas.removeEventListener('pointerdown', pointerDown));
    cleanupListeners.push(() => canvas.removeEventListener('pointermove', pointerMove));
    cleanupListeners.push(() => window.removeEventListener('pointerup', pointerUp));
    cleanupListeners.push(() => canvas.removeEventListener('wheel', wheel));

    updateCamera();
    onStatus({
      phase: 'warming-up',
      message: `Ressources prêtes (${loadedAssets}/${totalAssets}) · préchauffage des shaders et des passes GPU…`,
      backend,
      gpu,
      fps,
      quality,
      pixelRatio: canvas.clientWidth > 0 ? device.width / canvas.clientWidth : device.maxPixelRatio,
      targetPixelRatio: device.maxPixelRatio,
      loadedAssets,
      totalAssets,
      warmupFrames,
      runtimeConstrained,
    });

    // Every update/frame callback and DOM input listener is now registered.
    // Starting earlier let the preview begin rendering before the gameplay
    // update callback was guaranteed to be wired to the active app loop.
    app.start();
    canvas.dataset.playcanvasRuntimeStarted = 'true';
    canvas.dataset.playcanvasRuntimeStartedAt = performance.now().toFixed(1);

    return {
      app,
      setQuality: applyQuality,
      setCameraYaw,
      updateWorld,
      destroy: () => {
        canvas.dataset.playcanvasRuntimeDestroyed = 'true';
        canvas.dataset.playcanvasRuntimeDestroyedAt = performance.now().toFixed(1);
        canvas.dataset.playcanvasRuntimeFrameEndAtDestroy = canvas.dataset.playcanvasFrameEndCount ?? '';
        cleanupListeners.forEach(remove => remove());
        cameraFrame?.destroy();
        dynamicSky?.destroy();
        app.destroy();
        // PlayCanvas documents that AppBase.destroy() leaves a WebGL context
        // alive until the canvas is garbage-collected. Release it explicitly:
        // this preview route can be entered/exited repeatedly alongside R3F.
        if (backend === 'WebGL 2') {
          canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
        }
      },
    };
  } catch (error) {
    cleanupListeners.forEach(remove => remove());
    cameraFrame?.destroy();
    dynamicSky?.destroy();
    app.destroy();
    if (backend === 'WebGL 2') {
      canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
    }
    throw error;
  }
}
