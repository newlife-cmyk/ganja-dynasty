import { describe, expect, it } from 'vitest';
import { getUnmaskedRenderer } from '../engine/playcanvas/deviceInfo';
import {
  formatOptionalUnitPrice,
  getWaterJobPhaseLabel,
} from '../ui/physicalEconomyFormatting';

describe('preview.47 strict runtime and HUD compatibility', () => {
  it('reads the optional renderer name without assuming every graphics device exposes it', () => {
    expect(getUnmaskedRenderer({ deviceType: 'webgpu' })).toBeUndefined();
    expect(getUnmaskedRenderer({ unmaskedRenderer: '  NVIDIA GeForce GTX 980  ' })).toBe('NVIDIA GeForce GTX 980');
    expect(getUnmaskedRenderer({ unmaskedRenderer: '' })).toBeUndefined();
    expect(getUnmaskedRenderer({ unmaskedRenderer: 980 })).toBeUndefined();
  });

  it('labels completed water jobs and keeps unknown future phases visible', () => {
    expect(getWaterJobPhaseLabel('completed')).toBe('course terminée');
    expect(getWaterJobPhaseLabel('blocked')).toBe('course d’eau bloquée');
    expect(getWaterJobPhaseLabel('future-phase')).toBe('future-phase');
  });

  it('does not fabricate a unit price for historical transactions without one', () => {
    expect(formatOptionalUnitPrice(undefined)).toBe('—');
    expect(formatOptionalUnitPrice(0)).toBe('0.00');
    expect(formatOptionalUnitPrice(125)).toBe('1.25');
    expect(formatOptionalUnitPrice(-1)).toBe('—');
  });
});
