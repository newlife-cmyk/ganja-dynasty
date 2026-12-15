import { ROAD_EDGES } from '../../simulation/roadNetwork';
import type { PlayCanvasShipmentSnapshot } from './playCanvasWorldSnapshot';

export interface PlayCanvasShipmentPose {
  shipmentId: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  progressRatio: number;
  travelledMetres: number;
  totalRouteMetres: number;
  segmentIndex: number;
}

interface RouteSegment {
  start: readonly [number, number];
  end: readonly [number, number];
  length: number;
  heading: number;
  edgeIndex: number;
}

const distance = (
  a: readonly [number, number],
  b: readonly [number, number],
): number => Math.hypot(b[0] - a[0], b[1] - a[1]);

/**
 * Resolve the authoritative cart path from the shipment's persisted A* edge IDs
 * and direction flags. The renderer never searches for another road path.
 */
export function getPlayCanvasShipmentPose(
  shipment: PlayCanvasShipmentSnapshot,
  surfaceY: number,
): PlayCanvasShipmentPose | null {
  if (!Number.isFinite(shipment.progress) || !Number.isFinite(shipment.duration)
      || shipment.duration <= 0 || shipment.roadEdgeIds.length === 0
      || shipment.roadEdgeIds.length !== shipment.roadDirections.length) return null;

  const segments: RouteSegment[] = [];
  for (let edgeIndex = 0; edgeIndex < shipment.roadEdgeIds.length; edgeIndex += 1) {
    const edge = ROAD_EDGES.find(candidate => candidate.id === shipment.roadEdgeIds[edgeIndex]);
    if (!edge) return null;
    const points = shipment.roadDirections[edgeIndex] ? edge.points : [...edge.points].reverse();
    for (let pointIndex = 1; pointIndex < points.length; pointIndex += 1) {
      const start = points[pointIndex - 1];
      const end = points[pointIndex];
      const length = distance(start, end);
      if (length <= 1e-6) continue;
      segments.push({
        start,
        end,
        length,
        heading: Math.atan2(end[0] - start[0], end[1] - start[1]),
        edgeIndex,
      });
    }
  }
  if (segments.length === 0) return null;

  const totalRouteMetres = segments.reduce((sum, segment) => sum + segment.length, 0);
  if (!Number.isFinite(totalRouteMetres) || totalRouteMetres <= 1e-6) return null;
  const progressRatio = Math.max(0, Math.min(1, shipment.progress / shipment.duration));
  const travelledMetres = totalRouteMetres * progressRatio;
  let remaining = travelledMetres;
  let chosen = segments[segments.length - 1];
  let localRatio = 1;

  for (const segment of segments) {
    chosen = segment;
    if (remaining <= segment.length) {
      localRatio = remaining / segment.length;
      break;
    }
    remaining -= segment.length;
  }

  const x = chosen.start[0] + (chosen.end[0] - chosen.start[0]) * localRatio;
  const z = chosen.start[1] + (chosen.end[1] - chosen.start[1]) * localRatio;
  return {
    shipmentId: shipment.id,
    x,
    y: surfaceY,
    z,
    yaw: chosen.heading,
    progressRatio,
    travelledMetres,
    totalRouteMetres,
    segmentIndex: chosen.edgeIndex,
  };
}
