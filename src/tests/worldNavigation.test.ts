import { describe, expect, it } from 'vitest';
import { crossedPortal, isSafeSavedPosition, workshopAt, WORLD_PORTALS } from '../world/worldNavigation';

describe('world navigation and start-zone exits', () => {
  it('lets the player cross the greenhouse exit without pressing E', () => {
    expect(crossedPortal({ x: 0, z: 8.56 }, WORLD_PORTALS.greenhouseExit)).toBe(true);
    expect(crossedPortal({ x: 1.8, z: 8.8 }, WORLD_PORTALS.greenhouseExit)).toBe(true);
  });

  it('does not transition through a greenhouse side wall', () => {
    expect(crossedPortal({ x: 1.9, z: 9.2 }, WORLD_PORTALS.greenhouseExit)).toBe(false);
    expect(crossedPortal({ x: 0, z: 8.54 }, WORLD_PORTALS.greenhouseExit)).toBe(false);
  });

  it('returns to Serre 7 only through the south village arch', () => {
    expect(crossedPortal({ x: 0, z: 10.2 }, WORLD_PORTALS.villageReturn)).toBe(true);
    expect(crossedPortal({ x: 1.7, z: 11 }, WORLD_PORTALS.villageReturn)).toBe(false);
  });

  it('activates the correct workshop from its open front approach', () => {
    expect(workshopAt({ x: -15, z: -2.4 })).toBe('weaving');
    expect(workshopAt({ x: 15, z: -2.4 })).toBe('rope');
    expect(workshopAt({ x: -14, z: 15.3 })).toBe('bakery');
    expect(workshopAt({ x: 15, z: 15.3 })).toBe('lime');
    expect(workshopAt({ x: -14, z: 10.3 })).toBeNull();
  });

  it('rejects invalid legacy saves and accepts in-world positions', () => {
    expect(isSafeSavedPosition('serre7', [0, 0.65, 5.2])).toBe(true);
    expect(isSafeSavedPosition('serre7', [9, 0.65, 5.2])).toBe(false);
    expect(isSafeSavedPosition('zone_verte', [0, 0.65, 2])).toBe(true);
    expect(isSafeSavedPosition('zone_verte', [Number.NaN, 0.65, 2])).toBe(false);
  });
});
