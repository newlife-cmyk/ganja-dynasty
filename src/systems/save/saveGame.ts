import type { SaveData, ZoneId, Faction, QuestStatus } from '../../core/types';
import { useGameStore } from '../../core/store';
import { isEconomyState, initialEconomy } from '../../simulation/economy';
import { isNpcBonds, defaultBonds } from '../../simulation/social';
import { initialVillageWorld, normalizeVillageWorld } from '../../simulation/villages';
import { normalizeTransactionReceipts } from '../economy/trade';
import { createDefaultMaterialLedger, isMaterialLedgerState } from '../../simulation/materialLedger';
import { createBasseRivePhysicalWorld, ensureBasseRiveCourierInfrastructure, isValidPhysicalWorldState } from '../../simulation/physicalWorldFactory';
import { validatePhysicalWorldInvariants } from '../../simulation/physicalWorldCore';
import { ensurePhysicalHouseholdFoodInfrastructure } from '../../simulation/physicalHouseholdFood';
import { ensurePhysicalHouseholdGoodsInfrastructure } from '../../simulation/physicalHouseholdGoods';

export const SAVE_VERSION = 14;
export const SAVE_KEY = `tdbo-save-v${SAVE_VERSION}`;
export const BACKUP_KEY = `${SAVE_KEY}.bak`;
export const TEMP_KEY = `${SAVE_KEY}.tmp`;
const LEGACY_KEYS = ['tdbo-save-v13', 'tdbo-save-v12', 'tdbo-save-v11', 'tdbo-save-v10', 'tdbo-save-v9', 'tdbo-save-v8', 'tdbo-save-v7', 'tdbo-save-v6', 'tdbo-save-v5', 'tdbo-save-v4', 'tdbo-save-v3', 'tdbo-save-v2', 'tdbo-save-v1'];
const factions: Faction[] = ['botanistes', 'reseau', 'collectif', 'sanitaire'];
const validZone = (zone: unknown): zone is ZoneId => zone === 'serre7' || zone === 'zone_verte';
const validStatus = (status: unknown): status is QuestStatus =>
  ['not_started', 'active', 'complete', 'turned_in'].includes(String(status));
const attributeKeys = ['densite', 'aura', 'vivacite', 'empathie', 'debrouillardise'] as const;

type RawSave = Record<string, any>;
export interface StoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : fallback;
}

function normalizeAttributes(value: unknown) {
  const source = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return Object.fromEntries(attributeKeys.map(key => [
    key,
    Math.floor(clamp(source[key], 1, 99, 1)),
  ])) as Record<typeof attributeKeys[number], number>;
}

function migrateV1ToV2(data: RawSave): RawSave {
  data.zone = validZone(data.zone) ? data.zone : 'serre7';
  data.currency = clamp(data.currency, 0, 999_999, 8);
  data.version = 2;
  return data;
}

function migrateV2ToV3(data: RawSave): RawSave {
  data.player.stress = clamp(data.player.stress, 0, 100, 12);
  data.player.attributes = normalizeAttributes(data.player.attributes);
  data.version = 3;
  return data;
}

function migrateV3ToV4(data: RawSave): RawSave {
  data.economy = data.economy && typeof data.economy === 'object' ? data.economy : initialEconomy();
  data.npcBonds = isNpcBonds(data.npcBonds) ? data.npcBonds : defaultBonds();
  data.version = 4;
  return data;
}

function migrateV4ToV5(data: RawSave): RawSave {
  if (data.economy && typeof data.economy === 'object') {
    data.economy = {
      ...data.economy,
      community: data.economy.community ?? initialVillageWorld(),
    };
  }
  data.version = 5;
  return data;
}

function migrateV5ToV6(data: RawSave): RawSave {
  data.conquest = data.conquest && typeof data.conquest === 'object'
    ? data.conquest
    : { influence: 0, allied: { val_morne: false, basse_rive: false, hautes_tiges: false } };
  data.version = 6;
  return data;
}

function migrateV6ToV7(data: RawSave): RawSave {
  // The world-scale contract is now explicitly stored. Positions stay in metres.
  data.worldUnitsPerMeter = 1;
  data.version = 7;
  return data;
}

function migrateV7ToV8(data: RawSave): RawSave {
  // Player-market receipts prevent a replayed command from charging or crediting twice.
  data.transactionReceipts = normalizeTransactionReceipts(data.transactionReceipts);
  data.version = 8;
  return data;
}

function migrateV8ToV9(data: RawSave): RawSave {
  // Reconcile legacy 17-agent saves with the full 37-person village population.
  if (data.economy && typeof data.economy === 'object') {
    data.economy = {
      ...data.economy,
      community: normalizeVillageWorld(data.economy.community ?? initialVillageWorld()),
    };
  }
  data.version = 9;
  return data;
}

function migrateV9ToV10(data: RawSave): RawSave {
  // Adds limestone inventory and lime-kiln production counters to the village economy.
  if (data.economy && typeof data.economy === 'object') {
    data.economy = {
      ...data.economy,
      community: normalizeVillageWorld(data.economy.community ?? initialVillageWorld()),
    };
  }
  data.version = 10;
  return data;
}

function migrateV10ToV11(data: RawSave): RawSave {
  // Adds village treasuries, resident wallets, wage arrears and regional export settlement.
  if (data.economy && typeof data.economy === 'object') {
    data.economy = {
      ...data.economy,
      community: normalizeVillageWorld(data.economy.community ?? initialVillageWorld()),
    };
  }
  data.version = 11;
  return data;
}

function migrateV11ToV12(data: RawSave): RawSave {
  // Introduces persistent physical storage without duplicating legacy settlement stocks.
  const economy = data.economy && typeof data.economy === 'object' ? data.economy : initialEconomy();
  data.economy = {
    ...economy,
    community: normalizeVillageWorld(economy.community ?? initialVillageWorld()),
    logistics: isMaterialLedgerState(economy.logistics)
      ? economy.logistics
      : createDefaultMaterialLedger(),
  };
  data.version = 12;
  return data;
}

function migrateV12ToV13(data: RawSave): RawSave {
  // Recruitment state is additive: existing population, wages, aggregate stock
  // and physical-ledger locations remain authoritative and are not duplicated.
  const economy = data.economy && typeof data.economy === 'object' ? data.economy : initialEconomy();
  data.economy = {
    ...economy,
    community: normalizeVillageWorld(economy.community ?? initialVillageWorld()),
  };
  data.version = 13;
  return data;
}

function migrateV13ToV14(data: RawSave): RawSave {
  // Persistent workshop orders are introduced as an empty queue. Legacy active
  // work tasks, aggregate stocks and physical reservations remain untouched.
  const economy = data.economy && typeof data.economy === 'object' ? data.economy : initialEconomy();
  data.economy = {
    ...economy,
    community: normalizeVillageWorld(economy.community ?? initialVillageWorld()),
  };
  data.version = 14;
  return data;
}

const migrations: Record<number, (data: RawSave) => RawSave> = {
  1: migrateV1ToV2,
  2: migrateV2ToV3,
  3: migrateV3ToV4,
  4: migrateV4ToV5,
  5: migrateV5ToV6,
  6: migrateV6ToV7,
  7: migrateV7ToV8,
  8: migrateV8ToV9,
  9: migrateV9ToV10,
  10: migrateV10ToV11,
  11: migrateV11ToV12,
  12: migrateV12ToV13,
  13: migrateV13ToV14,
};

function normalizeInventory(value: unknown): { id: string; count: number }[] {
  if (!Array.isArray(value)) return [];
  const counts = new Map<string, number>();
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    if (typeof item.id !== 'string' || item.id.length < 1 || item.id.length > 64) continue;
    if (!Number.isInteger(item.count) || (item.count as number) <= 0) continue;
    counts.set(item.id, Math.min(9_999, (counts.get(item.id) ?? 0) + (item.count as number)));
  }
  return [...counts].map(([id, count]) => ({ id, count }));
}

function normalizeQuests(value: unknown): Record<string, QuestStatus> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { premiers_reperes: 'active' };
  const quests: Record<string, QuestStatus> = {};
  for (const [id, status] of Object.entries(value)) {
    if (id.length <= 96 && validStatus(status)) quests[id] = status;
  }
  if (!quests.conquete_chanvriere) quests.conquete_chanvriere = 'active';
  return quests;
}

function normalizeFlags(value: unknown): Record<string, boolean> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(([key, flag]) => key.length <= 96 && typeof flag === 'boolean'),
  );
}

function normalizeReputation(value: unknown): Record<Faction, number> {
  const source = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return Object.fromEntries(factions.map(faction => [faction, clamp(source[faction], -1_000, 1_000, 0)])) as Record<Faction, number>;
}

function normalizeConquest(value: unknown): NonNullable<SaveData['conquest']> {
  const source = value && typeof value === 'object' ? value as RawSave : {};
  const allied = source.allied && typeof source.allied === 'object' ? source.allied : {};
  return {
    influence: Math.floor(clamp(source.influence, 0, 1_000, 0)),
    allied: {
      val_morne: allied.val_morne === true,
      basse_rive: allied.basse_rive === true,
      hautes_tiges: allied.hautes_tiges === true,
    },
  };
}

export function createSave(position: [number, number, number]): SaveData {
  const state = useGameStore.getState();
  return {
    version: SAVE_VERSION,
    worldUnitsPerMeter: 1,
    transactionReceipts: state.transactionReceipts,
    savedAt: new Date().toISOString(),
    zone: state.zone,
    player: {
      x: position[0],
      y: position[1],
      z: position[2],
      stress: state.stress,
      satiety: state.satiety,
      attributes: state.attributes,
    },
    inventory: state.inventory,
    quests: state.quests,
    reputation: state.reputation,
    flags: state.flags,
    currency: state.currency,
    economy: state.economy,
    npcBonds: state.npcBonds,
    conquest: state.conquest,
    physicalWorld: state.physicalWorld,
  };
}

export function migrateSave(input: unknown): SaveData | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  let data: RawSave;
  try { data = JSON.parse(JSON.stringify(input)) as RawSave; } catch { return null; }
  const player = data.player;
  if (!player || typeof player !== 'object' || Array.isArray(player)) return null;
  if (![player.x, player.y, player.z].every(value => typeof value === 'number' && Number.isFinite(value))) return null;
  if (!Array.isArray(data.inventory) || !Number.isInteger(data.version)) return null;
  if (data.version < 1 || data.version > SAVE_VERSION) return null;

  while (data.version < SAVE_VERSION) {
    const migrate = migrations[data.version];
    if (!migrate) return null;
    migrate(data);
  }

  const economyCandidate = data.economy && typeof data.economy === 'object'
    ? {
      ...data.economy,
      community: normalizeVillageWorld(data.economy.community ?? initialVillageWorld()),
      logistics: isMaterialLedgerState(data.economy.logistics)
        ? data.economy.logistics
        : createDefaultMaterialLedger(),
    }
    : initialEconomy();
  const economy = isEconomyState(economyCandidate) ? economyCandidate : initialEconomy();
  const bonds = isNpcBonds(data.npcBonds) ? data.npcBonds : defaultBonds();
  let flags = normalizeFlags(data.flags);
  const normalizedInventory = normalizeInventory(data.inventory);
  let physicalWorld: SaveData['physicalWorld'];
  let inventory = normalizedInventory;
  if (data.physicalWorld !== undefined) {
    try {
      if (!isValidPhysicalWorldState(data.physicalWorld)) return null;
      const courierReadyWorld = ensureBasseRiveCourierInfrastructure(data.physicalWorld, Math.floor(clamp(data.currency, 0, 999_999, 8) * 100));
      const foodReadyWorld = ensurePhysicalHouseholdFoodInfrastructure(courierReadyWorld, economy.community.residents);
      const goodsReadyWorld = ensurePhysicalHouseholdGoodsInfrastructure(foodReadyWorld);
      const physicalErrors = validatePhysicalWorldInvariants(goodsReadyWorld);
      if (physicalErrors.length > 0) return null;
      physicalWorld = goodsReadyWorld;
    } catch {
      // A malformed nested map must not crash the load/recovery path.
      return null;
    }
  } else {
    const legacyCounts = new Map(normalizedInventory.map(item => [item.id, item.count]));
    const legacyScrapCount = legacyCounts.get('ferraille') ?? 0;
    const legacyCapsuleCount = legacyCounts.get('capsule_graines') ?? 0;
    // Old inventory meant these collectible resources were already obtained.
    // The authored world node contains two units, so a partial legacy stack only
    // leaves the uncollected remainder in the world rather than cloning it.
    flags = {
      ...flags,
      ...(legacyScrapCount >= 2 ? { district_scrap_collected: true } : {}),
      ...(legacyCapsuleCount >= 2 ? { capsule_collected: true } : {}),
    };
    const migration = createBasseRivePhysicalWorld({
      legacyInventory: normalizedInventory,
      districtScrapCollected: flags.district_scrap_collected === true,
      districtRelayRepaired: flags.district_relay_repaired === true,
      greenhouseCapsuleCollected: flags.capsule_collected === true,
      playerPosition: { x: player.x, y: player.y, z: player.z },
      startingBudBalanceMinorUnits: Math.floor(clamp(data.currency, 0, 999_999, 8) * 100),
    });
    physicalWorld = ensurePhysicalHouseholdGoodsInfrastructure(ensurePhysicalHouseholdFoodInfrastructure(migration.state, economy.community.residents));
    inventory = migration.remainingLegacyInventory;
  }

  return {
    version: SAVE_VERSION,
    worldUnitsPerMeter: 1,
    transactionReceipts: normalizeTransactionReceipts(data.transactionReceipts),
    savedAt: typeof data.savedAt === 'string' ? data.savedAt.slice(0, 64) : new Date(0).toISOString(),
    zone: validZone(data.zone) ? data.zone : 'serre7',
    player: {
      x: player.x,
      y: player.y,
      z: player.z,
      stress: clamp(player.stress, 0, 100, 12),
      satiety: clamp(player.satiety, 0, 100, 70),
      attributes: normalizeAttributes(player.attributes),
    },
    inventory,
    quests: (() => {
      const quests = normalizeQuests(data.quests);
      return flags.capsule_collected ? { ...quests, premiers_reperes: 'complete' as const } : quests;
    })(),
    reputation: normalizeReputation(data.reputation),
    flags,
    currency: physicalWorld?.commerce?.walletsMinorUnits?.bud !== undefined
      ? physicalWorld.commerce.walletsMinorUnits.bud / 100
      : Math.floor(clamp(data.currency, 0, 999_999, 8)),
    economy,
    npcBonds: bonds,
    conquest: normalizeConquest(data.conquest),
    physicalWorld,
  };
}

function isUsableSaveString(raw: string | null): boolean {
  if (!raw) return false;
  try { return migrateSave(JSON.parse(raw)) !== null; } catch { return false; }
}

/**
 * Recoverable localStorage write: stage, verify, preserve a valid previous save,
 * commit and verify. localStorage is per-key atomic; this adds rollback/recovery
 * around the multi-key sequence rather than claiming a database transaction.
 */
export function writeSaveRecoverably(storage: StoragePort, save: SaveData): void {
  const serialized = JSON.stringify(save);
  const previous = storage.getItem(SAVE_KEY);
  try {
    storage.setItem(TEMP_KEY, serialized);
    if (storage.getItem(TEMP_KEY) !== serialized) {
      throw new Error('Écriture temporaire de sauvegarde non vérifiée.');
    }
    if (isUsableSaveString(previous)) storage.setItem(BACKUP_KEY, previous as string);
    storage.setItem(SAVE_KEY, serialized);
    if (storage.getItem(SAVE_KEY) !== serialized) {
      throw new Error('Écriture principale de sauvegarde non vérifiée.');
    }
    storage.removeItem(TEMP_KEY);
  } catch (error) {
    try {
      if (previous !== null) storage.setItem(SAVE_KEY, previous);
      else storage.removeItem(SAVE_KEY);
    } catch { /* The previously stored backup remains available for loadGame(). */ }
    try { storage.removeItem(TEMP_KEY); } catch { /* Never replace the original storage error. */ }
    throw error;
  }
}

export function saveGame(position: [number, number, number]): void {
  if (typeof localStorage === 'undefined') throw new Error('Le stockage local est indisponible dans cet environnement.');
  writeSaveRecoverably(localStorage, createSave(position));
}

export function loadGame(): SaveData | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    for (const key of [SAVE_KEY, BACKUP_KEY, TEMP_KEY, ...LEGACY_KEYS]) {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const migrated = migrateSave(JSON.parse(raw));
        if (migrated) return migrated;
      } catch {
        // A damaged entry must not prevent trying the backup or an older save.
      }
    }
    return null;
  } catch {
    return null;
  }
}
