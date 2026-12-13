export interface InventoryStack {
  id: string;
  count: number;
}

const MAX_STACK = 9_999;
const MAX_ID_LENGTH = 64;

function validItem(id: string, count: number): boolean {
  return typeof id === 'string'
    && id.length > 0
    && id.length <= MAX_ID_LENGTH
    && Number.isSafeInteger(count)
    && count > 0
    && count <= MAX_STACK;
}

/** Collapse duplicate IDs into one bounded stack before mutating the inventory. */
function mergeStacks(inventory: readonly InventoryStack[]): InventoryStack[] {
  const counts = new Map<string, number>();
  for (const item of inventory) {
    if (!item || !validItem(item.id, item.count)) continue;
    counts.set(item.id, Math.min(MAX_STACK, (counts.get(item.id) ?? 0) + item.count));
  }
  return [...counts].map(([id, count]) => ({ id, count }));
}

/** Adds a stack without allowing duplicate IDs or unbounded counts. */
export function addInventoryItem(
  inventory: readonly InventoryStack[],
  id: string,
  count = 1,
): InventoryStack[] {
  if (!validItem(id, count)) return inventory as InventoryStack[];
  const merged = mergeStacks(inventory);
  const existing = merged.find(item => item.id === id);
  if (existing) {
    return merged.map(item => item.id === id
      ? { ...item, count: Math.min(MAX_STACK, item.count + count) }
      : item);
  }
  return [...merged, { id, count }];
}

/** Removal is all-or-nothing: a failed request never silently consumes a partial stack. */
export function removeInventoryItem(
  inventory: readonly InventoryStack[],
  id: string,
  count = 1,
): InventoryStack[] {
  if (!validItem(id, count)) return inventory as InventoryStack[];
  const merged = mergeStacks(inventory);
  const existing = merged.find(item => item.id === id);
  if (!existing || existing.count < count) return inventory as InventoryStack[];
  return merged.flatMap(item => {
    if (item.id !== id) return [item];
    const remaining = item.count - count;
    return remaining > 0 ? [{ id, count: remaining }] : [];
  });
}

export function inventoryCount(inventory: readonly InventoryStack[], id: string): number {
  return inventory.reduce((total, item) => item?.id === id && Number.isSafeInteger(item.count) && item.count > 0
    ? Math.min(MAX_STACK, total + item.count)
    : total, 0);
}

export function hasInventoryItem(inventory: readonly InventoryStack[], id: string, count = 1): boolean {
  return Number.isInteger(count) && count > 0 && inventoryCount(inventory, id) >= count;
}
