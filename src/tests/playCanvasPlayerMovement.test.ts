import { describe, expect, it } from 'vitest';
import { createInputState, pressInput } from '../systems/input/inputState';
import { PLAYER_MOVEMENT } from '../systems/assets/worldScaleConstants';
import {
  calculatePlayCanvasPlayerVelocity,
  createPlayCanvasPlayerMotionState,
} from '../engine/playcanvas/playCanvasPlayerMovement';

const CAMERA_FORWARD = { x: 0, z: -1 } as const;
const RESTING_VELOCITY = { x: 0, y: 0, z: 0 } as const;

describe('PlayCanvas Bud jump input', () => {
  it('applies a jump press immediately when the player is grounded', () => {
    const input = createInputState();
    const motion = createPlayCanvasPlayerMotionState();
    pressInput(input, 'Space');

    const velocity = calculatePlayCanvasPlayerVelocity(
      input,
      motion,
      CAMERA_FORWARD,
      RESTING_VELOCITY,
      1 / 60,
      true,
    );

    expect(velocity.y).toBe(PLAYER_MOVEMENT.jumpSpeed);
    expect(motion.jumpBufferSeconds).toBe(0);
    expect(input.justPressed.has('Space')).toBe(false);
  });

  it('buffers a one-frame jump press until the next grounded update', () => {
    const input = createInputState();
    const motion = createPlayCanvasPlayerMotionState();
    pressInput(input, 'Space');

    const airborne = calculatePlayCanvasPlayerVelocity(
      input,
      motion,
      CAMERA_FORWARD,
      { x: 0, y: -0.5, z: 0 },
      1 / 60,
      false,
    );

    expect(airborne.y).toBe(-0.5);
    expect(motion.jumpBufferSeconds).toBeGreaterThan(0);
    expect(input.justPressed.has('Space')).toBe(false);

    const landing = calculatePlayCanvasPlayerVelocity(
      input,
      motion,
      CAMERA_FORWARD,
      { x: 0, y: -0.5, z: 0 },
      1 / 60,
      true,
    );

    expect(landing.y).toBe(PLAYER_MOVEMENT.jumpSpeed);
    expect(motion.jumpBufferSeconds).toBe(0);
  });

  it('expires the buffered jump instead of triggering much later', () => {
    const input = createInputState();
    const motion = createPlayCanvasPlayerMotionState();
    pressInput(input, 'Space');

    calculatePlayCanvasPlayerVelocity(
      input,
      motion,
      CAMERA_FORWARD,
      { x: 0, y: 0, z: 0 },
      1 / 60,
      false,
    );

    const afterBufferWindow = calculatePlayCanvasPlayerVelocity(
      input,
      motion,
      CAMERA_FORWARD,
      { x: 0, y: 0, z: 0 },
      0.05,
      false,
    );
    calculatePlayCanvasPlayerVelocity(
      input,
      motion,
      CAMERA_FORWARD,
      { x: 0, y: 0, z: 0 },
      0.05,
      false,
    );
    calculatePlayCanvasPlayerVelocity(
      input,
      motion,
      CAMERA_FORWARD,
      { x: 0, y: 0, z: 0 },
      0.05,
      false,
    );
    const expired = calculatePlayCanvasPlayerVelocity(
      input,
      motion,
      CAMERA_FORWARD,
      { x: 0, y: -0.5, z: 0 },
      0.05,
      true,
    );

    expect(motion.jumpBufferSeconds).toBe(0);
    expect(afterBufferWindow.y).toBe(0);
    expect(expired.y).toBe(-0.5);
  });

  it('does not jump without a new Space press', () => {
    const input = createInputState();
    const motion = createPlayCanvasPlayerMotionState();

    const velocity = calculatePlayCanvasPlayerVelocity(
      input,
      motion,
      CAMERA_FORWARD,
      RESTING_VELOCITY,
      1 / 60,
      true,
    );

    expect(velocity.y).toBe(0);
  });
});
