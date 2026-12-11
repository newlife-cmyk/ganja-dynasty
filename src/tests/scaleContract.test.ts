import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BUD_VISUAL_GROUND_Y, BUD_VISUAL_SCALE, inspectAssetScale, PHYSICS_STEP_SECONDS, PLAYER_COLLIDER, PLAYER_ROOT_SPAWN_Y, PLAYER_MOVEMENT, REFERENCE_DIMENSIONS, WORLD_SURFACE_Y, WORLD_UNITS_PER_METER } from '../systems/assets/scaleContract';

describe('contrat d’échelle du monde', () => {
  it('utilise le mètre comme unité du monde et fixe les références principales', () => {
    expect(WORLD_UNITS_PER_METER).toBe(1);
    expect(REFERENCE_DIMENSIONS.budHeight).toBe(1.22);
    expect(REFERENCE_DIMENSIONS.adultHumanHeight).toBe(1.75);
    expect(REFERENCE_DIMENSIONS.doorWidth).toBe(0.9);
    expect(REFERENCE_DIMENSIONS.doorHeight).toBe(2.1);
    expect(WORLD_SURFACE_Y).toBe(-0.08);
  });

  it('utilise un pas physique fixe de 60 Hz et une échelle visuelle Bud cohérente', () => {
    expect(PHYSICS_STEP_SECONDS).toBeCloseTo(1 / 60);
    expect(BUD_VISUAL_SCALE).toBeCloseTo(0.79);
    expect(PLAYER_ROOT_SPAWN_Y + PLAYER_MOVEMENT.visualRootOffset + BUD_VISUAL_GROUND_Y * BUD_VISUAL_SCALE).toBeCloseTo(WORLD_SURFACE_Y);
    expect(PLAYER_COLLIDER.width).toBeCloseTo(REFERENCE_DIMENSIONS.budDoorClearanceWidth);
    expect(PLAYER_MOVEMENT.runSpeed).toBeGreaterThan(PLAYER_MOVEMENT.walkSpeed);
  });

  it('aligne le collider de Bud sur sa largeur visuelle sans bloquer une porte de 0,90 m', () => {
    expect(PLAYER_COLLIDER.height).toBeCloseTo(2 * (PLAYER_COLLIDER.halfHeight + PLAYER_COLLIDER.radius));
    expect(PLAYER_COLLIDER.width).toBeCloseTo(2 * PLAYER_COLLIDER.radius);
    expect(PLAYER_COLLIDER.width).toBeLessThan(REFERENCE_DIMENSIONS.doorWidth);
    expect(PLAYER_COLLIDER.centerY + PLAYER_COLLIDER.height / 2).toBeCloseTo(0.49);
    expect(PLAYER_COLLIDER.centerY - PLAYER_COLLIDER.height / 2).toBeCloseTo(-0.73);
    expect(PLAYER_ROOT_SPAWN_Y + PLAYER_COLLIDER.centerY - PLAYER_COLLIDER.height / 2).toBeCloseTo(WORLD_SURFACE_Y);
  });

  it('mesure les dimensions après application des transformations parentes', () => {
    const root = new THREE.Group();
    const model = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.22, 0.4));
    model.position.y = 0.61;
    root.add(model);
    root.scale.setScalar(1.02);
    const report = inspectAssetScale(root, REFERENCE_DIMENSIONS.budHeight, 0.05);
    expect(report.dimensions[1]).toBeCloseTo(1.2444);
    expect(report.minY).toBeCloseTo(0);
    expect(report.groundAligned).toBe(true);
    expect(report.accepted).toBe(true);
  });

  it('signale un modèle importé avec une mauvaise échelle', () => {
    const model = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.8, 0.4));
    expect(inspectAssetScale(model, REFERENCE_DIMENSIONS.budHeight).accepted).toBe(false);
  });

  it('détecte un modèle de bonne hauteur mais flottant au-dessus du sol', () => {
    const model = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.75, 0.4));
    model.position.y = 0.2 + 0.875;
    const report = inspectAssetScale(model, REFERENCE_DIMENSIONS.adultHumanHeight);
    expect(report.relativeError).toBeCloseTo(0);
    expect(report.groundAligned).toBe(false);
    expect(report.accepted).toBe(false);
  });

  it('accepte une origine de sol explicitement décalée dans la scène', () => {
    const model = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.4));
    model.position.y = -0.08 + 0.375;
    const report = inspectAssetScale(model, REFERENCE_DIMENSIONS.tableHeight, 0.05, -0.08);
    expect(report.groundAligned).toBe(true);
    expect(report.accepted).toBe(true);
  });
});
