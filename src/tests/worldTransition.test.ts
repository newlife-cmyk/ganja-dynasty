import { describe, expect, it, vi } from 'vitest';
import {
  createWorldTransitionGate,
  releaseWorldTransition,
  requestWorldTransition,
} from '../world/worldTransition';

describe('deferred world transitions', () => {
  it('schedules a zone change once and ignores repeated portal frames', () => {
    const gate = createWorldTransitionGate();
    const queue: Array<() => void> = [];
    const transition = vi.fn();
    const schedule = (task: () => void) => queue.push(task);

    expect(requestWorldTransition(gate, schedule, transition)).toBe(true);
    expect(requestWorldTransition(gate, schedule, transition)).toBe(false);
    expect(queue).toHaveLength(1);
    expect(transition).not.toHaveBeenCalled();

    queue[0]();
    expect(transition).toHaveBeenCalledTimes(1);
    expect(gate.pending).toBe(true);
  });

  it('releases the gate when the scheduled transition throws', () => {
    const gate = createWorldTransitionGate();
    const schedule = (task: () => void) => task();
    expect(() => requestWorldTransition(gate, schedule, () => { throw new Error('commit failed'); })).toThrow('commit failed');
    expect(gate.pending).toBe(false);
  });

  it('releases the gate when the scheduler throws before queuing', () => {
    const gate = createWorldTransitionGate();
    expect(() => requestWorldTransition(gate, () => { throw new Error('scheduler failed'); }, () => undefined)).toThrow('scheduler failed');
    expect(gate.pending).toBe(false);
  });

  it('allows a new transition only after the zone commit releases the gate', () => {
    const gate = createWorldTransitionGate();
    const transition = vi.fn();
    const schedule = (task: () => void) => task();

    expect(requestWorldTransition(gate, schedule, transition)).toBe(true);
    expect(requestWorldTransition(gate, schedule, transition)).toBe(false);
    releaseWorldTransition(gate);
    expect(requestWorldTransition(gate, schedule, transition)).toBe(true);
    expect(transition).toHaveBeenCalledTimes(2);
  });
});
