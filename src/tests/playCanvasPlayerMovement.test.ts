import { describe, expect, it } from 'vitest';
import { createInputState, pressInput } from '../systems/input/inputState';
import { PLAYER_MOVEMENT } from '../systems/assets/scaleContract';
import {
  calculatePlayCanvasPlayerVelocity,
  createPlayCanvasPlayerMotionState,
} from '../engine/playcanvas/playCanvasPlayerMovement';

describe('PlayCanvas Bud movement compatibility', () => {
  it('uses the shared camera-relative forward axis and walk speed', () => {
    const input = createInputState();
    pressInput(input, 'KeyW');
    const result = calculatePlayCanvasPlayerVelocity(
      input,
      createPlayCanvasPlayerMotionState(),
      { x: 0, z: -1 },
      { x: 0, y: 0, z: 0 },
      1 / 60,
      true,
    );
    expect(result.x).toBeCloseTo(0, 8);
    expect(result.z).toBeLessThan(0);
    expect(Math.abs(result.z)).toBeLessThanOrEqual(PLAYER_MOVEMENT.walkSpeed);
    expect(result.sprinting).toBe(false);
  });

  it('uses the existing sprint speed when either Shift key is held', () => {
    const input = createInputState();
    pressInput(input, 'KeyW');
    pressInput(input, 'ShiftRight');
    const result = calculatePlayCanvasPlayerVelocity(
      input,
      createPlayCanvasPlayerMotionState(),
      { x: 0, z: -1 },
      { x: 0, y: 0, z: 0 },
      1,
      true,
    );
    expect(result.z).toBeCloseTo(-PLAYER_MOVEMENT.runSpeed, 8);
    expect(result.sprinting).toBe(true);
  });

  it('keeps diagonal movement normalized instead of faster', () => {
    const input = createInputState();
    pressInput(input, 'KeyW');
    pressInput(input, 'KeyD');
    const result = calculatePlayCanvasPlayerVelocity(
      input,
      createPlayCanvasPlayerMotionState(),
      { x: 0, z: -1 },
      { x: 0, y: 0, z: 0 },
      1,
      true,
    );
    expect(Math.hypot(result.x, result.z)).toBeCloseTo(PLAYER_MOVEMENT.walkSpeed, 8);
  });

  it('consumes jump input once and only while grounded', () => {
    const input = createInputState();
    pressInput(input, 'Space');
    const motion = createPlayCanvasPlayerMotionState();
    const airborne = calculatePlayCanvasPlayerVelocity(input, motion, { x: 0, z: -1 }, { x: 0, y: 0, z: 0 }, 1 / 60, false);
    expect(airborne.y).toBe(0);

    pressInput(input, 'Space');
    const jumping = calculatePlayCanvasPlayerVelocity(input, motion, { x: 0, z: -1 }, { x: 0, y: -1, z: 0 }, 1 / 60, true);
    expect(jumping.y).toBe(PLAYER_MOVEMENT.jumpSpeed);

    const noRepeat = calculatePlayCanvasPlayerVelocity(input, motion, { x: 0, z: -1 }, { x: 0, y: 0, z: 0 }, 1 / 60, true);
    expect(noRepeat.y).toBe(0);
  });

  it('damps horizontal stopping over the same acceleration constant', () => {
    const input = createInputState();
    const result = calculatePlayCanvasPlayerVelocity(
      input,
      createPlayCanvasPlayerMotionState(),
      { x: 0, z: -1 },
      { x: 0, y: 0, z: -2.5 },
      1 / 60,
      true,
    );
    expect(result.z).toBeGreaterThan(-2.5);
    expect(result.z).toBeLessThan(0);
  });
});
