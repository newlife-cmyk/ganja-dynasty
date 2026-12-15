import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { readBrowserGraphicsHints, selectGraphicsProfile } from '../systems/rendering/graphicsQuality';
import { readAdaptiveGraphicsState, shouldEnableAdaptiveShadows } from '../systems/rendering/adaptiveGraphics';
import { WORLD_SURFACE_Y } from '../systems/assets/scaleContract';
import { applyProceduralTextureCapabilities } from '../systems/assets/proceduralMaterials';

const SUN_OFFSET = new THREE.Vector3(-42, 66, 34);
const LIGHT_TARGET = new THREE.Vector3();
const SUN_DIRECTION = SUN_OFFSET.clone().normalize();

/** Shared art-directed daylight. The shadow frustum follows the camera so the
 * playable settlement stays crisp without allocating a giant low-resolution map. */
export function WorldLightingRig() {
  const sunlight = useRef<THREE.DirectionalLight>(null);
  const skyDome = useRef<Sky | null>(null);
  const { camera, gl, scene } = useThree();
  const profile = selectGraphicsProfile({
    ...readBrowserGraphicsHints(gl.getContext()),
    maxTextureSize: gl.capabilities.maxTextureSize,
    maxAnisotropy: gl.capabilities.getMaxAnisotropy(),
  });
  const shadowSize: [number, number] = [profile.shadowMapSize, profile.shadowMapSize];
  const lastShadowAnchor = useRef(new THREE.Vector3(Number.POSITIVE_INFINITY, WORLD_SURFACE_Y, Number.POSITIVE_INFINITY));
  const shadowRefreshElapsed = useRef(1);
  const lastAdaptiveTier = useRef(readAdaptiveGraphicsState().adaptiveTier);

  useEffect(() => {
    applyProceduralTextureCapabilities(gl.capabilities.getMaxAnisotropy());

    // Use Three.js' analytic atmospheric-scattering sky for the visible horizon.
    // Cloud raymarching is disabled on low-tier devices and kept modest elsewhere;
    // the separate equirectangular proxy remains the inexpensive PBR reflection source.
    const previousBackground = scene.background;
    const previousEnvironment = scene.environment;
    const previousEnvironmentIntensity = scene.environmentIntensity;
    const previousBackgroundBlurriness = scene.backgroundBlurriness;
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const context = canvas.getContext('2d');
    let atmosphere: THREE.CanvasTexture | null = null;

    const dome = new Sky();
    dome.name = 'Ganja Dynasty · analytic atmospheric sky';
    dome.scale.setScalar(8000);
    dome.position.copy(camera.position);
    dome.frustumCulled = false;
    dome.renderOrder = -1000;
    const uniforms = dome.material.uniforms;
    uniforms.turbidity.value = 4.8;
    uniforms.rayleigh.value = 2.2;
    uniforms.mieCoefficient.value = 0.0042;
    uniforms.mieDirectionalG.value = 0.78;
    uniforms.sunPosition.value.copy(SUN_DIRECTION);
    uniforms.cloudScale.value = 0.00022;
    uniforms.cloudSpeed.value = 0.000018;
    uniforms.cloudCoverage.value = profile.tier === 'high' ? 0.46 : profile.tier === 'balanced' ? 0.24 : 0;
    uniforms.cloudDensity.value = profile.tier === 'high' ? 0.48 : profile.tier === 'balanced' ? 0.3 : 0;
    uniforms.cloudElevation.value = 0.34;
    uniforms.showSunDisc.value = 1;
    uniforms.time.value = 0;
    scene.add(dome);
    skyDome.current = dome;

    if (context) {
      const sky = context.createLinearGradient(0, 0, 0, canvas.height);
      sky.addColorStop(0, '#405d78');
      sky.addColorStop(0.22, '#718f9f');
      sky.addColorStop(0.42, '#a8b7b1');
      sky.addColorStop(0.49, '#e0c6a0');
      sky.addColorStop(0.54, '#b3b5a0');
      sky.addColorStop(0.66, '#7c876d');
      sky.addColorStop(1, '#303a2d');
      context.fillStyle = sky;
      context.fillRect(0, 0, canvas.width, canvas.height);

      // Broad, soft cloud banks and horizon haze. Deterministic placement avoids
      // visual flicker between mounts and makes captures comparable.
      for (let index = 0; index < 34; index += 1) {
        const x = ((index * 193 + 71) % 1024);
        const y = 84 + ((index * 47) % 116);
        const width = 70 + ((index * 29) % 150);
        const height = 10 + ((index * 13) % 24);
        const cloud = context.createRadialGradient(x, y, 1, x, y, width);
        cloud.addColorStop(0, 'rgba(238, 231, 213, 0.18)');
        cloud.addColorStop(0.55, 'rgba(211, 216, 207, 0.075)');
        cloud.addColorStop(1, 'rgba(211, 216, 207, 0)');
        context.fillStyle = cloud;
        context.fillRect(x - width, y - height, width * 2, height * 2);
      }

      const horizonGlow = context.createLinearGradient(0, 218, 0, 286);
      horizonGlow.addColorStop(0, 'rgba(244, 220, 185, 0)');
      horizonGlow.addColorStop(0.58, 'rgba(246, 216, 176, 0.16)');
      horizonGlow.addColorStop(1, 'rgba(246, 216, 176, 0)');
      context.fillStyle = horizonGlow;
      context.fillRect(0, 218, canvas.width, 68);

      atmosphere = new THREE.CanvasTexture(canvas);
      atmosphere.mapping = THREE.EquirectangularReflectionMapping;
      atmosphere.colorSpace = THREE.SRGBColorSpace;
      atmosphere.generateMipmaps = true;
      atmosphere.minFilter = THREE.LinearMipmapLinearFilter;
      atmosphere.magFilter = THREE.LinearFilter;
      atmosphere.anisotropy = 1;
      atmosphere.needsUpdate = true;

      scene.environment = atmosphere;
      scene.environmentIntensity = 0.48;
      scene.backgroundBlurriness = 0;
    } else {
      scene.environment = null;
    }

    if (sunlight.current) {
      sunlight.current.shadow.autoUpdate = false;
      sunlight.current.shadow.needsUpdate = true;
    }
    return () => {
      scene.remove(dome);
      dome.geometry.dispose();
      dome.material.dispose();
      skyDome.current = null;
      scene.background = previousBackground;
      scene.environment = previousEnvironment;
      scene.environmentIntensity = previousEnvironmentIntensity;
      scene.backgroundBlurriness = previousBackgroundBlurriness;
      atmosphere?.dispose();
      if (sunlight.current) sunlight.current.shadow.autoUpdate = true;
    };
  }, [gl, scene]);

  useFrame((_, delta) => {
    const safeDelta = Math.max(0, Math.min(delta, 0.1));
    if (skyDome.current) {
      // Re-center the analytic skydome on the active camera; no scene allocations.
      skyDome.current.position.copy(camera.position);
      skyDome.current.material.uniforms.time.value += safeDelta * 60;
    }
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
      <hemisphereLight args={['#d8e4df', '#494437', 0.5]} />
      <directionalLight
        color="#c5d4d8"
        position={[34, 18, -28]}
        intensity={0.2}
      />
      <directionalLight
        ref={sunlight}
        color="#ffe7c3"
        position={[-42, 66, 34]}
        intensity={1.72}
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
