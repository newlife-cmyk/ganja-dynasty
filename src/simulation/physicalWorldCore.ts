/**
 * Minimal authoritative physical-item core for Ganja Dynasty.
 *
 * This module is deliberately renderer/store independent. It is the first
 * executable migration seam; it does not replace the legacy inventory or save
 * schema until a world interaction has been migrated and verified end to end.
 */

export interface WorldVector3 {
  x: number;
  y: number;
  z: number;
}

/** Measured properties attached to a physical hemp-fibre lot after scutching/hackling. */
export interface PhysicalHempFiberProfile {
  fiberClass: 'long-bast' | 'tow';
  grade: 'A' | 'B' | 'C';
  lengthP10Mm: number;
  meanLengthMm: number;
  lengthP90Mm: number;
  residualHurdPercent: number;
  finesPercent: number;
  moisturePercent: number;
}

/** Game-side grade rubric; it is a deterministic gameplay profile, not an industry certification. */
export function classifyPhysicalHempFiberGrade(
  profile: Omit<PhysicalHempFiberProfile, 'grade'>,
): PhysicalHempFiberProfile['grade'] | undefined {
  if (profile.lengthP10Mm >= 300 && profile.meanLengthMm >= 400
      && profile.residualHurdPercent <= 1 && profile.finesPercent <= 1 && profile.moisturePercent <= 12) return 'A';
  if (profile.lengthP10Mm >= 50 && profile.meanLengthMm >= 100
      && profile.residualHurdPercent <= 3 && profile.finesPercent <= 2 && profile.moisturePercent <= 15) return 'B';
  if (profile.meanLengthMm >= 25 && profile.residualHurdPercent <= 15
      && profile.finesPercent <= 5 && profile.moisturePercent <= 15) return 'C';
  return undefined;
}

export function isValidPhysicalHempFiberProfile(value: unknown): value is PhysicalHempFiberProfile {
  if (!value || typeof value !== 'object') return false;
  const profile = value as Partial<PhysicalHempFiberProfile>;
  if (profile.fiberClass !== 'long-bast' && profile.fiberClass !== 'tow') return false;
  if (profile.grade !== 'A' && profile.grade !== 'B' && profile.grade !== 'C') return false;
  const measurements = [profile.lengthP10Mm, profile.meanLengthMm, profile.lengthP90Mm,
    profile.residualHurdPercent, profile.finesPercent, profile.moisturePercent];
  if (!measurements.every(value => typeof value === 'number' && Number.isFinite(value) && value >= 0)) return false;
  if (profile.lengthP10Mm! > profile.meanLengthMm! || profile.meanLengthMm! > profile.lengthP90Mm!) return false;
  if (profile.residualHurdPercent! > 100 || profile.finesPercent! > 100 || profile.moisturePercent! > 100) return false;
  const { grade: _grade, ...measurementsOnly } = profile as PhysicalHempFiberProfile;
  return classifyPhysicalHempFiberGrade(measurementsOnly) === profile.grade;
}

export interface PhysicalHempFiberRequirement {
  fiberClass?: PhysicalHempFiberProfile['fiberClass'];
  allowedGrades?: readonly PhysicalHempFiberProfile['grade'][];
  minimumP10Mm?: number;
  minimumMeanLengthMm?: number;
  maximumMoisturePercent?: number;
  maximumResidualHurdPercent?: number;
  maximumFinesPercent?: number;
}

export function isValidPhysicalHempFiberRequirement(value: unknown): value is PhysicalHempFiberRequirement {
  if (!value || typeof value !== 'object') return false;
  const requirement = value as PhysicalHempFiberRequirement;
  if (requirement.fiberClass !== undefined && requirement.fiberClass !== 'long-bast' && requirement.fiberClass !== 'tow') return false;
  if (requirement.allowedGrades !== undefined
      && (!Array.isArray(requirement.allowedGrades) || requirement.allowedGrades.length === 0
        || new Set(requirement.allowedGrades).size !== requirement.allowedGrades.length
        || requirement.allowedGrades.some(grade => grade !== 'A' && grade !== 'B' && grade !== 'C'))) return false;
  for (const value of [requirement.minimumP10Mm, requirement.minimumMeanLengthMm, requirement.maximumMoisturePercent,
    requirement.maximumResidualHurdPercent, requirement.maximumFinesPercent]) {
    if (value !== undefined && (!Number.isFinite(value) || value < 0)) return false;
  }
  return requirement.maximumMoisturePercent === undefined || requirement.maximumMoisturePercent <= 100
    ? requirement.maximumResidualHurdPercent === undefined || requirement.maximumResidualHurdPercent <= 100
      ? requirement.maximumFinesPercent === undefined || requirement.maximumFinesPercent <= 100
      : false
    : false;
}

export function matchesPhysicalHempFiberRequirement(
  item: Pick<ItemEntity, 'hempFiberProfile'>,
  requirement: PhysicalHempFiberRequirement | undefined,
): boolean {
  if (!requirement) return true;
  const profile = item.hempFiberProfile;
  if (!profile || !isValidPhysicalHempFiberProfile(profile)) return false;
  if (requirement.fiberClass && profile.fiberClass !== requirement.fiberClass) return false;
  if (requirement.allowedGrades && !requirement.allowedGrades.includes(profile.grade)) return false;
  if (requirement.minimumP10Mm !== undefined && profile.lengthP10Mm < requirement.minimumP10Mm) return false;
  if (requirement.minimumMeanLengthMm !== undefined && profile.meanLengthMm < requirement.minimumMeanLengthMm) return false;
  if (requirement.maximumMoisturePercent !== undefined && profile.moisturePercent > requirement.maximumMoisturePercent) return false;
  if (requirement.maximumResidualHurdPercent !== undefined && profile.residualHurdPercent > requirement.maximumResidualHurdPercent) return false;
  if (requirement.maximumFinesPercent !== undefined && profile.finesPercent > requirement.maximumFinesPercent) return false;
  return true;
}

export interface PhysicalHempYarnProfile {
  yarnClass: 'fine' | 'standard';
  sourceFiberGrade: 'A' | 'B';
  sourceMeanLengthMm: number;
  yarnCountTex: number;
  twistTurnsPerMetre: number;
}

export function isValidPhysicalHempYarnProfile(value: unknown): value is PhysicalHempYarnProfile {
  if (!value || typeof value !== 'object') return false;
  const profile = value as Partial<PhysicalHempYarnProfile>;
  return (profile.yarnClass === 'fine' || profile.yarnClass === 'standard')
    && (profile.sourceFiberGrade === 'A' || profile.sourceFiberGrade === 'B')
    && ((profile.yarnClass === 'fine' && profile.sourceFiberGrade === 'A')
      || (profile.yarnClass === 'standard' && profile.sourceFiberGrade === 'B'))
    && Number.isFinite(profile.sourceMeanLengthMm) && (profile.sourceMeanLengthMm ?? 0) > 0
    && Number.isFinite(profile.yarnCountTex) && (profile.yarnCountTex ?? 0) > 0
    && Number.isFinite(profile.twistTurnsPerMetre) && (profile.twistTurnsPerMetre ?? 0) > 0;
}

export interface PhysicalHempCordageProfile {
  yarnClass: 'fine' | 'standard';
  sourceFiberGrade: 'A' | 'B';
  plyCount: number;
  layTwistTurnsPerMetre: number;
}

export function isValidPhysicalHempCordageProfile(value: unknown): value is PhysicalHempCordageProfile {
  if (!value || typeof value !== 'object') return false;
  const profile = value as Partial<PhysicalHempCordageProfile>;
  return (profile.yarnClass === 'fine' || profile.yarnClass === 'standard')
    && (profile.sourceFiberGrade === 'A' || profile.sourceFiberGrade === 'B')
    && ((profile.yarnClass === 'fine' && profile.sourceFiberGrade === 'A')
      || (profile.yarnClass === 'standard' && profile.sourceFiberGrade === 'B'))
    && Number.isSafeInteger(profile.plyCount) && (profile.plyCount ?? 0) >= 2 && (profile.plyCount ?? 0) <= 6
    && Number.isFinite(profile.layTwistTurnsPerMetre) && (profile.layTwistTurnsPerMetre ?? 0) > 0;
}

/** Wet paper pulp keeps dry plant matter and added process water as separate measured quantities. */
export interface PhysicalHempPulpProfile {
  dryPlantMatterGrams: number;
  addedWaterMillilitres: number;
  contaminationPpm: number;
  moisturePercent: number;
  sourceTowGrade: 'C';
}

export function isValidPhysicalHempPulpProfile(value: unknown): value is PhysicalHempPulpProfile {
  if (!value || typeof value !== 'object') return false;
  const profile = value as Partial<PhysicalHempPulpProfile>;
  if (profile.sourceTowGrade !== 'C'
      || !Number.isFinite(profile.dryPlantMatterGrams) || (profile.dryPlantMatterGrams ?? 0) <= 0
      || !Number.isFinite(profile.addedWaterMillilitres) || (profile.addedWaterMillilitres ?? 0) <= 0
      || !Number.isFinite(profile.contaminationPpm) || (profile.contaminationPpm ?? -1) < 0 || (profile.contaminationPpm ?? 1_000_001) > 1_000_000
      || !Number.isFinite(profile.moisturePercent) || (profile.moisturePercent ?? -1) < 0 || (profile.moisturePercent ?? 101) > 100) return false;
  const expectedMoisture = (profile.addedWaterMillilitres! / (profile.dryPlantMatterGrams! + profile.addedWaterMillilitres!)) * 100;
  return Math.abs(expectedMoisture - profile.moisturePercent!) <= 0.02;
}

export interface PhysicalHempPulpRequirement {
  minimumDryMatterGrams?: number;
  maximumContaminationPpm?: number;
  minimumMoisturePercent?: number;
  maximumMoisturePercent?: number;
}

export function isValidPhysicalHempPulpRequirement(value: unknown): value is PhysicalHempPulpRequirement {
  if (!value || typeof value !== 'object') return false;
  const requirement = value as PhysicalHempPulpRequirement;
  for (const measure of [requirement.minimumDryMatterGrams, requirement.maximumContaminationPpm,
    requirement.minimumMoisturePercent, requirement.maximumMoisturePercent]) {
    if (measure !== undefined && (!Number.isFinite(measure) || measure < 0)) return false;
  }
  return (requirement.minimumMoisturePercent === undefined || requirement.minimumMoisturePercent <= 100)
    && (requirement.maximumMoisturePercent === undefined || requirement.maximumMoisturePercent <= 100)
    && (requirement.minimumMoisturePercent === undefined || requirement.maximumMoisturePercent === undefined
      || requirement.minimumMoisturePercent <= requirement.maximumMoisturePercent);
}

/** Measured properties for one dried A4 utility-paper sheet. */
export interface PhysicalHempPaperProfile {
  sheetWidthMm: number;
  sheetHeightMm: number;
  basisWeightGsm: number;
  dryPlantMatterGrams: number;
  moisturePercent: number;
  finish: 'utility';
}

export function isValidPhysicalHempPaperProfile(value: unknown): value is PhysicalHempPaperProfile {
  if (!value || typeof value !== 'object') return false;
  const profile = value as Partial<PhysicalHempPaperProfile>;
  if (profile.finish !== 'utility'
      || !Number.isFinite(profile.sheetWidthMm) || (profile.sheetWidthMm ?? 0) <= 0
      || !Number.isFinite(profile.sheetHeightMm) || (profile.sheetHeightMm ?? 0) <= 0
      || !Number.isFinite(profile.basisWeightGsm) || (profile.basisWeightGsm ?? 0) <= 0
      || !Number.isFinite(profile.dryPlantMatterGrams) || (profile.dryPlantMatterGrams ?? 0) <= 0
      || !Number.isFinite(profile.moisturePercent) || (profile.moisturePercent ?? -1) < 0 || (profile.moisturePercent ?? 100) >= 100) return false;
  const areaSquareMetres = (profile.sheetWidthMm! / 1000) * (profile.sheetHeightMm! / 1000);
  const expectedBasisWeight = profile.dryPlantMatterGrams! / areaSquareMetres;
  return Math.abs(expectedBasisWeight - profile.basisWeightGsm!) <= Math.max(0.5, expectedBasisWeight * 0.02);
}

/** Physical hurd aggregate prepared for lime-bound construction. Ratios are gameplay lot data. */
export interface PhysicalHempHurdProfile {
  stage: 'raw' | 'clean';
  dryMatterGrams: number;
  moisturePercent: number;
  finesPercent: number;
  contaminationPpm: number;
  meanParticleLengthMm: number;
}

export function isValidPhysicalHempHurdProfile(value: unknown): value is PhysicalHempHurdProfile {
  if (!value || typeof value !== 'object') return false;
  const p = value as Partial<PhysicalHempHurdProfile>;
  if ((p.stage !== 'raw' && p.stage !== 'clean')
      || !Number.isFinite(p.dryMatterGrams) || (p.dryMatterGrams ?? 0) <= 0
      || !Number.isFinite(p.moisturePercent) || (p.moisturePercent ?? -1) < 0 || (p.moisturePercent ?? 100) >= 100
      || !Number.isFinite(p.finesPercent) || (p.finesPercent ?? -1) < 0 || (p.finesPercent ?? 101) > 100
      || !Number.isFinite(p.contaminationPpm) || (p.contaminationPpm ?? -1) < 0 || (p.contaminationPpm ?? 1_000_001) > 1_000_000
      || !Number.isFinite(p.meanParticleLengthMm) || (p.meanParticleLengthMm ?? 0) <= 0) return false;
  return true;
}

export interface PhysicalHempHurdRequirement {
  stage: PhysicalHempHurdProfile['stage'];
  /** Compatibility is intentionally restricted to the cleaning step for preview.30-era unprofiled hurd. */
  allowUnprofiled?: boolean;
  maximumMoisturePercent?: number;
  maximumFinesPercent?: number;
  maximumContaminationPpm?: number;
  minimumMeanParticleLengthMm?: number;
}

export function isValidPhysicalHempHurdRequirement(value: unknown): value is PhysicalHempHurdRequirement {
  if (!value || typeof value !== 'object') return false;
  const r = value as PhysicalHempHurdRequirement;
  if (r.stage !== 'raw' && r.stage !== 'clean') return false;
  if (r.allowUnprofiled !== undefined && typeof r.allowUnprofiled !== 'boolean') return false;
  for (const n of [r.maximumMoisturePercent, r.maximumFinesPercent, r.maximumContaminationPpm, r.minimumMeanParticleLengthMm]) {
    if (n !== undefined && (!Number.isFinite(n) || n < 0)) return false;
  }
  return (r.maximumMoisturePercent === undefined || r.maximumMoisturePercent < 100)
    && (r.maximumFinesPercent === undefined || r.maximumFinesPercent <= 100)
    && (r.maximumContaminationPpm === undefined || r.maximumContaminationPpm <= 1_000_000);
}

export function matchesPhysicalHempHurdRequirement(
  item: Pick<ItemEntity, 'hempHurdProfile'>,
  requirement: PhysicalHempHurdRequirement | undefined,
): boolean {
  if (!requirement) return true;
  const p = item.hempHurdProfile;
  if (!p) return requirement.allowUnprofiled === true && requirement.stage === 'raw';
  if (!isValidPhysicalHempHurdProfile(p) || p.stage !== requirement.stage) return false;
  return (requirement.maximumMoisturePercent === undefined || p.moisturePercent <= requirement.maximumMoisturePercent)
    && (requirement.maximumFinesPercent === undefined || p.finesPercent <= requirement.maximumFinesPercent)
    && (requirement.maximumContaminationPpm === undefined || p.contaminationPpm <= requirement.maximumContaminationPpm)
    && (requirement.minimumMeanParticleLengthMm === undefined || p.meanParticleLengthMm >= requirement.minimumMeanParticleLengthMm);
}

/** Measured energy/moisture/contamination profile for biomass used as process fuel. */
export interface PhysicalBiogenicFuelProfile {
  fuelType: 'hemp-decortication-dust';
  dryMatterGrams: number;
  moisturePercent: number;
  contaminationPpm: number;
  lowerHeatingValueMjPerKg: number;
}

export function isValidPhysicalBiogenicFuelProfile(value: unknown): value is PhysicalBiogenicFuelProfile {
  if (!value || typeof value !== 'object') return false;
  const p = value as Partial<PhysicalBiogenicFuelProfile>;
  return p.fuelType === 'hemp-decortication-dust'
    && Number.isFinite(p.dryMatterGrams) && (p.dryMatterGrams ?? 0) > 0 && (p.dryMatterGrams ?? 0) <= 1000
    && Number.isFinite(p.moisturePercent) && (p.moisturePercent ?? -1) >= 0 && (p.moisturePercent ?? 101) < 100
    && Number.isFinite(p.contaminationPpm) && (p.contaminationPpm ?? -1) >= 0 && (p.contaminationPpm ?? 1_000_001) <= 1_000_000
    && Number.isFinite(p.lowerHeatingValueMjPerKg) && (p.lowerHeatingValueMjPerKg ?? 0) > 0 && (p.lowerHeatingValueMjPerKg ?? 100) <= 40;
}

export interface PhysicalBiogenicFuelRequirement {
  fuelType: PhysicalBiogenicFuelProfile['fuelType'];
  minimumDryMatterGrams?: number;
  maximumMoisturePercent?: number;
  maximumContaminationPpm?: number;
  minimumLowerHeatingValueMjPerKg?: number;
}

export function isValidPhysicalBiogenicFuelRequirement(value: unknown): value is PhysicalBiogenicFuelRequirement {
  if (!value || typeof value !== 'object') return false;
  const r = value as PhysicalBiogenicFuelRequirement;
  if (r.fuelType !== 'hemp-decortication-dust') return false;
  const limits = [r.minimumDryMatterGrams, r.maximumMoisturePercent, r.maximumContaminationPpm, r.minimumLowerHeatingValueMjPerKg];
  return limits.every(n => n === undefined || (Number.isFinite(n) && n >= 0))
    && (r.maximumMoisturePercent === undefined || r.maximumMoisturePercent < 100)
    && (r.maximumContaminationPpm === undefined || r.maximumContaminationPpm <= 1_000_000)
    && (r.minimumLowerHeatingValueMjPerKg === undefined || r.minimumLowerHeatingValueMjPerKg <= 40);
}

export function matchesPhysicalBiogenicFuelRequirement(
  item: Pick<ItemEntity, 'biogenicFuelProfile'>,
  requirement: PhysicalBiogenicFuelRequirement | undefined,
): boolean {
  if (!requirement) return true;
  const p = item.biogenicFuelProfile;
  if (!p || !isValidPhysicalBiogenicFuelProfile(p) || p.fuelType !== requirement.fuelType) return false;
  return (requirement.minimumDryMatterGrams === undefined || p.dryMatterGrams >= requirement.minimumDryMatterGrams)
    && (requirement.maximumMoisturePercent === undefined || p.moisturePercent <= requirement.maximumMoisturePercent)
    && (requirement.maximumContaminationPpm === undefined || p.contaminationPpm <= requirement.maximumContaminationPpm)
    && (requirement.minimumLowerHeatingValueMjPerKg === undefined || p.lowerHeatingValueMjPerKg >= requirement.minimumLowerHeatingValueMjPerKg);
}

/** Mineral feed and intermediate chemistry tracked through the physical lime kiln line.
 * Grades are simulation gates, not EN/ASTM product certification.
 */
export interface PhysicalLimeMineralProfile {
  stage: 'quarry' | 'kiln-feed' | 'quicklime' | 'slaked';
  grade: 'A' | 'B' | 'reject';
  carbonatePercent: number;
  silicaAluminaPercent: number;
  magnesiumPercent: number;
  contaminationPpm: number;
  moisturePercent: number;
  particleSizeMm: number;
  kilnTemperatureC: number;
  kilnResidenceTicks: number;
  calcinationConversionPercent: number;
  co2ReleasedGrams: number;
  hydraulicPhaseIndex: number;
  freeLimePercent: number;
  slakedFractionPercent: number;
}

export function isValidPhysicalLimeMineralProfile(value: unknown): value is PhysicalLimeMineralProfile {
  if (!value || typeof value !== 'object') return false;
  const p = value as Partial<PhysicalLimeMineralProfile>;
  if (!['quarry', 'kiln-feed', 'quicklime', 'slaked'].includes(p.stage ?? '')
      || !['A', 'B', 'reject'].includes(p.grade ?? '')) return false;
  const numbers = [p.carbonatePercent, p.silicaAluminaPercent, p.magnesiumPercent, p.contaminationPpm,
    p.moisturePercent, p.particleSizeMm, p.kilnTemperatureC, p.kilnResidenceTicks,
    p.calcinationConversionPercent, p.co2ReleasedGrams, p.hydraulicPhaseIndex, p.freeLimePercent, p.slakedFractionPercent];
  if (!numbers.every(n => typeof n === 'number' && Number.isFinite(n) && n >= 0)) return false;
  if (p.carbonatePercent! > 100 || p.silicaAluminaPercent! > 100 || p.magnesiumPercent! > 100
      || p.moisturePercent! > 100 || p.particleSizeMm! <= 0 || p.contaminationPpm! > 1_000_000
      || p.calcinationConversionPercent! > 100 || p.freeLimePercent! > 100 || p.slakedFractionPercent! > 100
      || p.kilnResidenceTicks! > 10_000 || Math.abs(p.carbonatePercent! + p.silicaAluminaPercent! + p.magnesiumPercent! - 100) > 0.05) return false;
  if (p.stage === 'quarry' || p.stage === 'kiln-feed') {
    return p.kilnTemperatureC === 0 && p.kilnResidenceTicks === 0 && p.calcinationConversionPercent === 0
      && p.co2ReleasedGrams === 0 && p.hydraulicPhaseIndex === 0 && p.freeLimePercent === 0 && p.slakedFractionPercent === 0;
  }
  return p.kilnTemperatureC! >= 800 && p.kilnTemperatureC! <= 1_250
    && p.kilnResidenceTicks! >= 1 && p.calcinationConversionPercent! > 0
    && p.co2ReleasedGrams! > 0 && p.hydraulicPhaseIndex! > 0
    && (p.stage === 'quicklime' ? p.slakedFractionPercent === 0 : p.slakedFractionPercent! > 0);
}

export interface PhysicalLimeMineralRequirement {
  stage: PhysicalLimeMineralProfile['stage'];
  allowedGrades?: readonly PhysicalLimeMineralProfile['grade'][];
  minimumSilicaAluminaPercent?: number;
  maximumContaminationPpm?: number;
  maximumMoisturePercent?: number;
  minimumParticleSizeMm?: number;
  maximumParticleSizeMm?: number;
  minimumKilnTemperatureC?: number;
  maximumKilnTemperatureC?: number;
  minimumHydraulicPhaseIndex?: number;
  minimumCalcinationConversionPercent?: number;
}

export function isValidPhysicalLimeMineralRequirement(value: unknown): value is PhysicalLimeMineralRequirement {
  if (!value || typeof value !== 'object') return false;
  const r = value as PhysicalLimeMineralRequirement;
  if (!['quarry', 'kiln-feed', 'quicklime', 'slaked'].includes(r.stage)) return false;
  if (r.allowedGrades !== undefined && (!Array.isArray(r.allowedGrades) || r.allowedGrades.length === 0
      || new Set(r.allowedGrades).size !== r.allowedGrades.length
      || r.allowedGrades.some(grade => !['A', 'B', 'reject'].includes(grade)))) return false;
  const limits = [r.minimumSilicaAluminaPercent, r.maximumContaminationPpm, r.maximumMoisturePercent,
    r.minimumParticleSizeMm, r.maximumParticleSizeMm, r.minimumKilnTemperatureC, r.maximumKilnTemperatureC,
    r.minimumHydraulicPhaseIndex, r.minimumCalcinationConversionPercent];
  return limits.every(n => n === undefined || (Number.isFinite(n) && n >= 0))
    && (r.minimumSilicaAluminaPercent === undefined || r.minimumSilicaAluminaPercent <= 100)
    && (r.maximumMoisturePercent === undefined || r.maximumMoisturePercent <= 100)
    && (r.maximumParticleSizeMm === undefined || r.minimumParticleSizeMm === undefined || r.maximumParticleSizeMm >= r.minimumParticleSizeMm)
    && (r.maximumKilnTemperatureC === undefined || r.minimumKilnTemperatureC === undefined || r.maximumKilnTemperatureC >= r.minimumKilnTemperatureC);
}

export function matchesPhysicalLimeMineralRequirement(
  item: Pick<ItemEntity, 'limeMineralProfile'>, requirement: PhysicalLimeMineralRequirement | undefined,
): boolean {
  if (!requirement) return true;
  const p = item.limeMineralProfile;
  if (!p || !isValidPhysicalLimeMineralProfile(p) || p.stage !== requirement.stage) return false;
  return (!requirement.allowedGrades || requirement.allowedGrades.includes(p.grade))
    && (requirement.minimumSilicaAluminaPercent === undefined || p.silicaAluminaPercent >= requirement.minimumSilicaAluminaPercent)
    && (requirement.maximumContaminationPpm === undefined || p.contaminationPpm <= requirement.maximumContaminationPpm)
    && (requirement.maximumMoisturePercent === undefined || p.moisturePercent <= requirement.maximumMoisturePercent)
    && (requirement.minimumParticleSizeMm === undefined || p.particleSizeMm >= requirement.minimumParticleSizeMm)
    && (requirement.maximumParticleSizeMm === undefined || p.particleSizeMm <= requirement.maximumParticleSizeMm)
    && (requirement.minimumKilnTemperatureC === undefined || p.kilnTemperatureC >= requirement.minimumKilnTemperatureC)
    && (requirement.maximumKilnTemperatureC === undefined || p.kilnTemperatureC <= requirement.maximumKilnTemperatureC)
    && (requirement.minimumHydraulicPhaseIndex === undefined || p.hydraulicPhaseIndex >= requirement.minimumHydraulicPhaseIndex)
    && (requirement.minimumCalcinationConversionPercent === undefined || p.calcinationConversionPercent >= requirement.minimumCalcinationConversionPercent);
}

export interface PhysicalHempLimeBinderProfile {
  binderType: 'hydraulic-lime';
  grade: 'A' | 'B';
  dryBinderGrams: number;
  moisturePercent: number;
}

export function isValidPhysicalHempLimeBinderProfile(value: unknown): value is PhysicalHempLimeBinderProfile {
  if (!value || typeof value !== 'object') return false;
  const p = value as Partial<PhysicalHempLimeBinderProfile>;
  return p.binderType === 'hydraulic-lime' && (p.grade === 'A' || p.grade === 'B')
    && Number.isFinite(p.dryBinderGrams) && (p.dryBinderGrams ?? 0) > 0
    && Number.isFinite(p.moisturePercent) && (p.moisturePercent ?? -1) >= 0 && (p.moisturePercent ?? 100) < 100;
}

export interface PhysicalHempLimeBinderRequirement {
  binderType: PhysicalHempLimeBinderProfile['binderType'];
  allowedGrades?: readonly PhysicalHempLimeBinderProfile['grade'][];
  maximumMoisturePercent?: number;
}

export function isValidPhysicalHempLimeBinderRequirement(value: unknown): value is PhysicalHempLimeBinderRequirement {
  if (!value || typeof value !== 'object') return false;
  const r = value as PhysicalHempLimeBinderRequirement;
  return r.binderType === 'hydraulic-lime'
    && (r.allowedGrades === undefined || (Array.isArray(r.allowedGrades) && r.allowedGrades.length > 0
      && new Set(r.allowedGrades).size === r.allowedGrades.length && r.allowedGrades.every(g => g === 'A' || g === 'B')))
    && (r.maximumMoisturePercent === undefined || (Number.isFinite(r.maximumMoisturePercent) && r.maximumMoisturePercent >= 0 && r.maximumMoisturePercent < 100));
}

export function matchesPhysicalHempLimeBinderRequirement(
  item: Pick<ItemEntity, 'hempLimeBinderProfile'>,
  requirement: PhysicalHempLimeBinderRequirement | undefined,
): boolean {
  if (!requirement) return true;
  const p = item.hempLimeBinderProfile;
  if (!p || !isValidPhysicalHempLimeBinderProfile(p) || p.binderType !== requirement.binderType) return false;
  return (!requirement.allowedGrades || requirement.allowedGrades.includes(p.grade))
    && (requirement.maximumMoisturePercent === undefined || p.moisturePercent <= requirement.maximumMoisturePercent);
}

/** Mix, pressed block and cured block carry the exact dry solids and water balance. */
export interface PhysicalHempLimeProductProfile {
  productKind: 'mix' | 'block';
  stage: 'mixed' | 'pressed-wet' | 'cured';
  dryHurdMatterGrams: number;
  hurdMoistureMillilitres: number;
  dryBinderGrams: number;
  addedWaterMillilitres: number;
  retainedWaterMillilitres: number;
  contaminationPpm: number;
  moisturePercent: number;
  volumeLitres: number;
  widthMm?: number;
  heightMm?: number;
  depthMm?: number;
  curingTicksRequired: number;
  curingTicksCompleted: number;
}

export function physicalHempLimeProfileMassKg(profile: PhysicalHempLimeProductProfile): number {
  const waterMl = profile.stage === 'cured' ? profile.retainedWaterMillilitres
    : profile.hurdMoistureMillilitres + profile.addedWaterMillilitres;
  return (profile.dryHurdMatterGrams + profile.dryBinderGrams + waterMl) / 1000;
}

export function isValidPhysicalHempLimeProductProfile(value: unknown): value is PhysicalHempLimeProductProfile {
  if (!value || typeof value !== 'object') return false;
  const p = value as Partial<PhysicalHempLimeProductProfile>;
  if ((p.productKind !== 'mix' && p.productKind !== 'block')
      || (p.stage !== 'mixed' && p.stage !== 'pressed-wet' && p.stage !== 'cured')
      || ![p.dryHurdMatterGrams, p.hurdMoistureMillilitres, p.dryBinderGrams, p.addedWaterMillilitres,
        p.retainedWaterMillilitres, p.contaminationPpm, p.moisturePercent, p.volumeLitres,
        p.curingTicksRequired, p.curingTicksCompleted].every(n => Number.isFinite(n) && (n ?? -1) >= 0)
      || (p.dryHurdMatterGrams ?? 0) <= 0 || (p.dryBinderGrams ?? 0) <= 0
      || (p.volumeLitres ?? 0) <= 0 || (p.moisturePercent ?? 101) >= 100
      || (p.contaminationPpm ?? 1_000_001) > 1_000_000
      || !Number.isSafeInteger(p.curingTicksRequired) || !Number.isSafeInteger(p.curingTicksCompleted)
      || (p.productKind === 'block' && (![p.widthMm, p.heightMm, p.depthMm].every(n => Number.isFinite(n) && (n ?? 0) > 0)))
      || (p.productKind === 'mix' && (p.widthMm !== undefined || p.heightMm !== undefined || p.depthMm !== undefined))) return false;
  const solids = p.dryHurdMatterGrams! + p.dryBinderGrams!;
  const water = p.stage === 'cured' ? p.retainedWaterMillilitres! : p.hurdMoistureMillilitres! + p.addedWaterMillilitres!;
  if (water < 0 || Math.abs((water / (solids + water)) * 100 - p.moisturePercent!) > 0.02) return false;
  if (p.stage === 'cured' && p.curingTicksCompleted! < p.curingTicksRequired!) return false;
  if (p.stage !== 'cured' && p.curingTicksCompleted! > 0) return false;
  return true;
}

export interface PhysicalHempLimeProductRequirement {
  stage: PhysicalHempLimeProductProfile['stage'];
  maximumContaminationPpm?: number;
  minimumMoisturePercent?: number;
  maximumMoisturePercent?: number;
}

export function isValidPhysicalHempLimeProductRequirement(value: unknown): value is PhysicalHempLimeProductRequirement {
  if (!value || typeof value !== 'object') return false;
  const r = value as PhysicalHempLimeProductRequirement;
  return (r.stage === 'mixed' || r.stage === 'pressed-wet' || r.stage === 'cured')
    && [r.maximumContaminationPpm, r.minimumMoisturePercent, r.maximumMoisturePercent].every(n => n === undefined || (Number.isFinite(n) && n >= 0))
    && (r.minimumMoisturePercent === undefined || r.minimumMoisturePercent <= 100)
    && (r.maximumMoisturePercent === undefined || r.maximumMoisturePercent <= 100)
    && (r.minimumMoisturePercent === undefined || r.maximumMoisturePercent === undefined || r.minimumMoisturePercent <= r.maximumMoisturePercent);
}

export function matchesPhysicalHempLimeProductRequirement(
  item: Pick<ItemEntity, 'hempLimeProductProfile'>,
  requirement: PhysicalHempLimeProductRequirement | undefined,
): boolean {
  if (!requirement) return true;
  const p = item.hempLimeProductProfile;
  if (!p || !isValidPhysicalHempLimeProductProfile(p) || p.stage !== requirement.stage) return false;
  return (requirement.maximumContaminationPpm === undefined || p.contaminationPpm <= requirement.maximumContaminationPpm)
    && (requirement.minimumMoisturePercent === undefined || p.moisturePercent >= requirement.minimumMoisturePercent)
    && (requirement.maximumMoisturePercent === undefined || p.moisturePercent <= requirement.maximumMoisturePercent);
}

export interface ItemDefinition {
  id: string;
  maxStack: number;
  unitMassKg: number;
  unitVolumeLitres: number;
  tags: readonly string[];
  /** Optional deterministic shelf life in simulation ticks for perishable foods. */
  shelfLifeTicks?: number;
  /** Hunger points restored by one unit when eaten by a resident. */
  nutrition?: number;
}

export interface ItemFoodFreshness {
  producedTick: number;
  expiresAtTick: number;
  spoiledAtTick?: number;
  originalDefinitionId?: string;
}

export type ItemLocation =
  | { kind: 'world'; zoneId: string; position: WorldVector3 }
  | { kind: 'container'; containerId: string }
  | { kind: 'installed'; targetEntityId: string; slotId: string }
  | { kind: 'consumed'; reason: string }
  | { kind: 'destroyed'; reason: string };

export interface ItemEntity {
  id: string;
  definitionId: string;
  quantity: number;
  location: ItemLocation;
  /** Optional authored safe pickup point, distinct from the visible mesh centre. */
  interactionPosition?: WorldVector3;
  condition: number;
  /** Optional per-unit mass override for physically hydrated/processed goods. */
  massKgPerUnit?: number;
  ownerId?: string;
  lotId?: string;
  /** Lot properties survive physical transfers and are inherited by processing outputs. */
  quality?: number;
  moisturePercent?: number;
  /** Optional measured bast-fibre length/cleanliness profile; transferred and saved with the same lot ID. */
  hempFiberProfile?: PhysicalHempFiberProfile;
  /** Output lot measurements for physically spun hemp yarn. */
  hempYarnProfile?: PhysicalHempYarnProfile;
  /** Output construction for physically twisted hemp cordage. */
  hempCordageProfile?: PhysicalHempCordageProfile;
  /** Wet pulp distinguishes dry plant matter from water introduced during pulping. */
  hempPulpProfile?: PhysicalHempPulpProfile;
  /** Per-sheet physical dimensions, dry basis weight and retained moisture. */
  hempPaperProfile?: PhysicalHempPaperProfile;
  hempHurdProfile?: PhysicalHempHurdProfile;
  hempLimeBinderProfile?: PhysicalHempLimeBinderProfile;
  hempLimeProductProfile?: PhysicalHempLimeProductProfile;
  limeMineralProfile?: PhysicalLimeMineralProfile;
  /** Fuel-quality measurements for biomass lots used by physical kilns. */
  biogenicFuelProfile?: PhysicalBiogenicFuelProfile;
  parentStackId?: string;
  foodFreshness?: ItemFoodFreshness;
  provenance: readonly string[];
  version: number;
}

/** Physical hemp marketplace ledger. Money is stored in integer minor units. */
export interface PhysicalHempMarketEntity {
  id: string;
  /** Optional market specialization; omitted by legacy hemp-market saves. */
  marketKind?: 'hemp' | 'household-goods';
  /** Fixed preserves legacy pricing; quality-seasonal snapshots an integer quote at listing time. */
  pricingPolicy?: 'fixed' | 'quality-seasonal';
  ownerActorId: string;
  stockContainerId: string;
  position: WorldVector3;
  treasuryMinorUnits: number;
  /** Price paid by the market when it buys from a producer. */
  buyPricesMinorUnits: Readonly<Record<string, number>>;
  /** Price charged by the market when a customer buys from its shelves. */
  sellPricesMinorUnits: Readonly<Record<string, number>>;
  version: number;
}

export interface PhysicalHempMarketListing {
  id: string;
  category?: 'tools' | 'clothing' | 'materials' | 'hemp-derived';
  baseUnitPriceMinorUnits?: number;
  qualityPercent?: number;
  season?: 'spring' | 'summer' | 'autumn' | 'winter';
  qualityModifierBasisPoints?: number;
  seasonModifierBasisPoints?: number;
  marketId: string;
  itemId: string;
  sellerActorId: string;
  quantity: number;
  unitPriceMinorUnits: number;
  createdTick: number;
  version: number;
}

export interface PhysicalHempCommerceTransaction {
  transactionId: string;
  kind: 'producer-sale' | 'market-purchase';
  /** Household/organization account debited by a resident who physically completed the checkout. */
  walletAccountId?: string;
  marketId: string;
  listingId?: string;
  category?: 'tools' | 'clothing' | 'materials' | 'hemp-derived';
  unitPriceMinorUnits?: number;
  baseUnitPriceMinorUnits?: number;
  qualityPercent?: number;
  qualityModifierBasisPoints?: number;
  seasonModifierBasisPoints?: number;
  season?: 'spring' | 'summer' | 'autumn' | 'winter';
  actorId: string;
  itemId: string;
  quantity: number;
  totalPriceMinorUnits: number;
  worldTick: number;
  commandId: string;
  commandFingerprint: string;
}

export interface PhysicalHempCommerceState {
  /** Authoritative actor purses for physical hemp commerce. */
  walletsMinorUnits: Readonly<Record<string, number>>;
  markets: Readonly<Record<string, PhysicalHempMarketEntity>>;
  listings: Readonly<Record<string, PhysicalHempMarketListing>>;
  transactions: Readonly<Record<string, PhysicalHempCommerceTransaction>>;
}

export type ContainerAccess =
  | { policy: 'open' }
  | { policy: 'owner'; ownerId: string; actorIds?: readonly string[] }
  | { policy: 'allowlist'; actorIds: readonly string[] };

export interface ContainerEntity {
  id: string;
  kind: 'backpack' | 'chest' | 'shelf' | 'basket' | 'cart' | 'workbench-input' | 'workbench-output' | 'market' | 'cargo' | 'generic';
  itemIds: readonly string[];
  capacityMassKg: number;
  capacityVolumeLitres: number;
  maxSlots: number;
  access: ContainerAccess;
  allowedTags?: readonly string[];
  position?: WorldVector3;
  /** Optional safe point for pedestrian interaction around the container mesh. */
  interactionPosition?: WorldVector3;
  version: number;
}

export interface PhysicalActor {
  id: string;
  position: WorldVector3;
  interactionRangeMetres: number;
  /** Persisted gameplay proficiencies used by autonomous job eligibility (0–5). */
  skills?: Readonly<Record<string, number>>;
  /** Last authoritative horizontal movement heading, radians. */
  heading?: number;
}

export type PhysicalHaulingPhase = 'to-source' | 'to-destination' | 'completed' | 'blocked' | 'cancelled';
export type PhysicalHaulingResumePhase = 'to-source' | 'to-destination';

/** Persisted physical courier job. Paths are authoritative, obstacle-audited world-space corridors. */
export interface PhysicalHaulingJob {
  id: string;
  workerActorId: string;
  workerContainerId: string;
  itemId: string;
  quantity: number;
  reservationId: string;
  destinationContainerId: string;
  /** Present when pickup starts from a real storage container rather than a world drop. */
  sourceContainerId?: string;
  sourcePath: readonly WorldVector3[];
  destinationPath: readonly WorldVector3[];
  phase: PhysicalHaulingPhase;
  resumePhase?: PhysicalHaulingResumePhase;
  pathIndex: number;
  speedMetresPerTick: number;
  createdTick: number;
  updatedTick: number;
  version: number;
  blockedReason?: string;
  /** Destination capacity reserved atomically at dispatch; legacy jobs may omit these fields. */
  reservedDestinationMassKg?: number;
  reservedDestinationVolumeLitres?: number;
  reservedDestinationSlots?: number;
}

export interface PhysicalWorldEvent {
  schemaVersion: 1;
  eventId: string;
  commandId: string;
  sequence: number;
  worldTick: number;
  type: 'ItemPickedUp' | 'ItemTransferred' | 'ItemDropped' | 'ItemConsumed' | 'ItemInstalled'
    | 'ItemReserved' | 'ItemReservationReleased' | 'RecipeCompleted' | 'WorkOrderStarted' | 'WorkOrderCancelled' | 'HaulJobAssigned'
    | 'CropPlanted' | 'CropMatured' | 'CropHarvested' | 'CropWithered'
    | 'MarketItemListed' | 'MarketItemPurchased' | 'HouseholdWalletFunded' | 'HouseholdFoodOrderStarted' | 'HouseholdFoodOrderFailed' | 'HouseholdFoodDelivered'
    | 'HouseholdGoodsOrderStarted' | 'HouseholdGoodsOrderFailed' | 'HouseholdGoodsDelivered'
    | 'FoodConsumed' | 'FoodSpoiled' | 'ResidentMealStarted' | 'ResidentMealArrived' | 'ResidentMealMissed' | 'CompostApplied'
    | 'CompostBatchRegistered' | 'CompostBatchTurned' | 'CompostBatchMatured' | 'CompostBatchQuarantined'
    | 'CompostWaterDrawn' | 'CompostBatchHydrated' | 'CompostWaterSourceRecharged'
    | 'CompostEquipmentStocked' | 'CompostWorkerJobAssigned' | 'CompostWorkerJobBlocked' | 'CompostWorkerJobCompleted' | 'PaperMillWaterStocked'
    | 'HempLimeWaterStocked' | 'HempLimeBinderStocked' | 'HempLimeBinderExported' | 'ConstructionBlockPlaced'
    | 'LimeWaterWorkerJobAssigned' | 'LimeWaterWorkerJobCompleted'
    | 'BiogenicFuelQuarantineRegistered' | 'BiogenicFuelQuarantined' | 'BiogenicFuelQuarantineBlocked'
    | 'BiogenicFuelDryingStarted' | 'BiogenicFuelRemeasured' | 'BiogenicFuelReleased'
    | 'BiogenicFuelSentToCompost' | 'BiogenicFuelRejected' | 'BiogenicFuelComposted' | 'BiogenicFuelTreatmentBlocked'
    | 'IndustrialEquipmentDegraded' | 'IndustrialEquipmentFailed' | 'IndustrialMaintenanceRecommended' | 'IndustrialMaintenanceStarted'
    | 'IndustrialMaintenanceCompleted' | 'IndustrialMaintenanceBlocked' | 'IndustrialWorkOrderPaused' | 'IndustrialWorkOrderResumed'
    | 'ConstructionWorkerJobAssigned' | 'ConstructionWorkerJobCompleted' | 'ConstructionWorkerJobCancelled'
    | 'LimestoneQuarryWorkerJobAssigned' | 'LimestoneQuarryWorkerJobBlocked' | 'LimestoneQuarryWorkerJobCompleted' | 'LimestoneExtracted';
  actorId: string;
  itemId?: string;
  quantity?: number;
  entityIds?: readonly string[];
  reservationId?: string;
  recipeId?: string;
  jobId?: string;
  haulingJobId?: string;
  batchCount?: number;
  from?: ItemLocation;
  to?: ItemLocation;
  massBalance?: { mode: 'conserved' | 'documented-loss' | 'documented-gain'; inputMassKg: number; outputMassKg: number; deltaKg: number; reason?: string; processEmissions?: { calcinationCo2Grams: number; fuelDerivedLossGrams: number; note: string } };
  amountMinorUnits?: number;
  constructionSiteId?: string;
  placementSlotId?: string;
  qualityReason?: PhysicalLimeFuelQuarantineReason;
  recommendedAction?: PhysicalLimeFuelQuarantineAction;
  fuelMeasurement?: { dryMatterGrams: number; moisturePercent: number; contaminationPpm: number; lowerHeatingValueMjPerKg: number; evaporatedWaterGrams?: number };
  fuelAcceptedForKiln?: boolean;
  workstationId?: string;
  incidentId?: string;
  maintenanceJobId?: string;
  failureReason?: string;
  conditionBefore?: number;
  conditionAfter?: number;
}

export type PhysicalCropStage = 'seedling' | 'vegetative' | 'flowering' | 'mature' | 'withered' | 'harvested';

export interface PhysicalCropPlot {
  id: string;
  zoneId: string;
  position: WorldVector3;
  interactionPosition: WorldVector3;
  soilQuality: number;
  moisturePercent: number;
  /** Humus/organic matter content, improved by physical compost application. */
  organicMatterPercent?: number;
  cropId?: string;
  version: number;
}

export interface PhysicalCropEntity {
  id: string;
  plotId: string;
  cultivarId: string;
  seedItemId: string;
  plantedByActorId: string;
  plantedTick: number;
  lastGrowthTick: number;
  growthTicks: number;
  stressTicks: number;
  stage: PhysicalCropStage;
  quality: number;
  yieldQuantity: number;
  /** Harvestable seed units from a dual-purpose fibre/grain cultivar. */
  seedYieldQuantity: number;
  maturedAtTick?: number;
  harvestedItemId?: string;
  harvestedSeedItemId?: string;
  harvestedTick?: number;
  version: number;
}

export interface PhysicalAgricultureState {
  /** The one authored quest-supply stack from which the parcel's seed units are drawn. */
  seedSourceItemId: string;
  plots: Readonly<Record<string, PhysicalCropPlot>>;
  crops: Readonly<Record<string, PhysicalCropEntity>>;
}

export interface CommandReceipt {
  commandId: string;
  success: true;
  eventIds: readonly string[];
  resultingWorldVersion: number;
  commandFingerprint: string;
  movedItemId?: string;
  movedQuantity?: number;
  affectedEntityIds?: readonly string[];
  replayed?: boolean;
}

export interface PhysicalInstallSocket {
  id: string;
  targetEntityId: string;
  slotId: string;
  position: WorldVector3;
  requiredTags: readonly string[];
  access: ContainerAccess;
  installedItemId?: string;
  version: number;
}

export type PhysicalConstructionSiteStatus = 'planned' | 'in-progress' | 'complete';

/** A persisted construction module whose progress is backed by installed ItemEntity IDs. */
export interface PhysicalConstructionSite {
  id: string;
  moduleId: string;
  zoneId: string;
  position: WorldVector3;
  accessPosition: WorldVector3;
  access: ContainerAccess;
  stagingContainerId: string;
  requiredDefinitionId: string;
  requiredBlockCount: number;
  placementSocketIds: readonly string[];
  installedBlockCount: number;
  status: PhysicalConstructionSiteStatus;
  version: number;
}

export type PhysicalConstructionWorkerPhase = 'to-staging' | 'to-site' | 'completed' | 'cancelled';

/** One resident carries one reserved cured block from staging to one reserved wall socket. */
export interface PhysicalConstructionWorkerJob {
  id: string;
  siteId: string;
  residentId: string;
  actorId: string;
  workerContainerId: string;
  itemId: string;
  reservationId: string;
  placementSlotId: string;
  phase: PhysicalConstructionWorkerPhase;
  /** Persisted obstacle-aware pedestrian path for the active leg. */
  path: readonly WorldVector3[];
  pathIndex: number;
  speedMetresPerTick: number;
  createdTick: number;
  updatedTick: number;
  version: number;
  blockedReason?: string;
}

export interface PhysicalWorkstationSupplyPolicy {
  enabled: boolean;
  recipeId: string;
  /** Number of batches the input buffer should be able to feed, including inbound cargo. */
  targetBatches: number;
  priority: number;
  dispatcherActorId: string;
  /** Optional whitelist: an omitted list allows every recipe input. */
  inputDefinitionIds?: readonly string[];
  /** Storage kinds eligible for automatic pickup; world drops are always eligible. */
  sourceContainerKinds?: readonly ContainerEntity['kind'][];
  /** Per-input source-store whitelist; useful when one physical water stock feeds distinct industries. */
  sourceContainerIdsByDefinitionId?: Readonly<Record<string, readonly string[]>>;
  /** Ordered alternatives sharing one physical input/output buffer; only ready recipes may start. */
  recipeIds?: readonly string[];
  /** Minimum total unreserved stock of each definition to leave across eligible source stores. */
  sourceReserveByDefinitionId?: Readonly<Record<string, number>>;
  /** Optional quest gate. The store supplies enabled workstation IDs at each tick. */
  activationQuestId?: string;
  autoStart: boolean;
}

export interface PhysicalWorkstation {
  id: string;
  tags: readonly string[];
  position: WorldVector3;
  inputContainerId: string;
  outputContainerId: string;
  toolContainerId?: string;
  access: ContainerAccess;
  active: boolean;
  condition: number;
  /** Last logical tick at which this station requested a courier resupply. */
  lastSupplyRequestedTick?: number;
  version: number;
  autoSupply?: PhysicalWorkstationSupplyPolicy;
  /** Persisted operating state; omitted by older v14 saves and derived additively from condition. */
  operationalStatus?: 'ready' | 'degraded' | 'failed' | 'maintenance';
  lastIncidentId?: string;
  lastMaintenanceTick?: number;
}

export interface PhysicalRecipeRequirement {
  definitionId: string;
  quantity: number;
  /** Input-only acceptance contract; recipes cannot silently downgrade or mix unsuitable fibre. */
  hempFiberRequirement?: PhysicalHempFiberRequirement;
  /** Input-only contract for wet pulp; prevents contaminated/incorrectly hydrated pulp reaching the paper former. */
  hempPulpRequirement?: PhysicalHempPulpRequirement;
  hempHurdRequirement?: PhysicalHempHurdRequirement;
  hempLimeBinderRequirement?: PhysicalHempLimeBinderRequirement;
  hempLimeProductRequirement?: PhysicalHempLimeProductRequirement;
  /** Output-only measurements, copied to each created ItemEntity stack. */
  hempFiberProfile?: PhysicalHempFiberProfile;
  hempYarnProfile?: PhysicalHempYarnProfile;
  hempCordageProfile?: PhysicalHempCordageProfile;
  hempPulpProfile?: PhysicalHempPulpProfile;
  hempPaperProfile?: PhysicalHempPaperProfile;
  hempHurdProfile?: PhysicalHempHurdProfile;
  hempLimeBinderProfile?: PhysicalHempLimeBinderProfile;
  hempLimeProductProfile?: PhysicalHempLimeProductProfile;
  limeMineralRequirement?: PhysicalLimeMineralRequirement;
  limeMineralProfile?: PhysicalLimeMineralProfile;
  /** Input-only fuel acceptance contract; missing or wet lots are never kiln fuel. */
  biogenicFuelRequirement?: PhysicalBiogenicFuelRequirement;
  /** Output-only measured fuel quality copied to each resulting ItemEntity. */
  biogenicFuelProfile?: PhysicalBiogenicFuelProfile;
}

export function matchesPhysicalRecipeInput(
  item: Pick<ItemEntity, 'hempFiberProfile' | 'hempPulpProfile' | 'hempHurdProfile' | 'hempLimeBinderProfile' | 'hempLimeProductProfile' | 'limeMineralProfile' | 'biogenicFuelProfile'>,
  requirement: Partial<Pick<PhysicalRecipeRequirement, 'hempFiberRequirement' | 'hempPulpRequirement' | 'hempHurdRequirement' | 'hempLimeBinderRequirement' | 'hempLimeProductRequirement' | 'limeMineralRequirement' | 'biogenicFuelRequirement'>>,
): boolean {
  if (!matchesPhysicalHempFiberRequirement(item, requirement.hempFiberRequirement)) return false;
  if (requirement.hempPulpRequirement) {
    const profile = item.hempPulpProfile;
    if (!profile || !isValidPhysicalHempPulpProfile(profile)) return false;
    const contract = requirement.hempPulpRequirement;
    if (contract.minimumDryMatterGrams !== undefined && profile.dryPlantMatterGrams < contract.minimumDryMatterGrams) return false;
    if (contract.maximumContaminationPpm !== undefined && profile.contaminationPpm > contract.maximumContaminationPpm) return false;
    if (contract.minimumMoisturePercent !== undefined && profile.moisturePercent < contract.minimumMoisturePercent) return false;
    if (contract.maximumMoisturePercent !== undefined && profile.moisturePercent > contract.maximumMoisturePercent) return false;
  }
  return matchesPhysicalHempHurdRequirement(item, requirement.hempHurdRequirement)
    && matchesPhysicalHempLimeBinderRequirement(item, requirement.hempLimeBinderRequirement)
    && matchesPhysicalHempLimeProductRequirement(item, requirement.hempLimeProductRequirement)
    && matchesPhysicalLimeMineralRequirement(item, requirement.limeMineralRequirement)
    && matchesPhysicalBiogenicFuelRequirement(item, requirement.biogenicFuelRequirement);
}

export interface PhysicalRecipeDefinition {
  id: string;
  stationTags: readonly string[];
  inputs: readonly PhysicalRecipeRequirement[];
  outputs: readonly PhysicalRecipeRequirement[];
  requiredToolTags?: readonly string[];
  /** Durability points consumed from each selected tool per batch (0..100). */
  toolWearPerBatch?: number;
  durationTicks: number;
  massBalance?: {
    mode: 'conserved' | 'documented-loss' | 'documented-gain';
    declaredMassKg?: number;
    reason?: string;
    /** Reconciles an output mass and process-emissions ledger from the real reserved feed/fuel allocations at commit. */
    dynamicFromRecipeInputs?: 'lime-kiln-thermal' | 'lime-slaking' | 'lime-grinding';
    /** Explicit process-gas ledger (separate from the solid ItemEntity mass balance). */
    processEmissions?: { calcinationCo2Grams: number; fuelDerivedLossGrams: number; note: string };
  };
  /** New lots inherit quality from their consumed parent items unless explicitly disabled. */
  outputQualityMode?: 'weighted-average' | 'minimum-input' | 'maximum-input' | 'none';
  /** Explicit process output moisture (for example, cleaned seed at storage moisture). */
  outputMoisturePercent?: number;
}

export interface PhysicalWorkOrder {
  id: string;
  status: 'running' | 'paused' | 'completed' | 'cancelled';
  actorId: string;
  workstationId: string;
  recipeId: string;
  batchCount: number;
  startedTick: number;
  dueTick: number;
  /** Original duration remains invariant; paused ticks extend the dueTick on resume. */
  pausedTicks?: number;
  pausedAtTick?: number;
  remainingTicks?: number;
  pauseReason?: string;
  inputReservationIds: readonly string[];
  toolReservationIds: readonly string[];
  outputContainerId: string;
  reservedOutputMassKg: number;
  reservedOutputVolumeLitres: number;
  reservedOutputSlots: number;
  version: number;
}

export interface PhysicalHouseholdFoodNeed {
  residentId: string;
  householdId: string;
  hunger: number;
  health: number;
  mealsConsumed: number;
  missedMeals: number;
  lastMealTick: number;
  lastMealItemId?: string;
  /** Persisted physical journey; renderer only interpolates the authoritative resident actor. */
  mealJourney?: PhysicalResidentMealJourney;
  version: number;
}

export interface PhysicalResidentMealJourney {
  status: 'to-pantry' | 'to-table' | 'eating' | 'returning-home';
  itemId: string;
  trayContainerId: string;
  seatId: string;
  /** Obstacle-audited world-space path, calculated outside the renderer. */
  path: readonly WorldVector3[];
  pathIndex: number;
  /** Prevalidated pantry→seat and seat→original-position corridors. */
  tablePath: readonly WorldVector3[];
  returnPath: readonly WorldVector3[];
  startedTick: number;
  eatUntilTick?: number;
}

export interface PhysicalHouseholdShoppingTrip {
  status: 'to-market' | 'returning-home';
  residentId: string;
  listingId: string;
  trayContainerId: string;
  quantity: number;
  path: readonly WorldVector3[];
  pathIndex: number;
  returnPath: readonly WorldVector3[];
  startedTick: number;
  itemId?: string;
  totalPriceMinorUnits?: number;
}

export interface PhysicalFoodHousehold {
  id: string;
  villageId: string;
  homeName: string;
  residentIds: readonly string[];
  pantryContainerId: string;
  position: WorldVector3;
  /** Shared account is held by a persisted non-spatial household wallet actor. */
  walletAccountId?: string;
  walletFundingInitialized?: boolean;
  walletOpeningBalanceMinorUnits?: number;
  shoppingMode?: 'paid-market' | 'cooperative-ration';
  allowCooperativeRations?: boolean;
  lastShoppingAttemptTick?: number;
  shoppingTrip?: PhysicalHouseholdShoppingTrip;
  version: number;
}

export interface PhysicalHouseholdFoodState {
  households: Readonly<Record<string, PhysicalFoodHousehold>>;
  residents: Readonly<Record<string, PhysicalHouseholdFoodNeed>>;
  lastServiceTick: number;
}


export type PhysicalHouseholdGoodsCategory = 'tools' | 'clothing' | 'materials' | 'hemp-derived';
export type PhysicalHouseholdGoodsSeason = 'spring' | 'summer' | 'autumn' | 'winter';

export interface PhysicalHouseholdGoodsTrip {
  status: 'to-market' | 'returning-home';
  residentId: string;
  listingId: string;
  category: PhysicalHouseholdGoodsCategory;
  bagContainerId: string;
  storageContainerId: string;
  quantity: number;
  path: readonly WorldVector3[];
  pathIndex: number;
  returnPath: readonly WorldVector3[];
  startedTick: number;
  itemId?: string;
  totalPriceMinorUnits?: number;
}

export interface PhysicalHouseholdGoodsHome {
  householdId: string;
  storageContainerId: string;
  lastShoppingAttemptTick?: number;
  shoppingTrip?: PhysicalHouseholdGoodsTrip;
  version: number;
}

export interface PhysicalHouseholdGoodsState {
  households: Readonly<Record<string, PhysicalHouseholdGoodsHome>>;
}

export type PhysicalOrganicCompostStage = 'active' | 'curing' | 'mature' | 'quarantined';
export type PhysicalCompostContaminationGrade = 'clean' | 'trace' | 'contaminated' | 'rejected';

/** A batch is keyed by the exact compost ItemEntity ID; it never creates inventory. */
export interface PhysicalOrganicCompostBatch {
  itemId: string;
  stationId: string;
  recipeId: string;
  stage: PhysicalOrganicCompostStage;
  moisturePercent: number;
  temperatureC: number;
  maturityPercent: number;
  contaminationGrade: PhysicalCompostContaminationGrade;
  contaminationReasons: readonly string[];
  turnCount: number;
  aerationDebt: number;
  startedTick: number;
  lastUpdatedTick: number;
  lastTurnTick?: number;
  /** Per-unit dry and water mass (grams), allowing water additions to conserve mass. */
  dryMassGramsPerUnit?: number;
  waterMassGramsPerUnit?: number;
  /** Marks a compost bag that existed in a pre-management SAVE_VERSION=14 save. */
  legacy?: boolean;
  /** Persisted maintenance lock; it references one autonomous compost-worker order. */
  maintenanceJobId?: string;
  version: number;
}

export type PhysicalCompostWorkerPhase = 'to-equipment' | 'to-well' | 'to-compost' | 'return-equipment' | 'blocked' | 'completed';
export type PhysicalCompostWorkerNoticeReason = 'quarantined' | 'too-wet' | 'missing-tool' | 'worn-tool'
  | 'missing-water-vessel' | 'dry-well' | 'no-worker' | 'route-blocked' | 'worker-bag-unavailable';

/** A persisted resident-operated compost maintenance order. Paths and held items are authoritative. */
export interface PhysicalCompostWorkerJob {
  id: string;
  residentId: string;
  actorId: string;
  workerContainerId: string;
  itemId: string;
  toolItemId: string;
  waterVesselItemId?: string;
  waterItemId?: string;
  action: 'turn' | 'hydrate';
  phase: PhysicalCompostWorkerPhase;
  /** Obstacle-audited world-space A* path for the current phase. */
  path: readonly WorldVector3[];
  pathIndex: number;
  speedMetresPerTick: number;
  createdTick: number;
  updatedTick: number;
  version: number;
  blockedReason?: string;
}

/** Inspection result for a batch that cannot currently receive a maintenance worker. */
export interface PhysicalCompostWorkerNotice {
  itemId: string;
  reason: PhysicalCompostWorkerNoticeReason;
  message: string;
  updatedTick: number;
  version: number;
}

export interface PhysicalCompostWaterSource {
  id: string;
  position: WorldVector3;
  interactionPosition: WorldVector3;
  availableMillilitres: number;
  capacityMillilitres: number;
  /** Natural seep replenishment, in millilitres per logical world tick. */
  rechargeMillilitresPerTick: number;
  lastRechargeTick: number;
  version: number;
}

export interface PhysicalOrganicCompostState {
  batches: Readonly<Record<string, PhysicalOrganicCompostBatch>>;
  /** Natural source node, not a product inventory; pumped water becomes a real ItemEntity. */
  waterSource?: PhysicalCompostWaterSource;
  /** Active and historical autonomous jobs, keyed by deterministic job ID. */
  workerJobs?: Readonly<Record<string, PhysicalCompostWorkerJob>>;
  /** Last deterministic inspection result per physical compost batch. */
  workerNotices?: Readonly<Record<string, PhysicalCompostWorkerNotice>>;
}

export type PhysicalLimeQuarryWorkerPhase = 'to-tools' | 'to-face' | 'mining' | 'return-tools' | 'blocked' | 'completed';

export interface PhysicalLimeQuarryWorkerJob {
  id: string;
  residentId: string;
  actorId: string;
  workerContainerId: string;
  toolItemId: string;
  phase: PhysicalLimeQuarryWorkerPhase;
  path: readonly WorldVector3[];
  pathIndex: number;
  miningTicksRemaining: number;
  createdTick: number;
  updatedTick: number;
  version: number;
  blockedReason?: string;
}

export interface PhysicalLimestoneQuarryState {
  id: string;
  initialReserveGrams: number;
  remainingReserveGrams: number;
  extractedMassGrams: number;
  carbonatePercent: number;
  silicaAluminaPercent: number;
  magnesiumPercent: number;
  contaminationPpm: number;
  facePosition: WorldVector3;
  interactionPosition: WorldVector3;
  toolContainerId: string;
  outputContainerId: string;
  extractionBatchGrams: number;
  toolWearPerBatch: number;
  miningTicksPerBatch: number;
  version: number;
}

export type PhysicalLimeWaterWorkerPhase = 'to-tools' | 'to-well' | 'to-reservoir' | 'return-tools' | 'blocked' | 'completed';

/** Persisted worker carrying the same physical vessel and water ItemEntity between the spring and lime-yard cistern. */
export interface PhysicalLimeWaterWorkerJob {
  id: string;
  residentId: string;
  actorId: string;
  workerContainerId: string;
  vesselItemId: string;
  waterItemId?: string;
  phase: PhysicalLimeWaterWorkerPhase;
  path: readonly WorldVector3[];
  pathIndex: number;
  createdTick: number;
  updatedTick: number;
  version: number;
  blockedReason?: string;
}

export type PhysicalLimeFuelQuarantineReason =
  | 'missing-profile' | 'invalid-profile' | 'wrong-fuel-type' | 'excess-moisture'
  | 'excess-contamination' | 'insufficient-dry-matter' | 'low-heating-value';
export type PhysicalLimeFuelQuarantineAction = 'dry' | 'reject' | 'compost';
export type PhysicalLimeFuelQuarantineStatus = 'reserved' | 'in-transit' | 'quarantined' | 'blocked' | 'cancelled'
  | 'treating' | 'drying' | 'ready-for-review' | 'to-kiln' | 'released' | 'composting' | 'composted' | 'rejected';

/** Persisted audit record for a real off-spec biomass lot moved to the isolated lime-yard quarantine. */
export interface PhysicalLimeFuelQuarantineRecord {
  id: string;
  haulingJobId: string;
  /** Current physical ItemEntity ID; may become a deterministic split child at pickup. */
  itemId: string;
  /** Original source-stack identity submitted to the dispatcher. */
  sourceItemId: string;
  sourceContainerId: string;
  quarantineContainerId: string;
  reason: PhysicalLimeFuelQuarantineReason;
  recommendedAction: PhysicalLimeFuelQuarantineAction;
  status: PhysicalLimeFuelQuarantineStatus;
  ownerId?: string;
  detectedTick: number;
  updatedTick: number;
  version: number;
  blockedReason?: string;
}

export type PhysicalLimeFuelTreatmentPhase = 'to-dryer' | 'drying' | 'awaiting-disposition' | 'to-kiln'
  | 'to-compost' | 'to-reject' | 'composting' | 'composted' | 'released' | 'rejected' | 'blocked';

/** Persistent corrective-treatment workflow; always references the same real fuel ItemEntity. */
export interface PhysicalLimeFuelTreatmentJob {
  id: string;
  quarantineRecordId: string;
  itemId: string;
  phase: PhysicalLimeFuelTreatmentPhase;
  action: PhysicalLimeFuelQuarantineAction;
  haulingJobId?: string;
  destinationContainerId?: string;
  startedTick?: number;
  lastProcessedTick: number;
  initialMoisturePercent?: number;
  finalMoisturePercent?: number;
  evaporatedWaterGrams: number;
  remeasuredTick?: number;
  remeasuredReason?: PhysicalLimeFuelQuarantineReason;
  remeasuredAction?: PhysicalLimeFuelQuarantineAction;
  remeasuredAcceptedForKiln?: boolean;
  updatedTick: number;
  version: number;
  blockedReason?: string;
}

export type PhysicalIndustrialEquipmentStatus = 'ready' | 'degraded' | 'failed' | 'maintenance';
export type PhysicalIndustrialFailureReason = 'wear-threshold' | 'overload' | 'manual-diagnostic' | 'preventive-maintenance';
export interface PhysicalIndustrialEquipmentIncident {
  id: string;
  workstationId: string;
  reason: PhysicalIndustrialFailureReason;
  occurredTick: number;
  status: 'active' | 'resolved';
  workOrderId?: string;
  resolvedTick?: number;
  maintenanceJobId?: string;
  version: number;
}
export type PhysicalIndustrialMaintenancePhase = 'to-supplies' | 'acquiring-kit' | 'to-machine' | 'repairing' | 'returning-tools' | 'blocked' | 'completed';
export interface PhysicalIndustrialMaintenanceJob {
  id: string;
  incidentId: string;
  workstationId: string;
  residentId: string;
  actorId: string;
  workerContainerId: string;
  sparePartItemId: string;
  toolItemId: string;
  sparePartReservationId: string;
  toolReservationId: string;
  /** Multi-part repairs retain scalar aliases above for preview.41 save compatibility. */
  sparePartItemIds?: readonly string[];
  sparePartReservationIds?: readonly string[];
  safetyEquipmentItemId?: string;
  safetyReservationId?: string;
  procedureId?: string;
  requiredSkill?: string;
  requiredSkillLevel?: number;
  safetyTicksRemaining?: number;
  safetyDelayTicks?: number;
  repairDurationTicks?: number;
  toolWear?: number;
  phase: PhysicalIndustrialMaintenancePhase;
  path: readonly WorldVector3[];
  pathIndex: number;
  speedMetresPerTick: number;
  repairTicksRemaining: number;
  kitAcquired?: boolean;
  createdTick: number;
  updatedTick: number;
  version: number;
  blockedReason?: string;
}

export interface PhysicalLimeCompletedCycleTelemetry {
  workOrderId: string;
  recipeId: string;
  startedTick: number;
  completedTick: number;
  activeDurationTicks: number;
}

/** Persistent, simulation-owned industrial measurements. HUD values are projections of this record. */
export interface PhysicalLimeMachineInstrumentation {
  totalOperatingTicks: number;
  currentWorkOrderId?: string;
  currentCycleElapsedTicks: number;
  lastCompletedCycle?: PhysicalLimeCompletedCycleTelemetry;
  kiln?: {
    lastQuicklimeItemId: string;
    profileTemperatureC: number;
    residenceTicks: number;
    activeCycleDurationTicks: number;
    conversionPercent: number;
  };
  slaker?: {
    completedBatches: number;
    cumulativeWaterMl: number;
    cumulativeActiveDurationTicks: number;
    lastBatchWaterMl: number;
    lastBatchDurationTicks: number;
    lastBatchFlowMlPerTick: number;
    averageFlowMlPerTick: number;
  };
  grinder?: {
    bearingConditionPercent: number;
    beltTensionPercent: number;
    /** Deterministic wear-model estimate, not a claim of a physical accelerometer. */
    vibrationRmsMmPerSecond: number;
    /** Deterministic wear-model estimate, not a claim of a laser alignment sensor. */
    alignmentOffsetMm: number;
  };
}

export interface PhysicalLimeInstrumentationState {
  trackingStartedTick: number;
  /** Idempotence marker: one telemetry update per logical world tick. */
  lastProcessedTick: number;
  machines: Readonly<Record<string, PhysicalLimeMachineInstrumentation>>;
}

export type PhysicalLimeKilnThermalPhase = 'heating' | 'calcining' | 'soaking' | 'paused' | 'cooling' | 'ready';
export interface PhysicalLimeKilnThermalSample {
  worldTick: number;
  elapsedBatchTicks: number;
  temperatureC: number;
  phase: PhysicalLimeKilnThermalPhase;
}
export interface PhysicalLimeKilnThermalCycle {
  workOrderId: string;
  recipeId: string;
  workstationId: string;
  startedTick: number;
  lastProcessedTick: number;
  batchCount: number;
  activeElapsedTicks: number;
  currentBatchIndex: number;
  currentBatchElapsedTicks: number;
  currentTemperatureC: number;
  targetTemperatureC: number;
  peakTemperatureC: number;
  grossFuelEnergyMj: number;
  usefulFuelEnergyMj: number;
  requiredProcessEnergyMj: number;
  energyRatio: number;
  feedMassGrams: number;
  fuelWetMassGrams: number;
  fuelDryMatterGrams: number;
  fuelItemIds: readonly string[];
  feedItemIds: readonly string[];
  residenceAbove900Ticks: number;
  residenceAbove1000Ticks: number;
  totalResidenceAbove900Ticks: number;
  totalResidenceAbove1000Ticks: number;
  completedBatches: number;
  samples: readonly PhysicalLimeKilnThermalSample[];
  phase: PhysicalLimeKilnThermalPhase;
}
export interface PhysicalLimeKilnCoolingLot {
  itemId: string;
  startedTick: number;
  lastProcessedTick: number;
  currentTemperatureC: number;
  peakTemperatureC: number;
  safeTransferTemperatureC: number;
}
export interface PhysicalLimeKilnThermalCompletedCycle {
  workOrderId: string;
  recipeId: string;
  startedTick: number;
  completedTick: number;
  batchCount: number;
  peakTemperatureC: number;
  residenceAbove900TicksPerBatch: number;
  residenceAbove1000TicksPerBatch: number;
  grossFuelEnergyMj: number;
  usefulFuelEnergyMj: number;
  requiredProcessEnergyMj: number;
  fuelWetMassGrams: number;
  fuelDryMatterGrams: number;
  co2ReleasedGrams: number;
  productMassGrams: number;
  fuelItemIds: readonly string[];
  feedItemIds: readonly string[];
  outputItemIds: readonly string[];
  profile: PhysicalLimeMineralProfile;
  samples: readonly PhysicalLimeKilnThermalSample[];
  phase: 'cooling' | 'ready';
  readyTick?: number;
}
export interface PhysicalLimeKilnThermalState {
  /** Currently reserved kiln job; no fuel is consumed until its RecipeCompleted transaction commits. */
  activeCycle?: PhysicalLimeKilnThermalCycle;
  lastCompletedCycle?: PhysicalLimeKilnThermalCompletedCycle;
  /** Real quicklime lots remain unavailable to slaking until their simulated cooling reaches the safe threshold. */
  coolingLots?: readonly PhysicalLimeKilnCoolingLot[];
  lastProcessedTick?: number;
}

export interface PhysicalLimeIndustryState {
  quarry: PhysicalLimestoneQuarryState;
  workerJobs: Readonly<Record<string, PhysicalLimeQuarryWorkerJob>>;
  waterWorkerJobs?: Readonly<Record<string, PhysicalLimeWaterWorkerJob>>;
  equipmentIncidents?: Readonly<Record<string, PhysicalIndustrialEquipmentIncident>>;
  maintenanceJobs?: Readonly<Record<string, PhysicalIndustrialMaintenanceJob>>;
  /** Prevents equipment wear from being applied twice when an automation tick is replayed. */
  lastEquipmentWearTick?: number;
  /** Additive deterministic process telemetry; omitted by pre-instrumentation v14 saves. */
  instrumentation?: PhysicalLimeInstrumentationState;
  /** Additive deterministic kiln thermal cycles/cooling; older SAVE_VERSION=14 snapshots omit it. */
  kilnThermal?: PhysicalLimeKilnThermalState;
  /** One-time finite authored maintenance inventory migration; never replenished on reload. */
  maintenancePartsSeeded?: boolean;
  /** Persistent one-record-per-haul audit trail for off-spec hemp fuel lots. */
  fuelQuarantineRecords?: Readonly<Record<string, PhysicalLimeFuelQuarantineRecord>>;
  /** Persistent drying/re-measurement/disposition workflow keyed by quarantine record ID. */
  fuelTreatmentJobs?: Readonly<Record<string, PhysicalLimeFuelTreatmentJob>>;
  /** Prevents migration from respawning the one starter pick if it is consumed or lost. */
  starterToolSeeded: boolean;
  /** Additive one-time migration marker for the shared physical water vessel. */
  waterVesselSeeded?: boolean;
}

export interface PhysicalWorldState {
  /** Additive persisted sub-schema; save-file version remains independently managed. */
  schemaVersion?: number;
  worldVersion: number;
  worldTick: number;
  definitions: Readonly<Record<string, ItemDefinition>>;
  actors: Readonly<Record<string, PhysicalActor>>;
  items: Readonly<Record<string, ItemEntity>>;
  containers: Readonly<Record<string, ContainerEntity>>;
  receipts: Readonly<Record<string, CommandReceipt>>;
  events: readonly PhysicalWorldEvent[];
  reservations?: Readonly<Record<string, ItemReservation>>;
  installSockets?: Readonly<Record<string, PhysicalInstallSocket>>;
  /** Physical construction modules; progress is derived from their occupied placement sockets. */
  constructionSites?: Readonly<Record<string, PhysicalConstructionSite>>;
  /** Persisted resident jobs which carry real cured blocks to construction sites. */
  constructionWorkerJobs?: Readonly<Record<string, PhysicalConstructionWorkerJob>>;
  workstations?: Readonly<Record<string, PhysicalWorkstation>>;
  recipes?: Readonly<Record<string, PhysicalRecipeDefinition>>;
  workOrders?: Readonly<Record<string, PhysicalWorkOrder>>;
  haulingJobs?: Readonly<Record<string, PhysicalHaulingJob>>;
  /** Persisted physical crop entities; omitted by pre-agriculture v14 saves. */
  agriculture?: PhysicalAgricultureState;
  /** Additive physical market + purse ledger; old v14 saves omit it. */
  commerce?: PhysicalHempCommerceState;
  /** Additive physically-backed household meal service; older saves omit it. */
  householdFood?: PhysicalHouseholdFoodState;
  /** Additive, physical non-food household storage and autonomous market journeys. */
  householdGoods?: PhysicalHouseholdGoodsState;
  /** Additive compost maturation metadata keyed to real ItemEntity identities. */
  organicCompost?: PhysicalOrganicCompostState;
  /** Additive physical limestone quarry and lime production state. */
  limeIndustry?: PhysicalLimeIndustryState;
}

export interface TransferItemCommand {
  type: 'transfer-item';
  commandId: string;
  actorId: string;
  itemId: string;
  quantity: number;
  destinationContainerId: string;
  expectedWorldVersion: number;
  reservationId?: string;
  /** Set only by the authoritative courier simulation for a persisted hauling job. */
  haulingJobId?: string;
  /** Authoritative resident-builder pickup; promotes the persisted job and keeps its block reservation. */
  constructionWorkerJobId?: string;
  /** A* path from the worker's staging pickup position to the wall access point. */
  constructionPathToSite?: readonly WorldVector3[];
}

export interface ItemReservation {
  id: string;
  itemId: string;
  quantity: number;
  actorId: string;
  purpose: string;
  createdTick: number;
  jobId?: string;
}

/** Advances deterministic simulation time. A tick is a gameplay unit, never a render frame. */
export function advancePhysicalWorldTick(state: PhysicalWorldState, ticks = 1): PhysicalWorldState {
  if (!Number.isSafeInteger(ticks) || ticks < 1 || !Number.isSafeInteger(state.worldTick + ticks)
      || !Number.isSafeInteger(state.worldVersion + 1)) return state;
  return { ...state, worldTick: state.worldTick + ticks, worldVersion: state.worldVersion + 1 };
}

export function getReservedItemQuantity(state: PhysicalWorldState, itemId: string): number {
  return Object.values(state.reservations ?? {}).reduce((total, reservation) =>
    reservation.itemId === itemId ? total + reservation.quantity : total, 0);
}

/** Capacity promised to active physical hauls, excluding an optional receiving job. */
export function getReservedHaulCapacity(
  state: PhysicalWorldState, destinationContainerId: string, excludeJobId?: string,
): { massKg: number; volumeLitres: number; slots: number } {
  return Object.values(state.haulingJobs ?? {}).reduce((total, job) => {
    if (job.id === excludeJobId || job.destinationContainerId !== destinationContainerId) return total;
    const active = job.phase === 'to-source' || job.phase === 'to-destination'
      || (job.phase === 'blocked' && !!job.resumePhase);
    if (!active) return total;
    return {
      massKg: total.massKg + (job.reservedDestinationMassKg ?? 0),
      volumeLitres: total.volumeLitres + (job.reservedDestinationVolumeLitres ?? 0),
      slots: total.slots + (job.reservedDestinationSlots ?? 0),
    };
  }, { massKg: 0, volumeLitres: 0, slots: 0 });
}

export type PhysicalWorldErrorCode =
  | 'INVALID_COMMAND'
  | 'STALE_WORLD_VERSION'
  | 'ACTOR_NOT_FOUND'
  | 'ITEM_NOT_FOUND'
  | 'DEFINITION_NOT_FOUND'
  | 'CONTAINER_NOT_FOUND'
  | 'ITEM_NOT_TRANSFERABLE'
  | 'INVALID_QUANTITY'
  | 'OUT_OF_RANGE'
  | 'NO_LINE_OF_SIGHT'
  | 'NO_ACCESS'
  | 'TAG_NOT_ACCEPTED'
  | 'CAPACITY_MASS_EXCEEDED'
  | 'CAPACITY_VOLUME_EXCEEDED'
  | 'CAPACITY_SLOTS_EXCEEDED'
  | 'ITEM_ID_CONFLICT'
  | 'COMMAND_ID_REUSED'
  | 'WORLD_INVARIANT_FAILED'
  | 'ITEM_RESERVED'
  | 'RESERVATION_NOT_FOUND'
  | 'RESERVATION_MISMATCH'
  | 'SOCKET_NOT_FOUND'
  | 'SOCKET_OCCUPIED'
  | 'RECIPE_NOT_FOUND'
  | 'WORKSTATION_NOT_FOUND'
  | 'WORKSTATION_UNAVAILABLE'
  | 'MAINTENANCE_REQUIRED'
  | 'MISSING_INPUTS'
  | 'MISSING_TOOL'
  | 'OUTPUT_CAPACITY_EXCEEDED'
  | 'MASS_BALANCE_FAILED'
  | 'MATERIAL_STILL_HOT'
  | 'KILN_THERMAL_MODEL_FAILED'
  | 'WORK_ORDER_NOT_READY'
  | 'RESERVATION_ID_CONFLICT'
  | 'WORK_ORDER_NOT_FOUND'
  | 'WORK_ORDER_ID_CONFLICT'
  | 'WORK_ORDER_CLOSED'
  | 'HAUL_JOB_ID_CONFLICT'
  | 'MARKET_NOT_FOUND'
  | 'MARKET_LISTING_NOT_FOUND'
  | 'INSUFFICIENT_FUNDS'
  | 'MARKET_OUT_OF_STOCK'
  | 'MARKET_TREASURY_INSUFFICIENT'
  | 'WALLET_LIMIT_REACHED'
  | 'CONSTRUCTION_SITE_NOT_FOUND'
  | 'CONSTRUCTION_SITE_COMPLETE'
  | 'CONSTRUCTION_SLOT_NOT_FOUND'
  | 'CONSTRUCTION_ITEM_NOT_ACCEPTED'
  | 'CONSTRUCTION_STAGING_REQUIRED'
  | 'CONSTRUCTION_WORKER_JOB_INVALID'
  | 'CONSTRUCTION_ACCESS_BLOCKED';

export interface PhysicalWorldFailure {
  commandId: string;
  success: false;
  code: PhysicalWorldErrorCode;
  message: string;
}

export type TransferItemResult =
  | { ok: true; state: PhysicalWorldState; receipt: CommandReceipt }
  | { ok: false; state: PhysicalWorldState; error: PhysicalWorldFailure };

export interface TransferValidationContext {
  /** Authoritative spatial/physics checks; these callbacks must never come from the client. */
  hasLineOfSight: (actor: PhysicalActor, item: ItemEntity) => boolean;
  hasLineOfSightToContainer: (actor: PhysicalActor, container: ContainerEntity) => boolean;
  /** Optional explicit delegation/theft policy for items whose legal owner differs from the actor. */
  canTransferOwnedItem?: (actor: PhysicalActor, item: ItemEntity, source?: ContainerEntity, destination?: ContainerEntity) => boolean;
}

const EPSILON = 1e-8;

function finiteNonNegative(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

function validId(value: string): boolean {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 160;
}

function validAccess(access: ContainerAccess): boolean {
  if (!access || !['open', 'owner', 'allowlist'].includes(access.policy)) return false;
  if (access.policy === 'owner') return validId(access.ownerId)
    && (access.actorIds === undefined || (Array.isArray(access.actorIds)
      && access.actorIds.every(actorId => validId(actorId))));
  if (access.policy === 'allowlist') return Array.isArray(access.actorIds) && access.actorIds.length > 0
    && access.actorIds.every(actorId => validId(actorId));
  return true;
}

function stableHash(value: string): string {
  let hash = 0xcbf29ce484222325n;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= BigInt(value.charCodeAt(index));
    hash = BigInt.asUintN(64, hash * 0x100000001b3n);
  }
  return hash.toString(16).padStart(16, '0');
}

function validVector3(value: WorldVector3): boolean {
  return value !== null && typeof value === 'object'
    && Number.isFinite(value.x) && Number.isFinite(value.y) && Number.isFinite(value.z);
}

function distance(a: WorldVector3, b: WorldVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function canAccess(actorId: string, access: ContainerAccess): boolean {
  switch (access.policy) {
    case 'open': return true;
    case 'owner': return actorId === access.ownerId || !!access.actorIds?.includes(actorId);
    case 'allowlist': return access.actorIds.includes(actorId);
    default: return false;
  }
}

export interface ContainerLoad {
  massKg: number;
  volumeLitres: number;
  slots: number;
}

export function getContainerLoad(state: PhysicalWorldState, containerId: string): ContainerLoad | null {
  const container = state.containers[containerId];
  if (!container) return null;

  let massKg = 0;
  let volumeLitres = 0;
  let slots = 0;
  for (const itemId of container.itemIds) {
    const item = state.items[itemId];
    const definition = item ? state.definitions[item.definitionId] : undefined;
    if (!item || !definition || item.location.kind !== 'container' || item.location.containerId !== containerId) {
      return null;
    }
    massKg += (item.massKgPerUnit ?? definition.unitMassKg) * item.quantity;
    volumeLitres += definition.unitVolumeLitres * item.quantity;
    slots += 1;
  }
  return { massKg, volumeLitres, slots };
}

/** Capacity already promised to running work orders; transfers may not steal it. */
export function getReservedOutputCapacity(
  state: PhysicalWorldState,
  containerId: string,
  exceptJobId?: string,
): ContainerLoad {
  return Object.values(state.workOrders ?? {}).reduce((total, job) => {
    if (!['running', 'paused'].includes(job.status) || job.outputContainerId !== containerId || job.id === exceptJobId) return total;
    return {
      massKg: total.massKg + job.reservedOutputMassKg,
      volumeLitres: total.volumeLitres + job.reservedOutputVolumeLitres,
      slots: total.slots + job.reservedOutputSlots,
    };
  }, { massKg: 0, volumeLitres: 0, slots: 0 });
}

export function validatePhysicalWorldInvariants(state: PhysicalWorldState): string[] {
  const errors: string[] = [];
  const seenItemIds = new Set<string>();
  if (!Number.isSafeInteger(state.worldVersion) || state.worldVersion < 0) errors.push('invalid world version');
  if (!Number.isSafeInteger(state.worldTick) || state.worldTick < 0) errors.push('invalid world tick');

  for (const [definitionId, definition] of Object.entries(state.definitions)) {
    if (definition.id !== definitionId || !validId(definitionId)) errors.push(`invalid definition id: ${definitionId}`);
    if (!Number.isSafeInteger(definition.maxStack) || definition.maxStack < 1) errors.push(`invalid maxStack: ${definitionId}`);
    if (!finiteNonNegative(definition.unitMassKg)) errors.push(`invalid mass: ${definitionId}`);
    if (!finiteNonNegative(definition.unitVolumeLitres)) errors.push(`invalid volume: ${definitionId}`);
    if (definition.shelfLifeTicks !== undefined && (!Number.isSafeInteger(definition.shelfLifeTicks) || definition.shelfLifeTicks < 1)) errors.push(`invalid shelf life: ${definitionId}`);
    if (definition.nutrition !== undefined && (!Number.isFinite(definition.nutrition) || definition.nutrition < 0 || definition.nutrition > 100)) errors.push(`invalid nutrition: ${definitionId}`);
    if (!Array.isArray(definition.tags) || definition.tags.some(tag => typeof tag !== 'string' || !tag.trim())) errors.push(`invalid tags: ${definitionId}`);
  }

  for (const [containerId, container] of Object.entries(state.containers)) {
    if (container.id !== containerId || !validId(containerId)) errors.push(`invalid container id: ${containerId}`);
    if (!finiteNonNegative(container.capacityMassKg)) errors.push(`invalid mass capacity: ${containerId}`);
    if (!finiteNonNegative(container.capacityVolumeLitres)) errors.push(`invalid volume capacity: ${containerId}`);
    if (!Number.isSafeInteger(container.maxSlots) || container.maxSlots < 0) errors.push(`invalid slot capacity: ${containerId}`);
    if (container.position && !validVector3(container.position)) errors.push(`invalid container position: ${containerId}`);
    if (!validAccess(container.access)) errors.push(`invalid container access: ${containerId}`);
    if (new Set(container.itemIds).size !== container.itemIds.length) errors.push(`duplicate item index in container: ${containerId}`);

    for (const itemId of container.itemIds) {
      if (seenItemIds.has(itemId)) errors.push(`item has multiple container parents: ${itemId}`);
      seenItemIds.add(itemId);
      const item = state.items[itemId];
      if (!item) errors.push(`container references missing item: ${containerId}/${itemId}`);
      else if (item.location.kind !== 'container' || item.location.containerId !== containerId) {
        errors.push(`container/item location mismatch: ${containerId}/${itemId}`);
      }
    }

    const load = getContainerLoad(state, containerId);
    if (!load) errors.push(`unresolvable container load: ${containerId}`);
    else {
      const reserved = getReservedOutputCapacity(state, containerId);
      if (load.massKg + reserved.massKg > container.capacityMassKg + EPSILON) errors.push(`mass capacity including work reservations exceeded: ${containerId}`);
      if (load.volumeLitres + reserved.volumeLitres > container.capacityVolumeLitres + EPSILON) errors.push(`volume capacity including work reservations exceeded: ${containerId}`);
      if (load.slots + reserved.slots > container.maxSlots) errors.push(`slot capacity including work reservations exceeded: ${containerId}`);
    }
  }

  for (const [actorId, actor] of Object.entries(state.actors)) {
    if (actor.id !== actorId || !validId(actorId)) errors.push(`invalid actor id: ${actorId}`);
    if (!validVector3(actor.position)) errors.push(`invalid actor position: ${actorId}`);
    if (!Number.isFinite(actor.interactionRangeMetres) || actor.interactionRangeMetres < 0) errors.push(`invalid actor range: ${actorId}`);
    if (actor.heading !== undefined && !Number.isFinite(actor.heading)) errors.push(`invalid actor heading: ${actorId}`);
    if (actor.skills !== undefined && Object.entries(actor.skills).some(([skill, level]) => !validId(skill)
        || !Number.isFinite(level) || level < 0 || level > 5)) errors.push(`invalid actor skills: ${actorId}`);
  }

  for (const [itemId, item] of Object.entries(state.items)) {
    if (item.id !== itemId || !validId(itemId)) errors.push(`invalid item id: ${itemId}`);
    const definition = state.definitions[item.definitionId];
    if (!definition) errors.push(`missing item definition: ${itemId}/${item.definitionId}`);
    else if (!Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > definition.maxStack) {
      errors.push(`invalid item quantity: ${itemId}`);
    }
    if (!Number.isFinite(item.condition) || item.condition < 0 || item.condition > 100) errors.push(`invalid item condition: ${itemId}`);
    if (item.quality !== undefined && (!Number.isFinite(item.quality) || item.quality < 0 || item.quality > 100)) errors.push(`invalid item quality: ${itemId}`);
    if (item.moisturePercent !== undefined && (!Number.isFinite(item.moisturePercent) || item.moisturePercent < 0 || item.moisturePercent > 100)) errors.push(`invalid item moisture: ${itemId}`);
    if (item.hempFiberProfile !== undefined && !isValidPhysicalHempFiberProfile(item.hempFiberProfile)) errors.push(`invalid hemp fibre profile: ${itemId}`);
    if (item.hempYarnProfile !== undefined && !isValidPhysicalHempYarnProfile(item.hempYarnProfile)) errors.push(`invalid hemp yarn profile: ${itemId}`);
    if (item.hempCordageProfile !== undefined && !isValidPhysicalHempCordageProfile(item.hempCordageProfile)) errors.push(`invalid hemp cordage profile: ${itemId}`);
    if (item.hempPulpProfile !== undefined) {
      if (!isValidPhysicalHempPulpProfile(item.hempPulpProfile)) errors.push(`invalid hemp pulp profile: ${itemId}`);
      else if (definition) {
        const expectedUnitMassKg = (item.hempPulpProfile.dryPlantMatterGrams + item.hempPulpProfile.addedWaterMillilitres) / 1000;
        if (Math.abs((item.massKgPerUnit ?? definition.unitMassKg) - expectedUnitMassKg) > 1e-6) errors.push(`hemp pulp mass does not match dry matter plus added water: ${itemId}`);
      }
    }
    if (item.hempPaperProfile !== undefined) {
      if (!isValidPhysicalHempPaperProfile(item.hempPaperProfile)) errors.push(`invalid hemp paper profile: ${itemId}`);
      else if (definition) {
        const expectedUnitMassKg = item.hempPaperProfile.dryPlantMatterGrams / (1 - item.hempPaperProfile.moisturePercent / 100) / 1000;
        if (Math.abs((item.massKgPerUnit ?? definition.unitMassKg) - expectedUnitMassKg) > 1e-6) errors.push(`hemp paper mass does not match dry matter and retained moisture: ${itemId}`);
      }
    }
    if (item.hempHurdProfile !== undefined) {
      if (!isValidPhysicalHempHurdProfile(item.hempHurdProfile)) errors.push(`invalid hemp hurd profile: ${itemId}`);
      else if (definition) {
        const expectedUnitMassKg = item.hempHurdProfile.dryMatterGrams / (1 - item.hempHurdProfile.moisturePercent / 100) / 1000;
        if (Math.abs((item.massKgPerUnit ?? definition.unitMassKg) - expectedUnitMassKg) > 1e-6) errors.push(`hemp hurd mass does not match dry matter and moisture: ${itemId}`);
      }
    }
    if (item.hempLimeBinderProfile !== undefined) {
      if (!isValidPhysicalHempLimeBinderProfile(item.hempLimeBinderProfile)) errors.push(`invalid hemp-lime binder profile: ${itemId}`);
      else if (definition) {
        const expectedUnitMassKg = item.hempLimeBinderProfile.dryBinderGrams / (1 - item.hempLimeBinderProfile.moisturePercent / 100) / 1000;
        if (Math.abs((item.massKgPerUnit ?? definition.unitMassKg) - expectedUnitMassKg) > 1e-6) errors.push(`hemp-lime binder mass does not match dry binder and moisture: ${itemId} (item=${item.massKgPerUnit ?? definition.unitMassKg}, profile=${expectedUnitMassKg})`);
      }
    }
    if (item.hempLimeProductProfile !== undefined) {
      if (!isValidPhysicalHempLimeProductProfile(item.hempLimeProductProfile)) errors.push(`invalid hemp-lime product profile: ${itemId}`);
      else if (definition && Math.abs((item.massKgPerUnit ?? definition.unitMassKg) - physicalHempLimeProfileMassKg(item.hempLimeProductProfile)) > 1e-6) {
        errors.push(`hemp-lime product mass does not match its dry solids and retained water: ${itemId}`);
      }
    }
    if (item.limeMineralProfile !== undefined && !isValidPhysicalLimeMineralProfile(item.limeMineralProfile)) errors.push(`invalid lime mineral profile: ${itemId}`);
    if (item.biogenicFuelProfile !== undefined) {
      if (!isValidPhysicalBiogenicFuelProfile(item.biogenicFuelProfile)) errors.push(`invalid biogenic fuel profile: ${itemId}`);
      else if (definition) {
        const expectedUnitMassKg = item.biogenicFuelProfile.dryMatterGrams / (1 - item.biogenicFuelProfile.moisturePercent / 100) / 1000;
        if (Math.abs((item.massKgPerUnit ?? definition.unitMassKg) - expectedUnitMassKg) > 1e-6) errors.push(`biogenic fuel mass does not match dry matter and moisture: ${itemId}`);
      }
    }
    if (!Array.isArray(item.provenance) || item.provenance.some(entry => typeof entry !== 'string' || !entry.trim())) errors.push(`invalid item provenance: ${itemId}`);
    if (item.ownerId !== undefined && !validId(item.ownerId)) errors.push(`invalid item owner: ${itemId}`);
    if (item.lotId !== undefined && !validId(item.lotId)) errors.push(`invalid item lot: ${itemId}`);
    if (item.massKgPerUnit !== undefined && !finiteNonNegative(item.massKgPerUnit)) errors.push(`invalid item mass override: ${itemId}`);
    if (item.foodFreshness && (!Number.isSafeInteger(item.foodFreshness.producedTick) || item.foodFreshness.producedTick < 0
        || !Number.isSafeInteger(item.foodFreshness.expiresAtTick) || item.foodFreshness.expiresAtTick < item.foodFreshness.producedTick
        || item.foodFreshness.producedTick > state.worldTick
        || (item.foodFreshness.spoiledAtTick !== undefined && (!Number.isSafeInteger(item.foodFreshness.spoiledAtTick)
          || item.foodFreshness.spoiledAtTick < item.foodFreshness.expiresAtTick || item.foodFreshness.spoiledAtTick > state.worldTick)))) {
      errors.push(`invalid food freshness metadata: ${itemId}`);
    }
    if (item.parentStackId !== undefined && (!validId(item.parentStackId) || !state.items[item.parentStackId])) errors.push(`invalid parent stack: ${itemId}`);
    switch (item.location.kind) {
      case 'world':
        if (!validId(item.location.zoneId) || !validVector3(item.location.position)) errors.push(`invalid world placement: ${itemId}`);
        break;
      case 'container':
        if (!validId(item.location.containerId)) errors.push(`invalid container location: ${itemId}`);
        break;
      case 'installed':
        if (!validId(item.location.targetEntityId) || !validId(item.location.slotId)) errors.push(`invalid installed location: ${itemId}`);
        break;
      case 'consumed':
      case 'destroyed':
        if (!validId(item.location.reason)) errors.push(`invalid terminal reason: ${itemId}`);
        break;
      default:
        errors.push(`invalid item location kind: ${itemId}`);
    }
    if (!Number.isSafeInteger(item.version) || item.version < 0) errors.push(`invalid item version: ${itemId}`);
    if (item.location.kind === 'container') {
      if (!state.containers[item.location.containerId]) errors.push(`missing parent container: ${itemId}`);
      if (!seenItemIds.has(itemId)) errors.push(`contained item missing from parent index: ${itemId}`);
    } else if (seenItemIds.has(itemId)) {
      errors.push(`non-container item listed in a container: ${itemId}`);
    }
  }

  const reservedByItem = new Map<string, number>();
  for (const [reservationId, reservation] of Object.entries(state.reservations ?? {})) {
    if (reservation.id !== reservationId || !validId(reservationId)) errors.push(`invalid reservation id: ${reservationId}`);
    if (!state.items[reservation.itemId]) errors.push(`reservation references missing item: ${reservationId}`);
    if (!state.actors[reservation.actorId]) errors.push(`reservation references missing actor: ${reservationId}`);
    if (!Number.isSafeInteger(reservation.quantity) || reservation.quantity < 1) errors.push(`invalid reservation quantity: ${reservationId}`);
    if (!validId(reservation.purpose)) errors.push(`invalid reservation purpose: ${reservationId}`);
    if (!Number.isSafeInteger(reservation.createdTick) || reservation.createdTick < 0) errors.push(`invalid reservation tick: ${reservationId}`);
    if (reservation.jobId !== undefined && !validId(reservation.jobId)) errors.push(`invalid reservation job: ${reservationId}`);
    const reservedItem = state.items[reservation.itemId];
    const haulingJob = reservation.jobId ? state.haulingJobs?.[reservation.jobId] : undefined;
    const isHaulSourceReservation = !!haulingJob
      && haulingJob.reservationId === reservationId
      && haulingJob.itemId === reservation.itemId
      && haulingJob.workerActorId === reservation.actorId
      && (haulingJob.phase === 'to-source' || (haulingJob.phase === 'blocked' && haulingJob.resumePhase === 'to-source'))
      && (haulingJob.sourceContainerId
        ? reservedItem?.location.kind === 'container' && reservedItem.location.containerId === haulingJob.sourceContainerId
        : reservedItem?.location.kind === 'world');
    if (reservedItem?.location.kind !== 'container' && !isHaulSourceReservation) errors.push(`reservation item is not physically available to its job: ${reservationId}`);
    reservedByItem.set(reservation.itemId, (reservedByItem.get(reservation.itemId) ?? 0) + reservation.quantity);
  }
  for (const [itemId, quantity] of reservedByItem) {
    if (quantity > (state.items[itemId]?.quantity ?? 0)) errors.push(`reservations exceed item quantity: ${itemId}`);
  }

  for (const [socketId, socket] of Object.entries(state.installSockets ?? {})) {
    if (socket.id !== socketId || !validId(socketId)) errors.push(`invalid install socket id: ${socketId}`);
    if (!validId(socket.targetEntityId) || !validId(socket.slotId) || !validVector3(socket.position)) errors.push(`invalid install socket target: ${socketId}`);
    if (!validAccess(socket.access)) errors.push(`invalid install socket access: ${socketId}`);
    if (socket.installedItemId) {
      const item = state.items[socket.installedItemId];
      if (!item) errors.push(`socket references missing installed item: ${socketId}`);
      else if (item.location.kind !== 'installed' || item.location.targetEntityId !== socket.targetEntityId || item.location.slotId !== socket.slotId) {
        errors.push(`socket/item install mismatch: ${socketId}`);
      }
    }
    if (!Number.isSafeInteger(socket.version) || socket.version < 0) errors.push(`invalid socket version: ${socketId}`);
  }

  const constructionSocketOwners = new Map<string, string>();
  for (const [siteId, site] of Object.entries(state.constructionSites ?? {})) {
    if (site.id !== siteId || !validId(siteId) || !validId(site.moduleId) || !validId(site.zoneId)) errors.push(`invalid construction site identity: ${siteId}`);
    if (!validVector3(site.position) || !validVector3(site.accessPosition) || !validAccess(site.access)) errors.push(`invalid construction site spatial/access data: ${siteId}`);
    if (!state.containers[site.stagingContainerId]) errors.push(`construction site staging container missing: ${siteId}`);
    if (!state.definitions[site.requiredDefinitionId]) errors.push(`construction site material definition missing: ${siteId}`);
    if (!Number.isSafeInteger(site.requiredBlockCount) || site.requiredBlockCount < 1
        || !Array.isArray(site.placementSocketIds) || site.placementSocketIds.length !== site.requiredBlockCount
        || new Set(site.placementSocketIds).size !== site.placementSocketIds.length) errors.push(`invalid construction site plan capacity: ${siteId}`);
    if (!Number.isSafeInteger(site.installedBlockCount) || site.installedBlockCount < 0 || site.installedBlockCount > site.requiredBlockCount) errors.push(`invalid construction site progress: ${siteId}`);
    if (!['planned', 'in-progress', 'complete'].includes(site.status)) errors.push(`invalid construction site status: ${siteId}`);
    if (!Number.isSafeInteger(site.version) || site.version < 0) errors.push(`invalid construction site version: ${siteId}`);
    let installedCount = 0;
    for (const socketId of site.placementSocketIds ?? []) {
      const previousOwner = constructionSocketOwners.get(socketId);
      if (previousOwner && previousOwner !== siteId) errors.push(`construction socket is assigned to multiple sites: ${socketId}`);
      constructionSocketOwners.set(socketId, siteId);
      const socket = state.installSockets?.[socketId];
      if (!socket || socket.targetEntityId !== siteId) {
        errors.push(`construction site placement socket missing or misrouted: ${siteId}/${socketId}`);
        continue;
      }
      if (socket.installedItemId) {
        installedCount += 1;
        const item = state.items[socket.installedItemId];
        if (!item || item.definitionId !== site.requiredDefinitionId || item.quantity !== 1
            || item.hempLimeProductProfile?.stage !== 'cured' || !state.definitions[item.definitionId]?.tags.includes('hemp-lime-construction-ready')) {
          errors.push(`construction site contains an invalid building block: ${siteId}/${socketId}`);
        }
      }
    }
    if (installedCount !== site.installedBlockCount) errors.push(`construction site progress does not match installed sockets: ${siteId}`);
    const expectedStatus = installedCount === 0 ? 'planned' : installedCount === site.requiredBlockCount ? 'complete' : 'in-progress';
    if (site.status !== expectedStatus) errors.push(`construction site status does not match physical progress: ${siteId}`);
  }

  const builderResidents = new Set<string>();
  const builderItems = new Set<string>();
  const builderSockets = new Set<string>();
  for (const [jobId, job] of Object.entries(state.constructionWorkerJobs ?? {})) {
    const site = state.constructionSites?.[job.siteId];
    const actor = state.actors[job.actorId];
    const bag = state.containers[job.workerContainerId];
    const item = state.items[job.itemId];
    const socket = state.installSockets?.[job.placementSlotId];
    const reservation = state.reservations?.[job.reservationId];
    if (!job || job.id !== jobId || !validId(jobId) || !validId(job.siteId) || !validId(job.residentId)
        || job.actorId !== `resident:${job.residentId}` || !actor || !bag || bag.kind !== 'basket'
        || bag.access.policy !== 'owner' || bag.access.ownerId !== actor.id || !item || !site || !socket
        || !site.placementSocketIds.includes(socket.id) || socket.targetEntityId !== site.id
        || !['to-staging', 'to-site', 'completed', 'cancelled'].includes(job.phase)
        || !Array.isArray(job.path) || job.path.some(point => !validVector3(point))
        || !Number.isSafeInteger(job.pathIndex) || job.pathIndex < 0 || job.pathIndex > job.path.length
        || !Number.isFinite(job.speedMetresPerTick) || job.speedMetresPerTick <= 0 || job.speedMetresPerTick > 12
        || !Number.isSafeInteger(job.createdTick) || job.createdTick < 0 || job.createdTick > state.worldTick
        || !Number.isSafeInteger(job.updatedTick) || job.updatedTick < job.createdTick || job.updatedTick > state.worldTick
        || !Number.isSafeInteger(job.version) || job.version < 0
        || (job.blockedReason !== undefined && (typeof job.blockedReason !== 'string' || !job.blockedReason.trim()))) {
      errors.push(`invalid physical construction worker job: ${jobId}`);
      continue;
    }
    const terminal = job.phase === 'completed' || job.phase === 'cancelled';
    if (!terminal) {
      if (builderResidents.has(job.residentId)) errors.push(`resident is assigned to multiple construction jobs: ${job.residentId}`);
      if (builderItems.has(job.itemId)) errors.push(`construction item is reserved by multiple builder jobs: ${job.itemId}`);
      if (builderSockets.has(job.placementSlotId)) errors.push(`construction socket is reserved by multiple builder jobs: ${job.placementSlotId}`);
      builderResidents.add(job.residentId); builderItems.add(job.itemId); builderSockets.add(job.placementSlotId);
      if (!reservation || reservation.itemId !== item.id || reservation.quantity !== 1
          || reservation.actorId !== actor.id || reservation.jobId !== job.id
          || reservation.purpose !== `construction-block:${job.siteId}:${job.placementSlotId}`) {
        errors.push(`construction builder reservation mismatch: ${jobId}`);
      }
      if (socket.installedItemId) errors.push(`active construction job has an occupied socket: ${jobId}`);
      if (job.phase === 'to-staging' && (item.location.kind !== 'container' || item.location.containerId !== site.stagingContainerId)) {
        errors.push(`builder has not picked up its reserved staging block: ${jobId}`);
      }
      if (job.phase === 'to-site' && (item.location.kind !== 'container' || item.location.containerId !== job.workerContainerId
          || !bag.itemIds.includes(item.id))) errors.push(`builder is not carrying its assigned block: ${jobId}`);
      if (item.definitionId !== site.requiredDefinitionId || item.quantity !== 1
          || item.hempLimeProductProfile?.stage !== 'cured') errors.push(`builder job item is not a cured construction block: ${jobId}`);
    } else {
      if (reservation) errors.push(`terminal construction job retains item reservation: ${jobId}`);
      if (job.phase === 'completed' && (item.location.kind !== 'installed' || item.location.targetEntityId !== site.id
          || item.location.slotId !== socket.slotId || socket.installedItemId !== item.id)) {
        errors.push(`completed construction job item is not installed in its reserved socket: ${jobId}`);
      }
    }
  }

  const eventIds = new Set<string>();
  let previousSequence = 0;
  for (const event of state.events) {
    if (event.schemaVersion !== 1 || !validId(event.eventId) || !validId(event.commandId)) errors.push(`invalid event envelope: ${event.eventId}`);
    if (eventIds.has(event.eventId)) errors.push(`duplicate event id: ${event.eventId}`);
    eventIds.add(event.eventId);
    if (!Number.isSafeInteger(event.sequence) || event.sequence <= previousSequence) errors.push(`invalid event sequence: ${event.eventId}`);
    previousSequence = event.sequence;
    if (!Number.isSafeInteger(event.worldTick) || event.worldTick < 0 || event.worldTick > state.worldTick) errors.push(`invalid event tick: ${event.eventId}`);
    if (event.amountMinorUnits !== undefined && (!Number.isSafeInteger(event.amountMinorUnits) || event.amountMinorUnits < 0)) errors.push(`invalid event money amount: ${event.eventId}`);
    if (!state.actors[event.actorId]) errors.push(`event actor missing: ${event.eventId}`);
    if (event.itemId && !state.items[event.itemId]) errors.push(`event item missing: ${event.eventId}`);
    if (event.haulingJobId && !state.haulingJobs?.[event.haulingJobId]) errors.push(`event hauling job missing: ${event.eventId}`);
    for (const entityId of event.entityIds ?? []) {
      if (!state.items[entityId] && !state.containers[entityId] && !state.actors[entityId]
          && state.organicCompost?.waterSource?.id !== entityId && !state.workstations?.[entityId] && !state.installSockets?.[entityId] && !state.workOrders?.[entityId]
          && !state.haulingJobs?.[entityId] && !state.agriculture?.plots[entityId] && !state.agriculture?.crops[entityId]
          && !state.commerce?.markets[entityId] && !state.commerce?.listings[entityId]
          && !state.householdFood?.households[entityId] && !state.constructionSites?.[entityId]
          && !state.constructionWorkerJobs?.[entityId] && state.limeIndustry?.quarry.id !== entityId
          && !state.limeIndustry?.workerJobs?.[entityId] && !state.limeIndustry?.waterWorkerJobs?.[entityId]
          && !state.limeIndustry?.equipmentIncidents?.[entityId] && !state.limeIndustry?.maintenanceJobs?.[entityId]) {
        errors.push(`event entity missing: ${event.eventId}/${entityId}`);
      }
    }
  }
  for (const [commandId, receipt] of Object.entries(state.receipts)) {
    if (receipt.commandId !== commandId || !validId(commandId)) errors.push(`invalid receipt id: ${commandId}`);
    if (!receipt.success || typeof receipt.commandFingerprint !== 'string' || receipt.commandFingerprint.length === 0 || !Number.isSafeInteger(receipt.resultingWorldVersion)
        || receipt.resultingWorldVersion < 1 || receipt.resultingWorldVersion > state.worldVersion) errors.push(`invalid receipt envelope: ${commandId}`);
    for (const eventId of receipt.eventIds) if (!eventIds.has(eventId)) errors.push(`receipt event missing: ${commandId}/${eventId}`);
  }

  for (const [itemId, item] of Object.entries(state.items)) {
    const location = item.location;
    if (location.kind !== 'installed') continue;
    const socket = Object.values(state.installSockets ?? {}).find(candidate =>
      candidate.targetEntityId === location.targetEntityId && candidate.slotId === location.slotId);
    if (!socket || socket.installedItemId !== itemId) errors.push(`installed item has no matching socket: ${itemId}`);
  }

  for (const [workstationId, workstation] of Object.entries(state.workstations ?? {})) {
    if (workstation.id !== workstationId || !validId(workstationId)) errors.push(`invalid workstation id: ${workstationId}`);
    if (!Array.isArray(workstation.tags) || workstation.tags.some(tag => !validId(tag))) errors.push(`invalid workstation tags: ${workstationId}`);
    if (!validVector3(workstation.position)) errors.push(`invalid workstation position: ${workstationId}`);
    if (!state.containers[workstation.inputContainerId] || !state.containers[workstation.outputContainerId]) errors.push(`workstation buffer missing: ${workstationId}`);
    if (workstation.inputContainerId === workstation.outputContainerId) errors.push(`workstation input/output buffer collision: ${workstationId}`);
    if (workstation.toolContainerId && !state.containers[workstation.toolContainerId]) errors.push(`workstation tool container missing: ${workstationId}`);
    if (!validAccess(workstation.access)) errors.push(`invalid workstation access: ${workstationId}`);
    if (typeof workstation.active !== 'boolean' || !Number.isFinite(workstation.condition) || workstation.condition < 0 || workstation.condition > 100) errors.push(`invalid workstation condition: ${workstationId}`);
    if (workstation.operationalStatus !== undefined && !['ready', 'degraded', 'failed', 'maintenance'].includes(workstation.operationalStatus)) errors.push(`invalid workstation operational status: ${workstationId}`);
    if (workstation.lastIncidentId !== undefined && (!validId(workstation.lastIncidentId) || !state.limeIndustry?.equipmentIncidents?.[workstation.lastIncidentId])) errors.push(`invalid workstation last incident: ${workstationId}`);
    if (workstation.lastMaintenanceTick !== undefined && (!Number.isSafeInteger(workstation.lastMaintenanceTick) || workstation.lastMaintenanceTick < 0 || workstation.lastMaintenanceTick > state.worldTick)) errors.push(`invalid workstation maintenance tick: ${workstationId}`);
    if (!Number.isSafeInteger(workstation.version) || workstation.version < 0) errors.push(`invalid workstation version: ${workstationId}`);
    if (workstation.lastSupplyRequestedTick !== undefined && (!Number.isSafeInteger(workstation.lastSupplyRequestedTick) || workstation.lastSupplyRequestedTick < 0)) errors.push(`invalid workstation last supply tick: ${workstationId}`);
    if (workstation.autoSupply) {
      const policy = workstation.autoSupply;
      if (typeof policy.enabled !== 'boolean' || typeof policy.autoStart !== 'boolean'
          || !state.recipes?.[policy.recipeId] || !state.actors[policy.dispatcherActorId]
          || (policy.recipeIds !== undefined && (!Array.isArray(policy.recipeIds) || policy.recipeIds.length < 1
            || new Set(policy.recipeIds).size !== policy.recipeIds.length || !policy.recipeIds.includes(policy.recipeId)
            || policy.recipeIds.some(recipeId => !state.recipes?.[recipeId])))
          || !Number.isSafeInteger(policy.targetBatches) || policy.targetBatches < 1 || policy.targetBatches > 999
          || !Number.isFinite(policy.priority) || (policy.inputDefinitionIds ?? []).some(id => !state.definitions[id])
          || Object.entries(policy.sourceReserveByDefinitionId ?? {}).some(([id, quantity]) => !state.definitions[id] || !Number.isSafeInteger(quantity) || quantity < 0)
          || (policy.sourceContainerKinds ?? []).some(kind => !['backpack', 'chest', 'shelf', 'basket', 'cart', 'workbench-input', 'workbench-output', 'market', 'cargo', 'generic'].includes(kind))
          || Object.entries(policy.sourceContainerIdsByDefinitionId ?? {}).some(([definitionId, ids]) => !state.definitions[definitionId]
            || !Array.isArray(ids) || ids.length < 1 || new Set(ids).size !== ids.length || ids.some(id => typeof id !== 'string' || !state.containers[id]))) {
        errors.push(`invalid workstation auto-supply policy: ${workstationId}`);
      }
    }
  }

  for (const [recipeId, recipe] of Object.entries(state.recipes ?? {})) {
    if (recipe.id !== recipeId || !validId(recipeId)) errors.push(`invalid recipe id: ${recipeId}`);
    if (!Array.isArray(recipe.stationTags) || recipe.stationTags.some(tag => !validId(tag))) errors.push(`invalid recipe station tags: ${recipeId}`);
    if (!Number.isSafeInteger(recipe.durationTicks) || recipe.durationTicks < 1) errors.push(`invalid recipe duration: ${recipeId}`);
    if (!Array.isArray(recipe.inputs) || !Array.isArray(recipe.outputs) || recipe.outputs.length === 0) errors.push(`invalid recipe IO: ${recipeId}`);
    for (const requirement of [...(recipe.inputs ?? []), ...(recipe.outputs ?? [])]) {
      if (!state.definitions[requirement.definitionId] || !Number.isSafeInteger(requirement.quantity) || requirement.quantity < 1) errors.push(`invalid recipe requirement: ${recipeId}/${requirement.definitionId}`);
    }
    for (const requirement of recipe.inputs ?? []) {
      if (requirement.hempFiberRequirement !== undefined && !isValidPhysicalHempFiberRequirement(requirement.hempFiberRequirement)) errors.push(`invalid hemp fibre input contract: ${recipeId}/${requirement.definitionId}`);
      if (requirement.hempPulpRequirement !== undefined && !isValidPhysicalHempPulpRequirement(requirement.hempPulpRequirement)) errors.push(`invalid hemp pulp input contract: ${recipeId}/${requirement.definitionId}`);
      if (requirement.hempHurdRequirement !== undefined && !isValidPhysicalHempHurdRequirement(requirement.hempHurdRequirement)) errors.push(`invalid hemp hurd input contract: ${recipeId}/${requirement.definitionId}`);
      if (requirement.hempLimeBinderRequirement !== undefined && !isValidPhysicalHempLimeBinderRequirement(requirement.hempLimeBinderRequirement)) errors.push(`invalid hemp-lime binder input contract: ${recipeId}/${requirement.definitionId}`);
      if (requirement.hempLimeProductRequirement !== undefined && !isValidPhysicalHempLimeProductRequirement(requirement.hempLimeProductRequirement)) errors.push(`invalid hemp-lime product input contract: ${recipeId}/${requirement.definitionId}`);
      if (requirement.limeMineralRequirement !== undefined && !isValidPhysicalLimeMineralRequirement(requirement.limeMineralRequirement)) errors.push(`invalid lime mineral input contract: ${recipeId}/${requirement.definitionId}`);
      if (requirement.biogenicFuelRequirement !== undefined && !isValidPhysicalBiogenicFuelRequirement(requirement.biogenicFuelRequirement)) errors.push(`invalid biomass fuel input contract: ${recipeId}/${requirement.definitionId}`);
      if (requirement.hempFiberProfile !== undefined || requirement.hempYarnProfile !== undefined || requirement.hempCordageProfile !== undefined
          || requirement.hempPulpProfile !== undefined || requirement.hempPaperProfile !== undefined || requirement.hempHurdProfile !== undefined
          || requirement.hempLimeBinderProfile !== undefined || requirement.hempLimeProductProfile !== undefined
          || requirement.limeMineralProfile !== undefined || requirement.biogenicFuelProfile !== undefined) errors.push(`output-only item profile declared on recipe input: ${recipeId}/${requirement.definitionId}`);
    }
    for (const requirement of recipe.outputs ?? []) {
      if (requirement.hempFiberRequirement !== undefined || requirement.hempPulpRequirement !== undefined || requirement.hempHurdRequirement !== undefined
          || requirement.hempLimeBinderRequirement !== undefined || requirement.hempLimeProductRequirement !== undefined
          || requirement.limeMineralRequirement !== undefined || requirement.biogenicFuelRequirement !== undefined) errors.push(`input-only material contract declared on recipe output: ${recipeId}/${requirement.definitionId}`);
      if (requirement.hempFiberProfile !== undefined && !isValidPhysicalHempFiberProfile(requirement.hempFiberProfile)) errors.push(`invalid hemp fibre output profile: ${recipeId}/${requirement.definitionId}`);
      if (requirement.hempYarnProfile !== undefined && !isValidPhysicalHempYarnProfile(requirement.hempYarnProfile)) errors.push(`invalid hemp yarn output profile: ${recipeId}/${requirement.definitionId}`);
      if (requirement.hempCordageProfile !== undefined && !isValidPhysicalHempCordageProfile(requirement.hempCordageProfile)) errors.push(`invalid hemp cordage output profile: ${recipeId}/${requirement.definitionId}`);
      if (requirement.hempPulpProfile !== undefined && !isValidPhysicalHempPulpProfile(requirement.hempPulpProfile)) errors.push(`invalid hemp pulp output profile: ${recipeId}/${requirement.definitionId}`);
      if (requirement.hempPaperProfile !== undefined && !isValidPhysicalHempPaperProfile(requirement.hempPaperProfile)) errors.push(`invalid hemp paper output profile: ${recipeId}/${requirement.definitionId}`);
      if (requirement.hempHurdProfile !== undefined && !isValidPhysicalHempHurdProfile(requirement.hempHurdProfile)) errors.push(`invalid hemp hurd output profile: ${recipeId}/${requirement.definitionId}`);
      if (requirement.hempLimeBinderProfile !== undefined && !isValidPhysicalHempLimeBinderProfile(requirement.hempLimeBinderProfile)) errors.push(`invalid hemp-lime binder output profile: ${recipeId}/${requirement.definitionId}`);
      if (requirement.hempLimeProductProfile !== undefined && !isValidPhysicalHempLimeProductProfile(requirement.hempLimeProductProfile)) errors.push(`invalid hemp-lime product output profile: ${recipeId}/${requirement.definitionId}`);
      if (requirement.limeMineralProfile !== undefined && !isValidPhysicalLimeMineralProfile(requirement.limeMineralProfile)) errors.push(`invalid lime mineral output profile: ${recipeId}/${requirement.definitionId}`);
      if (requirement.biogenicFuelProfile !== undefined && !isValidPhysicalBiogenicFuelProfile(requirement.biogenicFuelProfile)) errors.push(`invalid biomass fuel output profile: ${recipeId}/${requirement.definitionId}`);
      if (requirement.limeMineralRequirement !== undefined && !isValidPhysicalLimeMineralRequirement(requirement.limeMineralRequirement)) errors.push(`invalid lime mineral input requirement: ${recipeId}/${requirement.definitionId}`);
    }
    if (recipe.toolWearPerBatch !== undefined && !finiteNonNegative(recipe.toolWearPerBatch)) errors.push(`invalid recipe tool wear: ${recipeId}`);
    if (recipe.massBalance && !['conserved', 'documented-loss', 'documented-gain'].includes(recipe.massBalance.mode)) errors.push(`invalid recipe mass balance mode: ${recipeId}`);
    const dynamicKilnBalance = recipe.massBalance?.dynamicFromRecipeInputs === 'lime-kiln-thermal';
    const dynamicSlakingBalance = recipe.massBalance?.dynamicFromRecipeInputs === 'lime-slaking';
    const dynamicGrindingBalance = recipe.massBalance?.dynamicFromRecipeInputs === 'lime-grinding';
    if (recipe.massBalance?.dynamicFromRecipeInputs !== undefined && !dynamicKilnBalance && !dynamicSlakingBalance && !dynamicGrindingBalance) errors.push(`unsupported dynamic recipe mass balance: ${recipeId}`);
    if (recipe.massBalance && recipe.massBalance.mode !== 'conserved' && !dynamicKilnBalance
        && !finiteNonNegative(recipe.massBalance.declaredMassKg ?? Number.NaN)) errors.push(`invalid recipe mass balance amount: ${recipeId}`);
    if (dynamicKilnBalance && (recipe.massBalance?.mode !== 'documented-loss'
        || !recipe.massBalance.processEmissions
        || !recipe.inputs.some(input => input.limeMineralRequirement?.stage === 'kiln-feed')
        || !recipe.inputs.some(input => input.biogenicFuelRequirement?.fuelType === 'hemp-decortication-dust')
        || !recipe.outputs.some(output => output.limeMineralProfile?.stage === 'quicklime'))) {
      errors.push(`dynamic kiln mass balance is missing its mineral feed, biomass fuel, quicklime output or emissions ledger: ${recipeId}`);
    }
    if (dynamicSlakingBalance && (recipe.massBalance?.mode !== 'conserved'
        || recipe.outputs.length !== 1 || recipe.outputs[0]?.limeMineralProfile?.stage !== 'slaked'
        || !recipe.inputs.some(input => input.limeMineralRequirement?.stage === 'quicklime'))) {
      errors.push(`dynamic slaking balance must inherit a quicklime input into one slaked-lime output: ${recipeId}`);
    }
    if (dynamicGrindingBalance && (recipe.massBalance?.mode !== 'conserved'
        || !recipe.inputs.some(input => input.limeMineralRequirement?.stage === 'slaked')
        || !recipe.outputs.some(output => output.hempLimeBinderProfile)
        || recipe.outputs.length < 2)) {
      errors.push(`dynamic grinding balance must preserve the mass of slaked-lime binder and coproduct outputs: ${recipeId}`);
    }
    if (recipe.massBalance && recipe.massBalance.mode !== 'conserved' && !(recipe.massBalance.reason ?? '').trim()) errors.push(`documented recipe mass delta needs a reason: ${recipeId}`);
    if (recipe.massBalance?.processEmissions) {
      const emissions = recipe.massBalance.processEmissions;
      if (!finiteNonNegative(emissions.calcinationCo2Grams) || !finiteNonNegative(emissions.fuelDerivedLossGrams)
          || typeof emissions.note !== 'string' || !emissions.note.trim()) errors.push(`invalid recipe process-emissions ledger: ${recipeId}`);
      if (recipe.massBalance.mode === 'documented-loss' && !dynamicKilnBalance
          && Math.abs((emissions.calcinationCo2Grams + emissions.fuelDerivedLossGrams) / 1000 - (recipe.massBalance.declaredMassKg ?? 0)) > 0.001) {
        errors.push(`process emissions do not reconcile to documented recipe loss: ${recipeId}`);
      }
    }
  }

  for (const [reservationId, reservation] of Object.entries(state.reservations ?? {})) {
    if (!reservation.jobId) continue;
    const job = state.workOrders?.[reservation.jobId];
    if (!job) continue; // Other domain jobs, such as a shipment, may use generic reservations.
    const ownsReference = job.inputReservationIds.includes(reservationId) || job.toolReservationIds.includes(reservationId);
    if (['running', 'paused'].includes(job.status) && !ownsReference) errors.push(`work order does not own its extra reservation: ${reservationId}`);
    if (!['running', 'paused'].includes(job.status)) errors.push(`closed work order retains external reservation: ${reservationId}`);
  }


  for (const [jobId, job] of Object.entries(state.haulingJobs ?? {})) {
    if (job.id !== jobId || !validId(jobId)) errors.push(`invalid hauling job id: ${jobId}`);
    const worker = state.actors[job.workerActorId];
    const workerContainer = state.containers[job.workerContainerId];
    const item = state.items[job.itemId];
    const destination = state.containers[job.destinationContainerId];
    if (!worker || !workerContainer || !item || !destination) errors.push(`hauling job reference missing: ${jobId}`);
    if (workerContainer?.access.policy === 'owner' && workerContainer.access.ownerId !== job.workerActorId) errors.push(`hauling basket is not owned by worker: ${jobId}`);
    if (!['to-source', 'to-destination', 'completed', 'blocked', 'cancelled'].includes(job.phase)) errors.push(`invalid hauling phase: ${jobId}`);
    if ((job.reservedDestinationMassKg !== undefined && !finiteNonNegative(job.reservedDestinationMassKg))
        || (job.reservedDestinationVolumeLitres !== undefined && !finiteNonNegative(job.reservedDestinationVolumeLitres))
        || (job.reservedDestinationSlots !== undefined && (!Number.isSafeInteger(job.reservedDestinationSlots) || job.reservedDestinationSlots < 0))) errors.push(`invalid hauling destination reservation: ${jobId}`);
    if (!Number.isSafeInteger(job.quantity) || job.quantity < 1 || !Number.isFinite(job.speedMetresPerTick) || job.speedMetresPerTick <= 0
        || !Number.isSafeInteger(job.pathIndex) || job.pathIndex < 1 || !Number.isSafeInteger(job.createdTick) || job.createdTick < 0
        || job.createdTick > state.worldTick || !Number.isSafeInteger(job.updatedTick) || job.updatedTick < job.createdTick
        || job.updatedTick > state.worldTick || !Number.isSafeInteger(job.version) || job.version < 0) errors.push(`invalid hauling job timing or quantity: ${jobId}`);
    for (const [label, path] of [['source', job.sourcePath], ['destination', job.destinationPath]] as const) {
      if (!Array.isArray(path) || path.length < 2 || path.some(point => !validVector3(point))) errors.push(`invalid hauling ${label} path: ${jobId}`);
    }
    const activePhase = job.phase === 'blocked' ? job.resumePhase : job.phase;
    if (job.phase === 'blocked' && (!job.resumePhase || !['to-source', 'to-destination'].includes(job.resumePhase)
        || typeof job.blockedReason !== 'string' || job.blockedReason.trim().length === 0 || job.blockedReason.length > 512)) {
      errors.push(`invalid blocked hauling job: ${jobId}`);
    }
    if (activePhase === 'to-source') {
      const reservation = state.reservations?.[job.reservationId];
      if (item && (job.sourceContainerId
        ? item.location.kind !== 'container' || item.location.containerId !== job.sourceContainerId
          || !state.containers[job.sourceContainerId]?.itemIds.includes(item.id)
        : item.location.kind !== 'world')) errors.push(`hauling source item is not at its physical source: ${jobId}`);
      if (!reservation || reservation.jobId !== jobId || reservation.itemId !== job.itemId
          || reservation.actorId !== job.workerActorId || reservation.quantity !== job.quantity) errors.push(`hauling source reservation missing: ${jobId}`);
    } else if (activePhase === 'to-destination') {
      if (item && (item.location.kind !== 'container' || item.location.containerId !== job.workerContainerId
          || !workerContainer?.itemIds.includes(item.id))) errors.push(`hauling item is not carried by worker: ${jobId}`);
      if (state.reservations?.[job.reservationId]) errors.push(`picked-up hauling job retains source reservation: ${jobId}`);
    } else if (job.phase === 'completed') {
      // Delivery is a historical fact, not a permanent location lock: later
      // recipes, sales, consumption or another courier may move the same item.
      const deliveryEvent = state.events.some(event => event.haulingJobId === jobId
        && event.type === 'ItemTransferred' && event.itemId === job.itemId
        && event.from?.kind === 'container' && event.from.containerId === job.workerContainerId
        && event.to?.kind === 'container' && event.to.containerId === job.destinationContainerId);
      if (!deliveryEvent) errors.push(`completed hauling job has no matching delivery event: ${jobId}`);
      if (state.reservations?.[job.reservationId]) errors.push(`completed hauling job retains reservation: ${jobId}`);
    } else if (job.phase === 'cancelled' && state.reservations?.[job.reservationId]) {
      errors.push(`cancelled hauling job retains reservation: ${jobId}`);
    }
    if (activePhase === 'to-source' && job.pathIndex >= job.sourcePath.length) errors.push(`hauling source path index out of range: ${jobId}`);
    if (activePhase === 'to-destination' && job.pathIndex >= job.destinationPath.length) errors.push(`hauling destination path index out of range: ${jobId}`);
  }

  for (const [jobId, job] of Object.entries(state.workOrders ?? {})) {
    if (job.id !== jobId || !validId(jobId)) errors.push(`invalid work order id: ${jobId}`);
    if (!['running', 'paused', 'completed', 'cancelled'].includes(job.status)) errors.push(`invalid work order status: ${jobId}`);
    const workstation = state.workstations?.[job.workstationId];
    const recipe = state.recipes?.[job.recipeId];
    if (!state.actors[job.actorId] || !workstation || !recipe) errors.push(`work order reference missing: ${jobId}`);
    if (!Number.isSafeInteger(job.batchCount) || job.batchCount < 1 || !Number.isSafeInteger(job.startedTick) || job.startedTick < 0
        || job.startedTick > state.worldTick || !Number.isSafeInteger(job.dueTick) || job.dueTick < job.startedTick
        || !Number.isSafeInteger(job.version) || job.version < 0) errors.push(`invalid work order timing: ${jobId}`);
    const pausedTicks = job.pausedTicks ?? 0;
    if (!Number.isSafeInteger(pausedTicks) || pausedTicks < 0) errors.push(`invalid work order paused tick total: ${jobId}`);
    if (recipe && Number.isSafeInteger(job.batchCount) && job.batchCount > 0
        && job.dueTick !== job.startedTick + recipe.durationTicks * job.batchCount + pausedTicks) errors.push(`work order duration does not match recipe: ${jobId}`);
    if (job.status === 'paused' && (!Number.isSafeInteger(job.pausedAtTick) || (job.pausedAtTick ?? -1) < job.startedTick
        || (job.pausedAtTick ?? 0) > state.worldTick || !Number.isSafeInteger(job.remainingTicks) || (job.remainingTicks ?? -1) < 0
        || typeof job.pauseReason !== 'string' || job.pauseReason.length === 0 || job.pauseReason.length > 512)) errors.push(`invalid paused work order: ${jobId}`);
    if (job.status !== 'paused' && (job.pausedAtTick !== undefined || job.remainingTicks !== undefined || job.pauseReason !== undefined)) errors.push(`non-paused work order retains pause metadata: ${jobId}`);
    if (!state.containers[job.outputContainerId]) errors.push(`work order output container missing: ${jobId}`);
    if (workstation && job.outputContainerId !== workstation.outputContainerId) errors.push(`work order output container no longer matches station: ${jobId}`);
    if (!finiteNonNegative(job.reservedOutputMassKg) || !finiteNonNegative(job.reservedOutputVolumeLitres)
        || !Number.isSafeInteger(job.reservedOutputSlots) || job.reservedOutputSlots < 0) errors.push(`invalid work order output reservation: ${jobId}`);
    const reservationIds = [...job.inputReservationIds, ...job.toolReservationIds];
    if (new Set(reservationIds).size !== reservationIds.length) errors.push(`duplicate work order reservation reference: ${jobId}`);
    const expectedInputContainer = workstation?.inputContainerId;
    const expectedToolContainer = workstation?.toolContainerId ?? expectedInputContainer;
    for (const reservationId of reservationIds) {
      const reservation = state.reservations?.[reservationId];
      if (['running', 'paused'].includes(job.status) && (!reservation || reservation.jobId !== jobId || reservation.actorId !== job.actorId)) errors.push(`work order reservation missing: ${jobId}/${reservationId}`);
      if (!['running', 'paused'].includes(job.status) && reservation) errors.push(`closed work order still holds reservation: ${jobId}/${reservationId}`);
      if (['running', 'paused'].includes(job.status) && reservation) {
        if (!validId(reservationId)) errors.push(`invalid work order reservation id: ${jobId}/${reservationId}`);
        const item = state.items[reservation.itemId];
        const expectedContainerId = job.inputReservationIds.includes(reservationId) ? expectedInputContainer : expectedToolContainer;
        if (!item || item.location.kind !== 'container' || item.location.containerId !== expectedContainerId) errors.push(`work order reservation item left its assigned buffer: ${jobId}/${reservationId}`);
      }
    }
    if (!['running', 'paused'].includes(job.status) && (job.inputReservationIds.length > 0 || job.toolReservationIds.length > 0
        || job.reservedOutputMassKg !== 0 || job.reservedOutputVolumeLitres !== 0 || job.reservedOutputSlots !== 0)) errors.push(`closed work order retains reservations: ${jobId}`);
    if (['running', 'paused'].includes(job.status) && job.reservedOutputSlots < 1) errors.push(`active work order has no reserved output slot: ${jobId}`);
  }

  if (state.agriculture) {
    if (!validId(state.agriculture.seedSourceItemId) || !state.items[state.agriculture.seedSourceItemId]) {
      errors.push('agriculture seed source item missing');
    }
  }
  for (const [plotId, plot] of Object.entries(state.agriculture?.plots ?? {})) {
    if (plot.id !== plotId || !validId(plotId)) errors.push(`invalid crop plot id: ${plotId}`);
    if (!validId(plot.zoneId) || !validVector3(plot.position) || !validVector3(plot.interactionPosition)) errors.push(`invalid crop plot position: ${plotId}`);
    if (!Number.isFinite(plot.soilQuality) || plot.soilQuality < 0 || plot.soilQuality > 100) errors.push(`invalid crop plot soil quality: ${plotId}`);
    if (!Number.isFinite(plot.moisturePercent) || plot.moisturePercent < 0 || plot.moisturePercent > 100) errors.push(`invalid crop plot moisture: ${plotId}`);
    if (plot.organicMatterPercent !== undefined && (!Number.isFinite(plot.organicMatterPercent) || plot.organicMatterPercent < 0 || plot.organicMatterPercent > 100)) errors.push(`invalid crop plot organic matter: ${plotId}`);
    if (!Number.isSafeInteger(plot.version) || plot.version < 0) errors.push(`invalid crop plot version: ${plotId}`);
    if (plot.cropId) {
      const crop = state.agriculture?.crops[plot.cropId];
      if (!crop || crop.plotId !== plotId || crop.stage === 'harvested' || crop.stage === 'withered') errors.push(`crop plot occupancy mismatch: ${plotId}`);
    }
  }
  for (const [cropId, crop] of Object.entries(state.agriculture?.crops ?? {})) {
    if (crop.id !== cropId || !validId(cropId)) errors.push(`invalid crop id: ${cropId}`);
    if (!state.agriculture?.plots[crop.plotId]) errors.push(`crop references missing plot: ${cropId}`);
    if (!state.items[crop.seedItemId] || state.items[crop.seedItemId].location.kind !== 'consumed') errors.push(`crop seed provenance is not consumed: ${cropId}`);
    if (!state.actors[crop.plantedByActorId]) errors.push(`crop planter actor missing: ${cropId}`);
    if (!validId(crop.cultivarId) || !['seedling', 'vegetative', 'flowering', 'mature', 'withered', 'harvested'].includes(crop.stage)) errors.push(`invalid crop state: ${cropId}`);
    if (!Number.isSafeInteger(crop.plantedTick) || crop.plantedTick < 0 || crop.plantedTick > state.worldTick) errors.push(`invalid crop planting tick: ${cropId}`);
    if (!Number.isSafeInteger(crop.lastGrowthTick) || crop.lastGrowthTick < crop.plantedTick || crop.lastGrowthTick > state.worldTick) errors.push(`invalid crop growth tick: ${cropId}`);
    if (!Number.isSafeInteger(crop.growthTicks) || crop.growthTicks < 0 || !Number.isSafeInteger(crop.stressTicks) || crop.stressTicks < 0) errors.push(`invalid crop growth counters: ${cropId}`);
    if (!Number.isFinite(crop.quality) || crop.quality < 0 || crop.quality > 100) errors.push(`invalid crop quality: ${cropId}`);
    if (!Number.isSafeInteger(crop.yieldQuantity) || crop.yieldQuantity < 1) errors.push(`invalid crop yield: ${cropId}`);
    if (!Number.isSafeInteger(crop.seedYieldQuantity) || crop.seedYieldQuantity < 0) errors.push(`invalid crop seed yield: ${cropId}`);
    if (crop.maturedAtTick !== undefined && (!Number.isSafeInteger(crop.maturedAtTick) || crop.maturedAtTick < crop.plantedTick || crop.maturedAtTick > state.worldTick)) errors.push(`invalid crop maturity tick: ${cropId}`);
    if (crop.harvestedTick !== undefined && (!Number.isSafeInteger(crop.harvestedTick) || crop.harvestedTick < crop.plantedTick || crop.harvestedTick > state.worldTick)) errors.push(`invalid crop harvest tick: ${cropId}`);
    if (crop.stage === 'harvested') {
      const harvestedItem = crop.harvestedItemId ? state.items[crop.harvestedItemId] : undefined;
      if (!harvestedItem || !harvestedItem.provenance.includes(`crop:${cropId}`)) errors.push(`harvested crop output missing provenance: ${cropId}`);
      if (crop.harvestedSeedItemId) {
        const seedItem = state.items[crop.harvestedSeedItemId];
        if (!seedItem || !seedItem.provenance.includes(`crop:${cropId}`)) errors.push(`harvested crop seed output missing provenance: ${cropId}`);
      }
    }
  }

  const householdFood = state.householdFood;
  if (householdFood) {
    if (!Number.isSafeInteger(householdFood.lastServiceTick) || householdFood.lastServiceTick < 0 || householdFood.lastServiceTick > state.worldTick) {
      errors.push('invalid household food service tick');
    }
    for (const [householdId, household] of Object.entries(householdFood.households)) {
      const pantry = state.containers[household.pantryContainerId];
      if (household.id !== householdId || !validId(householdId) || !validId(household.homeName)
          || !validId(household.villageId) || !validVector3(household.position) || !pantry
          || pantry.id !== household.pantryContainerId || pantry.kind !== 'shelf'
          || !Number.isSafeInteger(household.version) || household.version < 0
          || !Array.isArray(household.residentIds) || household.residentIds.length < 1) {
        errors.push(`invalid physical food household: ${householdId}`);
      }
      if (household.walletAccountId !== undefined && !state.actors[household.walletAccountId]) errors.push(`household wallet actor missing: ${householdId}`);
      if (household.walletFundingInitialized !== undefined && typeof household.walletFundingInitialized !== 'boolean') errors.push(`invalid household wallet funding flag: ${householdId}`);
      if (household.walletOpeningBalanceMinorUnits !== undefined && (!Number.isSafeInteger(household.walletOpeningBalanceMinorUnits) || household.walletOpeningBalanceMinorUnits < 0)) errors.push(`invalid household opening wallet: ${householdId}`);
      if (household.shoppingMode !== undefined && !['paid-market', 'cooperative-ration'].includes(household.shoppingMode)) errors.push(`invalid household shopping mode: ${householdId}`);
      if (household.allowCooperativeRations !== undefined && typeof household.allowCooperativeRations !== 'boolean') errors.push(`invalid household ration fallback: ${householdId}`);
      if (household.lastShoppingAttemptTick !== undefined && (!Number.isSafeInteger(household.lastShoppingAttemptTick) || household.lastShoppingAttemptTick < 0 || household.lastShoppingAttemptTick > state.worldTick)) errors.push(`invalid household shopping attempt tick: ${householdId}`);
      if (household.shoppingTrip) {
        const trip = household.shoppingTrip;
        const shopper = household.residentIds.includes(trip.residentId) ? state.actors[`resident:${trip.residentId}`] : undefined;
        const tray = state.containers[trip.trayContainerId];
        const tripItem = trip.itemId ? state.items[trip.itemId] : undefined;
        if (!shopper || !tray || tray.access.policy !== 'owner' || tray.access.ownerId !== shopper.id
            || !validId(trip.listingId) || !Number.isSafeInteger(trip.quantity) || trip.quantity < 1
            || !Number.isSafeInteger(trip.startedTick) || trip.startedTick < 0 || trip.startedTick > state.worldTick
            || !Array.isArray(trip.path) || trip.path.length < 1 || trip.path.some(point => !validVector3(point))
            || !Array.isArray(trip.returnPath) || trip.returnPath.length < 1 || trip.returnPath.some(point => !validVector3(point))
            || !Number.isSafeInteger(trip.pathIndex) || trip.pathIndex < 0 || trip.pathIndex > trip.path.length
            || !['to-market', 'returning-home'].includes(trip.status)
            || (trip.status === 'returning-home' && (!trip.itemId || !tripItem
              || tripItem.location.kind !== 'container' || tripItem.location.containerId !== tray.id))) {
          errors.push(`invalid household shopping trip: ${householdId}`);
        }
        if (trip.totalPriceMinorUnits !== undefined && (!Number.isSafeInteger(trip.totalPriceMinorUnits) || trip.totalPriceMinorUnits < 0)) errors.push(`invalid household shopping price: ${householdId}`);
      }
      for (const residentId of household.residentIds) {
        const need = householdFood.residents[residentId];
        if (!state.actors[`resident:${residentId}`] || !need || need.householdId !== householdId) {
          errors.push(`physical food household resident reference invalid: ${householdId}/${residentId}`);
        }
      }
    }
    for (const [residentId, need] of Object.entries(householdFood.residents)) {
      if (need.residentId !== residentId || !validId(residentId) || !householdFood.households[need.householdId]
          || ![need.hunger, need.health].every(value => Number.isFinite(value) && value >= 0 && value <= 100)
          || !Number.isSafeInteger(need.mealsConsumed) || need.mealsConsumed < 0
          || !Number.isSafeInteger(need.missedMeals) || need.missedMeals < 0
          || !Number.isSafeInteger(need.lastMealTick) || need.lastMealTick < 0 || need.lastMealTick > state.worldTick
          || !Number.isSafeInteger(need.version) || need.version < 0) {
        errors.push(`invalid physical resident food need: ${residentId}`);
      }
      if (need.mealJourney) {
        const journey = need.mealJourney;
        const actor = state.actors[`resident:${residentId}`];
        const tray = state.containers[journey.trayContainerId];
        const item = state.items[journey.itemId];
        const household = householdFood.households[need.householdId];
        const itemLocationValid = journey.status === 'to-pantry'
          ? item?.location.kind === 'container' && item.location.containerId === household?.pantryContainerId
          : journey.status === 'returning-home'
            ? true
            : item?.location.kind === 'container' && item.location.containerId === tray?.id;
        if (!actor || !tray || tray.kind !== 'generic' || tray.access.policy !== 'owner' || tray.access.ownerId !== actor.id
            || !item || !itemLocationValid
            || !validId(journey.seatId) || !['to-pantry', 'to-table', 'eating', 'returning-home'].includes(journey.status)
            || !Array.isArray(journey.path) || journey.path.length < 1 || journey.path.length > 256
            || !journey.path.every(validVector3) || !Number.isSafeInteger(journey.pathIndex)
            || journey.pathIndex < 1 || journey.pathIndex > journey.path.length
            || !Array.isArray(journey.tablePath) || journey.tablePath.length < 2 || journey.tablePath.length > 256
            || !journey.tablePath.every(validVector3) || !Array.isArray(journey.returnPath)
            || journey.returnPath.length < 2 || journey.returnPath.length > 512 || !journey.returnPath.every(validVector3)
            || !Number.isSafeInteger(journey.startedTick) || journey.startedTick < 0 || journey.startedTick > state.worldTick
            || (journey.eatUntilTick !== undefined && (!Number.isSafeInteger(journey.eatUntilTick) || journey.eatUntilTick < journey.startedTick))) {
          errors.push(`invalid physical resident meal journey: ${residentId}`);
        }
      }
    }
    const activeMealSeats = Object.values(householdFood.residents).flatMap(need => need.mealJourney ? [need.mealJourney.seatId] : []);
    if (new Set(activeMealSeats).size !== activeMealSeats.length) errors.push('physical resident meal seats are double-booked');
    const reservedMealQuantities = new Map<string, number>();
    for (const need of Object.values(householdFood.residents)) if (need.mealJourney) {
      const itemId = need.mealJourney.itemId;
      reservedMealQuantities.set(itemId, (reservedMealQuantities.get(itemId) ?? 0) + 1);
    }
    for (const [itemId, quantity] of reservedMealQuantities) {
      if ((state.items[itemId]?.quantity ?? 0) < quantity) errors.push(`physical resident meal reservations exceed item quantity: ${itemId}`);
    }
  }

  const householdGoods = state.householdGoods;
  if (householdGoods) {
    if (!householdFood) errors.push('physical household goods require household food homes');
    for (const [householdId, home] of Object.entries(householdGoods.households)) {
      const household = householdFood?.households[householdId];
      const storage = state.containers[home.storageContainerId];
      if (home.householdId !== householdId || !validId(householdId) || !household
          || !storage || storage.kind !== 'chest'
          || !Number.isSafeInteger(home.version) || home.version < 0) {
        errors.push(`invalid physical household goods home: ${householdId}`);
      }
      if (home.lastShoppingAttemptTick !== undefined && (!Number.isSafeInteger(home.lastShoppingAttemptTick)
          || home.lastShoppingAttemptTick < 0 || home.lastShoppingAttemptTick > state.worldTick)) {
        errors.push(`invalid household goods attempt tick: ${householdId}`);
      }
      if (home.shoppingTrip) {
        const trip = home.shoppingTrip;
        const actorId = `resident:${trip.residentId}`;
        const actor = household?.residentIds.includes(trip.residentId) ? state.actors[actorId] : undefined;
        const bag = state.containers[trip.bagContainerId];
        const item = trip.itemId ? state.items[trip.itemId] : undefined;
        const listing = state.commerce?.listings[trip.listingId];
        if (!actor || !bag || bag.kind !== 'basket' || bag.access.policy !== 'owner' || bag.access.ownerId !== actorId
            || trip.storageContainerId !== home.storageContainerId || trip.category === undefined
            || !['tools', 'clothing', 'materials', 'hemp-derived'].includes(trip.category)
            || !validId(trip.listingId) || !Number.isSafeInteger(trip.quantity) || trip.quantity < 1
            || !Number.isSafeInteger(trip.startedTick) || trip.startedTick < 0 || trip.startedTick > state.worldTick
            || !Array.isArray(trip.path) || trip.path.length < 1 || trip.path.length > 512 || !trip.path.every(validVector3)
            || !Array.isArray(trip.returnPath) || trip.returnPath.length < 1 || trip.returnPath.length > 512 || !trip.returnPath.every(validVector3)
            || !Number.isSafeInteger(trip.pathIndex) || trip.pathIndex < 0 || trip.pathIndex > trip.path.length
            || !['to-market', 'returning-home'].includes(trip.status)
            || (listing && listing.marketId !== 'basse-rive-household-goods-market')
            || (trip.status === 'returning-home' && (!trip.itemId || !item || item.location.kind !== 'container' || item.location.containerId !== bag.id))) {
          errors.push(`invalid physical household goods trip: ${householdId}`);
        }
        if (trip.totalPriceMinorUnits !== undefined && (!Number.isSafeInteger(trip.totalPriceMinorUnits) || trip.totalPriceMinorUnits < 0)) {
          errors.push(`invalid household goods trip price: ${householdId}`);
        }
      }
    }
  }

  const commerce = state.commerce;
  if (commerce) {
    for (const [actorId, balance] of Object.entries(commerce.walletsMinorUnits)) {
      if (!state.actors[actorId] || !Number.isSafeInteger(balance) || balance < 0) {
        errors.push(`invalid physical commerce wallet: ${actorId}`);
      }
    }
    for (const [marketId, market] of Object.entries(commerce.markets)) {
      const stock = state.containers[market.stockContainerId];
      if (market.id !== marketId || !validId(marketId) || !state.actors[market.ownerActorId]
          || !stock || stock.kind !== 'market' || !validVector3(market.position)
          || !Number.isSafeInteger(market.treasuryMinorUnits) || market.treasuryMinorUnits < 0
          || !Number.isSafeInteger(market.version) || market.version < 0) {
        errors.push(`invalid physical hemp market: ${marketId}`);
      }
      if (market.marketKind !== undefined && !['hemp', 'household-goods'].includes(market.marketKind)) errors.push(`invalid physical market kind: ${marketId}`);
      if (market.pricingPolicy !== undefined && !['fixed', 'quality-seasonal'].includes(market.pricingPolicy)) errors.push(`invalid physical market pricing policy: ${marketId}`);
      for (const [definitionId, price] of Object.entries(market.buyPricesMinorUnits)) {
        if (!state.definitions[definitionId] || !Number.isSafeInteger(price) || price < 0) errors.push(`invalid market buy price: ${marketId}/${definitionId}`);
      }
      for (const [definitionId, price] of Object.entries(market.sellPricesMinorUnits)) {
        if (!state.definitions[definitionId] || !Number.isSafeInteger(price) || price < 1) errors.push(`invalid market sell price: ${marketId}/${definitionId}`);
      }
    }
    const listedItems = new Set<string>();
    for (const [listingId, listing] of Object.entries(commerce.listings)) {
      const market = commerce.markets[listing.marketId];
      const item = state.items[listing.itemId];
      if (listing.id !== listingId || !validId(listingId) || !market || !state.actors[listing.sellerActorId]
          || !item || item.location.kind !== 'container' || item.location.containerId !== market.stockContainerId
          || !Number.isSafeInteger(listing.quantity) || listing.quantity < 1 || listing.quantity > item.quantity
          || !Number.isSafeInteger(listing.unitPriceMinorUnits) || listing.unitPriceMinorUnits < 1
          || !Number.isSafeInteger(listing.createdTick) || listing.createdTick < 0 || listing.createdTick > state.worldTick
          || !Number.isSafeInteger(listing.version) || listing.version < 0) {
        errors.push(`invalid physical market listing: ${listingId}`);
      }
      if (listing.category !== undefined && !['tools', 'clothing', 'materials', 'hemp-derived'].includes(listing.category)) errors.push(`invalid market listing category: ${listingId}`);
      if (listing.baseUnitPriceMinorUnits !== undefined && (!Number.isSafeInteger(listing.baseUnitPriceMinorUnits) || listing.baseUnitPriceMinorUnits < 1)) errors.push(`invalid market listing base price: ${listingId}`);
      if (listing.qualityPercent !== undefined && (!Number.isFinite(listing.qualityPercent) || listing.qualityPercent < 0 || listing.qualityPercent > 100)) errors.push(`invalid market listing quality: ${listingId}`);
      if (listing.season !== undefined && !['spring', 'summer', 'autumn', 'winter'].includes(listing.season)) errors.push(`invalid market listing season: ${listingId}`);
      if (listing.qualityModifierBasisPoints !== undefined && (!Number.isSafeInteger(listing.qualityModifierBasisPoints) || listing.qualityModifierBasisPoints < 0)) errors.push(`invalid market listing quality modifier: ${listingId}`);
      if (listing.seasonModifierBasisPoints !== undefined && (!Number.isSafeInteger(listing.seasonModifierBasisPoints) || listing.seasonModifierBasisPoints < 0)) errors.push(`invalid market listing season modifier: ${listingId}`);
      if (listedItems.has(listing.itemId)) errors.push(`item is listed more than once: ${listing.itemId}`);
      listedItems.add(listing.itemId);
    }
    for (const [transactionId, transaction] of Object.entries(commerce.transactions)) {
      if (transaction.transactionId !== transactionId || !validId(transactionId)
          || !commerce.markets[transaction.marketId] || !state.actors[transaction.actorId]
          || (transaction.walletAccountId !== undefined && (!state.actors[transaction.walletAccountId]
            || !Number.isSafeInteger(commerce.walletsMinorUnits[transaction.walletAccountId])))
          || !state.items[transaction.itemId] || !validId(transaction.commandId)
          || !Number.isSafeInteger(transaction.quantity) || transaction.quantity < 1
          || !Number.isSafeInteger(transaction.totalPriceMinorUnits) || transaction.totalPriceMinorUnits < 0
          || typeof transaction.commandFingerprint !== 'string' || transaction.commandFingerprint.length < 1
          || !Number.isSafeInteger(transaction.worldTick) || transaction.worldTick < 0 || transaction.worldTick > state.worldTick
          || !['producer-sale', 'market-purchase'].includes(transaction.kind)) {
        errors.push(`invalid physical commerce transaction: ${transactionId}`);
      }
      if (transaction.listingId !== undefined && !validId(transaction.listingId)) errors.push(`invalid commerce listing audit id: ${transactionId}`);
      if (transaction.category !== undefined && !['tools', 'clothing', 'materials', 'hemp-derived'].includes(transaction.category)) errors.push(`invalid commerce category: ${transactionId}`);
      if (transaction.unitPriceMinorUnits !== undefined && (!Number.isSafeInteger(transaction.unitPriceMinorUnits) || transaction.unitPriceMinorUnits < 1)) errors.push(`invalid commerce unit price: ${transactionId}`);
      if (transaction.baseUnitPriceMinorUnits !== undefined && (!Number.isSafeInteger(transaction.baseUnitPriceMinorUnits) || transaction.baseUnitPriceMinorUnits < 1)) errors.push(`invalid commerce base unit price: ${transactionId}`);
      if (transaction.qualityPercent !== undefined && (!Number.isFinite(transaction.qualityPercent) || transaction.qualityPercent < 0 || transaction.qualityPercent > 100)) errors.push(`invalid commerce quality: ${transactionId}`);
      if (transaction.qualityModifierBasisPoints !== undefined && (!Number.isSafeInteger(transaction.qualityModifierBasisPoints) || transaction.qualityModifierBasisPoints < 1)) errors.push(`invalid commerce quality modifier: ${transactionId}`);
      if (transaction.seasonModifierBasisPoints !== undefined && (!Number.isSafeInteger(transaction.seasonModifierBasisPoints) || transaction.seasonModifierBasisPoints < 1)) errors.push(`invalid commerce season modifier: ${transactionId}`);
      if (transaction.season !== undefined && !['spring', 'summer', 'autumn', 'winter'].includes(transaction.season)) errors.push(`invalid commerce season: ${transactionId}`);
    }
  }

  if (state.organicCompost !== undefined) {
    if (!state.organicCompost || typeof state.organicCompost !== 'object' || !state.organicCompost.batches
        || typeof state.organicCompost.batches !== 'object' || Array.isArray(state.organicCompost.batches)) {
      errors.push('invalid organic compost state');
    } else {
      for (const [itemId, batch] of Object.entries(state.organicCompost.batches)) {
        if (!batch || batch.itemId !== itemId || !validId(itemId)) errors.push(`invalid compost batch identity: ${itemId}`);
        const item = state.items[itemId];
        if (!item || item.definitionId !== 'compost_amendement_physique') errors.push(`compost batch has no matching physical item: ${itemId}`);
        if (!['active', 'curing', 'mature', 'quarantined'].includes(batch.stage)) errors.push(`invalid compost stage: ${itemId}`);
        if (!['clean', 'trace', 'contaminated', 'rejected'].includes(batch.contaminationGrade)) errors.push(`invalid compost contamination grade: ${itemId}`);
        if (!Number.isFinite(batch.moisturePercent) || batch.moisturePercent < 0 || batch.moisturePercent > 100) errors.push(`invalid compost moisture: ${itemId}`);
        if (!Number.isFinite(batch.temperatureC) || batch.temperatureC < -20 || batch.temperatureC > 100) errors.push(`invalid compost temperature: ${itemId}`);
        if (!Number.isFinite(batch.maturityPercent) || batch.maturityPercent < 0 || batch.maturityPercent > 100) errors.push(`invalid compost maturity: ${itemId}`);
        if (!Number.isSafeInteger(batch.turnCount) || batch.turnCount < 0 || !Number.isFinite(batch.aerationDebt)
            || batch.aerationDebt < 0 || batch.aerationDebt > 12) errors.push(`invalid compost aeration: ${itemId}`);
        if (!Number.isSafeInteger(batch.startedTick) || batch.startedTick < 0 || batch.startedTick > state.worldTick
            || !Number.isSafeInteger(batch.lastUpdatedTick) || batch.lastUpdatedTick < batch.startedTick || batch.lastUpdatedTick > state.worldTick
            || (batch.lastTurnTick !== undefined && (!Number.isSafeInteger(batch.lastTurnTick) || batch.lastTurnTick < batch.startedTick || batch.lastTurnTick > state.worldTick))) {
          errors.push(`invalid compost batch timeline: ${itemId}`);
        }
        if (!Array.isArray(batch.contaminationReasons) || batch.contaminationReasons.some(reason => typeof reason !== 'string' || !reason.trim())) errors.push(`invalid compost contamination reasons: ${itemId}`);
        if (!Number.isSafeInteger(batch.version) || batch.version < 0) errors.push(`invalid compost batch version: ${itemId}`);
        if (batch.stage === 'active' && batch.maturityPercent >= 65) errors.push(`active compost reached the curing threshold: ${itemId}`);
        if (batch.stage === 'curing' && (batch.maturityPercent < 65 || batch.maturityPercent >= 100)) errors.push(`curing compost is outside the curing range: ${itemId}`);
        if (batch.stage === 'mature' && batch.maturityPercent < 100) errors.push(`mature compost is below full maturity: ${itemId}`);
        if ((batch.contaminationGrade === 'contaminated' || batch.contaminationGrade === 'rejected') && batch.stage !== 'quarantined') {
          errors.push(`contaminated compost is not quarantined: ${itemId}`);
        }
        if (batch.stage === 'quarantined' && batch.contaminationGrade !== 'contaminated' && batch.contaminationGrade !== 'rejected') {
          errors.push(`clean compost cannot be placed in contamination quarantine: ${itemId}`);
        }
        if ((batch.dryMassGramsPerUnit === undefined) !== (batch.waterMassGramsPerUnit === undefined)) errors.push(`incomplete compost mass composition: ${itemId}`);
        if (batch.dryMassGramsPerUnit !== undefined && (!finiteNonNegative(batch.dryMassGramsPerUnit)
            || !finiteNonNegative(batch.waterMassGramsPerUnit!) || batch.dryMassGramsPerUnit + batch.waterMassGramsPerUnit! <= 0)) errors.push(`invalid compost mass composition: ${itemId}`);
        if (batch.dryMassGramsPerUnit !== undefined && batch.waterMassGramsPerUnit !== undefined) {
          const derivedMoisture = batch.waterMassGramsPerUnit / (batch.dryMassGramsPerUnit + batch.waterMassGramsPerUnit) * 100;
          if (Math.abs(derivedMoisture - batch.moisturePercent) > 0.15) errors.push(`compost mass/moisture mismatch: ${itemId}`);
        }
        if (batch.maintenanceJobId) {
          const job = state.organicCompost.workerJobs?.[batch.maintenanceJobId];
          if (!job || job.itemId !== itemId || ['blocked', 'completed'].includes(job.phase)) errors.push(`compost batch maintenance lock has no active job: ${itemId}`);
        }
      }
      for (const [jobId, job] of Object.entries(state.organicCompost.workerJobs ?? {})) {
        if (!job || job.id !== jobId || !validId(jobId) || !validId(job.residentId)
            || job.actorId !== `resident:${job.residentId}` || !state.actors[job.actorId]
            || !state.containers[job.workerContainerId] || !state.items[job.itemId]
            || !state.items[job.toolItemId] || !state.organicCompost.batches[job.itemId]
            || !['turn', 'hydrate'].includes(job.action)
            || !['to-equipment', 'to-well', 'to-compost', 'return-equipment', 'blocked', 'completed'].includes(job.phase)
            || !Array.isArray(job.path) || job.path.some(point => !validVector3(point))
            || !Number.isSafeInteger(job.pathIndex) || job.pathIndex < 0 || job.pathIndex > job.path.length
            || !Number.isFinite(job.speedMetresPerTick) || job.speedMetresPerTick <= 0
            || !Number.isSafeInteger(job.createdTick) || job.createdTick < 0 || job.createdTick > state.worldTick
            || !Number.isSafeInteger(job.updatedTick) || job.updatedTick < job.createdTick || job.updatedTick > state.worldTick
            || !Number.isSafeInteger(job.version) || job.version < 0) errors.push(`invalid compost worker job: ${jobId}`);
        if (job.action === 'hydrate' && (!job.waterVesselItemId || !state.items[job.waterVesselItemId])) errors.push(`compost watering job has no physical vessel: ${jobId}`);
        const terminal = job.phase === 'blocked' || job.phase === 'completed';
        if (!terminal && state.organicCompost.batches[job.itemId]?.maintenanceJobId !== jobId) errors.push(`active compost worker job has no batch lock: ${jobId}`);
        if (terminal && state.organicCompost.batches[job.itemId]?.maintenanceJobId === jobId) errors.push(`terminal compost worker job retains batch lock: ${jobId}`);
        if (!terminal && ['to-well', 'to-compost'].includes(job.phase)) {
          const tool = state.items[job.toolItemId];
          if (tool?.location.kind !== 'container' || tool.location.containerId !== job.workerContainerId) errors.push(`compost worker is away from locker without its garden tool: ${jobId}`);
          if (job.waterVesselItemId) {
            const vessel = state.items[job.waterVesselItemId];
            if (vessel?.location.kind !== 'container' || vessel.location.containerId !== job.workerContainerId) errors.push(`compost worker is away from locker without its water vessel: ${jobId}`);
          }
        }
      }
      for (const [itemId, notice] of Object.entries(state.organicCompost.workerNotices ?? {})) {
        if (!notice || notice.itemId !== itemId || !state.items[itemId] || !validId(itemId)
            || !['quarantined', 'too-wet', 'missing-tool', 'worn-tool', 'missing-water-vessel', 'dry-well', 'no-worker', 'route-blocked', 'worker-bag-unavailable'].includes(notice.reason)
            || typeof notice.message !== 'string' || !notice.message.trim()
            || !Number.isSafeInteger(notice.updatedTick) || notice.updatedTick < 0 || notice.updatedTick > state.worldTick
            || !Number.isSafeInteger(notice.version) || notice.version < 0) errors.push(`invalid compost worker notice: ${itemId}`);
      }
      const waterSource = state.organicCompost.waterSource;
      if (waterSource) {
        if (!validId(waterSource.id) || !validVector3(waterSource.position) || !validVector3(waterSource.interactionPosition)) errors.push('invalid compost water source placement');
        if (!Number.isSafeInteger(waterSource.availableMillilitres) || waterSource.availableMillilitres < 0
            || !Number.isSafeInteger(waterSource.capacityMillilitres) || waterSource.capacityMillilitres < 1
            || waterSource.availableMillilitres > waterSource.capacityMillilitres) errors.push('invalid compost water reserve');
        if (!Number.isSafeInteger(waterSource.rechargeMillilitresPerTick) || waterSource.rechargeMillilitresPerTick < 0
            || !Number.isSafeInteger(waterSource.lastRechargeTick) || waterSource.lastRechargeTick < 0
            || waterSource.lastRechargeTick > state.worldTick || !Number.isSafeInteger(waterSource.version) || waterSource.version < 0) {
          errors.push('invalid compost water source timeline');
        }
      }
    }
  }

  if (state.limeIndustry !== undefined) {
    const quarry = state.limeIndustry.quarry;
    if (!quarry || !validId(quarry.id) || !Number.isFinite(quarry.initialReserveGrams) || quarry.initialReserveGrams <= 0
        || !Number.isFinite(quarry.remainingReserveGrams) || quarry.remainingReserveGrams < 0
        || !Number.isFinite(quarry.extractedMassGrams) || quarry.extractedMassGrams < 0
        || Math.abs(quarry.remainingReserveGrams + quarry.extractedMassGrams - quarry.initialReserveGrams) > 0.01
        || !Number.isFinite(quarry.carbonatePercent) || quarry.carbonatePercent < 0 || quarry.carbonatePercent > 100
        || !Number.isFinite(quarry.silicaAluminaPercent) || quarry.silicaAluminaPercent < 0 || quarry.silicaAluminaPercent > 100
        || !Number.isFinite(quarry.magnesiumPercent) || quarry.magnesiumPercent < 0 || quarry.magnesiumPercent > 100
        || Math.abs(quarry.carbonatePercent + quarry.silicaAluminaPercent + quarry.magnesiumPercent - 100) > 0.05
        || ![quarry.facePosition.x, quarry.facePosition.y, quarry.facePosition.z, quarry.interactionPosition.x, quarry.interactionPosition.y, quarry.interactionPosition.z].every(Number.isFinite)
        || !Number.isSafeInteger(quarry.extractionBatchGrams) || quarry.extractionBatchGrams < 1
        || !Number.isSafeInteger(quarry.toolWearPerBatch) || quarry.toolWearPerBatch < 0
        || !Number.isSafeInteger(quarry.miningTicksPerBatch) || quarry.miningTicksPerBatch < 1
        || !state.containers[quarry.toolContainerId] || !state.containers[quarry.outputContainerId]
        || typeof state.limeIndustry.starterToolSeeded !== 'boolean') errors.push('invalid physical limestone quarry state');
    for (const [jobId, job] of Object.entries(state.limeIndustry.workerJobs ?? {})) {
      if (job.id !== jobId || !state.actors[job.actorId] || !state.items[job.toolItemId] || !state.containers[quarry?.toolContainerId ?? '']
          || !Number.isSafeInteger(job.pathIndex) || job.pathIndex < 0 || job.pathIndex > job.path.length
          || !state.containers[job.workerContainerId] || !Number.isSafeInteger(job.miningTicksRemaining) || job.miningTicksRemaining < 0
          || !Number.isSafeInteger(job.createdTick) || !Number.isSafeInteger(job.updatedTick) || !Number.isSafeInteger(job.version) || job.version < 0
          || !['to-tools', 'to-face', 'mining', 'return-tools', 'blocked', 'completed'].includes(job.phase)
          || !job.path.every(point => [point.x, point.y, point.z].every(Number.isFinite))) errors.push(`invalid limestone quarry worker job: ${jobId}`);
    }
    if (state.limeIndustry.waterVesselSeeded !== undefined && typeof state.limeIndustry.waterVesselSeeded !== 'boolean') errors.push('invalid lime water-vessel migration marker');
    for (const [jobId, job] of Object.entries(state.limeIndustry.waterWorkerJobs ?? {})) {
      if (job.id !== jobId || !state.actors[job.actorId] || !state.items[job.vesselItemId]
          || (job.waterItemId !== undefined && !state.items[job.waterItemId])
          || !state.containers[job.workerContainerId] || !Number.isSafeInteger(job.pathIndex) || job.pathIndex < 0 || job.pathIndex > job.path.length
          || !Number.isSafeInteger(job.createdTick) || !Number.isSafeInteger(job.updatedTick) || !Number.isSafeInteger(job.version) || job.version < 0
          || !['to-tools', 'to-well', 'to-reservoir', 'return-tools', 'blocked', 'completed'].includes(job.phase)
          || !job.path.every(point => [point.x, point.y, point.z].every(Number.isFinite))) errors.push(`invalid lime water-worker job: ${jobId}`);
    }
    for (const [recordId, record] of Object.entries(state.limeIndustry.fuelQuarantineRecords ?? {})) {
      if (!validId(recordId) || record.id !== recordId || !validId(record.haulingJobId)
          || !validId(record.itemId) || !validId(record.sourceItemId)
          || !state.items[record.itemId] || !state.containers[record.sourceContainerId]
          || !state.containers[record.quarantineContainerId]
          || !['missing-profile', 'invalid-profile', 'wrong-fuel-type', 'excess-moisture', 'excess-contamination', 'insufficient-dry-matter', 'low-heating-value'].includes(record.reason)
          || !['dry', 'reject', 'compost'].includes(record.recommendedAction)
          || !['reserved', 'in-transit', 'quarantined', 'blocked', 'cancelled', 'treating', 'drying', 'ready-for-review', 'to-kiln', 'released', 'composting', 'composted', 'rejected'].includes(record.status)
          || (record.ownerId !== undefined && !validId(record.ownerId))
          || !Number.isSafeInteger(record.detectedTick) || record.detectedTick < 0 || record.detectedTick > state.worldTick
          || !Number.isSafeInteger(record.updatedTick) || record.updatedTick < record.detectedTick || record.updatedTick > state.worldTick
          || !Number.isSafeInteger(record.version) || record.version < 0
          || (record.blockedReason !== undefined && (typeof record.blockedReason !== 'string' || record.blockedReason.length > 512))) {
        errors.push(`invalid lime fuel quarantine record: ${recordId}`);
      }
    }
    for (const [jobId, job] of Object.entries(state.limeIndustry.fuelTreatmentJobs ?? {})) {
      const record = state.limeIndustry.fuelQuarantineRecords?.[job.quarantineRecordId];
      const item = state.items[job.itemId];
      if (!validId(jobId) || job.id !== jobId || !record || record.itemId !== job.itemId || !item
          || !['dry', 'reject', 'compost'].includes(job.action)
          || !['to-dryer', 'drying', 'awaiting-disposition', 'to-kiln', 'to-compost', 'to-reject', 'composting', 'composted', 'released', 'rejected', 'blocked'].includes(job.phase)
          || (job.haulingJobId !== undefined && !validId(job.haulingJobId))
          || (job.destinationContainerId !== undefined && !state.containers[job.destinationContainerId])
          || !Number.isSafeInteger(job.lastProcessedTick) || job.lastProcessedTick < 0 || job.lastProcessedTick > state.worldTick
          || (job.startedTick !== undefined && (!Number.isSafeInteger(job.startedTick) || job.startedTick < 0 || job.startedTick > state.worldTick))
          || (job.remeasuredTick !== undefined && (!Number.isSafeInteger(job.remeasuredTick) || job.remeasuredTick < 0 || job.remeasuredTick > state.worldTick))
          || !Number.isFinite(job.evaporatedWaterGrams) || job.evaporatedWaterGrams < 0
          || !Number.isSafeInteger(job.updatedTick) || job.updatedTick < 0 || job.updatedTick > state.worldTick
          || !Number.isSafeInteger(job.version) || job.version < 0
          || (job.blockedReason !== undefined && (typeof job.blockedReason !== 'string' || job.blockedReason.length > 512))
          || (job.remeasuredAcceptedForKiln !== undefined && typeof job.remeasuredAcceptedForKiln !== 'boolean')
          || (job.initialMoisturePercent !== undefined && (!Number.isFinite(job.initialMoisturePercent) || job.initialMoisturePercent < 0 || job.initialMoisturePercent >= 100))
          || (job.finalMoisturePercent !== undefined && (!Number.isFinite(job.finalMoisturePercent) || job.finalMoisturePercent < 0 || job.finalMoisturePercent >= 100))) {
        errors.push(`invalid lime fuel treatment job: ${jobId}`);
      }
    }
    if (state.limeIndustry.lastEquipmentWearTick !== undefined
        && (!Number.isSafeInteger(state.limeIndustry.lastEquipmentWearTick) || state.limeIndustry.lastEquipmentWearTick < 0
          || state.limeIndustry.lastEquipmentWearTick > state.worldTick)) {
      errors.push('invalid industrial equipment wear tick marker');
    }
    const instrumentation = state.limeIndustry.instrumentation;
    if (instrumentation !== undefined) {
      if (!Number.isSafeInteger(instrumentation.trackingStartedTick) || instrumentation.trackingStartedTick < 0
          || instrumentation.trackingStartedTick > state.worldTick
          || !Number.isSafeInteger(instrumentation.lastProcessedTick) || instrumentation.lastProcessedTick < instrumentation.trackingStartedTick
          || instrumentation.lastProcessedTick > state.worldTick || !instrumentation.machines
          || typeof instrumentation.machines !== 'object' || Array.isArray(instrumentation.machines)) {
        errors.push('invalid lime industrial instrumentation envelope');
      } else {
        for (const [workstationId, measurement] of Object.entries(instrumentation.machines)) {
          const currentOrder = measurement.currentWorkOrderId ? state.workOrders?.[measurement.currentWorkOrderId] : undefined;
          if (!validId(workstationId) || !state.workstations?.[workstationId]
              || !Number.isSafeInteger(measurement.totalOperatingTicks) || measurement.totalOperatingTicks < 0
              || !Number.isSafeInteger(measurement.currentCycleElapsedTicks) || measurement.currentCycleElapsedTicks < 0
              || (measurement.currentWorkOrderId !== undefined && (!validId(measurement.currentWorkOrderId)
                || currentOrder?.workstationId !== workstationId
                || !currentOrder || !['running', 'paused'].includes(currentOrder.status)))) {
            errors.push(`invalid lime machine instrumentation: ${workstationId}`);
          }
          const cycle = measurement.lastCompletedCycle;
          if (cycle && (!validId(cycle.workOrderId) || !validId(cycle.recipeId) || !state.workOrders?.[cycle.workOrderId]
              || !Number.isSafeInteger(cycle.startedTick) || cycle.startedTick < 0 || cycle.startedTick > state.worldTick
              || !Number.isSafeInteger(cycle.completedTick) || cycle.completedTick < cycle.startedTick || cycle.completedTick > state.worldTick
              || !Number.isSafeInteger(cycle.activeDurationTicks) || cycle.activeDurationTicks < 0
              || cycle.activeDurationTicks > cycle.completedTick - cycle.startedTick)) {
            errors.push(`invalid lime machine completed-cycle telemetry: ${workstationId}`);
          }
          const kiln = measurement.kiln;
          if (kiln && (!state.items[kiln.lastQuicklimeItemId]
              || state.items[kiln.lastQuicklimeItemId].limeMineralProfile?.stage !== 'quicklime'
              || !finiteNonNegative(kiln.profileTemperatureC) || kiln.profileTemperatureC > 2_000
              || !Number.isSafeInteger(kiln.residenceTicks) || kiln.residenceTicks < 0
              || !Number.isSafeInteger(kiln.activeCycleDurationTicks) || kiln.activeCycleDurationTicks < 0
              || !Number.isFinite(kiln.conversionPercent) || kiln.conversionPercent < 0 || kiln.conversionPercent > 100)) {
            errors.push(`invalid lime kiln telemetry: ${workstationId}`);
          }
          const slaker = measurement.slaker;
          if (slaker && (!Number.isSafeInteger(slaker.completedBatches) || slaker.completedBatches < 1
              || !finiteNonNegative(slaker.cumulativeWaterMl) || slaker.cumulativeWaterMl <= 0
              || !Number.isSafeInteger(slaker.cumulativeActiveDurationTicks) || slaker.cumulativeActiveDurationTicks < 1
              || !finiteNonNegative(slaker.lastBatchWaterMl) || slaker.lastBatchWaterMl <= 0
              || !Number.isSafeInteger(slaker.lastBatchDurationTicks) || slaker.lastBatchDurationTicks < 1
              || !finiteNonNegative(slaker.lastBatchFlowMlPerTick) || slaker.lastBatchFlowMlPerTick <= 0
              || !finiteNonNegative(slaker.averageFlowMlPerTick) || slaker.averageFlowMlPerTick <= 0)) {
            errors.push(`invalid lime slaker telemetry: ${workstationId}`);
          }
          const grinder = measurement.grinder;
          if (grinder && (![grinder.bearingConditionPercent, grinder.beltTensionPercent].every(value => Number.isFinite(value) && value >= 0 && value <= 100)
              || !finiteNonNegative(grinder.vibrationRmsMmPerSecond) || grinder.vibrationRmsMmPerSecond > 20
              || !finiteNonNegative(grinder.alignmentOffsetMm) || grinder.alignmentOffsetMm > 20)) {
            errors.push(`invalid lime grinder telemetry: ${workstationId}`);
          }
        }
      }
    }
    const kilnThermal = state.limeIndustry.kilnThermal;
    if (kilnThermal !== undefined) {
      if (kilnThermal.lastProcessedTick !== undefined
          && (!Number.isSafeInteger(kilnThermal.lastProcessedTick) || kilnThermal.lastProcessedTick < 0 || kilnThermal.lastProcessedTick > state.worldTick)) {
        errors.push('invalid kiln thermal tick marker');
      }
      const active = kilnThermal.activeCycle;
      if (active) {
        const order = state.workOrders?.[active.workOrderId];
        // Completion is committed atomically before the thermal receipt is folded into
        // kilnThermal.lastCompletedCycle. Accept this one-tick transaction boundary only
        // when the matching RecipeCompleted event is already present in the same state.
        const completionCommitted = order?.status === 'completed' && state.events.some(event =>
          event.type === 'RecipeCompleted' && event.jobId === active.workOrderId
            && event.recipeId === active.recipeId && event.worldTick === state.worldTick);
        if (!validId(active.workOrderId) || !order || (!['running', 'paused'].includes(order.status) && !completionCommitted)
            || order.recipeId !== active.recipeId || order.workstationId !== active.workstationId
            || !state.workstations?.[active.workstationId]?.tags.includes('hydraulic-lime-kiln')
            || !Number.isSafeInteger(active.startedTick) || active.startedTick < 0 || active.startedTick > state.worldTick
            || !Number.isSafeInteger(active.lastProcessedTick) || active.lastProcessedTick < active.startedTick || active.lastProcessedTick > state.worldTick
            || !Number.isSafeInteger(active.batchCount) || active.batchCount < 1 || active.batchCount !== order.batchCount
            || !Number.isSafeInteger(active.activeElapsedTicks) || active.activeElapsedTicks < 0
            || active.activeElapsedTicks > order.batchCount * (state.recipes?.[order.recipeId]?.durationTicks ?? 0)
            || !Number.isSafeInteger(active.currentBatchIndex) || active.currentBatchIndex < 0 || active.currentBatchIndex >= active.batchCount
            || !Number.isSafeInteger(active.currentBatchElapsedTicks) || active.currentBatchElapsedTicks < 0
            || ![active.currentTemperatureC, active.targetTemperatureC, active.peakTemperatureC, active.grossFuelEnergyMj,
              active.usefulFuelEnergyMj, active.requiredProcessEnergyMj, active.energyRatio, active.feedMassGrams,
              active.fuelWetMassGrams, active.fuelDryMatterGrams].every(Number.isFinite)
            || active.currentTemperatureC < 0 || active.currentTemperatureC > 2_000
            || active.targetTemperatureC < 0 || active.targetTemperatureC > 2_000
            || active.peakTemperatureC < 0 || active.peakTemperatureC > 2_000
            || active.grossFuelEnergyMj < 0 || active.usefulFuelEnergyMj < 0 || active.requiredProcessEnergyMj <= 0 || active.energyRatio < 0
            || active.feedMassGrams <= 0 || active.fuelWetMassGrams <= 0 || active.fuelDryMatterGrams <= 0
            || !Number.isSafeInteger(active.residenceAbove900Ticks) || active.residenceAbove900Ticks < 0
            || !Number.isSafeInteger(active.residenceAbove1000Ticks) || active.residenceAbove1000Ticks < 0
            || !Number.isSafeInteger(active.totalResidenceAbove900Ticks) || active.totalResidenceAbove900Ticks < 0
            || !Number.isSafeInteger(active.totalResidenceAbove1000Ticks) || active.totalResidenceAbove1000Ticks < 0
            || !Number.isSafeInteger(active.completedBatches) || active.completedBatches < 0 || active.completedBatches > active.batchCount
            || !Array.isArray(active.samples) || active.samples.length > 64
            || !active.samples.every(sample => Number.isSafeInteger(sample.worldTick) && sample.worldTick >= active.startedTick && sample.worldTick <= state.worldTick
              && Number.isSafeInteger(sample.elapsedBatchTicks) && sample.elapsedBatchTicks >= 0
              && Number.isFinite(sample.temperatureC) && sample.temperatureC >= 0 && sample.temperatureC <= 2_000
              && ['heating', 'calcining', 'soaking', 'paused'].includes(sample.phase))
            || !['heating', 'calcining', 'soaking', 'paused'].includes(active.phase)
            || !active.fuelItemIds.every(id => !!state.items[id]) || !active.feedItemIds.every(id => !!state.items[id])) {
          errors.push(`invalid active kiln thermal cycle: ${active.workOrderId}`);
        }
      }
      const completedThermal = kilnThermal.lastCompletedCycle;
      if (completedThermal && (!validId(completedThermal.workOrderId)
          || state.workOrders?.[completedThermal.workOrderId]?.status !== 'completed'
          || completedThermal.recipeId !== state.workOrders?.[completedThermal.workOrderId]?.recipeId
          || !Number.isSafeInteger(completedThermal.startedTick) || completedThermal.startedTick < 0 || completedThermal.startedTick > state.worldTick
          || !Number.isSafeInteger(completedThermal.completedTick) || completedThermal.completedTick < completedThermal.startedTick || completedThermal.completedTick > state.worldTick
          || !Number.isSafeInteger(completedThermal.batchCount) || completedThermal.batchCount < 1
          || ![completedThermal.peakTemperatureC, completedThermal.grossFuelEnergyMj, completedThermal.usefulFuelEnergyMj,
            completedThermal.requiredProcessEnergyMj, completedThermal.fuelWetMassGrams, completedThermal.fuelDryMatterGrams,
            completedThermal.co2ReleasedGrams, completedThermal.productMassGrams].every(Number.isFinite)
          || completedThermal.peakTemperatureC < 0 || completedThermal.peakTemperatureC > 2_000
          || completedThermal.grossFuelEnergyMj < 0 || completedThermal.usefulFuelEnergyMj < 0 || completedThermal.requiredProcessEnergyMj <= 0
          || completedThermal.fuelWetMassGrams <= 0 || completedThermal.fuelDryMatterGrams <= 0
          || completedThermal.co2ReleasedGrams < 0 || completedThermal.productMassGrams <= 0
          || !isValidPhysicalLimeMineralProfile(completedThermal.profile)
          || !completedThermal.fuelItemIds.every(id => !!state.items[id]) || !completedThermal.feedItemIds.every(id => !!state.items[id])
          || !completedThermal.outputItemIds.every(id => !!state.items[id])
          || !Array.isArray(completedThermal.samples) || completedThermal.samples.length > 64
          || !['cooling', 'ready'].includes(completedThermal.phase)
          || (completedThermal.readyTick !== undefined && (!Number.isSafeInteger(completedThermal.readyTick)
            || completedThermal.readyTick < completedThermal.completedTick || completedThermal.readyTick > state.worldTick)))) {
        errors.push('invalid completed kiln thermal cycle');
      }
      const coolingLots = kilnThermal.coolingLots ?? [];
      if (!Array.isArray(coolingLots) || new Set(coolingLots.map(lot => lot.itemId)).size !== coolingLots.length) {
        errors.push('invalid kiln cooling-lot collection');
      } else for (const lot of coolingLots) {
        const item = state.items[lot.itemId];
        if (!validId(lot.itemId) || !item || item.limeMineralProfile?.stage !== 'quicklime'
            || !Number.isSafeInteger(lot.startedTick) || lot.startedTick < 0 || lot.startedTick > state.worldTick
            || !Number.isSafeInteger(lot.lastProcessedTick) || lot.lastProcessedTick < lot.startedTick || lot.lastProcessedTick > state.worldTick
            || ![lot.currentTemperatureC, lot.peakTemperatureC, lot.safeTransferTemperatureC].every(Number.isFinite)
            || lot.currentTemperatureC < lot.safeTransferTemperatureC || lot.currentTemperatureC > 2_000
            || lot.peakTemperatureC < lot.currentTemperatureC || lot.peakTemperatureC > 2_000
            || lot.safeTransferTemperatureC < 0 || lot.safeTransferTemperatureC > 200) {
          errors.push(`invalid kiln quicklime cooling lot: ${lot.itemId}`);
        }
      }
      if (completedThermal && completedThermal.phase !== (coolingLots.length ? 'cooling' : 'ready')) {
        errors.push('kiln thermal completed-cycle phase does not match cooling lots');
      }
    }
    for (const [incidentId, incident] of Object.entries(state.limeIndustry.equipmentIncidents ?? {})) {
      if (!validId(incidentId) || incident.id !== incidentId || !state.workstations?.[incident.workstationId]
          || !['wear-threshold', 'overload', 'manual-diagnostic', 'preventive-maintenance'].includes(incident.reason)
          || !['active', 'resolved'].includes(incident.status)
          || !Number.isSafeInteger(incident.occurredTick) || incident.occurredTick < 0 || incident.occurredTick > state.worldTick
          || (incident.resolvedTick !== undefined && (!Number.isSafeInteger(incident.resolvedTick) || incident.resolvedTick < incident.occurredTick || incident.resolvedTick > state.worldTick))
          || (incident.status === 'resolved' && incident.resolvedTick === undefined)
          || (incident.workOrderId !== undefined && !state.workOrders?.[incident.workOrderId])
          || (incident.maintenanceJobId !== undefined && !state.limeIndustry.maintenanceJobs?.[incident.maintenanceJobId])
          || !Number.isSafeInteger(incident.version) || incident.version < 0) errors.push(`invalid industrial equipment incident: ${incidentId}`);
    }
    for (const [jobId, job] of Object.entries(state.limeIndustry.maintenanceJobs ?? {})) {
      const incident = state.limeIndustry.equipmentIncidents?.[job.incidentId];
      const station = state.workstations?.[job.workstationId];
      const workerBag = state.containers[job.workerContainerId];
      const partIds = job.sparePartItemIds ?? [job.sparePartItemId];
      const partReservationIds = job.sparePartReservationIds ?? [job.sparePartReservationId];
      const parts = partIds.map(id => state.items[id]);
      const tool = state.items[job.toolItemId];
      const safety = job.safetyEquipmentItemId ? state.items[job.safetyEquipmentItemId] : undefined;
      const active = job.kitAcquired === true && ['to-machine', 'repairing', 'returning-tools', 'blocked'].includes(job.phase);
      const malformedKit = !Array.isArray(partIds) || !partIds.length || new Set(partIds).size !== partIds.length
        || !Array.isArray(partReservationIds) || partReservationIds.length !== partIds.length
        || partIds[0] !== job.sparePartItemId || partReservationIds[0] !== job.sparePartReservationId
        || parts.some(part => !part);
      if (!validId(jobId) || job.id !== jobId || !incident || !station || !state.actors[job.actorId]
          || !workerBag || malformedKit || !tool || (job.safetyEquipmentItemId !== undefined && !safety)
          || incident.workstationId !== job.workstationId
          || !['to-supplies', 'acquiring-kit', 'to-machine', 'repairing', 'returning-tools', 'blocked', 'completed'].includes(job.phase)
          || !validId(job.residentId) || !validId(job.sparePartReservationId) || !validId(job.toolReservationId)
          || partReservationIds.some(id => !validId(id))
          || (job.safetyReservationId !== undefined && !validId(job.safetyReservationId))
          || (job.procedureId !== undefined && !validId(job.procedureId))
          || (job.requiredSkill !== undefined && !validId(job.requiredSkill))
          || (job.requiredSkillLevel !== undefined && (!Number.isFinite(job.requiredSkillLevel) || job.requiredSkillLevel < 0 || job.requiredSkillLevel > 5))
          || (job.safetyTicksRemaining !== undefined && (!Number.isSafeInteger(job.safetyTicksRemaining) || job.safetyTicksRemaining < 0))
          || (job.safetyDelayTicks !== undefined && (!Number.isSafeInteger(job.safetyDelayTicks) || job.safetyDelayTicks < 0))
          || (job.repairDurationTicks !== undefined && (!Number.isSafeInteger(job.repairDurationTicks) || job.repairDurationTicks < 1))
          || (job.toolWear !== undefined && (!Number.isFinite(job.toolWear) || job.toolWear < 0))
          || !Number.isSafeInteger(job.pathIndex) || job.pathIndex < 0 || job.pathIndex > job.path.length
          || !Number.isFinite(job.speedMetresPerTick) || job.speedMetresPerTick <= 0
          || !Number.isSafeInteger(job.repairTicksRemaining) || job.repairTicksRemaining < 0
          || !Number.isSafeInteger(job.createdTick) || job.createdTick < 0 || job.createdTick > state.worldTick
          || !Number.isSafeInteger(job.updatedTick) || job.updatedTick < job.createdTick || job.updatedTick > state.worldTick
          || !Number.isSafeInteger(job.version) || job.version < 0
          || (job.kitAcquired !== undefined && typeof job.kitAcquired !== 'boolean')
          || !job.path.every(validVector3)
          || (job.blockedReason !== undefined && (typeof job.blockedReason !== 'string' || job.blockedReason.length > 512))) {
        errors.push(`invalid industrial maintenance job: ${jobId}`);
      }
      const toolsRackId = 'basse-rive-repair-bench-tools';
      const partsConsumed = parts.every(part => part?.location.kind === 'consumed'
        && part.location.reason === `industrial-maintenance:${job.workstationId}`);
      if (active) {
        for (let index = 0; index < partIds.length; index += 1) {
          const part = parts[index];
          const reservation = state.reservations?.[partReservationIds[index]];
          const consumedPart = part?.location.kind === 'consumed' && part.location.reason === `industrial-maintenance:${job.workstationId}`;
          if (!consumedPart && (part?.location.kind !== 'container' || part.location.containerId !== job.workerContainerId
              || !reservation || reservation.itemId !== partIds[index] || reservation.quantity !== 1
              || reservation.actorId !== job.actorId || reservation.jobId !== job.id)) {
            errors.push(`industrial maintenance spare part is not reserved in the worker bag: ${jobId}/${index}`);
          }
          if (consumedPart && reservation) errors.push(`consumed industrial maintenance spare part retains a reservation: ${jobId}/${index}`);
        }
        const toolReservation = state.reservations?.[job.toolReservationId];
        const toolReturned = tool?.location.kind === 'container' && tool.location.containerId === toolsRackId;
        const returnCommitInProgress = job.phase === 'returning-tools' && toolReturned && !toolReservation;
        if (!returnCommitInProgress && (!toolReservation || toolReservation.itemId !== job.toolItemId || toolReservation.quantity !== 1
            || toolReservation.actorId !== job.actorId || toolReservation.jobId !== job.id
            || tool?.location.kind !== 'container' || tool.location.containerId !== job.workerContainerId)) {
          errors.push(`industrial maintenance tool is not reserved in the worker bag: ${jobId}`);
        }
        if (job.safetyEquipmentItemId && job.safetyReservationId) {
          const safetyReservation = state.reservations?.[job.safetyReservationId];
          const safetyReturned = safety?.location.kind === 'container' && safety.location.containerId === toolsRackId;
          const safetyReturnCommit = job.phase === 'returning-tools' && safetyReturned && !safetyReservation;
          if (!safetyReturnCommit && (!safetyReservation || safetyReservation.itemId !== job.safetyEquipmentItemId
              || safetyReservation.quantity !== 1 || safetyReservation.actorId !== job.actorId || safetyReservation.jobId !== job.id
              || safety?.location.kind !== 'container' || safety.location.containerId !== job.workerContainerId)) {
            errors.push(`industrial maintenance safety kit is not reserved in the worker bag: ${jobId}`);
          }
        }
      }
      if (job.phase === 'to-supplies') {
        if (job.kitAcquired || parts.some(part => part?.location.kind !== 'container' || part.location.containerId !== 'basse-rive-repair-bench-input')
            || tool?.location.kind !== 'container' || tool.location.containerId !== toolsRackId
            || (safety && (safety.location.kind !== 'container' || safety.location.containerId !== toolsRackId))) {
          errors.push(`maintenance kit source locations mismatch: ${jobId}`);
        }
      }
      if (job.phase === 'acquiring-kit' && job.kitAcquired) errors.push(`maintenance kit acquisition phase is already marked acquired: ${jobId}`);
      if (job.kitAcquired === false && job.phase === 'blocked') {
        const partsRecoverable = parts.every(part => part?.location.kind === 'container'
          && ['basse-rive-repair-bench-input', job.workerContainerId].includes(part.location.containerId));
        const toolRecoverable = tool?.location.kind === 'container' && [toolsRackId, job.workerContainerId].includes(tool.location.containerId);
        const safetyRecoverable = !safety || (safety.location.kind === 'container' && [toolsRackId, job.workerContainerId].includes(safety.location.containerId));
        if (!partsRecoverable || !toolRecoverable || !safetyRecoverable) errors.push(`blocked maintenance kit is not recoverable from bench or worker bag: ${jobId}`);
      }
      if (job.phase === 'completed' && (partReservationIds.some(id => state.reservations?.[id])
          || state.reservations?.[job.toolReservationId] || (job.safetyReservationId && state.reservations?.[job.safetyReservationId])
          || !partsConsumed || tool?.location.kind !== 'container' || tool.location.containerId !== toolsRackId
          || (safety && (safety.location.kind !== 'container' || safety.location.containerId !== toolsRackId)))) {
        errors.push(`completed maintenance has not returned or consumed its physical kit: ${jobId}`);
      }
    }
  }
  return errors;
}

function failure(
  state: PhysicalWorldState,
  commandId: string,
  code: PhysicalWorldErrorCode,
  message: string,
): TransferItemResult {
  return { ok: false, state, error: { commandId, success: false, code, message } };
}

function splitId(itemId: string, commandId: string): string {
  return `${itemId.slice(0, 32)}::split::${stableHash(`${itemId}|${commandId}`)}`;
}

/**
 * Atomically transfers an item/stack to a container.
 * - Full transfer preserves the exact item ID.
 * - Partial transfer creates one deterministic child stack and preserves provenance.
 * - Failed commands never mutate the supplied world snapshot.
 * - Successful command retries return the stored receipt without applying twice.
 */
export function executeTransferItem(
  state: PhysicalWorldState,
  command: TransferItemCommand,
  context: TransferValidationContext,
): TransferItemResult {
  if (!command || command.type !== 'transfer-item' || !validId(command.commandId)
      || !validId(command.actorId) || !validId(command.itemId) || !validId(command.destinationContainerId)
      || !Number.isSafeInteger(command.quantity) || command.quantity < 1
      || !Number.isSafeInteger(command.expectedWorldVersion) || command.expectedWorldVersion < 0) {
    return failure(state, command?.commandId ?? 'invalid-command', 'INVALID_COMMAND', 'Commande de transfert invalide.');
  }

  const legacyFingerprintFields = [command.type, command.actorId, command.itemId, command.quantity, command.destinationContainerId, command.expectedWorldVersion, command.reservationId ?? null, command.haulingJobId ?? null];
  // Keep the exact pre-preview.34 fingerprint for ordinary transfers so a receipt
  // saved by older builds can still be replayed after additive migration.
  const commandFingerprint = JSON.stringify(command.constructionWorkerJobId || command.constructionPathToSite
    ? [...legacyFingerprintFields, command.constructionWorkerJobId ?? null, command.constructionPathToSite ?? null]
    : legacyFingerprintFields);
  const previousReceipt = state.receipts[command.commandId];
  if (previousReceipt) {
    if (previousReceipt.commandFingerprint !== commandFingerprint) {
      return failure(state, command.commandId, 'COMMAND_ID_REUSED', 'Cette clé de commande a déjà été utilisée avec un autre contenu.');
    }
    return { ok: true, state, receipt: { ...previousReceipt, replayed: true } };
  }

  if (command.expectedWorldVersion !== state.worldVersion) {
    return failure(state, command.commandId, 'STALE_WORLD_VERSION', 'La version du monde a changé ; la commande doit être recalculée.');
  }

  const actor = state.actors[command.actorId];
  if (!actor) return failure(state, command.commandId, 'ACTOR_NOT_FOUND', 'Acteur introuvable.');

  const item = state.items[command.itemId];
  if (!item) return failure(state, command.commandId, 'ITEM_NOT_FOUND', 'Objet introuvable.');

  const constructionWorkerJob = command.constructionWorkerJobId
    ? state.constructionWorkerJobs?.[command.constructionWorkerJobId] : undefined;
  if (command.constructionWorkerJobId) {
    const site = constructionWorkerJob ? state.constructionSites?.[constructionWorkerJob.siteId] : undefined;
    const socket = constructionWorkerJob ? state.installSockets?.[constructionWorkerJob.placementSlotId] : undefined;
    const reservation = command.reservationId ? state.reservations?.[command.reservationId] : undefined;
    const sourceContainerId = item.location.kind === 'container' ? item.location.containerId : undefined;
    const destinationBag = state.containers[command.destinationContainerId];
    const path = command.constructionPathToSite;
    const pathIsValid = Array.isArray(path) && path.length >= 1 && path.every(validVector3)
      && distance(path[0], actor.position) <= actor.interactionRangeMetres + 0.75
      && !!site && distance(path[path.length - 1], site.accessPosition) <= 1.75;
    if (!constructionWorkerJob || constructionWorkerJob.phase !== 'to-staging'
        || constructionWorkerJob.actorId !== actor.id || constructionWorkerJob.itemId !== item.id
        || constructionWorkerJob.workerContainerId !== command.destinationContainerId
        || !site || !socket || socket.installedItemId || sourceContainerId !== site.stagingContainerId
        || !reservation || reservation.id !== constructionWorkerJob.reservationId
        || reservation.itemId !== item.id || reservation.quantity !== 1 || reservation.actorId !== actor.id
        || reservation.jobId !== constructionWorkerJob.id || command.reservationId !== constructionWorkerJob.reservationId
        || command.quantity !== 1 || item.quantity !== 1 || item.definitionId !== site.requiredDefinitionId
        || item.hempLimeProductProfile?.stage !== 'cured'
        || !destinationBag || destinationBag.kind !== 'basket' || destinationBag.access.policy !== 'owner'
        || destinationBag.access.ownerId !== actor.id || !pathIsValid) {
      return failure(state, command.commandId, 'CONSTRUCTION_WORKER_JOB_INVALID', 'Le ramassage ne correspond pas au bloc, au sac, à la réservation ou au trajet du constructeur.');
    }
  } else if (command.constructionPathToSite) {
    return failure(state, command.commandId, 'INVALID_COMMAND', 'Un trajet de construction nécessite un ordre de constructeur explicite.');
  }

  const haulingJob = command.haulingJobId ? state.haulingJobs?.[command.haulingJobId] : undefined;
  if (command.haulingJobId && (!haulingJob || haulingJob.workerActorId !== command.actorId || haulingJob.itemId !== item.id)) {
    return failure(state, command.commandId, 'ITEM_NOT_TRANSFERABLE', 'Le transporteur ne possède pas cet ordre de livraison.');
  }
  if (haulingJob) {
    const pickupLocationMatches = haulingJob.sourceContainerId
      ? item.location.kind === 'container' && item.location.containerId === haulingJob.sourceContainerId
      : item.location.kind === 'world';
    const pickup = haulingJob.phase === 'to-source' && pickupLocationMatches
      && command.destinationContainerId === haulingJob.workerContainerId
      && command.reservationId === haulingJob.reservationId && command.quantity === haulingJob.quantity;
    const delivery = haulingJob.phase === 'to-destination' && item.location.kind === 'container'
      && item.location.containerId === haulingJob.workerContainerId
      && command.destinationContainerId === haulingJob.destinationContainerId
      && !command.reservationId && command.quantity === haulingJob.quantity;
    if (!pickup && !delivery) return failure(state, command.commandId, 'ITEM_NOT_TRANSFERABLE', 'Le transfert ne correspond pas à la phase du transport physique.');
  }

  const definition = state.definitions[item.definitionId];
  if (!definition) return failure(state, command.commandId, 'DEFINITION_NOT_FOUND', 'Définition de catalogue absente.');
  if (command.quantity > item.quantity) return failure(state, command.commandId, 'INVALID_QUANTITY', 'Quantité demandée indisponible.');
  const reservedTotal = getReservedItemQuantity(state, item.id);
  if (command.reservationId) {
    const reservation = state.reservations?.[command.reservationId];
    if (!reservation) return failure(state, command.commandId, 'RESERVATION_NOT_FOUND', 'Réservation introuvable.');
    if (reservation.itemId !== item.id || reservation.actorId !== command.actorId || command.quantity > reservation.quantity) {
      return failure(state, command.commandId, 'RESERVATION_MISMATCH', 'La réservation ne correspond pas à cet acteur, cet item ou cette quantité.');
    }
    if (reservation.jobId && ['running', 'paused'].includes(state.workOrders?.[reservation.jobId]?.status ?? '')) {
      return failure(state, command.commandId, 'ITEM_RESERVED', 'Cet objet est verrouillé par un ordre de travail actif.');
    }
  } else if (command.quantity > item.quantity - reservedTotal) {
    return failure(state, command.commandId, 'ITEM_RESERVED', 'Cette quantité est réservée à une autre tâche.');
  }
  if (command.quantity > definition.maxStack || (definition.maxStack === 1 && command.quantity !== 1)) {
    return failure(state, command.commandId, 'INVALID_QUANTITY', 'La quantité ne respecte pas la règle d’empilement.');
  }

  const destination = state.containers[command.destinationContainerId];
  if (!destination) return failure(state, command.commandId, 'CONTAINER_NOT_FOUND', 'Conteneur de destination introuvable.');
  if (item.location.kind === 'installed' || item.location.kind === 'consumed' || item.location.kind === 'destroyed') {
    return failure(state, command.commandId, 'ITEM_NOT_TRANSFERABLE', 'Cet objet est installé ou dans un état terminal.');
  }
  if (item.location.kind === 'container' && item.location.containerId === destination.id) {
    return failure(state, command.commandId, 'ITEM_NOT_TRANSFERABLE', 'L’objet est déjà dans ce conteneur.');
  }
  if (!canAccess(command.actorId, destination.access)) {
    return failure(state, command.commandId, 'NO_ACCESS', 'Accès refusé au conteneur de destination.');
  }
  const destinationApproach = destination.interactionPosition ?? destination.position;
  if (destinationApproach && distance(actor.position, destinationApproach) > actor.interactionRangeMetres + EPSILON) {
    return failure(state, command.commandId, 'OUT_OF_RANGE', 'Le point d’accès au conteneur de destination est hors de portée.');
  }
  if (destinationApproach && !context.hasLineOfSightToContainer(actor, { ...destination, position: destinationApproach })) {
    return failure(state, command.commandId, 'NO_LINE_OF_SIGHT', 'La ligne de vue vers le point d’accès du conteneur est bloquée.');
  }

  let sourceContainer: ContainerEntity | undefined;
  if (item.location.kind === 'world') {
    const range = actor.interactionRangeMetres;
    if (!Number.isFinite(range) || range < 0 || distance(actor.position, item.location.position) > range + EPSILON) {
      return failure(state, command.commandId, 'OUT_OF_RANGE', 'L’objet est hors de portée.');
    }
    if (!context.hasLineOfSight(actor, item)) {
      return failure(state, command.commandId, 'NO_LINE_OF_SIGHT', 'La ligne de vue vers l’objet est bloquée.');
    }
  } else {
    sourceContainer = state.containers[item.location.containerId];
    if (!sourceContainer) return failure(state, command.commandId, 'CONTAINER_NOT_FOUND', 'Conteneur source introuvable.');
    if (!sourceContainer.itemIds.includes(item.id)) {
      return failure(state, command.commandId, 'WORLD_INVARIANT_FAILED', 'Le conteneur source ne référence pas cet objet.');
    }
    if (!canAccess(command.actorId, sourceContainer.access)) {
      return failure(state, command.commandId, 'NO_ACCESS', 'Accès refusé au conteneur source.');
    }
    const sourceInteractionPosition = sourceContainer.interactionPosition ?? sourceContainer.position;
    if (sourceInteractionPosition && distance(actor.position, sourceInteractionPosition) > actor.interactionRangeMetres + EPSILON) {
      return failure(state, command.commandId, 'OUT_OF_RANGE', 'Le conteneur source est hors de portée.');
    }
    if (sourceInteractionPosition && !context.hasLineOfSightToContainer(actor, { ...sourceContainer, position: sourceInteractionPosition })) {
      return failure(state, command.commandId, 'NO_LINE_OF_SIGHT', 'La ligne de vue vers le conteneur source est bloquée.');
    }
  }

  if (item.ownerId && item.ownerId !== actor.id
      && !context.canTransferOwnedItem?.(actor, item, sourceContainer, destination)) {
    return failure(state, command.commandId, 'NO_ACCESS', 'Le transfert nécessite une délégation ou une autorisation explicite du propriétaire.');
  }

  if (destination.allowedTags?.length && !definition.tags.some(tag => destination.allowedTags?.includes(tag))) {
    return failure(state, command.commandId, 'TAG_NOT_ACCEPTED', 'Le conteneur refuse cette catégorie d’objet.');
  }

  const destinationLoad = getContainerLoad(state, destination.id);
  if (!destinationLoad) return failure(state, command.commandId, 'WORLD_INVARIANT_FAILED', 'Contenu de destination incohérent.');
  const movedMass = (item.massKgPerUnit ?? definition.unitMassKg) * command.quantity;
  const movedVolume = definition.unitVolumeLitres * command.quantity;
  const reservedOutput = getReservedOutputCapacity(state, destination.id);
  const reservedHaul = getReservedHaulCapacity(state, destination.id, haulingJob?.id);
  if (destinationLoad.massKg + reservedOutput.massKg + reservedHaul.massKg + movedMass > destination.capacityMassKg + EPSILON) {
    return failure(state, command.commandId, 'CAPACITY_MASS_EXCEEDED', 'La capacité de masse restante est réservée à une production.');
  }
  if (destinationLoad.volumeLitres + reservedOutput.volumeLitres + reservedHaul.volumeLitres + movedVolume > destination.capacityVolumeLitres + EPSILON) {
    return failure(state, command.commandId, 'CAPACITY_VOLUME_EXCEEDED', 'La capacité de volume restante est réservée à une production.');
  }
  if (destinationLoad.slots + reservedOutput.slots + reservedHaul.slots + 1 > destination.maxSlots) {
    return failure(state, command.commandId, 'CAPACITY_SLOTS_EXCEEDED', 'Les emplacements restants sont réservés à une production.');
  }

  const isSplit = command.quantity < item.quantity;
  const movedItemId = isSplit ? splitId(item.id, command.commandId) : item.id;
  if (isSplit && (!validId(movedItemId) || state.items[movedItemId])) {
    return failure(state, command.commandId, 'ITEM_ID_CONFLICT', 'L’identifiant déterministe de la pile fractionnée est invalide ou existe déjà.');
  }

  const nextItems: Record<string, ItemEntity> = { ...state.items };
  const nextContainers: Record<string, ContainerEntity> = { ...state.containers };
  const previousLocation: ItemLocation = item.location.kind === 'world'
    ? { kind: 'world', zoneId: item.location.zoneId, position: { ...item.location.position } }
    : { kind: 'container', containerId: item.location.containerId };

  if (sourceContainer) {
    if (isSplit) {
      nextItems[item.id] = { ...item, quantity: item.quantity - command.quantity, version: item.version + 1 };
    } else {
      nextContainers[sourceContainer.id] = {
        ...sourceContainer,
        itemIds: sourceContainer.itemIds.filter(id => id !== item.id),
        version: sourceContainer.version + 1,
      };
    }
  } else if (isSplit) {
    nextItems[item.id] = { ...item, quantity: item.quantity - command.quantity, version: item.version + 1 };
  }

  nextItems[movedItemId] = isSplit
    ? {
        ...item,
        id: movedItemId,
        quantity: command.quantity,
        location: { kind: 'container', containerId: destination.id },
        parentStackId: item.id,
        version: 0,
      }
    : {
        ...item,
        quantity: command.quantity,
        location: { kind: 'container', containerId: destination.id },
        version: item.version + 1,
      };

  const currentDestination = nextContainers[destination.id];
  nextContainers[destination.id] = {
    ...currentDestination,
    itemIds: [...currentDestination.itemIds, movedItemId],
    version: currentDestination.version + 1,
  };

  const nextWorldVersion = state.worldVersion + 1;
  const event: PhysicalWorldEvent = {
    schemaVersion: 1,
    eventId: `event:${command.commandId}:0`,
    commandId: command.commandId,
    sequence: state.events.length + 1,
    worldTick: state.worldTick,
    type: previousLocation.kind === 'world' ? 'ItemPickedUp' : 'ItemTransferred',
    actorId: actor.id,
    itemId: movedItemId,
    quantity: command.quantity,
    ...(command.haulingJobId ? { haulingJobId: command.haulingJobId } : {}),
    ...(constructionWorkerJob ? { jobId: constructionWorkerJob.id,
      entityIds: [item.id, command.destinationContainerId, constructionWorkerJob.siteId, constructionWorkerJob.placementSlotId, constructionWorkerJob.id] } : {}),
    from: previousLocation,
    to: { kind: 'container', containerId: destination.id },
  };
  const receipt: CommandReceipt = {
    commandId: command.commandId,
    success: true,
    eventIds: [event.eventId],
    resultingWorldVersion: nextWorldVersion,
    commandFingerprint,
    movedItemId,
    movedQuantity: command.quantity,
  };
  const nextReservations: Record<string, ItemReservation> = { ...(state.reservations ?? {}) };
  if (command.reservationId && !constructionWorkerJob) {
    const reservation = nextReservations[command.reservationId];
    if (reservation) {
      const remaining = reservation.quantity - command.quantity;
      if (remaining > 0) nextReservations[command.reservationId] = { ...reservation, quantity: remaining };
      else delete nextReservations[command.reservationId];
    }
  }
  const nextConstructionWorkerJobs = constructionWorkerJob && command.constructionPathToSite ? {
    ...(state.constructionWorkerJobs ?? {}),
    [constructionWorkerJob.id]: {
      ...constructionWorkerJob, phase: 'to-site' as const,
      path: [...command.constructionPathToSite], pathIndex: command.constructionPathToSite.length > 1 ? 1 : command.constructionPathToSite.length,
      updatedTick: state.worldTick, version: constructionWorkerJob.version + 1, blockedReason: undefined,
    },
  } : state.constructionWorkerJobs;
  const nextHaulingJobs = command.haulingJobId && haulingJob
    ? { ...(state.haulingJobs ?? {}), [haulingJob.id]: {
      ...haulingJob,
      itemId: movedItemId,
      quantity: command.quantity,
      phase: previousLocation.kind === 'container' && previousLocation.containerId === haulingJob.workerContainerId
        ? 'completed' as const : 'to-destination' as const,
      pathIndex: 1,
      updatedTick: state.worldTick,
      version: haulingJob.version + 1,
      blockedReason: undefined, resumePhase: undefined,
    } }
    : state.haulingJobs;
  // Any physical departure from a market shelf (customer purchase or courier
  // supply pickup) must reduce the corresponding listing in the same atomic
  // transfer. Otherwise a partial stack split would leave a listing larger than
  // the remaining shelf lot and fail the world invariant check.
  let nextCommerce = state.commerce;
  if (sourceContainer?.kind === 'market') {
    const listing = Object.values(state.commerce?.listings ?? {}).find(candidate => candidate.itemId === item.id);
    if (listing && state.commerce) {
      const remainingListed = Math.max(0, listing.quantity - command.quantity);
      const listings = { ...state.commerce.listings };
      if (remainingListed === 0) delete listings[listing.id];
      else listings[listing.id] = { ...listing, quantity: remainingListed, version: listing.version + 1 };
      nextCommerce = { ...state.commerce, listings };
    }
  }
  const nextState: PhysicalWorldState = {
    ...state,
    worldVersion: nextWorldVersion,
    items: nextItems,
    containers: nextContainers,
    reservations: nextReservations,
    ...(nextHaulingJobs ? { haulingJobs: nextHaulingJobs } : {}),
    ...(nextConstructionWorkerJobs ? { constructionWorkerJobs: nextConstructionWorkerJobs } : {}),
    ...(nextCommerce ? { commerce: nextCommerce } : {}),
    receipts: { ...state.receipts, [command.commandId]: receipt },
    events: [...state.events, event],
  };

  const invariantErrors = validatePhysicalWorldInvariants(nextState);
  if (invariantErrors.length) {
    return failure(state, command.commandId, 'WORLD_INVARIANT_FAILED', invariantErrors.join('; '));
  }

  return { ok: true, state: nextState, receipt };
}
