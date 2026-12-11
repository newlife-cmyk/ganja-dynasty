import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearDiagnosticRecords,
  logDiagnostic,
  logException,
  readDiagnosticRecords,
} from '../systems/diagnostics/gameDiagnostics';

describe('local-first game diagnostics', () => {
  beforeEach(() => {
    clearDiagnosticRecords();
  });

  it('records scoped events with timestamps and bounded serializable details', () => {
    const record = logDiagnostic('warn', 'world', 'transition.stalled', 'Transition lente.', {
      zone: 'serre7',
      position: [0, 1.2, 9],
      accessToken: 'must-not-be-exported',
    });
    expect(record.scope).toBe('world');
    expect(record.timestamp).toBeTruthy();
    expect(record.details).toMatchObject({ zone: 'serre7', accessToken: '[redacted]' });
    expect(readDiagnosticRecords().at(-1)?.id).toBe(record.id);
  });

  it('serializes exceptions with their original message and stack', () => {
    const error = new Error('Rapier world failed to step');
    logException(error, 'physics', 'physics.step.failed', { zone: 'zone_verte' });
    const latest = readDiagnosticRecords().at(-1);
    expect(latest?.level).toBe('error');
    expect(latest?.message).toBe('Rapier world failed to step');
    expect(JSON.stringify(latest?.details)).toContain('Rapier world failed to step');
  });

  it('keeps a bounded event buffer rather than growing without limit', () => {
    for (let index = 0; index < 500; index += 1) {
      logDiagnostic('debug', 'test', 'buffer.sample', 'sample', { index });
    }
    expect(readDiagnosticRecords().length).toBeLessThanOrEqual(350);
  });
});
