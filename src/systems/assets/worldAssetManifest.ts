/** Shared URL groups: each group mirrors the exact useTexture([...urls]) call in its renderer. */
export const ROAD_TEXTURE_PATHS = {
  stone: [
    '/textures/village/roads/cobble-color.png',
    '/textures/village/roads/cobble-normal.png',
    '/textures/village/roads/cobble-roughness.png',
  ],
  'packed-earth': [
    '/textures/village/roads/packed-earth-color.png',
    '/textures/village/roads/packed-earth-normal.png',
    '/textures/village/roads/packed-earth-roughness.png',
  ],
  service: [
    '/textures/village/roads/service-track-color.png',
    '/textures/village/roads/service-track-normal.png',
    '/textures/village/roads/service-track-roughness.png',
  ],
  gravel: [
    '/textures/village/roads/gravel-color.png',
    '/textures/village/roads/gravel-normal.png',
    '/textures/village/roads/gravel-roughness.png',
  ],
} as const;

export const BARN_TEXTURE_ASSETS = [
  '/textures/village/weathered-wood.png',
  '/textures/village/weathered-wood-normal.png',
  '/textures/village/weathered-wood-roughness.png',
  '/textures/village/thatch.png',
  '/textures/village/thatch-normal.png',
  '/textures/village/thatch-roughness.png',
  '/textures/village/stone.png',
  '/textures/village/stone-normal.png',
  '/textures/village/stone-roughness.png',
  '/textures/village/dark-wood.png',
  '/textures/village/dark-wood-normal.png',
  '/textures/village/dark-wood-roughness.png',
] as const;

/** Groups match the component loader calls so Drei's suspense cache is shared. */
export const REGIONAL_TEXTURE_GROUPS = [
  ROAD_TEXTURE_PATHS.stone,
  ROAD_TEXTURE_PATHS['packed-earth'],
  ROAD_TEXTURE_PATHS.service,
  ROAD_TEXTURE_PATHS.gravel,
  BARN_TEXTURE_ASSETS,
] as const;

export const GAME_TEXTURE_ASSETS = REGIONAL_TEXTURE_GROUPS.flat() as string[];
