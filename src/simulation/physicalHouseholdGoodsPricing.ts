import type {
  ItemDefinition, ItemEntity, PhysicalHouseholdGoodsCategory, PhysicalHouseholdGoodsSeason,
} from './physicalWorldCore';

/** A deliberately simple 120-day settlement calendar; legacy economy.day is one-based. */
export function getPhysicalHouseholdGoodsSeason(dayOfYear: number): PhysicalHouseholdGoodsSeason {
  const day = Number.isSafeInteger(dayOfYear) && dayOfYear > 0 ? ((dayOfYear - 1) % 120) + 1 : 1;
  if (day <= 30) return 'spring';
  if (day <= 60) return 'summer';
  if (day <= 90) return 'autumn';
  return 'winter';
}

export function getPhysicalHouseholdGoodsCategory(definition: ItemDefinition | undefined): PhysicalHouseholdGoodsCategory | null {
  if (!definition) return null;
  const tags = new Set(definition.tags);
  if (tags.has('tool') || [...tags].some(tag => tag.startsWith('tool:'))) return 'tools';
  if (tags.has('clothing') || tags.has('apparel') || tags.has('garment')) return 'clothing';
  if (tags.has('hemp-derived') || tags.has('cosmetic') || tags.has('cosmetic-input') || tags.has('hemp-cosmetic')) return 'hemp-derived';
  if (tags.has('material') || tags.has('building-material') || tags.has('fiber') || tags.has('textile')) return 'materials';
  return null;
}

const SEASON_MODIFIERS: Readonly<Record<PhysicalHouseholdGoodsCategory, Readonly<Record<PhysicalHouseholdGoodsSeason, number>>>> = {
  tools: { spring: 10_500, summer: 10_000, autumn: 10_000, winter: 9_500 },
  clothing: { spring: 10_000, summer: 9_500, autumn: 10_500, winter: 11_500 },
  materials: { spring: 10_500, summer: 10_500, autumn: 11_000, winter: 9_500 },
  'hemp-derived': { spring: 10_000, summer: 10_000, autumn: 10_500, winter: 10_500 },
};

export interface PhysicalHouseholdGoodsQuote {
  category: PhysicalHouseholdGoodsCategory;
  season: PhysicalHouseholdGoodsSeason;
  qualityPercent: number;
  baseUnitPriceMinorUnits: number;
  unitPriceMinorUnits: number;
  qualityModifierBasisPoints: number;
  seasonModifierBasisPoints: number;
}

/** All monetary arithmetic remains integer minor units; quality scales 80%-120%. */
export function quotePhysicalHouseholdGoods(
  item: Pick<ItemEntity, 'quality' | 'condition'>,
  definition: ItemDefinition,
  baseUnitPriceMinorUnits: number,
  dayOfYear: number,
): PhysicalHouseholdGoodsQuote | null {
  const category = getPhysicalHouseholdGoodsCategory(definition);
  if (!category || !Number.isSafeInteger(baseUnitPriceMinorUnits) || baseUnitPriceMinorUnits < 1) return null;
  const qualityPercent = Math.max(0, Math.min(100, Math.round(item.quality ?? item.condition)));
  const qualityModifierBasisPoints = 8_000 + qualityPercent * 40;
  const season = getPhysicalHouseholdGoodsSeason(dayOfYear);
  const seasonModifierBasisPoints = SEASON_MODIFIERS[category][season];
  const unitPriceMinorUnits = Math.max(1, Math.round(baseUnitPriceMinorUnits * qualityModifierBasisPoints * seasonModifierBasisPoints / 100_000_000));
  return { category, season, qualityPercent, baseUnitPriceMinorUnits, unitPriceMinorUnits,
    qualityModifierBasisPoints, seasonModifierBasisPoints };
}
