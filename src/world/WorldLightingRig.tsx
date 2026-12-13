import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { readBrowserGraphicsHints, selectGraphicsProfile } from '../systems/rendering/graphicsQuality';
import { readAdaptiveGraphicsState, shouldEnableAdaptiveShadows } from '../systems/rendering/adaptiveGraphics';
import { WORLD_SURFACE_Y } from '../systems/assets/scaleContract';
import { applyProceduralTextureCapabilities } from '../systems/assets/proceduralMaterials';

const SUN_OFFSET = new THREE.Vector3(-42, 66, 34);
const LIGHT_TARGET = new THREE.Vector3();

/** Shared art-directed daylight. The shadow frustum follows the camera so the
 * playable settlement stays crisp without allocating a giant low-resolution map. */
export function WorldLightingRig() {
  const sunlight = useRef<THREE.DirectionalLight>(null);
  const { camera, gl } = useThree();
  const profile = selectGraphicsProfile({
    ...readBrowserGraphicsHints(),
    maxTextureSize: gl.capabilities.maxTextureSize,
    maxAnisotropy: gl.capabilities.getMaxAnisotropy(),
  });
  const shadowSize: [number, number] = [profile.shadowMapSize, profile.shadowMapSize];
  const lastShadowAnchor = useRef(new THREE.Vector3(Number.POSITIVE_INFINITY, WORLD_SURFACE_Y, Number.POSITIVE_INFINITY));
  const shadowRefreshElapsed = useRef(1);
  const lastAdaptiveTier = useRef(readAdaptiveGraphicsState().adaptiveTier);

  useEffect(() => {
    applyProceduralTextureCapabilities(gl.capabilities.getMaxAnisotropy());
    if (sunlight.current) {
      sunlight.current.shadow.autoUpdate = false;
      sunlight.current.shadow.needsUpdate = true;
    }
    return () => {
      if (sunlight.current) sunlight.current.shadow.autoUpdate = true;
    };
  }, [gl]);

  useFrame((_, delta) => {
    const light = sunlight.current;
    if (!light) return;
    shadowRefreshElapsed.current += Math.max(0, Math.min(delta, 0.1));
    const adaptiveTier = readAdaptiveGraphicsState().adaptiveTier;
    if (adaptiveTier !== lastAdaptiveTier.current) {
      // A low adaptive tier now removes shadow-map rendering entirely on
      // capable hardware too; the previous implementation only slowed refreshes.
      const shouldCastShadow = shouldEnableAdaptiveShadows(profile.foliageShadows, adaptiveTier);
      if (light.castShadow !== shouldCastShadow) {
        light.castShadow = shouldCastShadow;
        if (shouldCastShadow) light.shadow.needsUpdate = true;
      }
      lastAdaptiveTier.current = adaptiveTier;
    }
    LIGHT_TARGET.set(camera.position.x, WORLD_SURFACE_Y, camera.position.z);
    const moved = lastShadowAnchor.current.distanceToSquared(LIGHT_TARGET) >= 9;
    // Refresh at a bounded cadence for moving actors, or immediately after a
    // meaningful camera translation. This avoids a full shadow-map render on
    // every 60 Hz frame while keeping the active settlement in the shadow frustum.
    const refreshInterval = readAdaptiveGraphicsState().shadowRefreshSeconds;
    if (!moved && shadowRefreshElapsed.current < refreshInterval) return;
    light.position.copy(LIGHT_TARGET).add(SUN_OFFSET);
    light.target.position.copy(LIGHT_TARGET);
    light.target.updateMatrixWorld();
    light.shadow.needsUpdate = true;
    lastShadowAnchor.current.copy(LIGHT_TARGET);
    shadowRefreshElapsed.current = 0;
  });

  return (
    <>
      {/* Use a native Three.js material for the sky dome. Drei's Sky creates a
          custom ShaderMaterial; the production diagnostics recorded a repeated
          WebGL renderer TypeError while that shader was in the active draw list.
          A fog-free basic-material dome avoids the custom shader/uniform path. */}
      <mesh renderOrder={-1000}>
        <sphereGeometry args={[170, 32, 16]} />
        <meshBasicMaterial color="#9eb7c0" side={THREE.BackSide} depthWrite={false} fog={false} toneMapped={false} />
      </mesh>
      <hemisphereLight args={['#dce9df', '#55503c', 0.82]} />
      <directionalLight
        ref={sunlight}
        color="#ffe7c3"
        position={[-42, 66, 34]}
        intensity={1.85}
        castShadow={profile.foliageShadows}
        shadow-mapSize={shadowSize}
        shadow-camera-left={-38}
        shadow-camera-right={38}
        shadow-camera-top={38}
        shadow-camera-bottom={-38}
        shadow-camera-near={1}
        shadow-camera-far={135}
        shadow-bias={-0.00012}
        shadow-normalBias={0.028}
        shadow-radius={3}
      />
    </>
  );
}
