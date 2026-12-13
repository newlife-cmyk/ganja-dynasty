import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { MutableRefObject } from 'react';
import { collectCameraOccluders, isObjectHierarchyVisible } from './cameraOcclusion';

export function FollowCamera({ target, initialYaw = Math.PI }: { target: MutableRefObject<[number, number, number]>; initialYaw?: number }) {
  const { camera, scene, gl } = useThree();
  const desired = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const origin = useMemo(() => new THREE.Vector3(), []);
  const offset = useMemo(() => new THREE.Vector3(), []);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const intersections = useMemo<THREE.Intersection[]>(() => [], []);
  const cameraOccluders = useRef<THREE.Object3D[]>([]);
  const rayDirection = useMemo(() => new THREE.Vector3(), []);
  const orbit = useRef({ yaw: initialYaw, pitch: 0.30, distance: 5.2, dragging: false, pointerId: -1, x: 0, y: 0 });

  useEffect(() => {
    cameraOccluders.current = collectCameraOccluders(scene);
    return () => { cameraOccluders.current = []; };
  }, [scene]);

  useEffect(() => {
    const canvas = gl.domElement;
    const oldTouchAction = canvas.style.touchAction;
    canvas.style.touchAction = 'none';
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || orbit.current.dragging) return;
      orbit.current.dragging = true;
      orbit.current.pointerId = event.pointerId;
      orbit.current.x = event.clientX;
      orbit.current.y = event.clientY;
      try { canvas.setPointerCapture(event.pointerId); } catch { /* pointer may already be released */ }
    };
    const move = (event: PointerEvent) => {
      const state = orbit.current;
      if (!state.dragging || (state.pointerId !== -1 && event.pointerId !== state.pointerId)) return;
      state.yaw -= (event.clientX - state.x) * 0.006;
      state.pitch = THREE.MathUtils.clamp(state.pitch + (event.clientY - state.y) * 0.004, -0.18, 0.92);
      state.x = event.clientX;
      state.y = event.clientY;
    };
    const up = (event?: PointerEvent) => {
      if (event && orbit.current.pointerId !== -1 && event.pointerId !== orbit.current.pointerId) return;
      orbit.current.dragging = false;
      orbit.current.pointerId = -1;
    };
    const blur = () => up();
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      orbit.current.distance = THREE.MathUtils.clamp(orbit.current.distance + event.deltaY * 0.006, 2.8, 8.5);
    };
    canvas.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('blur', blur);
    canvas.addEventListener('wheel', wheel, { passive: false });
    return () => {
      canvas.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('blur', blur);
      canvas.removeEventListener('wheel', wheel);
      canvas.style.touchAction = oldTouchAction;
    };
  }, [gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const p = target.current;
    // The target follows Bud's face, not the old oversized placeholder capsule.
    // Bud's face sits close to the physical pivot after the model scale was corrected.
    look.set(p[0], p[1] - 0.015, p[2]);
    const state = orbit.current;
    const horizontal = Math.cos(state.pitch) * state.distance;
    offset.set(
      Math.sin(state.yaw) * horizontal,
      Math.sin(state.pitch) * state.distance + 0.95,
      Math.cos(state.yaw) * horizontal,
    );
    origin.copy(look);
    desired.copy(look).add(offset);

    // Camera collision: ignore the player's own body and shorten the boom before scenery.
    rayDirection.copy(offset).normalize();
    raycaster.set(origin, rayDirection);
    raycaster.near = 0.12;
    raycaster.far = offset.length();
    intersections.length = 0;
    raycaster.intersectObjects(cameraOccluders.current, true, intersections);
    const hit = intersections.find((item) => item.object.visible && item.distance > 0.25 && isObjectHierarchyVisible(item.object));
    if (hit) desired.copy(origin).addScaledVector(rayDirection, Math.max(0.12, hit.distance - 0.18));

    if (hit) camera.position.copy(desired);
    else camera.position.lerp(desired, 1 - Math.exp(-8 * dt));
    camera.lookAt(look);
  });
  return null;
}
