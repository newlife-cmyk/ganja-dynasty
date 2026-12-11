import { describe, expect, it } from 'vitest';
import { auditWorkshopLoadingBays, createWorkshopLoadingBays } from '../simulation/logisticsYardLayout';

describe('workshop loading-yard layout', () => {
  it('creates one deterministic loading bay for each Basse-Rive workshop', () => {
    const first = createWorkshopLoadingBays();
    const second = createWorkshopLoadingBays();
    expect(first).toEqual(second);
    expect(first).toHaveLength(4);
    expect(new Set(first.map(bay => bay.workshopId)).size).toBe(4);
  });

  it('keeps staging pads clear of the road carriageway and one another', () => {
    const audit = auditWorkshopLoadingBays();
    expect(audit.ok, audit.issues.join('\n')).toBe(true);
    expect(audit.issues).toEqual([]);
  });

  it('binds every loading bay to a real road-access edge', () => {
    const bays = createWorkshopLoadingBays();
    expect(bays.every(bay => bay.accessRoadId.length > 0)).toBe(true);
    expect(bays.every(bay => Number.isFinite(bay.yaw))).toBe(true);
  });
});
