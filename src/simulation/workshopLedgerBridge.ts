import {
  completeWorkshopBatch,
  reserveMaterial,
  transferMaterial,
  withdrawSettlementMaterial,
  cloneMaterialLedgerState,
  sealMaterialLedgerState,
  type MaterialLedgerState,
  type StorageLocation,
} from './materialLedger';
import type { Material, VillageWorld, Resident } from './villages';
import { isPhysicalWorkshopOutput, type WorkshopInputAllocation, type WorkshopTask } from './workshopProduction';

export interface WorkshopLedgerSyncResult {
  world: VillageWorld;
  ledger: MaterialLedgerState;
  success: boolean;
  message: string;
}

const cloneLedger = cloneMaterialLedgerState;
const cloneWorld = (world: VillageWorld): VillageWorld => JSON.parse(JSON.stringify(world)) as VillageWorld;
const stableToken = (value: string): string => {
  if (/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,59}$/.test(value)) return value;
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `legacy-${(hash >>> 0).toString(16).padStart(8, '0')}`;
};
const taskToken = (task: WorkshopTask) => stableToken(task.id);
const workshopId = (resident: Pick<Resident, 'village' | 'id'>) => `workshop-${resident.village}-${stableToken(resident.id)}`;
const outputLocationId = (resident: Pick<Resident, 'village'>, task: WorkshopTask) =>
  task.target === 'market' ? `${resident.village}-market-store` : `${resident.village}-warehouse`;
const shipmentCargoLocationId = (shipmentId:number) => `shipment-cargo-${shipmentId}`;
const stageReceiptId = (task: WorkshopTask) => `workshop-stage-${taskToken(task)}`;
const batchReceiptId = (task: WorkshopTask) => `workshop-batch-${taskToken(task)}`;
const reservationId = (task: WorkshopTask, material: Material) => `reserve-${taskToken(task)}-${material}`;
const sourceReservationId = (task:WorkshopTask,material:Material,locationId:string) => `source-reserve-${stableToken(`${taskToken(task)}-${material}-${locationId}`)}`;
const sourceTransferId = (task:WorkshopTask,material:Material,locationId:string) => `source-transfer-${stableToken(`${taskToken(task)}-${material}-${locationId}`)}`;

function ensureWorkshopLocation(ledger: MaterialLedgerState, resident: Resident): string {
  const id = workshopId(resident);
  if (!ledger.locations[id]) {
    const location: StorageLocation = {
      id, village: resident.village, kind: 'workshop', capacity: 100,
      stock: {},
    };
    ledger.locations[id] = location;
  }
  return id;
}

/**
 * Stages the exact input allocation recorded by the village simulation.
 * Legacy tasks without an allocation map still debit only the aggregate.
 * Physical source lots are reserved and transferred into the resident's
 * workshop before the complete input set is reserved for its production batch.
 */
function stageTask(ledgerInput: MaterialLedgerState, resident: Resident, task: WorkshopTask): {
  ledger: MaterialLedgerState; success: boolean; message: string;
} {
  const receiptId = stageReceiptId(task);
  const normalizedAllocations = task.inputAllocations
    ? Object.fromEntries(Object.entries(task.inputAllocations).sort(([a], [b]) => a.localeCompare(b)).map(([material, allocation]) => [
      material,
      {
        aggregate: allocation.aggregate,
        physical: [...allocation.physical].sort((a, b) => a.locationId.localeCompare(b.locationId)),
      },
    ]))
    : undefined;
  const signaturePayload = {
    operation: 'stage_workshop', resident: stableToken(resident.id), task: taskToken(task), inputs: task.inputs,
    ...(normalizedAllocations ? { inputAllocations: normalizedAllocations } : {}),
  };
  const signature = JSON.stringify(signaturePayload);
  if (signature.length > 512) return { ledger: ledgerInput, success: false, message: 'Répartition des intrants trop complexe pour le reçu de reprise.' };
  const existingReceipt = ledgerInput.transactionReceipts[receiptId];
  if (existingReceipt !== undefined) {
    return existingReceipt === signature
      ? { ledger: ledgerInput, success: true, message: 'Intrants déjà préparés.' }
      : { ledger: ledgerInput, success: false, message: 'Conflit de reçu lors de la préparation de l’atelier.' };
  }

  // Existing work tasks are revisited on every hour. Check their durable receipt
  // before cloning the growing ledger; only a genuinely new task needs a draft.
  let ledger = cloneLedger(ledgerInput);
  const locationId = ensureWorkshopLocation(ledger, resident);
  // cloneLedger now shares untouched immutable locations. This workshop is the
  // one location whose aggregate inputs are staged directly in this draft.
  const existingWorkshop = ledger.locations[locationId];
  ledger.locations[locationId] = { ...existingWorkshop, stock: { ...existingWorkshop.stock } };
  const inputTotal = Object.values(task.inputs).reduce<number>((sum, amount) => sum + (amount ?? 0), 0);
  const location = ledger.locations[locationId];
  const used = Object.values(location.stock).reduce((sum, amount) => sum + (amount ?? 0), 0);
  if (!Number.isSafeInteger(inputTotal) || inputTotal < 0 || used + inputTotal > location.capacity) {
    return { ledger: ledgerInput, success: false, message: `Capacité insuffisante dans ${resident.workplace}.` };
  }

  const allocations: Record<string, WorkshopInputAllocation> = normalizedAllocations
    ? normalizedAllocations as Record<string, WorkshopInputAllocation>
    : Object.fromEntries((Object.entries(task.inputs) as [Material, number][]).map(([material, amount]) => [
      material, { aggregate: amount, physical: [] },
    ]));
  if (Object.keys(allocations).sort().join('|') !== Object.keys(task.inputs).sort().join('|')) {
    return { ledger: ledgerInput, success: false, message: 'Répartition des intrants incompatible avec la recette.' };
  }

  for (const [material, amount] of Object.entries(task.inputs) as [Material, number][]) {
    const allocation = allocations[material];
    if (!Number.isSafeInteger(amount) || amount <= 0 || !allocation
      || !Number.isSafeInteger(allocation.aggregate) || allocation.aggregate < 0
      || !Array.isArray(allocation.physical)
      || allocation.aggregate + allocation.physical.reduce((sum, source) => sum + source.amount, 0) !== amount) {
      return { ledger: ledgerInput, success: false, message: `Répartition invalide pour ${material}.` };
    }

    if (allocation.aggregate > 0) {
      ledger.locations[locationId].stock[material] = (ledger.locations[locationId].stock[material] ?? 0) + allocation.aggregate;
    }

    const seenSources = new Set<string>();
    for (const source of allocation.physical) {
      const sourceLocation = ledger.locations[source.locationId];
      if (!Number.isSafeInteger(source.amount) || source.amount <= 0 || seenSources.has(source.locationId)
        || !sourceLocation || sourceLocation.village !== resident.village
        || (sourceLocation.kind !== 'warehouse' && sourceLocation.kind !== 'loading_bay')) {
        return { ledger: ledgerInput, success: false, message: `Origine physique invalide pour ${material}.` };
      }
      seenSources.add(source.locationId);
      const reservedAtSource = reserveMaterial(ledger, {
        reservationId: sourceReservationId(task, material, source.locationId),
        locationId: source.locationId,
        material,
        amount: source.amount,
        purpose: `Préparation ${taskToken(task)} depuis ${source.locationId}`.slice(0, 240),
      });
      if (!reservedAtSource.success) return { ledger: ledgerInput, success: false, message: reservedAtSource.message };
      ledger = reservedAtSource.state;
      const moved = transferMaterial(ledger, {
        transactionId: sourceTransferId(task, material, source.locationId),
        fromLocationId: source.locationId,
        toLocationId: locationId,
        material,
        amount: source.amount,
        reservationId: sourceReservationId(task, material, source.locationId),
      });
      if (!moved.success) return { ledger: ledgerInput, success: false, message: moved.message };
      ledger = moved.state;
    }

    const reserved = reserveMaterial(ledger, {
      reservationId: reservationId(task, material), locationId, material, amount,
      purpose: `Tâche ${taskToken(task)} · ${task.label}`.slice(0, 240),
    });
    if (!reserved.success) return { ledger: ledgerInput, success: false, message: reserved.message };
    ledger = reserved.state;
  }
  ledger.transactionReceipts[receiptId] = signature;
  return { ledger, success: true, message: 'Intrants transférés et réservés dans l’atelier.' };
}

/** Commits each batch once; migrated industrial intermediates remain in warehouse lots,
 * while consumer-facing outputs still bridge to legacy counters until their consumers migrate.
 */
function finishTask(
  ledgerInput: MaterialLedgerState,
  worldInput: VillageWorld,
  resident: Resident,
  task: WorkshopTask,
): WorkshopLedgerSyncResult {
  const staged = stageTask(ledgerInput, resident, task);
  if (!staged.success) return { world: worldInput, ledger: ledgerInput, success: false, message: staged.message };
  const world = cloneWorld(worldInput);
  const settlement = world.settlements[resident.village];
  const target = task.target === 'market'
    ? (settlement.marketStock ?? (settlement.marketStock = {}))
    : settlement.stock;
  // Workshop completions no longer credit aggregate outputs in advanceVillageWorld.
  // The batch is committed here exactly once, then legacy-only products are bridged
  // back to aggregate stock while migrated industrial materials remain physically authoritative.
  for (const [material, amount] of Object.entries(task.outputs) as [Material, number][]) {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return { world: worldInput, ledger: ledgerInput, success: false, message: `Sortie invalide pour ${material}.` };
    }
  }

  const inputLocationId = workshopId(resident);
  const outputId = outputLocationId(resident, task);
  const reservationIds = Object.fromEntries(
    (Object.keys(task.inputs) as Material[]).map(material => [material, reservationId(task, material)]),
  ) as Partial<Record<Material, string>>;
  const batch = completeWorkshopBatch(staged.ledger, {
    transactionId: batchReceiptId(task), inputLocationId, outputLocationId: outputId,
    inputs: task.inputs, outputs: task.outputs, reservationIds,
  });
  if (!batch.success) return { world: worldInput, ledger: ledgerInput, success: false, message: batch.message };

  let ledger = batch.state;
  const physicalOutputs=new Set((Object.keys(task.outputs) as Material[]).filter(material=>isPhysicalWorkshopOutput(task.recipeId,material,task.target)));
  for (const [material, amount] of Object.entries(task.outputs) as [Material, number][]) {
    if (physicalOutputs.has(material)) continue;
    const dispatched = withdrawSettlementMaterial(ledger, {
      transactionId: `workshop-dispatch-${taskToken(task)}-${material}`,
      locationId: outputId, material, amount,
    });
    if (!dispatched.success) return { world: worldInput, ledger: ledgerInput, success: false, message: dispatched.message };
    ledger = dispatched.state;
    target[material] = (target[material] ?? 0) + amount;
  }
  return { world, ledger, success: true, message: physicalOutputs.size
    ? `Lot transformé ; ${[...physicalOutputs].join(', ')} stocké(s) physiquement.`
    : 'Lot transformé, contrôlé et livré au stock du village.' };
}

/**
 * Books only ledger-backed physical shipment portions into a transit location.
 * Legacy aggregate portions remain represented by Shipment.amount and are
 * debited/credited by the village simulation as before.
 */
function stagePhysicalShipments(
  previousWorld:VillageWorld,
  advancedWorld:VillageWorld,
  ledgerInput:MaterialLedgerState,
):{world:VillageWorld;ledger:MaterialLedgerState;success:boolean;message:string}{
  const previousIds=new Set(previousWorld.shipments.map(shipment=>shipment.id));
  const hasNewPhysicalShipment=advancedWorld.shipments.some(shipment=>
    !previousIds.has(shipment.id)&&Boolean(shipment.physicalAllocations?.length));
  if(!hasNewPhysicalShipment)return {world:advancedWorld,ledger:ledgerInput,success:true,message:'Aucune nouvelle cargaison physique.'};
  const world=cloneWorld(advancedWorld);
  let ledger=cloneLedger(ledgerInput);
  for(const shipment of world.shipments){
    if(previousIds.has(shipment.id)||!shipment.physicalAllocations?.length)continue;
    const cargoId=shipmentCargoLocationId(shipment.id);
    const physicalAmount=shipment.physicalAllocations.reduce((sum,source)=>sum+source.amount,0);
    if(!Number.isSafeInteger(physicalAmount)||physicalAmount<=0||physicalAmount>shipment.amount){
      return {world:advancedWorld,ledger:ledgerInput,success:false,message:`Cargaison physique invalide pour la charrette ${shipment.id}.`};
    }
    if(!ledger.locations[cargoId])ledger.locations[cargoId]={id:cargoId,village:shipment.from,kind:'transit',capacity:physicalAmount,stock:{}};
    const cargo=ledger.locations[cargoId];
    if(cargo.kind!=='transit'||cargo.village!==shipment.from||cargo.capacity<physicalAmount){
      return {world:advancedWorld,ledger:ledgerInput,success:false,message:`Emplacement de transit incompatible pour la charrette ${shipment.id}.`};
    }
    for(const source of shipment.physicalAllocations){
      const sourceLocation=ledger.locations[source.locationId];
      if(!sourceLocation||sourceLocation.village!==shipment.from||(sourceLocation.kind!=='warehouse'&&sourceLocation.kind!=='loading_bay')){
        return {world:advancedWorld,ledger:ledgerInput,success:false,message:`Origine physique invalide pour la charrette ${shipment.id}.`};
      }
      const reservationId=`shipment-source-reserve-${shipment.id}-${stableToken(source.locationId)}`;
      const reservation=reserveMaterial(ledger,{reservationId,locationId:source.locationId,material:shipment.good,amount:source.amount,purpose:`Cargaison ${shipment.id} vers ${shipment.to}`.slice(0,240)});
      if(!reservation.success)return {world:advancedWorld,ledger:ledgerInput,success:false,message:reservation.message};
      ledger=reservation.state;
      const moved=transferMaterial(ledger,{transactionId:`shipment-source-transfer-${shipment.id}-${stableToken(source.locationId)}`,fromLocationId:source.locationId,toLocationId:cargoId,material:shipment.good,amount:source.amount,reservationId});
      if(!moved.success)return {world:advancedWorld,ledger:ledgerInput,success:false,message:moved.message};
      ledger=moved.state;
    }
  }
  return {world,ledger,success:true,message:'Cargaisons physiques mises en transit.'};
}

/** Releases ledger-backed cargo into the destination warehouse exactly once on arrival. */
function deliverPhysicalShipments(
  previousWorld:VillageWorld,
  advancedWorld:VillageWorld,
  ledgerInput:MaterialLedgerState,
):{world:VillageWorld;ledger:MaterialLedgerState;success:boolean;message:string}{
  const previousById=new Map(previousWorld.shipments.map(shipment=>[shipment.id,shipment]));
  const hasPhysicalArrival=advancedWorld.shipments.some(shipment=>{
    const previous=previousById.get(shipment.id);
    return Boolean(shipment.physicalAllocations?.length&&!shipment.physicalDelivered
      &&previous&&!previous.returning&&shipment.returning);
  });
  if(!hasPhysicalArrival)return {world:advancedWorld,ledger:ledgerInput,success:true,message:'Aucune cargaison physique à réceptionner.'};
  const world=cloneWorld(advancedWorld);
  let ledger=cloneLedger(ledgerInput);
  for(const shipment of world.shipments){
    const previous=previousById.get(shipment.id);
    if(!shipment.physicalAllocations?.length||shipment.physicalDelivered||!previous||previous.returning||!shipment.returning)continue;
    const cargoId=shipmentCargoLocationId(shipment.id);
    const amount=shipment.physicalAllocations.reduce((sum,source)=>sum+source.amount,0);
    const destinationId=`${shipment.to}-warehouse`;
    const moved=transferMaterial(ledger,{transactionId:`shipment-arrival-${shipment.id}`,fromLocationId:cargoId,toLocationId:destinationId,material:shipment.good,amount});
    if(!moved.success)return {world:advancedWorld,ledger:ledgerInput,success:false,message:moved.message};
    ledger=moved.state;
    shipment.physicalDelivered=true;
  }
  return {world,ledger,success:true,message:'Cargaisons physiques réceptionnées.'};
}

/** Synchronizes task starts, legacy active saves and task completions with the physical ledger. */
export function syncWorkshopLedgerTransitions(
  previousWorld: VillageWorld,
  advancedWorld: VillageWorld,
  ledgerInput: MaterialLedgerState,
): WorkshopLedgerSyncResult {
  const previousById = new Map(previousWorld.residents.map(resident => [resident.id, resident]));
  const previousShipmentIds = new Set(previousWorld.shipments.map(shipment => shipment.id));
  const hasNewPhysicalShipment = advancedWorld.shipments.some(shipment =>
    !previousShipmentIds.has(shipment.id) && Boolean(shipment.physicalAllocations?.length));
  const previousShipmentsById = new Map(previousWorld.shipments.map(shipment => [shipment.id, shipment]));
  const hasPhysicalArrival = advancedWorld.shipments.some(shipment => {
    const previous = previousShipmentsById.get(shipment.id);
    return Boolean(shipment.physicalAllocations?.length && !shipment.physicalDelivered
      && previous && !previous.returning && shipment.returning);
  });
  const hasTaskTransition = advancedWorld.residents.some(resident => {
    const previousTask = previousById.get(resident.id)?.workTask ?? null;
    const currentTask = resident.workTask ?? null;
    if (currentTask) return ledgerInput.transactionReceipts[stageReceiptId(currentTask)] === undefined;
    return Boolean(previousTask && ledgerInput.transactionReceipts[batchReceiptId(previousTask)] === undefined);
  });
  const workingLedger = hasNewPhysicalShipment || hasPhysicalArrival || hasTaskTransition
    ? cloneMaterialLedgerState(ledgerInput)
    : ledgerInput;
  const stagedShipments=stagePhysicalShipments(previousWorld,advancedWorld,workingLedger);
  if(!stagedShipments.success)return {world:previousWorld,ledger:ledgerInput,success:false,message:stagedShipments.message};
  const deliveredShipments=deliverPhysicalShipments(previousWorld,stagedShipments.world,stagedShipments.ledger);
  if(!deliveredShipments.success)return {world:previousWorld,ledger:ledgerInput,success:false,message:deliveredShipments.message};
  let world = deliveredShipments.world;
  let ledger = deliveredShipments.ledger;

  for (const resident of world.residents) {
    const previousTask = previousById.get(resident.id)?.workTask ?? null;
    const currentTask = resident.workTask ?? null;
    if (currentTask) {
      const staged = stageTask(ledger, resident, currentTask);
      if (!staged.success) {
        return { world: previousWorld, ledger: ledgerInput, success: false, message: staged.message };
      }
      ledger = staged.ledger;
    } else if (previousTask) {
      const completed = finishTask(ledger, world, resident, previousTask);
      if (!completed.success) {
        return { world: previousWorld, ledger: ledgerInput, success: false, message: completed.message };
      }
      world = completed.world;
      ledger = completed.ledger;
    }
  }
  return { world, ledger: sealMaterialLedgerState(ledger), success: true, message: 'Registre physique synchronisé.' };
}
