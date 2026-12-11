import { advancePhysicalWorldTick, type PhysicalWorldState } from './physicalWorldCore';
import { executePhysicalWorldDomainCommand, type PhysicalWorldDomainContext } from './physicalWorldCommands';

export interface PhysicalAutomationFailure {
  jobId: string;
  code: string;
  message: string;
}

export interface PhysicalAutomationTickResult {
  state: PhysicalWorldState;
  advanced: boolean;
  completedJobIds: readonly string[];
  failures: readonly PhysicalAutomationFailure[];
}

/**
 * Advances one logical world tick and lets registered workstation automation
 * commit every due work order. Job ordering is stable so replays produce the
 * same command sequence and item IDs. A failed commit remains reserved/running
 * and is retried on the next tick; it is never silently converted into output.
 */
export function advancePhysicalWorldWithAutomation(
  source: PhysicalWorldState,
  context: PhysicalWorldDomainContext,
): PhysicalAutomationTickResult {
  let state = advancePhysicalWorldTick(source, 1);
  if (state === source) {
    return { state: source, advanced: false, completedJobIds: [], failures: [] };
  }

  const completedJobIds: string[] = [];
  const failures: PhysicalAutomationFailure[] = [];
  const dueJobs = Object.values(state.workOrders ?? {})
    .filter(job => job.status === 'running' && job.dueTick <= state.worldTick)
    .sort((a, b) => a.dueTick - b.dueTick || a.id.localeCompare(b.id));

  for (const job of dueJobs) {
    const machineActorId = `automation:${job.workstationId}`;
    if (!state.actors[machineActorId]) {
      failures.push({ jobId: job.id, code: 'AUTOMATION_ACTOR_MISSING', message: `Aucun acteur d’automatisation enregistré pour ${job.workstationId}.` });
      continue;
    }
    const commandId = `automation:complete:${job.id}:${state.worldTick}:${state.worldVersion}`;
    const result = executePhysicalWorldDomainCommand(state, {
      type: 'complete-recipe',
      commandId,
      actorId: machineActorId,
      workstationId: job.workstationId,
      recipeId: job.recipeId,
      jobId: job.id,
      batchCount: job.batchCount,
      expectedWorldVersion: state.worldVersion,
    }, context);
    if (!result.ok) {
      failures.push({ jobId: job.id, code: result.error.code, message: result.error.message });
      continue;
    }
    state = result.state;
    completedJobIds.push(job.id);
  }

  return { state, advanced: true, completedJobIds, failures };
}
