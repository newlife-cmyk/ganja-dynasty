import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let ts;
try { ts = require('typescript'); } catch { ts = require('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js'); }
require.extensions['.ts'] = (module, filename) => {
  const fs = require('node:fs');
  const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  module._compile(output.outputText, filename);
};
const { initialEconomy } = require(path.join(root, 'src/simulation/economy.ts'));
const { executeVillageTrade } = require(path.join(root, 'src/systems/economy/trade.ts'));
let assertions = 0;
function check(value, message) { assert.ok(value, message); assertions += 1; }
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions += 1; }
function initial() {
  const economy = initialEconomy();
  economy.community.settlements.basse_rive.marketStock.pain = 2;
  return { economy, inventory: [], currency: 8, transactionReceipts: [] };
}
const state = initial();
const warehouseBefore = state.economy.community.settlements.basse_rive.stock.pain;
const shelfBefore = state.economy.community.settlements.basse_rive.marketStock.pain;
const cashBefore = state.currency + state.economy.community.settlements.basse_rive.treasury;
const bought = executeVillageTrade(state, { transactionId: 'player-market-buy-0001', village: 'basse_rive', good: 'pain', side: 'buy' });
check(bought.success, 'player can buy a loaf after it was physically restocked');
equal(bought.economy.community.settlements.basse_rive.stock.pain, warehouseBefore, 'player purchase never directly debits the warehouse');
equal(bought.economy.community.settlements.basse_rive.marketStock.pain, shelfBefore - 1, 'player purchase debits the same physical shelf used by villagers');
equal(bought.inventory.find(item => item.id === 'pain')?.count, 1, 'purchased item enters player inventory');
equal(bought.currency + bought.economy.community.settlements.basse_rive.treasury, cashBefore, 'player payment moves money without creating currency');
const sold = executeVillageTrade({ ...bought, inventory: [{ id: 'pain', count: 1 }] }, { transactionId: 'player-market-sell-0001', village: 'basse_rive', good: 'pain', side: 'sell' });
check(sold.success, 'player can sell a carried product to the village reserve');
equal(sold.economy.community.settlements.basse_rive.stock.pain, warehouseBefore + 1, 'player sale returns stock to the warehouse');
equal(sold.economy.community.settlements.basse_rive.marketStock.pain, shelfBefore - 1, 'player sale does not bypass the merchant restocking task');
const emptyShelf = initial(); emptyShelf.economy.community.settlements.basse_rive.marketStock.pain = 0;
const unavailable = executeVillageTrade(emptyShelf, { transactionId: 'player-market-buy-0002', village: 'basse_rive', good: 'pain', side: 'buy' });
check(!unavailable.success, 'a warehouse reserve does not count as goods already on the shelf');
check(unavailable.message.includes('marchand doit réapprovisionner'), 'unavailable shelf explains the merchant restock requirement');
equal(unavailable.economy.community.settlements.basse_rive.stock.pain, emptyShelf.economy.community.settlements.basse_rive.stock.pain, 'failed shelf purchase changes nothing');
const replay = executeVillageTrade(bought, { transactionId: 'player-market-buy-0001', village: 'basse_rive', good: 'pain', side: 'buy' });
check(replay.duplicate, 'transaction receipt prevents a repeated shelf debit');
equal(replay.economy.community.settlements.basse_rive.marketStock.pain, bought.economy.community.settlements.basse_rive.marketStock.pain, 'duplicate receipt preserves shelf count');
console.log(`Village market check: ${assertions} assertions passed; player purchases consume merchant-stocked shelves, sales return to reserve, cash transfers and receipts stay consistent.`);
