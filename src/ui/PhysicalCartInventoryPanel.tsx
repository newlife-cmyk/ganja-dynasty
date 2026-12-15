import { useEffect } from 'react';
import { getContainerLoad, getReservedHaulCapacity, getReservedItemQuantity } from '../simulation/physicalWorldCore';
import { BUD_BACKPACK_ID } from '../simulation/physicalWorldFactory';
import { useGameStore } from '../core/store';
import type { Resident } from '../simulation/villages';

type TransferDirection = 'to-cart' | 'to-backpack';

export function resolvePhysicalCartOwnerLabel(ownerId: string | undefined, residents: readonly Resident[]): string {
  const residentId = ownerId?.startsWith('resident:') ? ownerId.slice('resident:'.length) : undefined;
  return (residentId ? residents.find(resident => resident.id === residentId)?.name : undefined) ?? 'ÉQUIPE LOGISTIQUE';
}

function ItemRows({
  containerId,
  direction,
  onTransfer,
}: {
  containerId: string;
  direction: TransferDirection;
  onTransfer: (itemId: string, quantity: number, direction: TransferDirection) => void;
}) {
  const world = useGameStore(state => state.physicalWorld);
  const container = world.containers[containerId];
  if (!container) return <p className="pc-cart-panel__empty">Conteneur indisponible.</p>;

  const rows = container.itemIds.flatMap(itemId => {
    const item = world.items[itemId];
    if (!item || item.location.kind !== 'container' || item.location.containerId !== container.id) return [];
    const reservedQuantity = getReservedItemQuantity(world, item.id);
    const reservedByHaul = Object.values(world.haulingJobs ?? {}).some(job =>
      job.workerContainerId === container.id && job.itemId === item.id
      && ['to-source', 'to-destination', 'blocked'].includes(job.phase));
    const availableQuantity = reservedByHaul ? 0 : Math.max(0, item.quantity - reservedQuantity);
    return [{ item, reservedQuantity, availableQuantity, reservedByHaul }];
  }).sort((a, b) => a.item.definitionId.localeCompare(b.item.definitionId, 'fr') || a.item.id.localeCompare(b.item.id, 'en'));

  if (!rows.length) return <p className="pc-cart-panel__empty">Aucun objet physique.</p>;
  return (
    <div className="pc-cart-panel__items">
      {rows.map(({ item, reservedQuantity, availableQuantity, reservedByHaul }) => (
        <article
          className="pc-cart-panel__item"
          key={item.id}
          data-testid={`physical-cart-item-${item.id}`}
          data-item-id={item.id}
          data-container-id={container.id}
          data-quantity={item.quantity}
          data-available-quantity={availableQuantity}
          data-reserved-quantity={reservedQuantity}
        >
          <div className="pc-cart-panel__item-copy">
            <b>{item.definitionId.replaceAll('_', ' ')}</b><small>{item.id}</small>
            <small>{item.quantity} total · {availableQuantity} libre · {reservedQuantity} réservé{reservedByHaul ? ' · transport verrouillé' : ''}</small>
            <small>État {Math.round(item.condition)}%{item.quality !== undefined ? ` · qualité ${Math.round(item.quality)}%` : ''}{item.lotId ? ` · lot ${item.lotId}` : ''}</small>
            {item.provenance.length > 0 && <small>Origine : {item.provenance.join(' · ')}</small>}
          </div>
          <button type="button" disabled={availableQuantity < 1} onClick={() => onTransfer(item.id, availableQuantity, direction)}>
            {direction === 'to-cart' ? 'CHARGER' : 'REPRENDRE'}{availableQuantity > 0 ? ` · ${availableQuantity}` : ''}
          </button>
        </article>
      ))}
    </div>
  );
}

export function PhysicalCartInventoryPanel() {
  const cartId = useGameStore(state => state.activePhysicalCartId);
  const zone = useGameStore(state => state.zone);
  const world = useGameStore(state => state.physicalWorld);
  const residents = useGameStore(state => state.economy.community.residents);
  const transferItem = useGameStore(state => state.transferPhysicalCartItem);
  const close = useGameStore(state => state.closePhysicalCartInventory);
  const cart = cartId ? world.containers[cartId] : undefined;
  const cartOwnerId = cart?.access.policy === 'owner' ? cart.access.ownerId : undefined;
  const ownerLabel = resolvePhysicalCartOwnerLabel(cartOwnerId, residents);
  const actor = world.actors.bud;
  const approach = cart?.interactionPosition ?? cart?.position;

  useEffect(() => {
    if (!cartId) return;
    if (zone !== 'zone_verte' || cart?.kind !== 'cart' || !actor || !approach
        || Math.hypot(
          actor.position.x - approach.x,
          actor.position.y - approach.y,
          actor.position.z - approach.z,
        ) > actor.interactionRangeMetres + 0.12
        || cart.access.policy !== 'owner'
        || (cart.access.ownerId !== 'bud' && !cart.access.actorIds?.includes('bud'))) {
      close();
    }
  }, [cartId, zone, cart, actor, approach, close]);

  if (!cartId || zone !== 'zone_verte') return null;
  const backpack = world.containers[BUD_BACKPACK_ID];
  if (!cart || cart.kind !== 'cart' || !backpack) return null;
  const load = getContainerLoad(world, cart.id);
  const reservedIncoming = getReservedHaulCapacity(world, cart.id);

  return (
    <section
      className="pc-cart-panel"
      role="dialog"
      aria-label="Inventaire de la charrette"
      data-testid="physical-cart-inventory"
      data-cart-id={cart.id}
    >
      <header className="pc-cart-panel__header">
        <div><small data-cart-owner-id={cartOwnerId ?? ''}>TRANSPORT PHYSIQUE · {ownerLabel.toLocaleUpperCase('fr-FR')}</small><h2>Inventaire de la charrette</h2>
          <p>Les objets affichés sont les ItemEntity persistantes du monde.</p></div>
        <button type="button" className="pc-cart-panel__close" onClick={close} aria-label="Fermer l’inventaire">×</button>
      </header>
      <div className="pc-cart-panel__capacity" aria-label="Capacité de la charrette">
        <div><span>MASSE</span><b>{(load?.massKg ?? 0).toFixed(1)} / {cart.capacityMassKg.toFixed(1)} kg</b></div>
        <div><span>VOLUME</span><b>{(load?.volumeLitres ?? 0).toFixed(1)} / {cart.capacityVolumeLitres.toFixed(1)} L</b></div>
        <div><span>EMPLACEMENTS</span><b>{load?.slots ?? 0} / {cart.maxSlots}</b></div>
        <small>Capacité réservée aux transports entrants : {reservedIncoming.massKg.toFixed(1)} kg · {reservedIncoming.volumeLitres.toFixed(1)} L · {reservedIncoming.slots} emplacement(s).</small>
        <small>
          Disponible après stock et réservations : {Math.max(0, cart.capacityMassKg - (load?.massKg ?? 0) - reservedIncoming.massKg).toFixed(1)} kg ·
          {Math.max(0, cart.capacityVolumeLitres - (load?.volumeLitres ?? 0) - reservedIncoming.volumeLitres).toFixed(1)} L ·
          {Math.max(0, cart.maxSlots - (load?.slots ?? 0) - reservedIncoming.slots)} emplacement(s).
        </small>
      </div>
      <div className="pc-cart-panel__columns">
        <section><h3>CHARRETTE · {cart.itemIds.length} pile(s)</h3><ItemRows containerId={cart.id} direction="to-backpack" onTransfer={transferItem} /></section>
        <section><h3>SACOCHE · {backpack.itemIds.length} pile(s)</h3><ItemRows containerId={backpack.id} direction="to-cart" onTransfer={transferItem} /></section>
      </div>
      <footer>Les quantités réservées aux travaux restent indisponibles. Chaque transfert revérifie portée, accès, identité, capacité et version du monde.</footer>
    </section>
  );
}
