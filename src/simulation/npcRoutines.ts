import type { VillageRoadId, RoadPoint } from './roadNetwork';
import { isVillageWalkablePoint } from './villageLayout';

export interface RoutinePose { x: number; z: number; yaw: number; speed: number; }
type CrowdPosition = { id: string; x: number; z: number };
const activeCrowdPositions = new Map<string, CrowdPosition>();
let crowdSnapshot: CrowdPosition[] = [];
let crowdFrameToken = Number.NaN;
const workSupplyCache = new Map<string, RoadPoint>();

function beginCrowdFrame(frameToken: number): void {
  if (!Number.isFinite(frameToken) || frameToken === crowdFrameToken) return;
  crowdFrameToken = frameToken;
  crowdSnapshot = [...activeCrowdPositions.values()].sort((a, b) => a.id.localeCompare(b.id, 'en'));
}

function getWorkSupplyPoint(station: RoadPoint, residentId: string): RoadPoint {
  const key = `${residentId}:${station[0].toFixed(3)}:${station[1].toFixed(3)}`;
  const cached = workSupplyCache.get(key);
  if (cached) return cached;
  const seed = residentId.split('').reduce((value, char) => (value * 31 + char.charCodeAt(0)) | 0, 0);
  const startAngle = ((seed >>> 0) % 6283) / 1000;
  const segmentIsWalkable = (end: RoadPoint): boolean => {
    const distance = Math.hypot(end[0] - station[0], end[1] - station[1]);
    const samples = Math.max(2, Math.ceil(distance / 0.18));
    for (let index = 1; index <= samples; index++) {
      const alpha = index / samples;
      const point: RoadPoint = [
        station[0] + (end[0] - station[0]) * alpha,
        station[1] + (end[1] - station[1]) * alpha,
      ];
      if (!isVillageWalkablePoint(point, 0.32)) return false;
    }
    return true;
  };
  let point: RoadPoint = station;
  // Use a proper loading apron where space permits. Every intermediate sample
  // is tested, not only the endpoint, so the fetch animation cannot cut through
  // a wall, road shoulder, or crop collider.
  for (const radius of [1.18, 1.38, 1.58, 1.8]) {
    const count = 12;
    for (let step = 0; step < count; step++) {
      const angle = startAngle + step * Math.PI * 2 / count;
      const candidate: RoadPoint = [station[0] + Math.cos(angle) * radius, station[1] + Math.sin(angle) * radius];
      if (segmentIsWalkable(candidate)) { point = candidate; break; }
    }
    if (point !== station) break;
  }
  // Tight legacy workshops keep a smaller but still checked apron.
  if (point === station) {
    for (const radius of [0.72, 0.88, 1.0]) {
      for (let step = 0; step < 8; step++) {
        const angle = startAngle + step * Math.PI / 4;
        const candidate: RoadPoint = [station[0] + Math.cos(angle) * radius, station[1] + Math.sin(angle) * radius];
        if (segmentIsWalkable(candidate)) { point = candidate; break; }
      }
      if (point !== station) break;
    }
  }
  workSupplyCache.set(key, point);
  return point;
}

/** A short, collision-checked fetch / carry / operate / return loop around the assigned workshop. */
export function residentRoutinePose(
  station: RoadPoint,
  village: VillageRoadId,
  residentId: string,
  elapsedSeconds: number,
  activity: string,
  profession = '',
  taskElapsedSeconds = elapsedSeconds,
): RoutinePose {
  let seed = 0;
  for (let i = 0; i < residentId.length; i += 1) seed = (seed * 31 + residentId.charCodeAt(i)) | 0;
  const phase = ((seed >>> 0) % 6283) / 1000 + (village === 'hautes_tiges' ? 1.1 : village === 'val_morne' ? .4 : 0);
  const normalized = activity.toLocaleLowerCase('fr');
  const supply = getWorkSupplyPoint(station, residentId);
  const elapsed = Math.max(0, Number.isFinite(elapsedSeconds) ? elapsedSeconds : 0);
  const stageElapsed = Math.max(0, Number.isFinite(taskElapsedSeconds) ? taskElapsedSeconds : 0);
  const travelPhase = Math.max(0, Math.min(1, stageElapsed / 4.5));
  const ease = travelPhase * travelPhase * (3 - 2 * travelPhase);

  if (/récupère|va chercher/.test(normalized)) {
    // First collect the reserved inputs at the nearby stock point. The next
    // task stage carries them back to the workshop, keeping the route reversible.
    return {
      x: station[0] + (supply[0] - station[0]) * ease,
      z: station[1] + (supply[1] - station[1]) * ease,
      yaw: Math.atan2(supply[0] - station[0], supply[1] - station[1]),
      speed: travelPhase < .96 ? .18 : 0,
    };
  }
  if (/transporte les matières premières vers/.test(normalized)) {
    return {
      x: supply[0] + (station[0] - supply[0]) * ease,
      z: supply[1] + (station[1] - supply[1]) * ease,
      yaw: Math.atan2(station[0] - supply[0], station[1] - supply[1]),
      speed: travelPhase < .96 ? .2 : 0,
    };
  }
  if (/transporte les produits finis depuis|transporte les produits vers/.test(normalized)) {
    return {
      x: station[0] + (supply[0] - station[0]) * ease,
      z: station[1] + (supply[1] - station[1]) * ease,
      yaw: Math.atan2(supply[0] - station[0], supply[1] - station[1]),
      speed: travelPhase < .96 ? .2 : 0,
    };
  }
  if (/range .* (étal|réserve)/.test(normalized)) {
    return { x: supply[0], z: supply[1], yaw: phase + Math.PI, speed: 0 };
  }

  const resting = /dort|repose|pause|mange|discute|échange/.test(normalized);
  const moving = !resting && /travaille|prépare|fabrique|apprend|entretient|extrait|alimente|surveille|sépare|récolte|composte|répare/.test(normalized);
  if (!moving) return { x: station[0], z: station[1], yaw: phase, speed: 0 };
  const cycle = elapsed * .32 + phase;
  let radiusX = .42; let radiusZ = .27;
  if (/cultivateur|teilleur|carrier|macon/.test(profession)) { radiusX = .48; radiusZ = .16; }
  else if (/fileuse|tisserand|cordier|tailleur|papetier/.test(profession)) { radiusX = .22; radiusZ = .14; }
  else if (/marchand|tavernier/.test(profession)) { radiusX = .31; radiusZ = .24; }
  const target: RoadPoint = [station[0] + Math.cos(cycle) * radiusX, station[1] + Math.sin(cycle * .82) * radiusZ];
  const [x, z] = projectRoutinePoint(station, target);
  const dx = x - station[0]; const dz = z - station[1];
  return { x, z, yaw: Math.atan2(dx, dz), speed: Math.hypot(dx, dz) > .04 ? .08 : 0 };
}

/** Projects a local work-loop target away from roads, walls, and crop plot colliders. */
function projectRoutinePoint(station: RoadPoint, target: RoadPoint): RoadPoint {
  if (isVillageWalkablePoint(target, 0.34)) return target;
  let best: RoadPoint | null = null; let bestDistance = Number.POSITIVE_INFINITY;
  const preferredAngle = Math.atan2(target[1] - station[1], target[0] - station[0]);
  for (const radius of [.2, .32, .44, .56, .68]) {
    for (let step = 0; step < 20; step++) {
      const angle = preferredAngle + (step - 9.5) * (Math.PI * 2 / 20);
      const candidate: RoadPoint = [station[0] + Math.cos(angle) * radius, station[1] + Math.sin(angle) * radius];
      if (!isVillageWalkablePoint(candidate, .34)) continue;
      const distance = Math.hypot(candidate[0] - target[0], candidate[1] - target[1]);
      if (distance < bestDistance) { best = candidate; bestDistance = distance; }
    }
    if (best) break;
  }
  return best ?? station;
}

export function resolveLocalCrowdSeparation<T extends { id: string; x: number; z: number }>(actors: readonly T[], minimumDistance = 1.15): Map<string, RoadPoint> {
  const offsets = new Map<string, [number, number]>();
  for (const actor of actors) offsets.set(actor.id, [0, 0]);
  for (let i = 0; i < actors.length; i++) for (let j = i + 1; j < actors.length; j++) {
    const a = actors[i]; const b = actors[j];
    let dx = a.x - b.x; let dz = a.z - b.z; let distance = Math.hypot(dx, dz);
    if (distance >= minimumDistance) continue;
    if (distance < .001) { dx = (i % 2 ? 1 : -1) * .5; dz = (j % 2 ? 1 : -1) * .5; distance = Math.hypot(dx, dz); }
    const push = (minimumDistance - distance) * .5 / distance;
    const ao = offsets.get(a.id)!; const bo = offsets.get(b.id)!;
    ao[0] += dx * push; ao[1] += dz * push; bo[0] -= dx * push; bo[1] -= dz * push;
  }
  return new Map([...offsets].map(([id, offset]) => [id, [offset[0], offset[1]] as const]));
}

/** Reciprocal avoidance against a single stable crowd snapshot shared by both district renderers. */
export function updateResidentCrowdCorrection(id: string, x: number, z: number, minimumDistance = 1.08, frameToken?: number): RoadPoint {
  if (!id || !Number.isFinite(x) || !Number.isFinite(z)) return [0, 0];
  if (Number.isFinite(frameToken)) beginCrowdFrame(frameToken as number);
  const neighbours = Number.isFinite(frameToken) ? crowdSnapshot : [...activeCrowdPositions.values()];
  const frozenSelf = Number.isFinite(frameToken) ? crowdSnapshot.find(position => position.id === id) : undefined;
  const originX = frozenSelf?.x ?? x; const originZ = frozenSelf?.z ?? z;
  let offsetX = 0; let offsetZ = 0;
  const minimum = Number.isFinite(minimumDistance) ? Math.max(.1, minimumDistance) : 1.08;
  for (const other of neighbours) {
    if (other.id === id) continue;
    let dx = originX - other.x; let dz = originZ - other.z;
    const distance = Math.hypot(dx, dz);
    if (distance >= minimum) continue;
    if (distance < .001) {
      const first = id < other.id ? id : other.id; const second = id < other.id ? other.id : id;
      let seed = 0; const key = `${first}:${second}`;
      for (let index = 0; index < key.length; index++) seed = (seed * 31 + key.charCodeAt(index)) | 0;
      const angle = ((seed >>> 0) % 6283) / 1000; const sign = id === first ? 1 : -1;
      offsetX += Math.cos(angle) * sign * minimum * .5; offsetZ += Math.sin(angle) * sign * minimum * .5;
      continue;
    }
    const penetration = (minimum - distance) * .5 / distance;
    offsetX += dx * penetration; offsetZ += dz * penetration;
  }
  const magnitude = Math.hypot(offsetX, offsetZ); const maxOffset = Math.max(.42, minimum * .5);
  if (magnitude > maxOffset) { offsetX *= maxOffset / magnitude; offsetZ *= maxOffset / magnitude; }
  activeCrowdPositions.set(id, { id, x, z });
  return [offsetX, offsetZ];
}

export function resolveResidentCrowdTarget(origin: RoadPoint, correction: RoadPoint, clearance = .34): RoadPoint {
  const magnitude = Math.hypot(correction[0], correction[1]);
  if (!Number.isFinite(magnitude) || magnitude < 1e-4) return origin;
  for (const scale of [1, .78, .56, .34, .18]) {
    const candidate: RoadPoint = [origin[0] + correction[0] * scale, origin[1] + correction[1] * scale];
    if (isVillageWalkablePoint(candidate, clearance)) return candidate;
  }
  const angle = Math.atan2(correction[1], correction[0]); const radius = Math.min(.42, magnitude);
  for (let step = 1; step <= 8; step++) for (const sign of [-1, 1]) {
    const candidate: RoadPoint = [origin[0] + Math.cos(angle + step * Math.PI / 4 * sign) * radius, origin[1] + Math.sin(angle + step * Math.PI / 4 * sign) * radius];
    if (isVillageWalkablePoint(candidate, clearance)) return candidate;
  }
  return origin;
}

export function releaseResidentCrowdActor(id: string): void { activeCrowdPositions.delete(id); }
