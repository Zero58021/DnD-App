import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dndDb } from '../db/dndDatabase.js';
import { normalizeCharacter } from '../../src/utils/characterSchema.js';
import {
  normalizeRarityKey,
  parseAutoVariantsFromItem,
  resolveShopItemVariant
} from '../../src/utils/shopVariantsHelper.js';
import {
  buildEquipmentCatalogContext,
  reconcileEquipmentPassives,
  revertClientEquipmentDeltasForPlayerRole
} from '../../src/utils/equipmentPassivesHelper.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataJsPath = path.resolve(__dirname, '../../../../Tiendas/data.js');

console.log('=== Running Equipment Passives & Multi-Rarity Variants Tests ===');

// 1. Validate Tiendas/data.js parses cleanly with server.js regexes and all 17 multi-rarity items have variants
const dataJsContent = fs.readFileSync(dataJsPath, 'utf8');
const playersMatch = dataJsContent.match(/const defaultPlayers = (\[[\s\S]*?\]);\s*let shopData/);
const shopMatch = dataJsContent.match(/let shopData = (\{[\s\S]*\});?\s*$/);
assert.ok(playersMatch, 'defaultPlayers regex must match Tiendas/data.js');
assert.ok(shopMatch, 'shopData regex must match Tiendas/data.js');

const defaultPlayers = JSON.parse(playersMatch[1]);
const shopData = JSON.parse(shopMatch[1]);

const expectedVariantIds = [
  'i_c31eda55', 'i_bef0c764', 'i_20592e6f', 'i_0c51300f', 'i_91f75b24',
  'i_bf52dc42', 'i_75038710', 'i_2539d557', 'i_556534ef', 'i_4639cb0c',
  'i_02b3fffa', 'i_b1ceb622', 'i_246cc3b5', 'i_ffb1b9e4', 'i_6e2386f6',
  'i_2740d886', 'i_43244d78'
];

let foundVariantItems = 0;
for (const vendor of Object.values(shopData)) {
  for (const item of vendor.items || []) {
    if (expectedVariantIds.includes(item.id)) {
      foundVariantItems++;
      assert.ok(Array.isArray(item.variants) && item.variants.length >= 2, `${item.name} must have >=2 variants`);
      for (const v of item.variants) {
        assert.ok(v.itemName && v.itemName.length > 0, `Variant missing itemName on ${item.name}`);
        assert.ok(v.rarity && v.rarity.length > 0, `Variant missing rarity on ${item.name}`);
        assert.ok(Number(v.priceNum) > 0, `Variant priceNum must be > 0 on ${item.name} -> ${v.label}`);
        assert.ok(v.priceCoin, `Variant priceCoin missing on ${item.name}`);
        assert.ok(v.desc && v.desc.length > 0, `Variant desc missing on ${item.name}`);
      }
      // Verify resolveShopItemVariant resolves each rarity cleanly
      const resolvedLast = resolveShopItemVariant(item, item.variants.length - 1);
      assert.strictEqual(resolvedLast.name, item.variants[item.variants.length - 1].itemName);
      assert.strictEqual(resolvedLast.priceNum, item.variants[item.variants.length - 1].priceNum);
    }
  }
}
assert.strictEqual(foundVariantItems, 17, `Expected 17 multi-rarity items, found ${foundVariantItems}`);

// Verify normalizeRarityKey
assert.strictEqual(normalizeRarityKey('Poco común'), 'inusual');
assert.strictEqual(normalizeRarityKey('Infrecuente'), 'inusual');
assert.strictEqual(normalizeRarityKey('Objpoco común'), 'inusual');
assert.strictEqual(normalizeRarityKey('Rara'), 'raro');
assert.strictEqual(normalizeRarityKey('Muy rara'), 'muy raro');
assert.strictEqual(normalizeRarityKey('Legendaria'), 'legendario');
assert.strictEqual(normalizeRarityKey('Artefacto'), 'único');

// Verify parseAutoVariantsFromItem does NOT split progressive cursed items
const wolfMask = { name: 'Máscara del Lobo', rarity: 'Raro escalando a Legendario', priceNum: 100, priceCoin: 'pe', desc: 'Escalando' };
assert.strictEqual(parseAutoVariantsFromItem(wolfMask).length, 0, 'Progressive scaling item must not be split');

// Build full equipment catalog context
const eq5eItems = dndDb.getEquipment5eCatalog().items;
const ctx = buildEquipmentCatalogContext({ shopData, equipment5eItems: eq5eItems });

// 2. Existing character fixtures reconcile cleanly without double-applying armor CA
const azuRaw = defaultPlayers.find((p) => p.name === 'Azu');
const avrylithRaw = defaultPlayers.find((p) => p.name === 'Avrylith');
const xuanwuRaw = defaultPlayers.find((p) => p.name.includes('Xuanwu'));

const azuRec = reconcileEquipmentPassives(normalizeCharacter(azuRaw, { keepId: true }), ctx);
assert.strictEqual(azuRec.ca, 11, `Azu should keep CA 11 with Cuero, got ${azuRec.ca}`);
const azuUnequipped = reconcileEquipmentPassives({ ...azuRec, equipamiento_slots: { ...azuRec.equipamiento_slots, pechera: '' } }, ctx);
assert.strictEqual(azuUnequipped.ca, 10, `Azu should drop to CA 10 without Cuero, got ${azuUnequipped.ca}`);

const avryRec = reconcileEquipmentPassives(normalizeCharacter(avrylithRaw, { keepId: true }), ctx);
assert.strictEqual(avryRec.ca, 16, `Avrylith should keep CA 16 with Cuero, got ${avryRec.ca}`);

const xuanwuRec = reconcileEquipmentPassives(normalizeCharacter(xuanwuRaw, { keepId: true }), ctx);
assert.strictEqual(xuanwuRec.ca, 17, `Xuanwu should keep CA 17, got ${xuanwuRec.ca}`);
assert.strictEqual(xuanwuRec.habilidades.supervivencia.customOffset, 2, 'Xuanwu Amuleto del Viajero should give +2 Supervivencia');
assert.ok(xuanwuRec.equipment_passive_state.situationalToggles.some((t) => t.itemName === 'Ronin del Ocaso'), 'Ronin del Ocaso toggle expected');

// Idempotency check on Xuanwu
const xuanwuRec2 = reconcileEquipmentPassives(xuanwuRec, ctx);
assert.strictEqual(xuanwuRec2.habilidades.supervivencia.customOffset, 2, 'Repeated reconcile must be idempotent');

// Toggle situational Ronin del Ocaso on & off
const roninToggle = xuanwuRec.equipment_passive_state.situationalToggles.find((t) => t.itemName === 'Ronin del Ocaso');
const xuanwuOn = reconcileEquipmentPassives({
  ...xuanwuRec,
  equipped_situational_active: { [roninToggle.id]: true }
}, ctx);
assert.strictEqual(xuanwuOn.habilidades.intimidacion.customOffset, 1, 'Ronin del Ocaso toggle ON must give +1 Intimidación');
const xuanwuOff = reconcileEquipmentPassives({
  ...xuanwuOn,
  equipped_situational_active: {}
}, ctx);
assert.strictEqual(xuanwuOff.habilidades.intimidacion.customOffset, 0, 'Ronin del Ocaso toggle OFF must revert Intimidación to 0');

// 3. Equip & unequip stackable passives cleanly (including manual offset preservation)
const heroBase = normalizeCharacter({
  id: 'p_test_passives',
  name: 'Lyra',
  nivel: 4,
  ca: 12,
  hp_max: 28,
  hp_current: 28,
  velocidad: 30,
  prof_bonus: '+2',
  atributos: {
    fuerza: { score: '10', mod: '+0' },
    destreza: { score: '14', mod: '+2' },
    constitucion: { score: '12', mod: '+1' },
    inteligencia: { score: '16', mod: '+3' },
    sabiduria: { score: '10', mod: '+0' },
    carisma: { score: '12', mod: '+1' }
  },
  magic: { spell_save_dc: 13, spell_attack_bonus: '+5' },
  habilidades: { percepcion: { prof: false, customOffset: 1 } },
  salvaciones: { destreza: { prof: true, customOffset: 2 } }
}, { keepId: true });

const fullyEquipped = reconcileEquipmentPassives({
  ...heroBase,
  equipamiento_slots: {
    ...heroBase.equipamiento_slots,
    anillos: 'Anillo de Protección',
    capa: 'Capa Poseída (+2)',
    amuleto: 'Amuleto del Viajero (+4)',
    botas: 'Botas de Pies Ligeros (+2)',
    ropa: 'Vestido Estival',
    armas: 'La Daga Impaciente\n• El Escudo de Pánico'
  }
}, ctx);

// CA: 12 + 1 (Anillo) + 2 (Escudo de Pánico) = 15
assert.strictEqual(fullyEquipped.ca, 15, `Expected CA 15, got ${fullyEquipped.ca}`);
// Speed: 30 + 10 (Botas de Pies Ligeros) = 40
assert.strictEqual(fullyEquipped.velocidad, 40, `Expected Speed 40, got ${fullyEquipped.velocidad}`);
// Init: 0 + 2 (Capa Poseída +2) + 2 (Botas +2) + 2 (Daga Impaciente) = 6
assert.strictEqual(fullyEquipped.iniciativa_offset, 6, `Expected Init 6, got ${fullyEquipped.iniciativa_offset}`);
// Passive Perception: +2 (El Escudo de Pánico)
assert.strictEqual(fullyEquipped.passive_perception_offset, 2, `Expected passive perc offset 2, got ${fullyEquipped.passive_perception_offset}`);
// Saves: destreza had manual +2, Anillo gives +1 -> +3
assert.strictEqual(fullyEquipped.salvaciones.destreza.customOffset, 3, 'Manual save offset must be preserved');
assert.strictEqual(fullyEquipped.salvaciones.sabiduria.customOffset, 1, 'Anillo must add +1 to all saves');
// Skills: percepcion manual +1 + Capa Poseída +2 = +3; supervivencia +4; sigilo +1
assert.strictEqual(fullyEquipped.habilidades.percepcion.customOffset, 3, 'Manual skill offset must be preserved');
assert.strictEqual(fullyEquipped.habilidades.supervivencia.customOffset, 4, 'Amuleto del Viajero (+4) must give +4 Supervivencia');
assert.strictEqual(fullyEquipped.habilidades.sigilo.customOffset, 1, 'Vestido Estival must give +1 Sigilo');

// Now unequip everything and verify exact restoration!
const unequippedAll = reconcileEquipmentPassives({
  ...fullyEquipped,
  equipamiento_slots: Object.fromEntries(Object.keys(fullyEquipped.equipamiento_slots).map((k) => [k, '']))
}, ctx);
assert.strictEqual(unequippedAll.ca, 12);
assert.strictEqual(unequippedAll.velocidad, 30);
assert.strictEqual(unequippedAll.iniciativa_offset, 0);
assert.strictEqual(unequippedAll.passive_perception_offset, 0);
assert.strictEqual(unequippedAll.salvaciones.destreza.customOffset, 2);
assert.strictEqual(unequippedAll.salvaciones.sabiduria.customOffset, 0);
assert.strictEqual(unequippedAll.habilidades.percepcion.customOffset, 1);
assert.strictEqual(unequippedAll.habilidades.supervivencia.customOffset, 0);
assert.strictEqual(unequippedAll.habilidades.sigilo.customOffset, 0);
assert.strictEqual(unequippedAll.ataques.length, 0, 'Auto-created weapon attack must be removed on unequip');

// 4. Amuleto de Salud: CON 12 -> 19 (+3 mod * lvl 4 = +12 hp_max), revert cleanly, ignore CON 20
const conEquipped = reconcileEquipmentPassives({
  ...heroBase,
  equipamiento_slots: { ...heroBase.equipamiento_slots, amuleto: 'Amuleto de Salud' }
}, ctx);
assert.strictEqual(conEquipped.atributos.constitucion.score, '19');
assert.strictEqual(conEquipped.atributos.constitucion.mod, '+4');
assert.strictEqual(conEquipped.hp_max, 40, 'CON 12(+1)->19(+4) at level 4 must add +12 hp_max (28->40)');

const conUnequipped = reconcileEquipmentPassives({
  ...conEquipped,
  equipamiento_slots: { ...conEquipped.equipamiento_slots, amuleto: '' }
}, ctx);
assert.strictEqual(conUnequipped.atributos.constitucion.score, '12');
assert.strictEqual(conUnequipped.hp_max, 28, 'Unequipping Amuleto de Salud must restore hp_max 28');

const highCon = reconcileEquipmentPassives({
  ...heroBase,
  atributos: { ...heroBase.atributos, constitucion: { score: '20', mod: '+5' } },
  equipamiento_slots: { ...heroBase.equipamiento_slots, amuleto: 'Amuleto de Salud' }
}, ctx);
assert.strictEqual(highCon.atributos.constitucion.score, '20', 'CON 20 must not be lowered to 19');
assert.strictEqual(highCon.hp_max, 28);

// 5. Magic weapon + spell focus (Túnica del Archimago + Bastón de los Bosques + Bastón de Fuerza)
const casterBase = normalizeCharacter({
  ...heroBase,
  ca: 12,
  equipamiento_slots: {
    ...heroBase.equipamiento_slots,
    ropa: 'Túnica del Archimago',
    armas: 'Bastón de los Bosques'
  }
}, { keepId: true });
const casterEq = reconcileEquipmentPassives(casterBase, ctx);
assert.strictEqual(casterEq.ca, 17, 'Túnica del Archimago 15 + DES(+2) = 17');
assert.strictEqual(casterEq.magic.spell_save_dc, 15, 'DC 13 + 2 (Túnica) = 15');
assert.strictEqual(casterEq.magic.spell_attack_bonus, '+9', 'Atk +5 + 2 (Túnica) + 2 (Bastón de los Bosques) = +9');
assert.ok(casterEq.ataques.some((a) => a.nombre === 'Bastón de los Bosques' && a.bono === '+4'), 'Bastón de los Bosques attack must be auto-added (+2 prof + 0 STR + 2 magic = +4)');

const casterUnequipped = reconcileEquipmentPassives({
  ...casterEq,
  equipamiento_slots: { ...casterEq.equipamiento_slots, ropa: '', armas: '' }
}, ctx);
assert.strictEqual(casterUnequipped.ca, 12);
assert.strictEqual(casterUnequipped.magic.spell_save_dc, 13);
assert.strictEqual(casterUnequipped.magic.spell_attack_bonus, '+5');
assert.strictEqual(casterUnequipped.ataques.length, 0);

// 6. Consumable skip check (Poción de Curación in slot must not add stats)
const potTest = reconcileEquipmentPassives({
  ...heroBase,
  equipamiento_slots: { ...heroBase.equipamiento_slots, amuleto: 'Poción de Curación (Común)' }
}, ctx);
assert.strictEqual(potTest.ca, heroBase.ca);
assert.strictEqual(potTest.hp_max, heroBase.hp_max);
assert.strictEqual(potTest.equipment_passive_state.activeSummaryBadges.length, 0);

// 7. Simulated remote PLAYER PUT /api/players/:id (no double apply of speed/init/CA/saves)
const serverBefore = reconcileEquipmentPassives(heroBase, ctx);
const clientAfter = reconcileEquipmentPassives({
  ...serverBefore,
  equipamiento_slots: {
    ...serverBefore.equipamiento_slots,
    botas: 'Botas de Pies Ligeros (+1)',
    capa: 'Capa de Protección'
  }
}, ctx);

// Simulate allowedFields filtering in server.js for non-bench PLAYER
const incomingUpdates = {
  equipamiento_slots: clientAfter.equipamiento_slots,
  velocidad: clientAfter.velocidad,
  iniciativa_offset: clientAfter.iniciativa_offset,
  magic: clientAfter.magic,
  ataques: clientAfter.ataques
};
const revertedUpdates = revertClientEquipmentDeltasForPlayerRole(
  serverBefore,
  incomingUpdates,
  clientAfter.equipment_passive_state
);
const serverAfter = reconcileEquipmentPassives(
  normalizeCharacter({ ...serverBefore, ...revertedUpdates }, { keepId: true }),
  ctx
);
assert.strictEqual(serverAfter.velocidad, 40, `Remote PLAYER must get +10 speed once (40), got ${serverAfter.velocidad}`);
assert.strictEqual(serverAfter.iniciativa_offset, 1, `Remote PLAYER must get +1 init once (1), got ${serverAfter.iniciativa_offset}`);
assert.strictEqual(serverAfter.ca, 13, `Remote PLAYER must get +1 CA once (13), got ${serverAfter.ca}`);
assert.strictEqual(serverAfter.salvaciones.fuerza.customOffset, 1, 'Remote PLAYER must get +1 saves once');

// 8. Situational toggle Amuleto de la Avaricia
const avariciaOn = reconcileEquipmentPassives({
  ...heroBase,
  equipamiento_slots: { ...heroBase.equipamiento_slots, amuleto: 'Amuleto de la Avaricia' },
  ataques: [{ nombre: 'Espada', name: 'Espada', bono: '+2', bonus: '+2', dano: '1d8 cortante', damage: '1d8 cortante' }]
}, ctx);
assert.strictEqual(avariciaOn.velocidad, 30, 'Amuleto de la Avaricia inactive should not change speed');
const avToggle = avariciaOn.equipment_passive_state.situationalToggles[0];
const avariciaActive = reconcileEquipmentPassives({
  ...avariciaOn,
  equipped_situational_active: { [avToggle.id]: true }
}, ctx);
assert.strictEqual(avariciaActive.velocidad, 35, 'Amuleto de la Avaricia active should give +5 speed');
assert.strictEqual(avariciaActive.iniciativa_offset, 1, 'Amuleto de la Avaricia active should give +1 init');
assert.strictEqual(avariciaActive.ataques[0].bono, '+3', 'Amuleto de la Avaricia active should give +1 attack');
assert.strictEqual(avariciaActive.ataques[0].dano, '1d8+1 cortante', 'Amuleto de la Avaricia active should give +1 damage');

// 9. El Amuleto Chismoso passive perception negative offset
const chismoso = reconcileEquipmentPassives({
  ...heroBase,
  equipamiento_slots: { ...heroBase.equipamiento_slots, amuleto: 'El Amuleto Chismoso' }
}, ctx);
assert.strictEqual(chismoso.passive_perception_offset, -2);

// 10. Pre-existing manual magic weapon attack receives & reverts its weapon bonus cleanly
const preExistingAtkHero = normalizeCharacter({
  ...heroBase,
  ataques: [{ nombre: 'Bastón de Fuerza', name: 'Bastón de Fuerza', bono: '+2', bonus: '+2', dano: '1d6+FL contundente', damage: '1d6+FL contundente' }]
}, { keepId: true });
const staffEq = reconcileEquipmentPassives({
  ...preExistingAtkHero,
  equipamiento_slots: { ...preExistingAtkHero.equipamiento_slots, armas: 'Bastón de Fuerza' }
}, ctx);
assert.strictEqual(staffEq.ataques.length, 1, 'Must not duplicate pre-existing weapon attack');
assert.strictEqual(staffEq.ataques[0].bono, '+5', `Expected +5 attack bonus (+2 +3), got ${staffEq.ataques[0].bono}`);
assert.strictEqual(staffEq.ataques[0].dano, '1d6+FL+3 contundente', `Expected 1d6+FL+3 contundente, got ${staffEq.ataques[0].dano}`);

const staffUnequipped = reconcileEquipmentPassives({
  ...staffEq,
  equipamiento_slots: { ...staffEq.equipamiento_slots, armas: '' }
}, ctx);
assert.strictEqual(staffUnequipped.ataques.length, 1, 'Must keep pre-existing weapon attack on unequip');
assert.strictEqual(staffUnequipped.ataques[0].bono, '+2', `Expected reverted +2 attack bonus, got ${staffUnequipped.ataques[0].bono}`);
assert.strictEqual(staffUnequipped.ataques[0].dano, '1d6+FL contundente', `Expected reverted 1d6+FL contundente, got ${staffUnequipped.ataques[0].dano}`);

console.log('ALL equipment passives & multi-rarity variant tests PASSED!');
