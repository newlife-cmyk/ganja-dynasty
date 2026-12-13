import { addInventoryItem, inventoryCount, removeInventoryItem, type InventoryStack } from './inventory';

export type WorkshopId = 'weaving' | 'rope' | 'bakery' | 'lime';

export interface WorkshopCraftState {
  inventory: InventoryStack[];
  transactionReceipts: string[];
}

export interface WorkshopCraftCommand {
  workshop: WorkshopId;
  transactionId: string;
}

export interface WorkshopCraftResult extends WorkshopCraftState {
  success: boolean;
  duplicate: boolean;
  message: string;
}

const MAX_RECEIPTS = 256;
const RECIPES: Record<WorkshopId, { label: string; inputs: readonly [string, number][]; output: string }> = {
  weaving: { label: 'toile de chanvre', inputs: [['fibre', 3]], output: 'toile' },
  rope: { label: 'corde de chanvre', inputs: [['fibre', 2]], output: 'corde' },
  bakery: { label: 'pain', inputs: [['farine', 2]], output: 'pain' },
  lime: { label: 'bloc de chanvrelime', inputs: [['chenevotte', 2], ['chaux', 1], ['eau', 1]], output: 'bloc_chanvre' },
};

function unchanged(state: WorkshopCraftState, message: string, success = false, duplicate = false): WorkshopCraftResult {
  return { ...state, success, duplicate, message };
}

/** Atomic, receipt-backed workshop crafting. Inputs are consumed only if the output is added. */
export function executeWorkshopCraft(state: WorkshopCraftState, command: WorkshopCraftCommand): WorkshopCraftResult {
  const transactionId = typeof command.transactionId === 'string' ? command.transactionId.trim() : '';
  if (transactionId.length < 8 || transactionId.length > 96) {
    return unchanged(state, 'Fabrication refusée : identifiant de transaction invalide.');
  }
  if (!Object.hasOwn(RECIPES, command.workshop)) {
    return unchanged(state, 'Atelier inconnu : fabrication refusée.');
  }
  if (state.transactionReceipts.includes(transactionId)) {
    return unchanged(state, 'Cette fabrication a déjà été enregistrée.', true, true);
  }

  const recipe = RECIPES[command.workshop];
  const missing = recipe.inputs.filter(([id, count]) => inventoryCount(state.inventory, id) < count);
  if (missing.length) {
    const needs = missing.map(([id, count]) => `${count} ${id.replaceAll('_', ' ')}`).join(' + ');
    return unchanged(state, `Matériaux manquants pour ${recipe.label} : ${needs}.`);
  }

  let nextInventory = state.inventory;
  for (const [id, count] of recipe.inputs) nextInventory = removeInventoryItem(nextInventory, id, count);
  const before = inventoryCount(nextInventory, recipe.output);
  nextInventory = addInventoryItem(nextInventory, recipe.output, 1);
  if (inventoryCount(nextInventory, recipe.output) !== before + 1) {
    return unchanged(state, `Inventaire saturé : impossible d'ajouter ${recipe.label}.`);
  }

  return {
    inventory: nextInventory,
    transactionReceipts: [...state.transactionReceipts, transactionId].slice(-MAX_RECEIPTS),
    success: true,
    duplicate: false,
    message: `Atelier : ${recipe.label} fabriqué. Ingrédients consommés et production ajoutée aux poches.`,
  };
}
