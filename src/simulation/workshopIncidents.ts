import type { VillageKey } from './villages';

/** Explicit, deterministic workshop outage used by scenario simulation and QA. */
export type WorkshopFacility = 'mill' | 'bakery';
export type WorkshopIncidentCause = 'mechanical_failure' | 'maintenance' | 'fuel_shortage' | 'weather_damage';

export interface WorkshopIncident {
  id: string;
  village: VillageKey;
  facility: WorkshopFacility;
  startDay: number;
  startHour: number;
  /** Elapsed simulated hours until automatic repair / return to service. */
  durationHours: number;
  cause: WorkshopIncidentCause;
}

export interface WorkshopIncidentTransition {
  incident: WorkshopIncident;
  transition: 'started' | 'repaired';
}

export interface FoodReservePlan {
  population: number;
  repairHours: number;
  repairDays: number;
  dailyMeals: number;
  dailyBreadDemand: number;
  dailyFlourDemand: number;
  ovenDailyCapacity: number;
  millDailyCapacity: number;
  recoveryDaysAfterBakeryRepair: number | null;
  requiredBreadForBakeryOutage: number;
  requiredFlourForMillOutage: number;
  requiredGrainForMillOutage: number;
}

const VILLAGES = new Set<VillageKey>(['val_morne', 'basse_rive', 'hautes_tiges']);
const FACILITIES = new Set<WorkshopFacility>(['mill', 'bakery']);
const CAUSES = new Set<WorkshopIncidentCause>(['mechanical_failure', 'maintenance', 'fuel_shortage', 'weather_damage']);
const MAX_INCIDENT_HOURS = 24 * 30;

export function toAbsoluteHour(day: number, hour: number): number {
  return (day - 1) * 24 + hour;
}

export function fromAbsoluteHour(value: number): { day: number; hour: number } {
  const absolute = Math.max(0, Math.floor(value));
  return { day: Math.floor(absolute / 24) + 1, hour: absolute % 24 };
}

export function isWorkshopIncidentSchedule(value: unknown): value is readonly WorkshopIncident[] {
  if (!Array.isArray(value)) return false;
  const ids = new Set<string>();
  const sorted: WorkshopIncident[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') return false;
    const incident = raw as Partial<WorkshopIncident>;
    if (typeof incident.id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,119}$/.test(incident.id) || ids.has(incident.id)) return false;
    if (!VILLAGES.has(incident.village as VillageKey) || !FACILITIES.has(incident.facility as WorkshopFacility) || !CAUSES.has(incident.cause as WorkshopIncidentCause)) return false;
    if (!Number.isSafeInteger(incident.startDay) || Number(incident.startDay) < 1) return false;
    if (!Number.isSafeInteger(incident.startHour) || Number(incident.startHour) < 0 || Number(incident.startHour) > 23) return false;
    if (!Number.isSafeInteger(incident.durationHours) || Number(incident.durationHours) < 1 || Number(incident.durationHours) > MAX_INCIDENT_HOURS) return false;
    ids.add(incident.id);
    sorted.push(incident as WorkshopIncident);
  }
  sorted.sort((a, b) => toAbsoluteHour(a.startDay, a.startHour) - toAbsoluteHour(b.startDay, b.startHour));
  // Track the end of the latest interval per village/facility. Comparing only
  // adjacent sorted entries is insufficient when a different facility's
  // incident is interleaved between two overlapping intervals.
  const lastEndByFacility = new Map<string, number>();
  for (const incident of sorted) {
    const key = `${incident.village}:${incident.facility}`;
    const start = toAbsoluteHour(incident.startDay, incident.startHour);
    const previousEnd = lastEndByFacility.get(key);
    if (previousEnd !== undefined && start < previousEnd) return false;
    lastEndByFacility.set(key, start + incident.durationHours);
  }
  return true;
}

export function assertValidWorkshopIncidentSchedule(value: unknown): asserts value is readonly WorkshopIncident[] {
  if (!isWorkshopIncidentSchedule(value)) {
    throw new TypeError('Planning d’incidents d’atelier invalide : identifiants, dates, durées ou chevauchements incorrects.');
  }
}

export function getActiveWorkshopIncident(
  incidents: readonly WorkshopIncident[] | undefined,
  village: VillageKey,
  facility: WorkshopFacility,
  day: number,
  hour: number,
): WorkshopIncident | null {
  if (!incidents?.length) return null;
  const now = toAbsoluteHour(day, hour);
  return incidents.find(incident => {
    if (incident.village !== village || incident.facility !== facility) return false;
    const start = toAbsoluteHour(incident.startDay, incident.startHour);
    return now >= start && now < start + incident.durationHours;
  }) ?? null;
}

export function getWorkshopIncidentTransitions(
  incidents: readonly WorkshopIncident[] | undefined,
  day: number,
  hour: number,
): WorkshopIncidentTransition[] {
  if (!incidents?.length) return [];
  const now = toAbsoluteHour(day, hour);
  const transitions: WorkshopIncidentTransition[] = [];
  for (const incident of incidents) {
    const start = toAbsoluteHour(incident.startDay, incident.startHour);
    if (start === now) transitions.push({ incident, transition: 'started' });
    if (start + incident.durationHours === now) transitions.push({ incident, transition: 'repaired' });
  }
  return transitions;
}

/**
 * Calculates an outage reserve from household meal demand and real workshop
 * throughput. One loaf provides four portions; one flour sack produces three
 * loaves. A mill outage needs flour/grain coverage while a bakery outage needs
 * ready bread. Bakery recovery time is included so the oven can rebuild the
 * emergency reserve after restart instead of immediately returning to zero.
 */
export function calculateFoodReservePlan(
  population: number,
  repairHours: number,
  options: { ovenBatchesPerDay?: number; loavesPerOvenBatch?: number; millFlourBatchesPerDay?: number; currentBreadStock?: number } = {},
): FoodReservePlan {
  if (!Number.isSafeInteger(population) || population < 1) throw new RangeError('La population doit être un entier positif.');
  if (!Number.isSafeInteger(repairHours) || repairHours < 1) throw new RangeError('La durée de réparation doit être un nombre entier d’heures positif.');
  // The effective throughput includes staffed batches and the aggregate bakery batches retained by the hybrid simulation.
  const ovenBatchesPerDay = options.ovenBatchesPerDay ?? 8;
  const loavesPerOvenBatch = options.loavesPerOvenBatch ?? 3;
  const millFlourBatchesPerDay = options.millFlourBatchesPerDay ?? 8;
  if (![ovenBatchesPerDay, loavesPerOvenBatch, millFlourBatchesPerDay].every(value => Number.isSafeInteger(value) && value > 0)) {
    throw new RangeError('Les capacités du four et du moulin doivent être des entiers positifs.');
  }
  const dailyMeals = population * 3;
  const dailyBreadDemand = Math.ceil(population / 4) * 3;
  const dailyFlourDemand = Math.ceil(dailyBreadDemand / loavesPerOvenBatch);
  const repairDays = Math.ceil(repairHours / 24);
  const ovenDailyCapacity = ovenBatchesPerDay * loavesPerOvenBatch;
  const dailySurplusCapacity = Math.max(0, ovenDailyCapacity - dailyBreadDemand);
  const recoveryDaysAfterBakeryRepair = dailySurplusCapacity > 0
    ? Math.ceil((dailyBreadDemand * repairDays) / dailySurplusCapacity)
    : null;
  // Protect the repair window plus one complete day of operational margin.
  const coverageDays = repairDays + 1;
  const currentBreadStock = options.currentBreadStock ?? 0;
  if (!Number.isSafeInteger(currentBreadStock) || currentBreadStock < 0) throw new RangeError('Le stock de pain actuel doit être un entier positif ou nul.');
  const breadEquivalentGap = Math.max(0, dailyBreadDemand * coverageDays - currentBreadStock);
  const requiredFlourForMillOutage = Math.ceil(breadEquivalentGap / loavesPerOvenBatch);
  return {
    population,
    repairHours,
    repairDays,
    dailyMeals,
    dailyBreadDemand,
    dailyFlourDemand,
    ovenDailyCapacity,
    millDailyCapacity: millFlourBatchesPerDay,
    recoveryDaysAfterBakeryRepair,
    requiredBreadForBakeryOutage: dailyBreadDemand * coverageDays,
    requiredFlourForMillOutage,
    requiredGrainForMillOutage: requiredFlourForMillOutage * 2,
  };
}
