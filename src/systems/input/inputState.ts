/** Physical input state shared by keyboard, touch emulation and gamepad. */
export interface InputState {
  pressed: Set<string>;
  justPressed: Set<string>;
}

export interface GamepadMove {
  x: number;
  y: number;
}

export const INPUT_DEADZONE = 0.15;

export function createInputState(): InputState {
  return { pressed: new Set<string>(), justPressed: new Set<string>() };
}

export function pressInput(state: InputState, code: string, repeat = false): void {
  if (!repeat && !state.pressed.has(code)) state.justPressed.add(code);
  state.pressed.add(code);
}

export function releaseInput(state: InputState, code: string): void {
  state.pressed.delete(code);
}

export function clearInput(state: InputState): void {
  state.pressed.clear();
  state.justPressed.clear();
}

export function consumeJustPressed(state: InputState, code: string): boolean {
  const pressed = state.justPressed.has(code);
  state.justPressed.delete(code);
  return pressed;
}

function applyDeadzone(value: number, deadzone = INPUT_DEADZONE): number {
  if (!Number.isFinite(value)) return 0;
  const magnitude = Math.abs(value);
  if (magnitude <= deadzone) return 0;
  return Math.sign(value) * Math.min(1, (magnitude - deadzone) / (1 - deadzone));
}

/** Standard gamepad left stick: +X right, -Y forward. */
export function readGamepadMove(
  gamepads: ArrayLike<Gamepad | null> | null | undefined,
  target: GamepadMove = { x: 0, y: 0 },
): GamepadMove | null {
  if (!gamepads) return null;
  for (let index = 0; index < gamepads.length; index += 1) {
    const pad = gamepads[index];
    if (!pad || !pad.connected || pad.axes.length < 2) continue;
    let x = applyDeadzone(pad.axes[0]);
    let y = applyDeadzone(pad.axes[1]);
    const magnitude = Math.hypot(x, y);
    if (magnitude > 1) {
      x /= magnitude;
      y /= magnitude;
    }
    if (x !== 0 || y !== 0) {
      target.x = x;
      target.y = y;
      return target;
    }
  }
  return null;
}
