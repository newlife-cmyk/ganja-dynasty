import { describe, expect, it } from 'vitest';
import { clearInput, consumeJustPressed, createInputState, pressInput, readGamepadMove, releaseInput } from '../systems/input/inputState';

describe('état des entrées clavier et manette', () => {
  it('ne signale justPressed qu’au front montant et consomme l’action une fois', () => {
    const state = createInputState();
    pressInput(state, 'Space');
    expect(consumeJustPressed(state, 'Space')).toBe(true);
    expect(consumeJustPressed(state, 'Space')).toBe(false);
    pressInput(state, 'Space', true);
    expect(consumeJustPressed(state, 'Space')).toBe(false);
    releaseInput(state, 'Space');
    pressInput(state, 'Space');
    expect(consumeJustPressed(state, 'Space')).toBe(true);
  });

  it('efface toutes les touches après perte de focus', () => {
    const state = createInputState();
    pressInput(state, 'KeyW');
    pressInput(state, 'ShiftLeft');
    clearInput(state);
    expect(state.pressed.size).toBe(0);
    expect(state.justPressed.size).toBe(0);
  });

  it('applique une deadzone au stick et normalise la diagonale', () => {
    const gamepads = [{ connected: true, axes: [0.8, -0.8] }] as unknown as Gamepad[];
    const result = readGamepadMove(gamepads);
    expect(result).not.toBeNull();
    expect(Math.hypot(result!.x, result!.y)).toBeCloseTo(1);
    expect(readGamepadMove([{ connected: true, axes: [0.1, -0.1] }] as unknown as Gamepad[])).toBeNull();
  });
});
