/** Camera-relative locomotion. Physical WASD positions display as ZQSD on AZERTY. */
export interface MovementInput {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
}

export interface HorizontalDirection {
  x: number;
  z: number;
}

export interface MovementAxes {
  forward: number;
  strafe: number;
}

type PhysicalKeys = ReadonlySet<string> | Readonly<Record<string, boolean>>;

function hasKey(keys: PhysicalKeys, code: string): boolean {
  if ('has' in keys && typeof keys.has === 'function') return keys.has(code);
  return Boolean((keys as Readonly<Record<string, boolean>>)[code]);
}

export function readMovementInput(keys: PhysicalKeys, target: MovementInput): MovementInput {
  target.forward = hasKey(keys, 'KeyW') || hasKey(keys, 'ArrowUp');
  target.backward = hasKey(keys, 'KeyS') || hasKey(keys, 'ArrowDown');
  target.left = hasKey(keys, 'KeyA') || hasKey(keys, 'ArrowLeft');
  target.right = hasKey(keys, 'KeyD') || hasKey(keys, 'ArrowRight');
  return target;
}

export function movementAxesFromInput(
  input: MovementInput,
  target: MovementAxes = { forward: 0, strafe: 0 },
): MovementAxes {
  target.forward = Number(input.forward) - Number(input.backward);
  target.strafe = Number(input.right) - Number(input.left);
  return target;
}

/** Input axes are clamped and normalized without making one-axis movement faster. */
export function cameraRelativeMoveAxes(
  cameraForward: HorizontalDirection,
  axes: MovementAxes,
  target: HorizontalDirection = { x: 0, z: 0 },
): HorizontalDirection {
  const forwardLength = Math.hypot(cameraForward.x, cameraForward.z);
  const forwardX = forwardLength > 1e-6 ? cameraForward.x / forwardLength : 0;
  const forwardZ = forwardLength > 1e-6 ? cameraForward.z / forwardLength : -1;
  const rightX = -forwardZ;
  const rightZ = forwardX;
  const forward = Math.max(-1, Math.min(1, axes.forward));
  const strafe = Math.max(-1, Math.min(1, axes.strafe));
  let x = forwardX * forward + rightX * strafe;
  let z = forwardZ * forward + rightZ * strafe;
  const magnitude = Math.hypot(x, z);
  if (magnitude > 1) {
    x /= magnitude;
    z /= magnitude;
  }
  target.x = x === 0 ? 0 : x;
  target.z = z === 0 ? 0 : z;
  return target;
}

export function cameraRelativeMove(
  cameraForward: HorizontalDirection,
  input: MovementInput,
  target: HorizontalDirection = { x: 0, z: 0 },
): HorizontalDirection {
  return cameraRelativeMoveAxes(cameraForward, movementAxesFromInput(input), target);
}

export function shortestAngleDelta(from: number, to: number): number {
  const fullTurn = Math.PI * 2;
  return ((to - from + Math.PI) % fullTurn + fullTurn) % fullTurn - Math.PI;
}
