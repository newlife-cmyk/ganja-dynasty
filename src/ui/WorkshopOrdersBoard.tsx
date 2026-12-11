import { useMemo, useState } from 'react';
import { useGameStore } from '../core/store';
import { getWorkshopOrderRecipe, getWorkshopOrderRecipesForProfession, type WorkshopOrder, type WorkshopOrderStatus } from '../simulation/workshopOrders';
import type { VillageWorld } from '../simulation/villages';

const STATUS_LABELS: Record<WorkshopOrderStatus, string> = {
  queued: 'EN FILE', active: 'EN COURS', paused: 'EN PAUSE', blocked: 'BLOQUÉ',
  completed: 'TERMINÉ', cancelled: 'ANNULÉ',
};

export function WorkshopOrdersBoard({ community }: { community: VillageWorld }) {
  const createOrder = useGameStore(state => state.createWorkshopOrder);
  const setOrderAction = useGameStore(state => state.setWorkshopOrderAction);
  const [residentId, setResidentId] = useState('');
  const [recipeId, setRecipeId] = useState('');
  const [targetBatches, setTargetBatches] = useState(3);
  const [priority, setPriority] = useState(2);

  const workers = useMemo(() => community.residents.filter(resident =>
    resident.residentType !== 'itinerant'
      && resident.profession !== 'habitant'
      && resident.profession !== 'mendiant'
      && getWorkshopOrderRecipesForProfession(resident.profession).length > 0,
  ), [community.residents]);
  const selectedWorker = workers.find(worker => worker.id === residentId) ?? workers[0];
  const recipes = selectedWorker ? getWorkshopOrderRecipesForProfession(selectedWorker.profession) : [];
  const selectedRecipe = recipes.find(recipe => recipe.id === recipeId) ?? recipes[0];
  const orders = [...community.workshopOrders].sort((a, b) => {
    const rank = (status: WorkshopOrderStatus) => status === 'active' ? 0 : status === 'blocked' ? 1 : status === 'queued' ? 2 : status === 'paused' ? 3 : 4;
    return rank(a.status) - rank(b.status) || a.priority - b.priority || b.createdDay - a.createdDay || b.createdHour - a.createdHour || b.id.localeCompare(a.id, 'en');
  }).slice(0, 24);

  const submitOrder = () => {
    if (!selectedWorker || !selectedRecipe) return;
    if (createOrder(selectedWorker.id, selectedRecipe.id, targetBatches, priority)) {
      setTargetBatches(3);
    }
  };

  return <section className="workshop-orders-manager">
    <div className="workshop-orders-manager-heading">
      <div>
        <div className="eyebrow">GESTION DE PRODUCTION · ORDRES PERSISTANTS</div>
        <h3>CONSIGNES AUX ATELIERS</h3>
      </div>
      <span>{community.workshopOrders.filter(order => !['completed', 'cancelled'].includes(order.status)).length} OUVERT(S)</span>
    </div>
    <p className="workshop-orders-manager-intro">Définis une recette et un nombre de lots. Un lot est réservé avant le travail ; les matières ne sont consommées qu’à la validation du ledger. La priorité d’employé départage d’abord les travailleurs, puis la priorité d’ordre départage leurs commandes.</p>

    {selectedWorker && selectedRecipe ? <div className="workshop-order-create">
      <label>EMPLOYÉ / ATELIER
        <select value={selectedWorker.id} onChange={event => { setResidentId(event.target.value); setRecipeId(''); }}>
          {workers.map(worker => <option key={worker.id} value={worker.id}>{worker.name} · {worker.profession.replaceAll('_', ' ')} · {worker.workplace}</option>)}
        </select>
      </label>
      <label>RECETTE
        <select value={selectedRecipe.id} onChange={event => setRecipeId(event.target.value)}>
          {recipes.map(recipe => <option key={recipe.id} value={recipe.id}>{recipe.label}</option>)}
        </select>
      </label>
      <div className="workshop-order-create-row">
        <label>LOTS À PRODUIRE
          <input type="number" min={1} max={999} step={1} value={targetBatches} onChange={event => setTargetBatches(Math.max(1, Math.min(999, Math.floor(Number(event.target.value) || 1))))} />
        </label>
        <label>PRIORITÉ
          <select value={priority} onChange={event => setPriority(Number(event.target.value))}>
            <option value={1}>Haute</option><option value={2}>Normale</option><option value={3}>Basse</option>
          </select>
        </label>
        <button type="button" onClick={submitOrder}>AJOUTER À LA FILE</button>
      </div>
      <small className="workshop-order-recipe-output">Sortie par lot : {Object.entries(selectedRecipe.outputs).map(([good, amount]) => `${amount} ${good.replaceAll('_', ' ')}`).join(' · ')} · intrants : {Object.entries(selectedRecipe.inputs).length ? Object.entries(selectedRecipe.inputs).map(([good, amount]) => `${amount} ${good.replaceAll('_', ' ')}`).join(' · ') : 'extraction sur site'}</small>
    </div> : <p className="workshop-empty">Aucun employé affecté à une recette pilotable. Recrute ou affecte un spécialiste pour ouvrir une file de production.</p>}

    <div className="workshop-order-queue-heading"><b>FILE DES COMMANDES</b><small>{community.workshopOrders.length} ordre(s) sauvegardé(s) · affichage des 24 plus prioritaires</small></div>
    {orders.length === 0 ? <small className="workshop-empty">Aucune consigne. Les ateliers conservent leur comportement autonome habituel.</small> : <div className="workshop-order-queue">
      {orders.map(order => <WorkshopOrderCard key={order.id} order={order} community={community} onAction={setOrderAction} />)}
    </div>}
  </section>;
}

function WorkshopOrderCard({ order, community, onAction }: {
  order: WorkshopOrder;
  community: VillageWorld;
  onAction: (orderId: string, action: 'pause' | 'resume' | 'cancel') => boolean;
}) {
  const recipe = getWorkshopOrderRecipe(order.recipeId, order.profession);
  const canControl = order.status !== 'completed' && order.status !== 'cancelled';
  const canPause = order.status === 'queued' || order.status === 'active' || order.status === 'blocked';
  const villageName = community.settlements[order.village]?.name ?? order.village;
  return <article className="workshop-order-card" data-status={order.status}>
    <header><b>{recipe?.label ?? order.recipeId}</b><span>{STATUS_LABELS[order.status]}</span></header>
    <small>{villageName} · {order.workplace} · priorité {order.priority === 1 ? 'haute' : order.priority === 2 ? 'normale' : 'basse'}</small>
    <strong>{order.completedBatches + order.reservedBatches}/{order.targetBatches} lots engagés ou terminés</strong>
    <div className="workshop-order-progress"><i style={{ width: `${Math.min(100, (order.completedBatches + order.reservedBatches) / order.targetBatches * 100)}%` }} /></div>
    {order.blockedReason && <p className="workshop-order-blocked">{order.blockedReason}</p>}
    {order.reservedBatches > 0 && <small>{order.reservedBatches} lot(s) déjà au travail ; ils vont à leur terme.</small>}
    {canControl && <div className="workshop-order-actions">
      <button type="button" onClick={() => onAction(order.id, canPause ? 'pause' : 'resume')}>{canPause ? 'SUSPENDRE' : 'REPRENDRE'}</button>
      <button type="button" className="workshop-order-cancel" onClick={() => onAction(order.id, 'cancel')}>ANNULER</button>
    </div>}
  </article>;
}
