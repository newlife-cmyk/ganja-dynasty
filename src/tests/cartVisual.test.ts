import { describe, expect, it } from 'vitest';
import { CART_VISUAL, cartRootHeight, cartWheelAngularSpeed, createCartWheelLayout, safeCartWheelAngularSpeed } from '../simulation/cartVisual';

describe('visualisation des charrettes', () => {
  it('place exactement quatre roues symétriques sur deux essieux', () => {
    const wheels = createCartWheelLayout();
    expect(wheels).toHaveLength(4);
    expect(new Set(wheels.map(wheel => wheel.id)).size).toBe(4);
    expect(wheels.every(wheel => wheel.axleAxis === 'x')).toBe(true);
    expect(wheels.map(wheel => wheel.position[0]).sort()).toEqual([-CART_VISUAL.wheelTrack / 2, -CART_VISUAL.wheelTrack / 2, CART_VISUAL.wheelTrack / 2, CART_VISUAL.wheelTrack / 2]);
    expect(wheels.map(wheel => wheel.position[2]).sort()).toEqual([-CART_VISUAL.axleSpacing / 2, -CART_VISUAL.axleSpacing / 2, CART_VISUAL.axleSpacing / 2, CART_VISUAL.axleSpacing / 2]);
  });

  it('garde le bas des pneus au-dessus du terrain sans enterrer le châssis', () => {
    expect(CART_VISUAL.wheelCenterY - CART_VISUAL.wheelRadius).toBeGreaterThanOrEqual(0);
    expect(CART_VISUAL.wheelCenterY - CART_VISUAL.wheelRadius).toBeLessThan(0.02);
    expect(CART_VISUAL.bodyCenterY - CART_VISUAL.bodyHeight / 2).toBeGreaterThan(CART_VISUAL.wheelCenterY - CART_VISUAL.wheelRadius);
    expect(cartRootHeight(-0.08)).toBe(-0.08);
  });

  it('convertit la vitesse de déplacement en rotation de roue', () => {
    expect(cartWheelAngularSpeed(1, 0.2)).toBe(5);
    expect(cartWheelAngularSpeed(0, 0.18)).toBe(0);
    expect(() => cartWheelAngularSpeed(1, 0)).toThrow(RangeError);
    expect(safeCartWheelAngularSpeed(Number.NaN)).toBe(0);
    expect(safeCartWheelAngularSpeed(-2)).toBe(0);
  });
});
