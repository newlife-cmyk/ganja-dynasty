/**
 * Read-only projection of workshop work orders onto their physical loading bays.
 * It deliberately does not infer or create inventory: only residents' persisted
 * workTask records determine whether a bay is active.
 */
import type { Resident } from './villages';

export type WorkshopYardStage = 'collecting' | 'hauling_in' | 'operating' | 'hauling_out';
export type WorkshopYardStatus = 'active' | 'waiting' | 'unassigned';

export interface WorkshopYardActivity {
  workshopId: string;
  status: WorkshopYardStatus;
  assignedWorkers: number;
  activeWorkers: number;
  stage: WorkshopYardStage | null;
  label: string;
  detail: string;
}

const WORKSHOP_ROLES: Readonly<Record<string, readonly string[]>> = Object.freeze({
  'br-weaving-workshop': ['fileuse', 'tisserand'],
  'br-rope-workshop': ['cordier'],
  'br-bakery-workshop': ['boulanger', 'meunier', 'tavernier'],
  'br-lime-workshop': ['carrier'],
});

const STAGE_ORDER: readonly WorkshopYardStage[] = [
  'collecting', 'hauling_in', 'operating', 'hauling_out',
];

const STAGE_LABEL: Readonly<Record<WorkshopYardStage, string>> = {
  collecting: 'COLLECTE DES MATIÈRES',
  hauling_in: 'ACHEMINEMENT EN COURS',
  operating: 'ATELIER EN PRODUCTION',
  hauling_out: 'SORTIE DES PRODUITS',
};

export function deriveWorkshopYardActivities(residents: readonly Resident[]): Record<string, WorkshopYardActivity> {
  return Object.fromEntries(Object.entries(WORKSHOP_ROLES).map(([workshopId, roles]) => {
    const assigned = residents.filter(resident =>
      resident.village === 'basse_rive' && roles.includes(resident.profession),
    );
    const tasks = assigned.map(resident => resident.workTask).filter((task): task is NonNullable<Resident['workTask']> => !!task);
    const stage = STAGE_ORDER.find(candidate => tasks.some(task => task.stage === candidate)) ?? null;
    const status: WorkshopYardStatus = tasks.length ? 'active' : assigned.length ? 'waiting' : 'unassigned';
    const label = status === 'active' ? 'ACTIVITÉ' : status === 'waiting' ? 'EN ATTENTE' : 'SANS ÉQUIPE';
    const detail = stage ? `${STAGE_LABEL[stage]} · ${tasks.length} TÂCHE(S)` : `${assigned.length} POSTE(S) AFFECTÉ(S)`;
    return [workshopId, {
      workshopId, status, assignedWorkers: assigned.length, activeWorkers: tasks.length,
      stage, label, detail,
    } satisfies WorkshopYardActivity];
  }));
}
