import { describe, expect, it } from 'vitest';
import { findUnconnectedRoadIntersections, ROAD_EDGES, ROAD_JUNCTIONS, ROAD_NODES } from '../simulation/roadNetwork';
import { roadPointToWorld } from '../simulation/worldRegions';
import {
  findNearestRoadProjections,
  findRoadRouteBetweenPoints,
  findVillageRoadPath,
  getRoadNetworkSummary,
  getRoadProfile,
} from '../simulation/roadRouting';

describe('réseau routier hiérarchisé', () => {
  it('conserve un graphe régional connecté avec trois niveaux de desserte et des voies de service', () => {
    const summary = getRoadNetworkSummary();
    expect(summary.nodes).toBe(40);
    expect(summary.edges).toBe(49);
    expect(summary.connected).toBe(true);
    expect(summary.isolatedNodes).toEqual([]);
    expect(summary.tiers.regional).toBe(5);
    expect(summary.tiers.main).toBeGreaterThanOrEqual(6);
    expect(summary.tiers.service).toBeGreaterThanOrEqual(7);
    expect(getRoadProfile('br-west-val-morne')?.cartDirection).toBe('forward');
    expect(getRoadProfile('br-north-val-morne')?.cartDirection).toBe('reverse');
    expect(getRoadProfile('br-east-hautes-tiges')?.cartDirection).toBe('forward');
    expect(getRoadProfile('br-south-hautes-tiges')?.cartDirection).toBe('reverse');
  });

  it('raccorde chaque croisement visible au graphe et prépare les jonctions pour le rendu', () => {
    expect(findUnconnectedRoadIntersections()).toEqual([]);
    expect(ROAD_JUNCTIONS.length).toBeGreaterThanOrEqual(20);
    for (const junction of ROAD_JUNCTIONS) {
      const incident = ROAD_EDGES.filter(edge => edge.from === junction.nodeId || edge.to === junction.nodeId);
      expect(incident).toHaveLength(junction.degree);
      expect(junction.degree).toBeGreaterThanOrEqual(3);
      for (const edge of incident) {
        const endpoint = edge.from === junction.nodeId ? edge.points[0] : edge.points.at(-1)!;
        expect(endpoint[0]).toBeCloseTo(junction.point[0], 4);
        expect(endpoint[1]).toBeCloseTo(junction.point[1], 4);
      }
    }
  });

  it('conserve le classement et le sens des deux segments du corridor retour sud', () => {
    for (const id of ['br-south-hautes-tiges', 'br-south-hautes-tiges--ht_gate']) {
      expect(getRoadProfile(id)?.tier).toBe('regional');
      expect(getRoadProfile(id)?.cartDirection).toBe('reverse');
    }
  });

  it('attribue une capacité et une largeur d’accotement cohérentes à chaque segment', () => {
    for (const edge of ROAD_EDGES) {
      const profile = getRoadProfile(edge);
      expect(profile, edge.id).not.toBeNull();
      expect(profile!.capacity).toBeGreaterThan(0);
      expect(profile!.shoulder).toBeGreaterThanOrEqual(0.1);
      expect(profile!.pedestrianAccess).toBe(true);
      expect(profile!.cartAccess).toBe(true);
    }
  });

  it('relie les trois villages pour les piétons et les charrettes', () => {
    const villages = ['val_morne', 'basse_rive', 'hautes_tiges'] as const;
    for (const from of villages) for (const to of villages) {
      const route = findVillageRoadPath(from, to, {}, { mode: 'cart' });
      expect(route, `${from} -> ${to}`).not.toBeNull();
      expect(route!.distance).toBeGreaterThanOrEqual(0);
      expect(route!.estimatedSeconds).toBeGreaterThanOrEqual(0);
      expect(route!.edgeIds.length).toBe(route!.legs.length);
    }
  });

  it('respecte les corridors régionaux à sens unique et leur paire de retour', () => {
    const outbound = findVillageRoadPath('basse_rive', 'val_morne', {}, { mode: 'cart' });
    expect(outbound).not.toBeNull();
    expect(outbound!.edgeIds).toContain('br-west-val-morne');
    const closedOutbound = findVillageRoadPath('basse_rive', 'val_morne', { 'br-west-val-morne': 0 }, { mode: 'cart' });
    expect(closedOutbound).toBeNull();
    const inbound = findVillageRoadPath('val_morne', 'basse_rive', {}, { mode: 'cart' });
    expect(inbound).not.toBeNull();
    expect(inbound!.edgeIds).toContain('br-north-val-morne');
    const worn = findVillageRoadPath('basse_rive', 'val_morne', { 'br-west-val-morne': 8 }, { mode: 'cart' });
    expect(worn).not.toBeNull();
    expect(worn!.estimatedSeconds).toBeGreaterThanOrEqual(outbound!.estimatedSeconds);
  });

  it('relie les quatre ateliers artisanaux de Basse-Rive par des embranchements de chargement', () => {
    const spurs = [
      ['br-weaving-loading', [-9.7, -8.6]],
      ['br-rope-loading', [23.7, -1]],
      ['br-bakery-loading', [-20, 13.5]],
      ['br-habits-loading', [21.15, 13.5]],
    ] as const;
    for (const [edgeId, workplace] of spurs) {
      expect(getRoadProfile(edgeId)?.tier).toBe('service');
      expect(getRoadProfile(edgeId)?.cartAccess).toBe(true);
      expect(findRoadRouteBetweenPoints([0, 0], workplace, { mode: 'cart', maxSnapDistance: 9 })).not.toBeNull();
    }
  });

  it('projette une porte proche sur un tronçon et construit une route point à point continue', () => {
    const start = roadPointToWorld('val_morne', [-37, 22]);
    const end = roadPointToWorld('hautes_tiges', [29, -21]);
    const projections = findNearestRoadProjections(start, { mode: 'pedestrian' });
    expect(projections.length).toBeGreaterThan(0);
    expect(projections[0].distance).toBeLessThan(9);
    const route = findRoadRouteBetweenPoints(start, end, { mode: 'pedestrian', maxSnapDistance: 12 });
    expect(route).not.toBeNull();
    expect(route!.points.length).toBeGreaterThan(2);
    expect(route!.points[0]).toEqual(start);
    expect(route!.points[route!.points.length - 1]).toEqual(end);
    expect(route!.distance).toBeGreaterThan(Math.hypot(end[0] - start[0], end[1] - start[1]));
    expect(route!.estimatedSeconds).toBeGreaterThan(0);
    for (const point of route!.points) expect(point.every(Number.isFinite)).toBe(true);
  });

  it('déroute les piétons vers un corridor parallèle encombrement faible', () => {
    const baseline = findVillageRoadPath('basse_rive', 'val_morne', {}, { mode: 'pedestrian' });
    expect(baseline).not.toBeNull();
    const traffic = Object.fromEntries(baseline!.edgeIds.map(id => [id, 1000]));
    const rerouted = findVillageRoadPath('basse_rive', 'val_morne', {}, { mode: 'pedestrian', traffic });
    expect(rerouted).not.toBeNull();
    expect(rerouted!.estimatedSeconds).toBeGreaterThan(baseline!.estimatedSeconds);
    expect(rerouted!.edgeIds).not.toContain('br-north-val-morne');
    expect(rerouted!.edgeIds).toContain('br-west-val-morne');
  });

  it('traite une destination identique comme un déplacement nul', () => {
    const route = findRoadRouteBetweenPoints([1, 2], [1, 2]);
    expect(route).not.toBeNull();
    expect(route!.distance).toBe(0);
    expect(route!.estimatedSeconds).toBe(0);
    expect(route!.points).toEqual([[1, 2]]);
  });

  it('refuse les points non finis et les destinations trop éloignées du réseau', () => {
    expect(findRoadRouteBetweenPoints([Number.NaN, 0], [0, 0])).toBeNull();
    expect(findRoadRouteBetweenPoints([1000, 1000], [0, 0], { maxSnapDistance: 2 })).toBeNull();
  });

  it('ne modifie pas les coordonnées du graphe source', () => {
    const before = ROAD_NODES.br_center;
    findRoadRouteBetweenPoints([-2, 0], [2, 0]);
    expect(ROAD_NODES.br_center).toEqual(before);
  });
});
