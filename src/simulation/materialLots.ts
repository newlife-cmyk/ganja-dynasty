/**
 * Lot-level provenance primitives for the hemp value chain.
 *
 * This module is deliberately pure and is NOT yet a second stock authority.
 * Callers must only create lots at an explicit ledger boundary. Legacy lots
 * carry unknown provenance rather than invented parcel/cultivar/owner data.
 */
import type { Material } from './villages';

export type LotOrigin = 'harvest' | 'legacy-migration' | 'transformation';
export interface MaterialLot {
  id: string;
  material: Material;
  quantity: number;
  dryMassGrams: number;
  waterMassGrams: number;
  createdDay: number;
  origin: LotOrigin;
  provenance: {
    village?: string;
    parcelId?: string;
    cultivarId?: string;
    ownerId?: string;
  };
  parentLotIds: readonly string[];
  transformationId?: string;
}
export interface LotMassBalance {
  inputDryMassGrams: number;
  inputWaterMassGrams: number;
  outputDryMassGrams: number;
  outputWaterMassGrams: number;
  documentedDryLossGrams: number;
  documentedWaterLossGrams: number;
}
export interface LotTransformation {
  id: string;
  day: number;
  inputs: readonly MaterialLot[];
  outputs: readonly Omit<MaterialLot, 'parentLotIds' | 'transformationId' | 'origin'>[];
  documentedDryLossGrams: number;
  documentedWaterLossGrams: number;
}

const SAFE_ID = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{2,119}$/;
const validMass = (n: number): boolean => Number.isSafeInteger(n) && n >= 0;
const validQuantity = (n: number): boolean => Number.isSafeInteger(n) && n > 0;

export function validateMaterialLot(lot: MaterialLot): string[] {
  const errors: string[] = [];
  if (!SAFE_ID.test(lot.id)) errors.push('invalid lot id');
  if (!validQuantity(lot.quantity)) errors.push('quantity must be a positive integer');
  if (!validMass(lot.dryMassGrams) || !validMass(lot.waterMassGrams)) errors.push('mass must be non-negative integer grams');
  if (!Number.isSafeInteger(lot.createdDay) || lot.createdDay < 0) errors.push('invalid creation day');
  if (!['harvest', 'legacy-migration', 'transformation'].includes(lot.origin)) errors.push('invalid origin');
  if (new Set(lot.parentLotIds).size !== lot.parentLotIds.length) errors.push('duplicate parent lot');
  if (lot.origin === 'legacy-migration' && (lot.provenance.parcelId || lot.provenance.cultivarId || lot.provenance.ownerId)) {
    errors.push('legacy provenance must not invent parcel, cultivar or owner');
  }
  if (lot.origin === 'transformation' && (!lot.transformationId || lot.parentLotIds.length === 0)) {
    errors.push('transformed lot requires transformation and parent ids');
  }
  return errors;
}

export function createLegacyMaterialLot(input: {
  id: string; material: Material; quantity: number; createdDay: number;
  dryMassGrams?: number; waterMassGrams?: number;
}): MaterialLot {
  const lot: MaterialLot = {
    id: input.id, material: input.material, quantity: input.quantity,
    dryMassGrams: input.dryMassGrams ?? 0, waterMassGrams: input.waterMassGrams ?? 0,
    createdDay: input.createdDay, origin: 'legacy-migration', provenance: {}, parentLotIds: [],
  };
  const errors = validateMaterialLot(lot);
  if (errors.length) throw new Error(`Invalid legacy lot: ${errors.join(', ')}`);
  return lot;
}

export function calculateLotMassBalance(
  inputs: readonly MaterialLot[],
  outputs: readonly Pick<MaterialLot, 'dryMassGrams' | 'waterMassGrams'>[],
  documentedDryLossGrams: number,
  documentedWaterLossGrams: number,
): LotMassBalance {
  const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);
  return {
    inputDryMassGrams: sum(inputs.map(lot => lot.dryMassGrams)),
    inputWaterMassGrams: sum(inputs.map(lot => lot.waterMassGrams)),
    outputDryMassGrams: sum(outputs.map(lot => lot.dryMassGrams)),
    outputWaterMassGrams: sum(outputs.map(lot => lot.waterMassGrams)),
    documentedDryLossGrams, documentedWaterLossGrams,
  };
}

export function validateLotMassBalance(balance: LotMassBalance): string[] {
  const values = Object.values(balance);
  if (!values.every(validMass)) return ['mass balance values must be non-negative integer grams'];
  const errors: string[] = [];
  if (balance.inputDryMassGrams !== balance.outputDryMassGrams + balance.documentedDryLossGrams) {
    errors.push('dry matter is not conserved');
  }
  if (balance.inputWaterMassGrams !== balance.outputWaterMassGrams + balance.documentedWaterLossGrams) {
    errors.push('water mass is not conserved');
  }
  return errors;
}

/** Builds child lots only after an explicit, balanced transformation is validated. */
export function transformMaterialLots(command: LotTransformation): MaterialLot[] {
  if (!SAFE_ID.test(command.id) || !Number.isSafeInteger(command.day) || command.day < 0) {
    throw new Error('Invalid transformation identity or day');
  }
  if (!command.inputs.length || !command.outputs.length) throw new Error('Transformation requires inputs and outputs');
  for (const lot of command.inputs) {
    const errors = validateMaterialLot(lot);
    if (errors.length) throw new Error(`Invalid input lot ${lot.id}: ${errors.join(', ')}`);
  }
  const balance = calculateLotMassBalance(command.inputs, command.outputs,
    command.documentedDryLossGrams, command.documentedWaterLossGrams);
  const balanceErrors = validateLotMassBalance(balance);
  if (balanceErrors.length) throw new Error(`Unbalanced transformation: ${balanceErrors.join(', ')}`);
  const parents = [...new Set(command.inputs.map(lot => lot.id))];
  const children = command.outputs.map(output => ({
    ...output, createdDay: command.day, origin: 'transformation' as const,
    provenance: { ...output.provenance }, parentLotIds: parents, transformationId: command.id,
  }));
  for (const child of children) {
    const errors = validateMaterialLot(child);
    if (errors.length) throw new Error(`Invalid output lot ${child.id}: ${errors.join(', ')}`);
  }
  if (new Set(children.map(child => child.id)).size !== children.length) throw new Error('Duplicate output lot id');
  return children;
}
