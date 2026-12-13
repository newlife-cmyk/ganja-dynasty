import { describe, expect, it } from 'vitest';
import { BUD_FLOWER_RADII, getBudBlinkAmount, getBudEyeLidState, getBudEyePose } from '../entities/player/budFace';

describe('visage de Bud — ancrage et animation des yeux', () => {
  it('place les deux yeux à la même hauteur et en miroir sur la fleur', () => {
    const left = getBudEyePose(-1);
    const right = getBudEyePose(1);

    expect(left.position[0]).toBeCloseTo(-right.position[0]);
    expect(left.position[1]).toBeCloseTo(right.position[1]);
    expect(left.position[2]).toBeCloseTo(right.position[2]);
    expect(left.rotation[1]).toBeCloseTo(-right.rotation[1]);
  });

  it('ancre le centre des yeux à 2,2 cm sous la surface elliptique', () => {
    for (const side of [-1, 1] as const) {
      const [x, y, z] = getBudEyePose(side).position;
      const { x: rx, y: ry, z: rz } = BUD_FLOWER_RADII;
      const surfaceZ = rz * Math.sqrt(1 - (x * x) / (rx * rx) - (y * y) / (ry * ry));
      expect(surfaceZ - z).toBeCloseTo(0.022, 8);
    }
  });

  it('oriente la face locale de chaque œil dans la normale de la fleur', () => {
    for (const side of [-1, 1] as const) {
      const pose = getBudEyePose(side);
      const [pitch, yaw, roll] = pose.rotation;
      // Three.js default Euler order XYZ: rotate local +Z by Rx, then Ry, then Rz.
      const rotatedForward = [
        Math.cos(roll) * Math.sin(yaw) * Math.cos(pitch) + Math.sin(roll) * Math.sin(pitch),
        Math.sin(roll) * Math.sin(yaw) * Math.cos(pitch) - Math.cos(roll) * Math.sin(pitch),
        Math.cos(yaw) * Math.cos(pitch),
      ];
      const [x, y, z] = pose.position;
      const { x: rx, y: ry, z: rz } = BUD_FLOWER_RADII;
      const surfaceZ = z + 0.022;
      const normal = [x / (rx * rx), y / (ry * ry), surfaceZ / (rz * rz)];
      const length = Math.hypot(...normal);
      const unit = normal.map((component) => component / length);
      const dot = rotatedForward.reduce((sum, component, index) => sum + component * unit[index], 0);
      expect(dot).toBeGreaterThan(0.999);
    }
  });

  it('produit un clignement bref et borné, avec fermeture complète', () => {
    expect(getBudBlinkAmount(0)).toBeCloseTo(0);
    expect(getBudBlinkAmount(0.11)).toBeCloseTo(1);
    expect(getBudBlinkAmount(0.3)).toBe(0);
    expect(getBudBlinkAmount(Number.NaN)).toBe(0);

    const open = getBudEyeLidState(0);
    const closed = getBudEyeLidState(1);
    expect(open.eyeScaleY).toBe(1);
    expect(closed.eyeScaleY).toBeCloseTo(0.06);
    expect(closed.lidY).toBeLessThan(open.lidY);
    expect(closed.lidScaleY).toBeGreaterThan(open.lidScaleY);
  });

  it('borne les valeurs invalides de l’animation des paupières', () => {
    expect(getBudEyeLidState(-1).eyeScaleY).toBe(1);
    expect(getBudEyeLidState(2).eyeScaleY).toBeCloseTo(0.06);
    expect(getBudEyeLidState(Number.NaN).eyeScaleY).toBe(1);
  });
});
