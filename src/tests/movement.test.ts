import { describe, expect, it } from 'vitest';
import { cameraRelativeMove, readMovementInput, shortestAngleDelta } from '../entities/player/movement';

const none = { forward: false, backward: false, left: false, right: false };

describe('déplacement caméra-relative (clavier AZERTY physique)', () => {
  it('convertit les codes physiques WASD en ZQSD et accepte les flèches', () => {
    const mapped = { forward: false, backward: false, left: false, right: false };
    expect(readMovementInput({ KeyW: true, KeyA: true }, mapped)).toEqual({ forward: true, backward: false, left: true, right: false });
    expect(readMovementInput({ ArrowDown: true, ArrowRight: true }, mapped)).toEqual({ forward: false, backward: true, left: false, right: true });
  });

  it('avance dans la direction regardée par la caméra', () => {
    expect(cameraRelativeMove({ x: 0, z: -1 }, { ...none, forward: true })).toEqual({ x: 0, z: -1 });
  });

  it('la touche droite va vers la droite de la caméra, et non vers la gauche', () => {
    expect(cameraRelativeMove({ x: 0, z: -1 }, { ...none, right: true })).toEqual({ x: 1, z: 0 });
    expect(cameraRelativeMove({ x: 0, z: -1 }, { ...none, left: true })).toEqual({ x: -1, z: 0 });
  });

  it('reste relatif quand la caméra est tournée', () => {
    const diagonalCamera = Math.SQRT1_2;
    const forward = cameraRelativeMove({ x: diagonalCamera, z: -diagonalCamera }, { ...none, forward: true });
    const right = cameraRelativeMove({ x: diagonalCamera, z: -diagonalCamera }, { ...none, right: true });
    expect(forward.x).toBeCloseTo(diagonalCamera);
    expect(forward.z).toBeCloseTo(-diagonalCamera);
    expect(right.x).toBeCloseTo(diagonalCamera);
    expect(right.z).toBeCloseTo(diagonalCamera);
  });

  it('normalise les diagonales sans augmenter la vitesse', () => {
    const result = cameraRelativeMove({ x: 0, z: -1 }, { ...none, forward: true, right: true });
    expect(Math.hypot(result.x, result.z)).toBeCloseTo(1);
    expect(result.x).toBeCloseTo(Math.SQRT1_2);
    expect(result.z).toBeCloseTo(-Math.SQRT1_2);
  });

  it('retourne le plus court écart angulaire à travers la frontière -PI / PI', () => {
    expect(shortestAngleDelta(Math.PI - 0.1, -Math.PI + 0.1)).toBeCloseTo(0.2);
  });
});
