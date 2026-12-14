import {
  cameraRelativeMoveAxes,
  movementAxesFromInput,
  readMovementInput,
  type HorizontalDirection,
  type MovementAxes,
  type MovementInput,
} from '../../entities/player/movement';
import {
  clearInput,
  consumeJustPressed,
  readGamepadMove,
  type InputState,
} from '../../systems/input/inputState';
import { PLAYER_MOVEMENT } from '../../systems/assets/worldScaleConstants';

export interface PlayCanvasPlayerVelocity {
  x: number;
  y: number;
  z: number;
  motionRatio: number;
  sprinting: boolean;
}

export interface PlayCanvasPlayerMotionState {
  movementInput: MovementInput;
  axes: MovementAxes;
  gamepad: { x: number; y: number };
  direction: HorizontalDirection;
  jumpBufferSeconds: number;
}

const JUMP_BUFFER_SECONDS = 0.2;

export function createPlayCanvasPlayerMotionState(): PlayCanvasPlayerMotionState {
  return {
    movementInput: { forward: false, backward: false, left: false, right: false },
    axes: { forward: 0, strafe: 0 },
    gamepad: { x: 0, y: 0 },
    direction: { x: 0, z: 0 },
    jumpBufferSeconds: 0,
  };
}

/**
 * Calculate the next horizontal velocity using the same WASD/gamepad mapping,
 * diagonal normalization, sprint speed and exponential acceleration as Bud's
 * existing Rapier controller. Ammo owns gravity/contact response.
 */
export function calculatePlayCanvasPlayerVelocity(
  input: InputState,
  state: PlayCanvasPlayerMotionState,
  cameraForward: HorizontalDirection,
  currentVelocity: Readonly<{ x: number; y: number; z: number }>,
  deltaSeconds: number,
  grounded: boolean,
): PlayCanvasPlayerVelocity {
  const delta = Math.max(0, Math.min(deltaSeconds, 0.05));
  readMovementInput(input.pressed, state.movementInput);
  movementAxesFromInput(state.movementInput, state.axes);

  const gamepad = typeof navigator !== 'undefined'
    ? readGamepadMove(navigator.getGamepads?.(), state.gamepad)
    : null;
  if (gamepad) {
    state.axes.forward = -gamepad.y;
    state.axes.strafe = gamepad.x;
  }

  cameraRelativeMoveAxes(cameraForward, state.axes, state.direction);
  const sprinting = input.pressed.has('ShiftLeft') || input.pressed.has('ShiftRight');
  const speed = sprinting ? PLAYER_MOVEMENT.runSpeed : PLAYER_MOVEMENT.walkSpeed;
  const amount = 1 - Math.exp(-PLAYER_MOVEMENT.acceleration * delta);
  const x = currentVelocity.x + (state.direction.x * speed - currentVelocity.x) * amount;
  const z = currentVelocity.z + (state.direction.z * speed - currentVelocity.z) * amount;
  let y = currentVelocity.y;

  if (grounded && y < 0) y = -0.5;

  // A short jump buffer bridges a one-frame contact/raycast mismatch. The
  // just-pressed edge is consumed once, but retained in motion state until
  // Bud is grounded or the 200 ms input window expires.
  if (consumeJustPressed(input, 'Space')) {
    state.jumpBufferSeconds = JUMP_BUFFER_SECONDS;
  } else {
    const remainingJumpBuffer = state.jumpBufferSeconds - delta;
    state.jumpBufferSeconds = remainingJumpBuffer > 1e-4 ? remainingJumpBuffer : 0;
  }
  if (grounded && state.jumpBufferSeconds > 0) {
    y = PLAYER_MOVEMENT.jumpSpeed;
    state.jumpBufferSeconds = 0;
  }

  return {
    x,
    y,
    z,
    motionRatio: Math.max(0, Math.min(1, Math.hypot(x, z) / PLAYER_MOVEMENT.runSpeed)),
    sprinting,
  };
}

export { clearInput };
