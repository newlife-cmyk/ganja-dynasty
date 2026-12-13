import type { EconomyState } from '../simulation/economy';
import type { NpcBond, NpcId } from '../simulation/social';
import type { PhysicalWorldState } from '../simulation/physicalWorldCore';

export type Faction = 'botanistes' | 'reseau' | 'collectif' | 'sanitaire';
export type QuestStatus = 'not_started' | 'active' | 'complete' | 'turned_in';
export type ZoneId = 'serre7' | 'zone_verte';
export interface Attributes {
  densite: number;
  aura: number;
  vivacite: number;
  empathie: number;
  debrouillardise: number;
}
export interface ConquestData {
  influence: number;
  allied: Record<'val_morne' | 'basse_rive' | 'hautes_tiges', boolean>;
}

export interface SaveData {
  version: number;
  /** 1 Three.js/Rapier world unit equals one metre. */
  worldUnitsPerMeter: 1;
  /** Recent idempotency receipts for player-initiated market transactions. */
  transactionReceipts: string[];
  savedAt: string;
  zone: ZoneId;
  player: { x: number; y: number; z: number; stress: number; satiety: number; attributes: Attributes };
  inventory: { id: string; count: number }[];
  quests: Record<string, QuestStatus>;
  reputation: Record<Faction, number>;
  flags: Record<string, boolean>;
  currency: number;
  economy?: EconomyState;
  npcBonds?: Record<NpcId, NpcBond>;
  conquest?: ConquestData;
  /** Additive physical-item simulation snapshot; save version 14 remains compatible. */
  physicalWorld?: PhysicalWorldState;
}
