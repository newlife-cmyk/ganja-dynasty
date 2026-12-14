import { describe, expect, it } from 'vitest';
import { ROAD_EDGES } from '../simulation/roadNetwork';
import type { PlayCanvasShipmentSnapshot } from '../engine/playcanvas/playCanvasWorldSnapshot';
import { getPlayCanvasShipmentPose } from '../engine/playcanvas/playCanvasShipmentPath';

const makeShipment = (
  roadEdgeIds: readonly string[],
  roadDirections: readonly boolean[],
  progress = 0,
  duration = 10,
): PlayCanvasShipmentSnapshot => ({
  id: 'shipment:playcanvas-test',
  from: 'basse_rive',
  to: 'val_morne',
  good: 'ble',
  amount: 12,
  progress,
  duration,
  returning: false,
  roadDistance: 1,
  roadEdgeIds,
  roadDirections,
});

describe('PlayCanvas shipment route projection', () => {
  it('uses the persisted A* edge path and places the cart at the route origin', () => {
    const edge = ROAD_EDGES[0];
    const pose = getPlayCanvasShipmentPose(makeShipment([edge.id], [true]), -0.08);
    expect(pose).not.toBeNull();
    expect(pose?.shipmentId).toBe('shipment:playcanvas-test');
    expect(pose?.x).toBeCloseTo(edge.points[0][0], 8);
    expect(pose?.z).toBeCloseTo(edge.points[0][1], 8);
    expect(pose?.progressRatio).toBe(0);
    expect(Number.isFinite(pose?.yaw)).toBe(true);
  });

  it('reverses one-way road geometry only when the persisted path direction says so', () => {
    const edge = ROAD_EDGES[0];
    const forward = getPlayCanvasShipmentPose(makeShipment([edge.id], [true], 0), 0);
    const reverse = getPlayCanvasShipmentPose(makeShipment([edge.id], [false], 0), 0);
    expect(forward?.x).toBeCloseTo(edge.points[0][0], 8);
    expect(forward?.z).toBeCloseTo(edge.points[0][1], 8);
    expect(reverse?.x).toBeCloseTo(edge.points[edge.points.length - 1][0], 8);
    expect(reverse?.z).toBeCloseTo(edge.points[edge.points.length - 1][1], 8);
  });

  it('interpolates smoothly along segment lengths as the authoritative shipment advances', () => {
    const edge = ROAD_EDGES[0];
    const length = edge.points.slice(1).reduce((sum, point, index) => {
      const previous = edge.points[index];
      return sum + Math.hypot(point[0] - previous[0], point[1] - previous[1]);
    }, 0);
    const pose = getPlayCanvasShipmentPose(makeShipment([edge.id], [true], 5, 10), 0.12);
    expect(pose).not.toBeNull();
    expect(pose?.progressRatio).toBe(0.5);
    expect(pose?.travelledMetres).toBeCloseTo(length * 0.5, 8);
    expect(pose?.y).toBe(0.12);
    expect(pose?.totalRouteMetres).toBeCloseTo(length, 8);
  });

  it('rejects missing edges, mismatched direction arrays and empty routes', () => {
    expect(getPlayCanvasShipmentPose(makeShipment(['missing-road-edge'], [true]), 0)).toBeNull();
    expect(getPlayCanvasShipmentPose(makeShipment([ROAD_EDGES[0].id], []), 0)).toBeNull();
    expect(getPlayCanvasShipmentPose(makeShipment([], []), 0)).toBeNull();
  });
});
