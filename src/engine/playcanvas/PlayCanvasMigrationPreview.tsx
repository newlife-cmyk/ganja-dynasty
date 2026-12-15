import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlayCanvasInteractionTarget, PlayCanvasWorldHandle, RendererStatus, RenderQuality } from './PlayCanvasWorldRuntime';
import { useGameStore } from '../../core/store';
import { buildPlayCanvasWorldSnapshot } from './playCanvasWorldSnapshot';
import './playcanvas-preview.css';
import { GAME_VERSION } from '../../version';
import { HUD } from '../../ui/HUD';
import { Dialogue } from '../../ui/Dialogue';
import { PerformanceOverlay } from '../../ui/PerformanceOverlay';
import { DiagnosticConsole } from '../../ui/DiagnosticConsole';
import { saveGame, loadGame } from '../../systems/save/saveGame';
import { WORLD_HOUR_SECONDS } from '../../simulation/simulationClock';
import { getVillageArrival, type VillageDestination } from '../../world/travelRoutes';
import { getPlayCanvasCameraYawForLocation } from './playCanvasCameraOrientation';
import { isSafeSavedPosition } from '../../world/worldNavigation';
import { PLAYER_ROOT_SPAWN_Y } from '../../systems/assets/worldScaleConstants';
import {
  BUD_ACTOR_ID,
  BUD_BACKPACK_ID,
  BASSE_RIVE_COURIER_CART_ID,
  GREENHOUSE_CAPSULE_WORLD_ITEM_ID,
  SCRAP_WORLD_ITEM_ID,
} from '../../simulation/physicalWorldFactory';
import { PhysicalCartInventoryPanel } from '../../ui/PhysicalCartInventoryPanel';

const INITIAL_STATUS: RendererStatus = {
  phase: 'starting',
  message: 'Préparation du nouveau moteur graphique…',
};

export function PlayCanvasMigrationPreview() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runtimeRef = useRef<PlayCanvasWorldHandle | null>(null);
  const [status, setStatus] = useState<RendererStatus>(INITIAL_STATUS);
  const [quality, setQuality] = useState<RenderQuality>('balanced');
  const [showInfo, setShowInfo] = useState(false);
  const [showPerformance, setShowPerformance] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [saved, setSaved] = useState('NON SAUVEGARDÉ');
  const [interactionMessage, setInteractionMessage] = useState('');
  const [lastPickupCommandId, setLastPickupCommandId] = useState('');
  const [pickupReplayStatus, setPickupReplayStatus] = useState('idle');
  const [pickupReplayCommandId, setPickupReplayCommandId] = useState('');
  const [cartE2eStatus, setCartE2eStatus] = useState('idle');
  const [cartE2eItemId, setCartE2eItemId] = useState('');
  const [worldSnapshot, setWorldSnapshot] = useState(() => buildPlayCanvasWorldSnapshot(useGameStore.getState()));
  const snapshotRef = useRef(worldSnapshot);
  const initialPlayer = worldSnapshot.actors.find(actor => actor.kind === 'player');
  const playerPosition = useRef<[number, number, number]>(initialPlayer
    ? [initialPlayer.position.x, initialPlayer.position.y, initialPlayer.position.z]
    : [0, PLAYER_ROOT_SPAWN_Y, 5.2]);

  const save = useCallback(() => {
    try {
      saveGame(playerPosition.current);
      setSaved('SAUVEGARDE OK');
    } catch (error) {
      useGameStore.getState().setMessage(error instanceof Error ? error.message : 'Échec de sauvegarde.');
      setSaved('ÉCHEC DE SAUVEGARDE');
    }
  }, []);

  const load = useCallback(() => {
    const data = loadGame();
    if (!data) {
      setSaved('AUCUNE SAUVEGARDE VALIDE');
      return;
    }
    useGameStore.getState().hydrate({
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
    playerPosition.current = legacySpawnInsideTavern || unsafeSpawn
      ? (data.zone === 'serre7'
        ? [0, PLAYER_ROOT_SPAWN_Y, 5.2]
        : [0, PLAYER_ROOT_SPAWN_Y, 2])
      : savedPosition;
    useGameStore.getState().setPlayerPosition(playerPosition.current);
    runtimeRef.current?.setCameraYaw(getPlayCanvasCameraYawForLocation(data.zone, {
      x: playerPosition.current[0],
      z: playerPosition.current[2],
    }));
    setSaved('PROGRESSION CHARGÉE');
    if (legacySpawnInsideTavern || unsafeSpawn) {
      useGameStore.getState().setMessage('Position ancienne ou invalide corrigée · Retour à un point sûr.');
    }
  }, []);

  const travelToVillage = useCallback((destination: VillageDestination) => {
    const arrival = getVillageArrival(destination);
    playerPosition.current = arrival.position;
    const state = useGameStore.getState();
    state.setZone('zone_verte');
    state.setPlayerPosition(arrival.position);
    runtimeRef.current?.setCameraYaw(arrival.cameraYaw);
    const labels: Record<VillageDestination, string> = {
      basse_rive: 'Basse-Rive · place artisanale',
      val_morne: 'Val-Morne · champs, moulin et élevage',
      hautes_tiges: 'Hautes-Tiges · ateliers et matériaux',
    };
    state.setMessage('Arrivée par la route des caravanes · ' + labels[destination] + '.');
    setSaved('ZONE ACTUALISÉE');
  }, []);

  const returnToGreenhouse = useCallback(() => {
    const arrival: [number, number, number] = [0, PLAYER_ROOT_SPAWN_Y, 5.2];
    playerPosition.current = arrival;
    const state = useGameStore.getState();
    state.setZone('serre7');
    state.setPlayerPosition(arrival);
    runtimeRef.current?.setCameraYaw(Math.PI);
    state.setMessage('Retour à Serre 7 · le bac de culture et la vanne sont accessibles.');
    setSaved('SERRE 7');
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => useGameStore.getState().advanceWorldHour(), WORLD_HOUR_SECONDS * 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Escape') useGameStore.getState().setDialogue(null);
      if (event.code === 'F3' && !event.repeat) { event.preventDefault(); setShowPerformance(value => !value); }
      if (event.code === 'F8' && !event.repeat) { event.preventDefault(); setShowDiagnostics(value => !value); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // The browser-runtime workflow can request a replay of the exact last pickup
  // receipt. This hook is inert unless the explicit CI query flag is present.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('gd-e2e') !== 'playcanvas') return;
    const replayPickup = (event: Event) => {
      const detail = (event as CustomEvent<unknown>).detail;
      if (!detail || typeof detail !== 'object') return;
      const request = detail as Record<string, unknown>;
      if (typeof request.itemId !== 'string' || typeof request.commandId !== 'string') return;

      const state = useGameStore.getState();
      const hasMatchingPickupReceipt = !!state.physicalWorld.receipts[request.commandId]
        && state.physicalWorld.events.some(event =>
          event.commandId === request.commandId
          && event.type === 'ItemPickedUp'
          && event.itemId === request.itemId,
        );
      setPickupReplayCommandId(request.commandId);
      setPickupReplayStatus('pending');
      if (!hasMatchingPickupReceipt) {
        setInteractionMessage('Aucun reçu de ramassage correspondant à rejouer.');
        setPickupReplayStatus('rejected');
        return;
      }
      const accepted = state.collectWorldItem(request.itemId, undefined, request.commandId);
      setInteractionMessage(useGameStore.getState().message);
      setPickupReplayStatus(accepted ? 'accepted' : 'rejected');
    };

    const prepareCartInventory = () => {
      const current = useGameStore.getState();
      if (current.zone !== 'zone_verte') current.setZone('zone_verte');
      const state = useGameStore.getState();
      const world = state.physicalWorld;
      const cart = world.containers[BASSE_RIVE_COURIER_CART_ID];
      const backpack = world.containers[BUD_BACKPACK_ID];
      const item = world.items[SCRAP_WORLD_ITEM_ID];
      const actor = world.actors[BUD_ACTOR_ID];
      const approach = cart?.interactionPosition ?? cart?.position;
      const hasAccess = cart?.access.policy === 'owner'
        && (cart.access.ownerId === BUD_ACTOR_ID || cart.access.actorIds?.includes(BUD_ACTOR_ID) === true);
      const itemInBackpack = !!item && item.location.kind === 'container'
        && item.location.containerId === BUD_BACKPACK_ID && !!backpack?.itemIds.includes(item.id);
      const reservedQuantity = item
        ? Object.values(world.reservations ?? {})
            .filter(reservation => reservation.itemId === item.id)
            .reduce((total, reservation) => total + reservation.quantity, 0)
        : 0;
      if (!cart || cart.kind !== 'cart' || !cart.position || !approach || !actor || !hasAccess
          || !itemInBackpack || reservedQuantity > 0
          || (item.ownerId && item.ownerId !== BUD_ACTOR_ID)) {
        setCartE2eStatus('rejected');
        return;
      }

      // Reuse the physical ferraille stack already restored from the real v14 save.
      // Container interaction points sit at ground height; preserve Bud's capsule-root Y
      // so the test does not teleport the player camera below the terrain surface.
      const position: [number, number, number] = [approach.x, actor.position.y, approach.z];
      playerPosition.current = position;
      state.setPlayerPosition(position);
      runtimeRef.current?.setCameraYaw(Math.atan2(
        cart.position.x - approach.x,
        cart.position.z - approach.z,
      ));
      setCartE2eItemId(item.id);
      setCartE2eStatus('ready');
    };

    const movePlayerOutsideCartRange = () => {
      const state = useGameStore.getState();
      const cart = state.activePhysicalCartId
        ? state.physicalWorld.containers[state.activePhysicalCartId]
        : state.physicalWorld.containers[BASSE_RIVE_COURIER_CART_ID];
      const actor = state.physicalWorld.actors[BUD_ACTOR_ID];
      const approach = cart?.interactionPosition ?? cart?.position;
      if (!cart || cart.kind !== 'cart' || !actor || !approach) {
        setCartE2eStatus('rejected');
        return;
      }
      const position: [number, number, number] = [
        approach.x + actor.interactionRangeMetres + 1,
        actor.position.y,
        approach.z,
      ];
      playerPosition.current = position;
      state.setPlayerPosition(position);
    };

    // Advance bounded simulation time through the same public hourly action as
    // the live game clock. This exists only in the explicit browser-test build
    // path so recruitment arrivals can be verified without waiting real days.
    const inspectCourierRuntime = (event: Event) => {
      const request = (event as CustomEvent<unknown>).detail;
      if (!request || typeof request !== 'object') return;
      const onResult = (request as Record<string, unknown>).onResult;
      if (typeof onResult !== 'function') return;

      const state = useGameStore.getState();
      const community = state.economy.community;
      const couriers = community.residents.filter(resident =>
        resident.village === 'basse_rive' && resident.employmentPostId === 'br-coursier',
      );
      const candidates = community.residents.filter(resident =>
        resident.village === 'basse_rive' && resident.residentType === 'itinerant',
      );
      const carts = Object.values(state.physicalWorld.containers)
        .filter(container => container.kind === 'cart');
      const snapshot = {
        day: state.economy.day,
        hour: state.economy.hour,
        treasury: community.settlements.basse_rive?.treasury ?? null,
        population: community.settlements.basse_rive?.population ?? null,
        housing: community.settlements.basse_rive?.housing ?? null,
        office: community.employmentOffices.basse_rive ?? null,
        courierResidents: couriers.map(resident => ({
          id: resident.id,
          name: resident.name,
          profession: resident.profession,
          residentType: resident.residentType,
          employmentPostId: resident.employmentPostId ?? null,
        })),
        itinerantCandidates: candidates.map(resident => ({
          id: resident.id,
          name: resident.name,
          residentType: resident.residentType,
        })),
        carts: carts.map(cart => ({
          id: cart.id,
          ownerId: cart.access.policy === 'owner' ? cart.access.ownerId : null,
          position: cart.position ?? null,
        })),
        actors: Object.keys(state.physicalWorld.actors).filter(id => id.startsWith('resident:')),
        message: state.message,
      };
      (onResult as (value: typeof snapshot) => void)(snapshot);
    };

    const advanceWorldHours = (event: Event) => {
      const request = (event as CustomEvent<unknown>).detail;
      if (!request || typeof request !== 'object') return;
      const detail = request as Record<string, unknown>;
      const hours = detail.hours;
      const onComplete = typeof detail.onComplete === 'function'
        ? detail.onComplete as () => void
        : undefined;
      const onError = typeof detail.onError === 'function'
        ? detail.onError as (message: string) => void
        : undefined;
      if (!Number.isSafeInteger(hours) || (hours as number) < 1 || (hours as number) > 192) {
        onError?.('Le nombre d’heures doit être un entier compris entre 1 et 192.');
        return;
      }

      void (async () => {
        try {
          for (let index = 0; index < (hours as number); index += 1) {
            useGameStore.getState().advanceWorldHour();
            // Yield at short deterministic intervals so React and PlayCanvas
            // can publish the updated resident/cart snapshots during long skips.
            if ((index + 1) % 6 === 0 && index + 1 < (hours as number)) {
              await new Promise<void>(resolve => window.setTimeout(resolve, 0));
            }
          }
          onComplete?.();
        } catch (error) {
          onError?.(error instanceof Error ? error.message : String(error));
        }
      })();
    };

    window.addEventListener('gd:replay-world-item-pickup', replayPickup);
    window.addEventListener('gd:prepare-cart-inventory', prepareCartInventory);
    window.addEventListener('gd:move-player-outside-cart-range', movePlayerOutsideCartRange);
    window.addEventListener('gd:advance-world-hours', advanceWorldHours);
    window.addEventListener('gd:inspect-courier-runtime', inspectCourierRuntime);
    return () => {
      window.removeEventListener('gd:replay-world-item-pickup', replayPickup);
      window.removeEventListener('gd:prepare-cart-inventory', prepareCartInventory);
      window.removeEventListener('gd:move-player-outside-cart-range', movePlayerOutsideCartRange);
      window.removeEventListener('gd:advance-world-hours', advanceWorldHours);
      window.removeEventListener('gd:inspect-courier-runtime', inspectCourierRuntime);
    };
  }, []);

  // Subscribe only to authoritative simulation inputs; HUD-only Zustand updates
  // do not rebuild the scene snapshot or create unnecessary GPU work.
  useEffect(() => {
    const unsubscribe = useGameStore.subscribe((nextState, previousState) => {
      if (nextState.physicalWorld === previousState.physicalWorld
          && nextState.economy.community === previousState.economy.community
          && nextState.zone === previousState.zone) return;
      const nextSnapshot = buildPlayCanvasWorldSnapshot(nextState);
      snapshotRef.current = nextSnapshot;
      setWorldSnapshot(nextSnapshot);
      runtimeRef.current?.updateWorld(nextSnapshot);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let mounted = true;
    let runtime: PlayCanvasWorldHandle | null = null;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reactSetupCount = Number(canvas.dataset.playcanvasReactSetupCount ?? 0) + 1;
    canvas.dataset.playcanvasReactSetupCount = String(reactSetupCount);
    canvas.dataset.playcanvasReactCleanedUp = 'false';

    void import('./PlayCanvasWorldRuntime').then(({ createPlayCanvasWorld }) => {
      if (!mounted) return undefined;
      return createPlayCanvasWorld(canvas, (next) => {
        if (mounted) {
          setStatus(next);
          if (next.quality) setQuality(next.quality);
        }
      }, snapshotRef.current, (position) => {
        playerPosition.current = position;
        useGameStore.getState().setPlayerPosition(position);
      }, (target: PlayCanvasInteractionTarget) => {
        const state = useGameStore.getState();
        let changed = false;

        switch (target.kind) {
          case 'item':
            changed = target.id === GREENHOUSE_CAPSULE_WORLD_ITEM_ID
              ? state.collectGreenhouseCapsule(playerPosition.current)
              : state.collectWorldItem(target.id, playerPosition.current);
            break;
          case 'greenhouse-valve':
            changed = state.activateGreenhouseValve();
            break;
          case 'resident': {
            const resident = snapshotRef.current.residents.find(entry => entry.id === target.id);
            const actor = state.physicalWorld.actors.bud;
            if (!resident || !actor) {
              state.setMessage('Cet habitant n’est plus disponible dans le quartier.');
              break;
            }
            const distance = Math.hypot(
              resident.position.x - actor.position.x,
              resident.position.y - actor.position.y,
              resident.position.z - actor.position.z,
            );
            if (distance > actor.interactionRangeMetres + 0.05) {
              state.setMessage('Approche-toi de l’habitant pour engager la conversation.');
              break;
            }
            state.meetResident(target.id);
            changed = true;
            break;
          }
          case 'container': {
            const container = state.physicalWorld.containers[target.id];
            changed = container?.kind === 'cart'
              ? state.openPhysicalCartInventory(target.id)
              : state.openPhysicalHouseholdPantry(target.id, playerPosition.current);
            break;
          }
          case 'workstation': {
            const station = state.physicalWorld.workstations?.[target.id];
            if (!station) {
              state.setMessage('Ce poste de travail n’est plus disponible.');
              break;
            }
            const output = state.physicalWorld.containers[station.outputContainerId];
            changed = output?.itemIds.length
              ? state.collectHempIndustryProduct(target.id, playerPosition.current)
              : state.depositHempIndustryInput(target.id, playerPosition.current);
            break;
          }
          case 'crop':
            changed = target.stage === 'mature'
              ? state.harvestHempCropAtPlot(target.plotId, playerPosition.current)
              : (state.setMessage(target.stage === 'withered'
                ? 'Cette plante est desséchée et ne peut plus être récoltée.'
                : 'La plante doit arriver à maturité avant la récolte.'), false);
            break;
        }

        const committedState = useGameStore.getState();
        setInteractionMessage(committedState.message);
        if (target.kind === 'item' && changed) {
          const pickupEvent = [...committedState.physicalWorld.events].reverse().find(
            event => event.type === 'ItemPickedUp' && event.itemId === target.id,
          );
          if (pickupEvent) setLastPickupCommandId(pickupEvent.commandId);
        }
        return changed;
      }, (zone, position) => {
        playerPosition.current = position;
        const current = useGameStore.getState();
        current.setZone(zone);
        current.setPlayerPosition(position);
        current.setMessage(zone === 'zone_verte'
          ? 'Tu quittes Serre 7 et rejoins la route de Basse-Rive.'
          : 'Tu retournes dans la Serre 7 · le bac de culture et la vanne sont prêts.');
        setSaved(zone === 'serre7' ? 'SERRE 7' : 'BASSE-RIVE');
      });
    }).then((handle) => {
      if (!handle) return;
      if (!mounted) {
        handle.destroy();
        return;
      }
      runtime = handle;
      runtimeRef.current = handle;
      handle.updateWorld(snapshotRef.current);
    }).catch((error: unknown) => {
      if (!mounted) return;
      const message = error instanceof Error ? error.message : String(error);
      setStatus({ phase: 'error', message: `Échec du nouveau renderer : ${message}` });
    });

    return () => {
      mounted = false;
      const cleanupCount = Number(canvas.dataset.playcanvasReactCleanupCount ?? 0) + 1;
      canvas.dataset.playcanvasReactCleanupCount = String(cleanupCount);
      canvas.dataset.playcanvasReactCleanedUp = 'true';
      canvas.dataset.playcanvasReactCleanupAt = performance.now().toFixed(1);
      runtime?.destroy();
      runtimeRef.current = null;
    };
    // The engine runtime is created once. Quality is applied through the ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changeQuality = (next: RenderQuality) => {
    setQuality(next);
    runtimeRef.current?.setQuality(next);
  };

  const playerSnapshot = worldSnapshot.actors.find(actor => actor.kind === 'player');

  return (
    <main
      className="pc-preview"
      data-testid="playcanvas-preview"
      data-zone={worldSnapshot.zone}
      data-greenhouse-seed-planted={worldSnapshot.greenhouse.seedPlanted ? 'true' : 'false'}
      data-greenhouse-valve-activated={worldSnapshot.greenhouse.valveActivated ? 'true' : 'false'}
      data-player-id={playerSnapshot?.id ?? ''}
      data-player-x={playerSnapshot?.position.x ?? ''}
      data-player-y={playerSnapshot?.position.y ?? ''}
      data-player-z={playerSnapshot?.position.z ?? ''}
      data-world-tick={worldSnapshot.world.tick}
      data-world-version={worldSnapshot.world.version}
      data-world-item-count={worldSnapshot.metrics.worldItemCount}
      data-last-pickup-command-id={lastPickupCommandId}
      data-pickup-replay-status={pickupReplayStatus}
      data-pickup-replay-command-id={pickupReplayCommandId}
      data-cart-e2e-status={cartE2eStatus}
      data-cart-e2e-item-id={cartE2eItemId}
      data-renderer-status={status.phase}
    >
      <canvas ref={canvasRef} className="pc-preview__canvas" aria-label={worldSnapshot.zone === 'serre7' ? 'Serre 7 · scène PlayCanvas' : 'Basse-Rive · scène PlayCanvas'} />
      {interactionMessage && (
        <div className="pc-preview__interaction-toast" role="status" aria-live="polite">
          {interactionMessage}
        </div>
      )}
      <header className="pc-preview__topbar">
        <a className="pc-preview__brand" href="/" aria-label="Retour à Ganja Dynasty">
          <span className="pc-preview__sigil">G</span>
          <span><b>GANJA DYNASTY</b><small>PLAYCANVAS PRODUCTION PORT · BUILD {GAME_VERSION.toUpperCase()}</small></span>
        </a>
        <div className="pc-preview__top-actions">
          <span className={`pc-preview__state pc-preview__state--${status.phase}`} data-runtime-constrained={status.runtimeConstrained ? "true" : "false"} data-render-quality={status.quality ?? "unknown"} data-gpu-renderer={status.gpu ?? "unknown"} data-target-pixel-ratio={status.targetPixelRatio?.toFixed(2) ?? "unknown"}>{status.phase.replace('-', ' ')}</span>
          <button type="button" className="pc-preview__button" onClick={() => setShowInfo(value => !value)}>{showInfo ? 'MASQUER' : 'DIAGNOSTIC'}</button>
          <button type="button" className="pc-preview__button" onClick={() => setShowDiagnostics(value => !value)}>LOGS · F8</button>
          {worldSnapshot.zone === 'zone_verte' && (
            <button type="button" className="pc-preview__button" onClick={returnToGreenhouse}>RETOUR SERRE 7</button>
          )}
          {worldSnapshot.zone === 'serre7' && (
            <>
              <span className="pc-preview__button" aria-label="Zone actuelle">SERRE 7</span>
              <button type="button" className="pc-preview__button" onClick={() => travelToVillage('basse_rive')}>RETOUR BASSE-RIVE</button>
            </>
          )}
          <a className="pc-preview__button" href={window.location.pathname}>COMPARER THREE</a>
        </div>
      </header>

      <section className="pc-preview__quality" aria-label="Profil de qualité graphique">
        <span>QUALITÉ</span>
        {(['low', 'balanced', 'high'] as const).map(level => (
          <button key={level} type="button" className={quality === level ? 'is-active' : ''} onClick={() => changeQuality(level)}>{level === 'low' ? 'PERFORMANCE' : level === 'balanced' ? 'ÉQUILIBRÉ' : 'ULTRA'}</button>
        ))}
      </section>

      {showInfo && (
        <aside className="pc-preview__panel">
          <div className="pc-preview__panel-eyebrow">MOTEUR CIBLE · PLAYCANVAS</div>
          <h1>{worldSnapshot.zone === 'serre7' ? 'Serre 7 · germination et hydraulique.' : 'Le monde de Basse-Rive.'}</h1>
          <p>Renderer PlayCanvas et simulation autoritaire partagée : inventaire, ateliers, économie, habitants, transport et sauvegardes v14 sont pilotés par les commandes du jeu.</p>
          <div className="pc-preview__metrics">
            <div><small>FPS</small><b>{status.fps ?? '—'}</b></div>
            <div><small>API</small><b>{status.backend?.toUpperCase() ?? '—'}</b></div>
            <div><small>DPR RÉEL</small><b>{status.pixelRatio?.toFixed(2) ?? '—'}</b></div>
            <div><small>DRAW CALLS</small><b>{status.drawCalls ?? '—'}</b></div>
          </div>
          <div className="pc-preview__detail"><span>ACTEURS PHYSIQUES</span><b>{worldSnapshot.metrics.actorCount}</b></div>
          <div className="pc-preview__detail"><span>ITEMS AU SOL</span><b>{worldSnapshot.metrics.worldItemCount}</b></div>
          <div className="pc-preview__detail"><span>CONTENEURS POSITIONNÉS</span><b>{worldSnapshot.metrics.positionedContainerCount}</b></div>
          <div className="pc-preview__detail"><span>POSTES DE TRAVAIL</span><b>{worldSnapshot.metrics.workstationCount}</b></div>
          <div className="pc-preview__detail"><span>CULTURES PHYSIQUES</span><b>{worldSnapshot.metrics.cropCount}</b></div>
          <div className="pc-preview__detail"><span>ORDRES EN COURS</span><b>{worldSnapshot.metrics.activeWorkOrderCount}</b></div>
          <div className="pc-preview__detail"><span>HABITANTS SIMULÉS</span><b>{worldSnapshot.metrics.residentCount}</b></div>
          <div className="pc-preview__detail"><span>TRANSPORTS RÉGIONAUX</span><b>{worldSnapshot.metrics.shipmentCount}</b></div>
          <div className="pc-preview__detail"><span>TICK SIMULATION</span><b>{worldSnapshot.world.tick} · v{worldSnapshot.world.version}</b></div>
          <div className="pc-preview__detail"><span>ZONE ACTIVE</span><b>{worldSnapshot.zone}</b></div>
          <div className="pc-preview__detail"><span>GPU</span><b>{status.gpu ?? 'Détection…'}</b></div>
          <div className="pc-preview__detail"><span>DPR CIBLE</span><b>{status.targetPixelRatio?.toFixed(2) ?? '—'}</b></div>
          <div className="pc-preview__detail"><span>PRIMITIFS</span><b>{status.primitiveCount?.toLocaleString('fr-FR') ?? 'non exposé par ce build'}</b></div>
          <div className="pc-preview__detail"><span>FRAME P95</span><b>{status.frameP95Ms !== undefined ? `${status.frameP95Ms.toFixed(1)} ms` : '—'}</b></div>
          <div className="pc-preview__detail"><span>CPU RENDU</span><b>{status.cpuRenderMs !== undefined ? `${status.cpuRenderMs.toFixed(1)} ms` : '—'}</b></div>
          <div className="pc-preview__detail"><span>GPU FRAME</span><b>{status.gpuFrameMs !== undefined ? `${status.gpuFrameMs.toFixed(1)} ms` : 'non mesuré / non supporté'}</b></div>
          <div className="pc-preview__detail"><span>VRAM ESTIMÉE</span><b>{status.gpuMemoryMb !== undefined ? `${status.gpuMemoryMb.toFixed(0)} Mo` : '—'}</b></div>
          <div className="pc-preview__detail"><span>VRAM TEXTURES</span><b>{status.gpuTextureMemoryMb !== undefined ? `${status.gpuTextureMemoryMb.toFixed(0)} Mo` : '—'}</b></div>
          <div className="pc-preview__detail"><span>CAPACITÉS RENDU</span><b>DYNAMIC SKY / IBL / PBR / SHADOWS</b></div>
          <div className="pc-preview__detail"><span>PROFIL ACTIF</span><b>{status.runtimeConstrained ? 'LOGICIEL · POST-EFFETS RÉDUITS' : 'AGX · TAA · SSAO'}</b></div>
          <div className="pc-preview__detail"><span>OMBRES</span><b>{status.runtimeConstrained ? 'DÉSACTIVÉES · GPU LOGICIEL' : 'SOLAIRE · CASCADES · ON'}</b></div>
          <div className="pc-preview__detail" data-warmup-frames={status.warmupFrames ?? 0}><span>SHADERS / IMAGES</span><b>{status.warmupFrames !== undefined ? `${status.warmupFrames}/45 images` : 'en attente'}</b></div>
          <div className="pc-preview__asset-progress"><div><span>ASSETS GPU</span><b>{status.loadedAssets ?? 0}/{status.totalAssets ?? 31}</b></div><i><em style={{ width: `${Math.min(100, ((status.loadedAssets ?? 0) / Math.max(1, status.totalAssets ?? 31)) * 100)}%` }} /></i></div>
          <div className="pc-preview__message" role="status">{status.message}</div>
          <small className="pc-preview__controls">ZQSD / FLÈCHES : BOUGER · SHIFT : COURIR · ESPACE : SAUTER · CLIC : INTERAGIR · ITEMS, HABITANTS, COFFRES, POSTES ET CULTURES · SOURIS : ORBITER · MOLETTE : ZOOM</small>
        </aside>
      )}

      {status.phase === 'ready' && (
        <>
          <HUD
            onSave={save}
            onLoad={load}
            onTravel={travelToVillage}
            saved={saved}
            playerPosition={playerPosition}
          />
          <Dialogue />
          <PhysicalCartInventoryPanel />
          <div className="crosshair" aria-hidden="true">+</div>
          <div className="mobile-controls" aria-label="Commandes tactiles">
            <button aria-label="Avancer" onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }))} onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }))} onPointerCancel={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }))}>↑</button>
            <button aria-label="Gauche" onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyA' }))} onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyA' }))} onPointerCancel={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyA' }))}>←</button>
            <button aria-label="Reculer" onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyS' }))} onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyS' }))} onPointerCancel={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyS' }))}>↓</button>
            <button aria-label="Droite" onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyD' }))} onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyD' }))} onPointerCancel={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyD' }))}>→</button>
          </div>
          <div className="mobile-actions" aria-label="Actions tactiles">
            <button onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE' }))} onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE' }))} onPointerCancel={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE' }))}>E · ACTION</button>
            <button onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }))} onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }))} onPointerCancel={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }))}>SAUT</button>
          </div>
        </>
      )}
      <DiagnosticConsole open={showDiagnostics} onClose={() => setShowDiagnostics(false)} />
      <PerformanceOverlay enabled={showPerformance} zone={worldSnapshot.zone} />
      <footer className="pc-preview__footer">
        <span>PLAYCANVAS 2.24.4</span><span>WEBGPU → WEBGL 2</span><span>GAMEPLAY · SAVE V14</span>
      </footer>
    </main>
  );
}
