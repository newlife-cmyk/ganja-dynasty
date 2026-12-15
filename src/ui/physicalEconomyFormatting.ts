const WATER_JOB_PHASE_LABELS: Readonly<Record<string, string>> = {
  'to-tools': 'va chercher le seau',
  'to-well': 'rejoint le puits',
  'to-reservoir': 'livre l’eau au réservoir',
  'return-tools': 'rapporte le seau',
  blocked: 'course d’eau bloquée',
  completed: 'course terminée',
};

/** Returns the user-facing phase label, preserving unrecognized future states. */
export function getWaterJobPhaseLabel(phase: string): string {
  return WATER_JOB_PHASE_LABELS[phase] ?? phase;
}

/**
 * Historical transaction records may predate per-unit price persistence.
 * Keep missing values explicit instead of reconstructing a price.
 */
export function formatOptionalUnitPrice(unitPriceMinorUnits: number | undefined): string {
  if (typeof unitPriceMinorUnits !== 'number' || !Number.isSafeInteger(unitPriceMinorUnits) || unitPriceMinorUnits < 0) return '—';
  return (unitPriceMinorUnits / 100).toFixed(2);
}
