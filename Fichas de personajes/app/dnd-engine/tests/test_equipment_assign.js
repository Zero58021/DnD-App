import assert from 'assert';
import { dndDb } from '../db/dndDatabase.js';
import {
  assignEquipmentToPlayer,
  computeWeaponAttackEntry,
  deductCopperFromMoney,
  formatCopperToCoins,
  getPlayerTotalPC
} from '../../src/utils/equipmentAssignHelper.js';

console.log('=== Running Equipment D&D 5e DM Assignment Tests ===');

// 1. Catalog completeness (all 8 sheets, 261 items)
const catalog = dndDb.getEquipment5eCatalog();
assert.strictEqual(catalog.total, 261, `Expected 261 items, got ${catalog.total}`);
assert.strictEqual(catalog.categories.length, 8, `Expected 8 categories, got ${catalog.categories.length}`);

const expectedCounts = {
  armaduras: 13,
  armas: 38,
  equipo_aventurero: 99,
  paquetes: 7,
  herramientas: 37,
  monturas_vehiculos: 27,
  mercancias: 13,
  gastos_servicios: 27
};
for (const [sheetId, expected] of Object.entries(expectedCounts)) {
  const cat = catalog.categories.find((c) => c.id === sheetId);
  assert.ok(cat, `Missing category ${sheetId}`);
  assert.strictEqual(cat.count, expected, `Expected ${expected} items in ${sheetId}, got ${cat.count}`);
}

// 2. Accent-insensitive search & filtering
const acidRes = dndDb.getEquipment5e({ search: 'acido' });
assert.ok(acidRes.items.some((i) => i.name.includes('Ácido')), 'Accent-insensitive search should match Ácido');

const finesRes = dndDb.getEquipment5e({ sheet: 'armas', search: 'sutil' });
assert.ok(finesRes.items.some((i) => i.name === 'Daga'), 'Search by weapon property "sutil" should match Daga');
assert.ok(finesRes.items.some((i) => i.name === 'Espada ropera'), 'Search by weapon property "sutil" should match Espada ropera');

// 3. Base character fixture
const baseChar = {
  id: 'p_test_1',
  name: 'Aldric',
  prof_bonus: '+3',
  atributos: {
    fuerza: { score: '16', mod: '+3' },
    destreza: { score: '14', mod: '+2' },
    constitucion: { score: '12', mod: '+1' },
    inteligencia: { score: '10', mod: '+0' },
    sabiduria: { score: '10', mod: '+0' },
    carisma: { score: '8', mod: '-1' }
  },
  money: { ppt: 0, po: 50, pe: 0, pp: 0, pc: 0 },
  inventory: [{ name: 'Antorcha', qty: 2, desc: '', image: null }],
  ataques: [],
  equipamiento_slots: { pechera: '', armas: '', mascotas: '', ropa: '' }
};

// 4. Weapon attack calculation (STR, DEX ranged, Finesse max(STR, DEX), negative mod, flat damage)
const longsword = catalog.items.find((i) => i.name === 'Espada larga');
const longbow = catalog.items.find((i) => i.name === 'Arco largo');
const rapier = catalog.items.find((i) => i.name === 'Espada ropera');
const blowgun = catalog.items.find((i) => i.name === 'Cerbatana');
const net = catalog.items.find((i) => i.name === 'Red');

const atkSword = computeWeaponAttackEntry(baseChar, longsword);
assert.strictEqual(atkSword.bono, '+6', 'STR +3 + Prof +3 = +6');
assert.strictEqual(atkSword.dano, '1d8+3 cortante');

const atkBow = computeWeaponAttackEntry(baseChar, longbow);
assert.strictEqual(atkBow.bono, '+5', 'DEX +2 + Prof +3 = +5');
assert.strictEqual(atkBow.dano, '1d8+2 perforante');

const atkRapier = computeWeaponAttackEntry(baseChar, rapier);
assert.strictEqual(atkRapier.bono, '+6', 'Sutil uses max(STR +3, DEX +2) + Prof +3 = +6');
assert.strictEqual(atkRapier.dano, '1d8+3 perforante');

const atkBlowgun = computeWeaponAttackEntry(baseChar, blowgun);
assert.strictEqual(atkBlowgun.dano, '3 perforante', 'Flat damage 1 + DEX 2 = 3');

const atkNet = computeWeaponAttackEntry(baseChar, net);
assert.strictEqual(atkNet.dano, '', 'Net has no damage');

const weakChar = { ...baseChar, atributos: { ...baseChar.atributos, fuerza: { score: '8', mod: '-1' } } };
const atkWeakSword = computeWeaponAttackEntry(weakChar, longsword);
assert.strictEqual(atkWeakSword.dano, '1d8-1 cortante', 'Negative mod formats cleanly without "+ -1"');

// 5. Assign armor + weapon + explorer pack (unpacked) + horse + service, auto-equip & auto-attack
const plate = catalog.items.find((i) => i.name === 'Placas');
const explorerPack = catalog.items.find((i) => i.name === 'Equipo de Explorador');
const warhorse = catalog.items.find((i) => i.name === 'Caballo, de guerra');
const innStay = catalog.items.find((i) => i.name.includes('Frugal'));

const assignRes = assignEquipmentToPlayer(
  baseChar,
  [
    { itemId: plate.id, qty: 1 },
    { itemId: longsword.id, qty: 1 },
    { itemId: explorerPack.id, qty: 2, unpack: true },
    { itemId: warhorse.id, qty: 1 },
    { itemId: innStay.id, qty: 3 }
  ],
  catalog.items,
  {
    addToInventory: true,
    addWeaponsToAttacks: true,
    autoEquipSlots: true,
    unpackPacks: true,
    chargePlayers: false
  }
);

assert.strictEqual(assignRes.ok, true);
assert.strictEqual(assignRes.addedAttacksCount, 1);
assert.strictEqual(assignRes.equippedSlotsCount, 3, 'Placas -> pechera, Espada larga -> armas, Caballo -> mascotas');
assert.strictEqual(assignRes.player.equipamiento_slots.pechera, 'Placas');
assert.strictEqual(assignRes.player.equipamiento_slots.armas, 'Espada larga');
assert.strictEqual(assignRes.player.equipamiento_slots.mascotas, 'Caballo, de guerra');

// Existing 2 Antorchas + 2x10 from 2x Explorer packs = 22 Antorchas, and empty desc filled from catalog
const torch = assignRes.player.inventory.find((i) => i.name === 'Antorcha');
assert.ok(torch, 'Torch should exist in inventory');
assert.strictEqual(torch.qty, 22, 'Should stack 2 existing + 20 unpacked torches = 22');
assert.ok(torch.desc.includes('1 pc'), 'Torch description should be enriched from catalog');

// Pack kept intact when unpack: false
const keepPackRes = assignEquipmentToPlayer(
  baseChar,
  [{ itemId: explorerPack.id, qty: 1, unpack: false }],
  catalog.items,
  { unpackPacks: true }
);
assert.strictEqual(keepPackRes.ok, true);
assert.ok(
  keepPackRes.player.inventory.some((i) => i.name === 'Equipo de Explorador' && i.qty === 1),
  'Pack should remain bundled when unpack is false'
);

// 6. Charging coins & insufficient funds protection
const potion = catalog.items.find((i) => i.name === 'Poción de curación'); // 50 po
const torchItem = catalog.items.find((i) => i.name === 'Antorcha'); // 1 pc

// Exact 50 po succeeds
const chargeOk = assignEquipmentToPlayer(
  baseChar,
  [{ itemId: potion.id, qty: 1 }],
  catalog.items,
  { chargePlayers: true }
);
assert.strictEqual(chargeOk.ok, true);
assert.strictEqual(getPlayerTotalPC(chargeOk.player.money), 0, '50 po deducted from 50 po leaves 0');

// Change breaking: 50 po - 1 pc = 49 po, 9 pp, 9 pc (4999 pc)
const changeMoney = deductCopperFromMoney({ ppt: 0, po: 50, pe: 0, pp: 0, pc: 0 }, 1);
assert.strictEqual(getPlayerTotalPC(changeMoney), 4999);
assert.strictEqual(formatCopperToCoins(4999), '49 po, 9 pp, 9 pc');

// Insufficient funds rejected cleanly
const chargeFail = assignEquipmentToPlayer(
  baseChar,
  [
    { itemId: potion.id, qty: 1 },
    { itemId: torchItem.id, qty: 1 }
  ],
  catalog.items,
  { chargePlayers: true }
);
assert.strictEqual(chargeFail.ok, false);
assert.strictEqual(chargeFail.insufficientFunds, true);
assert.strictEqual(baseChar.money.po, 50, 'Original character money must not be mutated');

console.log('✅ All Equipment D&D 5e DM Assignment Tests PASSED!');
