import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Physics } from '@react-three/rapier';
import { PHYSICS_STEP_SECONDS, PLAYER_ROOT_SPAWN_Y } from '../systems/assets/scaleContract';
import { useGameStore } from '../core/store';
import { WORLD_HOUR_SECONDS } from '../simulation/simulationClock';
import { loadGame, saveGame } from '../systems/save/saveGame';
import { HUD } from './HUD';
import { Dialogue } from './Dialogue';
import { PerformanceProbe } from '../systems/diagnostics/PerformanceProbe';
import { RenderIntegrityMonitor } from '../systems/diagnostics/RenderIntegrityMonitor';
import { WebGLContextMonitor, type WebGLContextStatus } from '../systems/diagnostics/WebGLContextMonitor';
import { PerformanceOverlay } from './PerformanceOverlay';
import { WorldSceneBoundary } from './WorldSceneBoundary';
import { isSafeSavedPosition } from '../world/worldNavigation';
import { getVillageArrival, type VillageDestination } from '../world/travelRoutes';
import { createWorldTransitionGate, releaseWorldTransition, requestWorldTransition } from '../world/worldTransition';
import { WorldLightingRig } from '../world/WorldLightingRig';
import { isSoftwareRenderer, readBrowserGraphicsHints, selectGraphicsProfile } from '../systems/rendering/graphicsQuality';
import { AdaptiveGraphicsController } from '../systems/rendering/AdaptiveGraphicsController';
import { initialAdaptivePixelRatio } from '../systems/rendering/adaptiveGraphics';
import { NpcAnimationSystem } from '../systems/rendering/NpcAnimationSystem';
import { logDiagnostic, logException } from '../systems/diagnostics/gameDiagnostics';
import { DiagnosticConsole } from './DiagnosticConsole';
import { AssetLoadingScreen } from './AssetLoadingScreen';
import { getGameStartupState, subscribeGameStartup } from '../systems/assets/startupPreloader';

const Player = lazy(() => import('../entities/player/Player').then(module => ({ default: module.Player })));
const Botanist = lazy(() => import('../entities/npcs/Botanist').then(module => ({ default: module.Botanist })));
const Scavenger = lazy(() => import('../entities/npcs/Scavenger').then(module => ({ default: module.Scavenger })));
const Greenhouse = lazy(() => import('../world/Greenhouse').then(module => ({ default: module.Greenhouse })));
const GreenDistrict = lazy(() => import('../world/GreenDistrict').then(module => ({ default: module.GreenDistrict })));
const FollowCamera = lazy(() => import('../systems/camera/FollowCamera').then(module => ({ default: module.FollowCamera })));

export default function App() {
  return <LegacyGameApp />;
}

function LegacyGameApp() {
  const [startupStatus, setStartupStatus] = useState(() => getGameStartupState().status);

  useEffect(() => subscribeGameStartup(next => setStartupStatus(next.status)), []);

  // Do not create the gameplay scene or start its simulation until every
  // currently playable zone module and local world asset is in the loader cache.
  if (startupStatus === 'idle' || startupStatus === 'loading') {
    return <AssetLoadingScreen mode="assets" />;
  }
  if (startupStatus === 'ready-degraded') {
    return <AssetLoadingScreen mode="assets" onContinueDegraded={() => setStartupStatus('ready')} />;
  }
  return <GameRuntime />;
}

function StartupRenderReady({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera } = useThree();
  const frames = useRef(0);
  const sent = useRef(false);
  const [shadersReady, setShadersReady] = useState(false);

  useEffect(() => {
    let active = true;
    const fallbackTimer = window.setTimeout(() => {
      if (active) {
        logDiagnostic('warn', 'performance', 'startup.shader_warmup.timeout', 'La compilation GPU dépasse le délai; le démarrage continue après les premières images.', { timeoutMs: 15_000 });
        setShadersReady(true);
      }
    }, 15_000);

    const compilation = typeof gl.compileAsync === 'function'
      ? gl.compileAsync(scene, camera)
      : Promise.resolve().then(() => { gl.compile(scene, camera); });
    void compilation.catch(error => {
      logException(error, 'performance', 'startup.shader_warmup.failed');
    }).finally(() => {
      if (active) setShadersReady(true);
    });

    return () => {
      active = false;
      window.clearTimeout(fallbackTimer);
    };
  }, [gl, scene, camera]);

  useFrame(() => {
    if (sent.current || !shadersReady) return;
    frames.current += 1;
    // Keep the cover until shaders are compiled and four real frames have
    // rendered, so first-use GPU uploads are hidden behind the boot screen.
    if (frames.current >= 4) {
      sent.current = true;
      logDiagnostic('info', 'runtime', 'startup.renderer_warm', 'Compilation des shaders et quatre images réelles terminées; les commandes sont activées.');
      onReady();
    }
  });
  return null;
}

function GameRuntime() {
  const [sceneWarmZone, setSceneWarmZone] = useState<string | null>(null);
  const graphicsProfile = useMemo(() => selectGraphicsProfile(readBrowserGraphicsHints()), []);
  const [adaptiveDpr, setAdaptiveDpr] = useState(() => initialAdaptivePixelRatio(graphicsProfile));
  const createRenderer = useCallback((defaults: THREE.WebGLRendererParameters) => {
    // R3F's factory receives constructor options and must return one renderer
    // instance. Keeping this callback stable prevents needless root reconfigure
    // work when unrelated HUD/game state changes cause App to rerender.
    const renderer = new THREE.WebGLRenderer({
      ...defaults,
      antialias: graphicsProfile.tier !== 'low',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    const rendererHints = readBrowserGraphicsHints(renderer.getContext());
    if (isSoftwareRenderer(rendererHints.renderer)) {
      // Chromium CI / remote desktops may expose SwiftShader instead of a GPU.
      // Drop the buffer scale and shadow pass before the first expensive world frame.
      renderer.setPixelRatio(0.6);
      renderer.shadowMap.enabled = false;
      window.setTimeout(() => setAdaptiveDpr(0.6), 0);
    } else {
      renderer.shadowMap.enabled = true;
    }
    renderer.shadowMap.type = THREE.PCFShadowMap;
    return renderer;
  }, [graphicsProfile.tier, setAdaptiveDpr]);
  const position = useRef<[number, number, number]>([0, PLAYER_ROOT_SPAWN_Y, 5.2]);
  const scavengerPosition = useRef<[number, number, number]>([5, 0, -1]);
  const [spawn, setSpawn] = useState<[number, number, number]>([0, PLAYER_ROOT_SPAWN_Y, 5.2]);
  const [playerKey, setPlayerKey] = useState(0);
  const [cameraResetKey, setCameraResetKey] = useState(0);
  const [cameraYaw, setCameraYaw] = useState(Math.PI);
  const [saved, setSaved] = useState('NON SAUVEGARDÉ');
  const [showPerformance, setShowPerformance] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [webglContextStatus, setWebglContextStatus] = useState<WebGLContextStatus | null>(null);
  const hydrate = useGameStore(state => state.hydrate);
  const setDialogue = useGameStore(state => state.setDialogue);
  const meetNpc = useGameStore(state => state.meetNpc);
  const zone = useGameStore(state => state.zone);
  const sceneWarm = sceneWarmZone === zone;
  const markSceneWarm = useCallback(() => setSceneWarmZone(zone), [zone]);
  const setZone = useGameStore(state => state.setZone);
  const transitionGate = useRef(createWorldTransitionGate());
  const transitionStartedAt = useRef<number | null>(null);
  const transitionLabel = useRef<string | null>(null);
  const deferTransition = useCallback((label: string, transition: () => void) => {
    // Replace zones only after the current R3F/Rapier frame has fully returned.
    const requestedAt = performance.now();
    const accepted = requestWorldTransition(transitionGate.current, (task) => window.setTimeout(task, 0), () => {
      logDiagnostic('info', 'world', 'transition.started', 'Transition différée exécutée hors du pas physique.', {
        label, from: zone, requestToStartMs: Number((performance.now() - requestedAt).toFixed(1)),
      });
      try {
        transition();
      } catch (error) {
        logException(error, 'world', 'transition.callback.failed', { label, from: zone });
        throw error;
      }
    });
    if (accepted) {
      transitionStartedAt.current = requestedAt;
      transitionLabel.current = label;
      logDiagnostic('info', 'world', 'transition.requested', 'Transition de zone demandée.', { label, from: zone });
    } else {
      logDiagnostic('warn', 'world', 'transition.duplicate_ignored', 'Une transition a été ignorée car une autre est déjà en cours.', {
        label, from: zone, pendingLabel: transitionLabel.current,
      });
    }
    return accepted;
  }, [zone]);


  const handleWebGLContextStatus = useCallback((status: WebGLContextStatus) => {
    logDiagnostic(status === 'lost' ? 'error' : 'info', 'webgl', `context.${status}.ui`, 'État du contexte graphique mis à jour.', { zone });
    setWebglContextStatus(status);
  }, [zone]);

  useEffect(() => {
    if (webglContextStatus !== 'restored') return;
    const timer = window.setTimeout(() => setWebglContextStatus(null), 2600);
    return () => window.clearTimeout(timer);
  }, [webglContextStatus]);

  const updatePosition = useCallback((next: [number, number, number]) => {
    position.current[0] = next[0];
    position.current[1] = next[1];
    position.current[2] = next[2];
  }, []);

  const interactWithNpc = useCallback((x: number, z: number) => {
    const maraDistance = Math.hypot(x + 2.8, z + 2.2);
    const scavengerDistance = Math.hypot(
      x - scavengerPosition.current[0],
      z - scavengerPosition.current[2],
    );
    if (zone === 'serre7' && Math.abs(x) < 2.4 && z > 7.4) {
      deferTransition('serre7_to_zone_verte', () => {
        const arrival: [number, number, number] = [0, PLAYER_ROOT_SPAWN_Y, 2.0];
        position.current = arrival;
        setSpawn(arrival);
        setCameraYaw(0);
        setCameraResetKey(key => key + 1);
        setPlayerKey(key => key + 1);
        setZone('zone_verte');
        useGameStore.getState().setMessage('Basse-Rive · Tu débouches sur la place du village. Trois communautés sont reliées par les routes.');
      });
      return true;
    } else if (maraDistance < 2.1) {
      meetNpc('mara');
      return true;
    } else if (scavengerDistance < 2.2) {
      meetNpc('ilyes');
      return true;
    }
    return false;
  }, [deferTransition, meetNpc, setZone, zone]);

  const returnToGreenhouse = useCallback(() => {
    deferTransition('zone_verte_to_serre7', () => {
      const arrival: [number, number, number] = [0, PLAYER_ROOT_SPAWN_Y, 5.2];
      position.current = arrival;
      setSpawn(arrival);
      setCameraYaw(Math.PI);
      setCameraResetKey(key => key + 1);
      setPlayerKey(key => key + 1);
      setZone('serre7');
      useGameStore.getState().setMessage('Serre 7 · Tu retrouves la lumière filtrée des serres.');
    });
  }, [deferTransition, setZone]);

  const travelToVillage = useCallback((destination: VillageDestination) => {
    deferTransition(`travel_to_${destination}`, () => {
      const arrival = getVillageArrival(destination);
      position.current = arrival.position;
      setSpawn(arrival.position);
      setCameraYaw(arrival.cameraYaw);
      setCameraResetKey(key => key + 1);
      setPlayerKey(key => key + 1);
      setZone('zone_verte');
      const labels: Record<VillageDestination, string> = {
        basse_rive: 'Basse-Rive · place artisanale',
        val_morne: 'Val-Morne · champs, moulin et élevage',
        hautes_tiges: 'Hautes-Tiges · ateliers de construction et matériaux',
      };
      useGameStore.getState().setMessage('Arrivée par la route des caravanes · ' + labels[destination] + '.');
    });
  }, [deferTransition, setZone]);

  const save = useCallback(() => {
    try {
      saveGame(position.current);
      setSaved('SAUVEGARDE OK');
    } catch (error) {
      console.error('Ganja Dynasty · Échec de sauvegarde', error);
      logException(error, 'save', 'save.failed');
      setSaved('ÉCHEC DE SAUVEGARDE');
    }
  }, []);

  const load = useCallback(() => {
    let data: ReturnType<typeof loadGame>;
    try {
      data = loadGame();
    } catch (error) {
      logException(error, 'save', 'load.failed');
      setSaved('ERREUR DE CHARGEMENT');
      return;
    }
    if (!data) {
      setSaved('AUCUNE SAUVEGARDE VALIDE');
      return;
    }
    hydrate({
      inventory: data.inventory,
      quests: data.quests,
      reputation: data.reputation,
      flags: data.flags,
      stress: data.player.stress,
      satiety: data.player.satiety,
      currency: data.currency,
      zone: data.zone,
      attributes: data.player.attributes,
      economy: data.economy,
      npcBonds: data.npcBonds,
      conquest: data.conquest,
      transactionReceipts: data.transactionReceipts,
      physicalWorld: data.physicalWorld,
    });
    const savedPosition: [number, number, number] = [data.player.x, data.player.y, data.player.z];
    const legacySpawnInsideTavern = data.zone === 'zone_verte' && Math.abs(data.player.x) < 2.4 && data.player.z < -6;
    const unsafeSpawn = !isSafeSavedPosition(data.zone, savedPosition);
    position.current = legacySpawnInsideTavern || unsafeSpawn
      ? (data.zone === 'serre7' ? [0, PLAYER_ROOT_SPAWN_Y, 5.2] : [0, PLAYER_ROOT_SPAWN_Y, 2.0])
      : savedPosition;
    setSpawn(position.current);
    setCameraYaw(data.zone === 'serre7' || position.current[0] < -15 ? Math.PI : 0);
    setCameraResetKey(key => key + 1);
    setPlayerKey(key => key + 1);
    setSaved('PROGRESSION CHARGÉE');
    if (legacySpawnInsideTavern || unsafeSpawn) useGameStore.getState().setMessage(data.zone === 'serre7' ? 'Position ancienne ou invalide corrigée · Tu as été replacé dans Serre 7, devant la sortie.' : 'Position ancienne ou invalide corrigée · Tu as été replacé sur la place de Basse-Rive.');
  }, [hydrate]);

  useEffect(() => {
    releaseWorldTransition(transitionGate.current);
    const startedAt = transitionStartedAt.current;
    if (startedAt !== null) {
      logDiagnostic('info', 'world', 'transition.committed', 'La nouvelle zone et le nouveau joueur sont montés par React/R3F.', {
        label: transitionLabel.current,
        zone,
        playerKey,
        totalMs: Number((performance.now() - startedAt).toFixed(1)),
        spawn: position.current,
      });
      transitionStartedAt.current = null;
      transitionLabel.current = null;
    } else {
      logDiagnostic('info', 'world', 'zone.committed', 'La nouvelle zone est montée par React/R3F.', { zone, playerKey, spawn: position.current });
    }
  }, [zone, playerKey]);

  useEffect(() => {
    const timer = window.setInterval(() => useGameStore.getState().advanceWorldHour(), WORLD_HOUR_SECONDS * 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (sceneWarm) return;
    const blockedCodes = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyE']);
    const blockGameplayInput = (event: KeyboardEvent) => {
      if (!blockedCodes.has(event.code)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener('keydown', blockGameplayInput, true);
    return () => window.removeEventListener('keydown', blockGameplayInput, true);
  }, [sceneWarm]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Escape') setDialogue(null);
      if (event.code === 'F3' && !event.repeat) { event.preventDefault(); setShowPerformance(value => !value); }
      if (event.code === 'F8' && !event.repeat) { event.preventDefault(); setShowDiagnostics(value => !value); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setDialogue]);

  return (
    <main className="game-shell" data-world-zone={zone} data-scene-warm={sceneWarm ? "true" : "false"}>
      {/* An object enables shadows while explicitly keeping the supported
          PCFShadowMap; the boolean shorthand selects deprecated PCFSoft mode. */}
      <Canvas fallback={<div className="renderer-fallback"><strong>Ganja Dynasty · rendu 3D indisponible</strong><span>Ce navigateur ou ce pilote graphique ne fournit pas WebGL. Essaie Firefox ou active l’accélération matérielle.</span></div>} shadows={{ type: THREE.PCFShadowMap }} camera={{ position: [0, 3.4, -4.8], fov: 48, near: 0.1, far: 180 }} dpr={adaptiveDpr} gl={createRenderer}>
        <color attach="background" args={['#9fb4b2']} />
        <fog attach="fog" args={['#9fb4b2', 52, 154]} />
        <WorldLightingRig />
        <WebGLContextMonitor onStatusChange={handleWebGLContextStatus} />
        <RenderIntegrityMonitor zone={zone} />
        <AdaptiveGraphicsController onPixelRatioChange={setAdaptiveDpr} />
        <NpcAnimationSystem />
        <PerformanceProbe />
        <WorldSceneBoundary key={zone} zone={zone} onRecover={zone === 'serre7' ? () => window.location.reload() : returnToGreenhouse}>
          <Suspense fallback={<>
            <color attach="background" args={['#9fb4b2']} />
            <ambientLight intensity={0.75} />
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]}>
              <planeGeometry args={[80, 80]} />
              <meshStandardMaterial color="#40523a" roughness={1} />
            </mesh>
          </>}>
            <Physics key={zone} gravity={[0, -18, 0]} timeStep={PHYSICS_STEP_SECONDS}>
              {zone === 'serre7' ? (
                <>
                  <Greenhouse playerPosition={position} onInteract={interactWithNpc} />
                  <Botanist />
                  <Scavenger positionRef={scavengerPosition} />
                </>
              ) : (
                <GreenDistrict playerPosition={position} onReturn={returnToGreenhouse} />
              )}
              <Player key={playerKey} initialPosition={spawn} initialFacingYaw={cameraYaw === Math.PI ? 0 : Math.PI} onPosition={updatePosition} />
              <FollowCamera key={`${zone}-${cameraResetKey}`} target={position} initialYaw={cameraYaw} />
              <StartupRenderReady onReady={markSceneWarm} />
            </Physics>
          </Suspense>
        </WorldSceneBoundary>
      </Canvas>

      {webglContextStatus === 'lost' && (
        <div className="webgl-context-overlay" role="alert" aria-live="assertive">
          <strong>Rendu 3D interrompu</strong>
          <span>Le navigateur a perdu le contexte graphique. Le jeu tente de restaurer la scène.</span>
          <button onClick={() => window.location.reload()}>RECHARGER LE MONDE</button>
        </div>
      )}
      {webglContextStatus === 'restored' && (
        <div className="webgl-context-restored" role="status" aria-live="polite">Rendu 3D rétabli</div>
      )}
      <HUD onSave={save} onLoad={load} onTravel={travelToVillage} saved={saved} playerPosition={position} />
      {!sceneWarm && <AssetLoadingScreen mode="renderer" />}
      <DiagnosticConsole open={showDiagnostics} onClose={() => setShowDiagnostics(false)} />
      {!showDiagnostics && <button className="diagnostic-open-button" onClick={() => setShowDiagnostics(true)} title="Ouvrir le journal moteur (F8)">LOGS · F8</button>}
      <Dialogue />
      <div className={`exploration-guide ${zone === 'serre7' ? 'guide-greenhouse' : 'guide-village'}`} role="status">
        {zone === 'serre7' ? <><b>SORTIE DE LA SERRE</b><span>Avance avec <strong>Z</strong> vers l’arche verte au sud. Traverse-la pour rejoindre Basse-Rive.</span><button className="exit-greenhouse-button" onClick={() => interactWithNpc(0, 9.0)}>SORTIR DE SERRE 7 →</button></> : <><b>BASSE-RIVE · LE VILLAGE EST DEVANT TOI</b><span>La place et les ateliers sont devant toi. Val-Morne est derrière à gauche, Hautes-Tiges devant à droite. Appuie sur <strong>E</strong> près des enseignes pour fabriquer, ou ouvre <strong>VILLAGES</strong> pour consulter les stocks et utiliser le tableau des caravanes afin de rejoindre chaque communauté.</span></>}
      </div>
      <PerformanceOverlay enabled={showPerformance} zone={zone} />
      <div className="crosshair">+</div>
      <div className="mobile-controls" aria-label="Commandes tactiles">
        <button onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }))} onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }))} onPointerCancel={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }))}>↑</button>
        <button onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyA' }))} onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyA' }))} onPointerCancel={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyA' }))}>←</button>
        <button onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyS' }))} onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyS' }))} onPointerCancel={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyS' }))}>↓</button>
        <button onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyD' }))} onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyD' }))} onPointerCancel={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyD' }))}>→</button>
      </div>
      <div className="mobile-actions">
        <button onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE' }))} onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE' }))} onPointerCancel={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE' }))}>E · ACTION</button>
        <button onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }))} onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }))} onPointerCancel={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }))}>SAUT</button>
      </div>
    </main>
  );
}
