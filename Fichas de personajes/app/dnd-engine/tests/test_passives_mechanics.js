// test_passives_mechanics.js
// Verification of passive mechanics integration

import assert from 'assert';
import {
  applySpeciesPassives,
  applyBackgroundPassives,
  applyClassPassives,
  applyFeatPassives
} from '../../src/utils/passivesHelper.js';
import { applyLevelUp } from '../../src/utils/levelUpHelper.js';

console.log("Running passives mechanics tests...\n");

function testWarforgedAC() {
  const p = { ca: 14, nivel: 1 };
  const s = { id: 'warforged', name: { es: 'Forjado (Warforged)' }, speed_ft: 30 };
  const res = applySpeciesPassives(p, s);
  assert.strictEqual(res.ca, 15, "Warforged must increase CA by +1");
  console.log("✓ Test 1: Warforged +1 CA passed");
}

function testTortleAC() {
  const p = { ca: 10, nivel: 1 };
  const s = { id: 'tortle', name: { es: 'Tortuga (Tortle)' }, speed_ft: 30 };
  const res = applySpeciesPassives(p, s);
  assert.strictEqual(res.ca, 17, "Tortle must set base CA to 17");
  console.log("✓ Test 2: Tortle base 17 CA passed");
}

function testDwarfHP() {
  const p = { hp_max: 12, hp_current: 12, nivel: 3 };
  const s = { id: 'dwarf', name: { es: 'Enano' }, speed_ft: 30 };
  const res = applySpeciesPassives(p, s);
  assert.strictEqual(res.hp_max, 15, "Dwarf must add +1 HP per level (12 + 3 = 15)");
  console.log("✓ Test 3: Dwarf +1 HP max per level passed");
}

function testLeoninClaws() {
  const p = { nivel: 1, ataques: [] };
  const s = { id: 'leonin', name: { es: 'Leonino' }, speed_ft: 35 };
  const res = applySpeciesPassives(p, s);
  assert.ok(Array.isArray(res.ataques) && res.ataques.length > 0, "Leonin must have attacks");
  assert.strictEqual(res.ataques[0].nombre, "Garras Leoninas");
  assert.strictEqual(res.ataques[0].dano, "1d6+FL Cortante");
  console.log("✓ Test 4: Leonin natural claws attack passed");
}

function testElfPerceptionSkill() {
  const p = { nivel: 1, habilidades: { percepcion: { prof: false } } };
  const s = { id: 'elf', name: { es: 'Elfo' }, speed_ft: 30 };
  const res = applySpeciesPassives(p, s);
  assert.strictEqual(res.habilidades.percepcion.prof, true, "Elf must have perception proficiency");
  console.log("✓ Test 5: Elf perception skill proficiency passed");
}

function testDrowInnateSpells() {
  const p = { nivel: 3, magic: null };
  const s = { id: 'elf', name: { es: 'Elfo' } };
  const opt = { lineage: { id: 'drow', name: { es: 'Drow' } } };
  const res = applySpeciesPassives(p, s, opt);
  assert.ok(res.magic && res.magic.spells, "Magic must be initialized");
  assert.ok(res.magic.spells[0].some(sp => sp.name.includes("Luces danzantes")), "Must have cantrip Luces danzantes");
  assert.ok(res.magic.spells[1].list.some(sp => sp.name.includes("Fuego feérico")), "Must have level 1 Fuego feérico at char level 3");
  console.log("✓ Test 6: Drow innate spells injection passed");
}

function testBackgroundSkills() {
  const p = { nivel: 1, habilidades: {} };
  const bg = {
    id: 'acolyte',
    name: { es: 'Acólito' },
    skill_proficiencies: ['insight', 'religion'],
    allowed_ability_increases: ['WIS', 'CHA']
  };
  const res = applyBackgroundPassives(p, bg);
  assert.strictEqual(res.habilidades.perspicacia?.prof, true, "Acólito must grant perspicacia (insight)");
  assert.strictEqual(res.habilidades.religion?.prof, true, "Acólito must grant religion");
  console.log("✓ Test 7: Background skill proficiencies passed");
}

function testClassSavesAndHitDie() {
  const p = { nivel: 1, salvaciones: {} };
  const cl = {
    id: 'fighter',
    name: { es: 'Guerrero' },
    hit_die: '1d10',
    saving_throws: ['STR', 'CON'],
    progression_table: [{ level: 1, features: ['Estilo de combate', 'Tomar aliento'] }]
  };
  const res = applyClassPassives(p, cl);
  assert.strictEqual(res.hit_die, '1d10');
  assert.strictEqual(res.salvaciones.fuerza?.prof, true, "Fighter must have Strength save prof");
  assert.strictEqual(res.salvaciones.constitucion?.prof, true, "Fighter must have Con save prof");
  assert.ok(res.rasgos.includes("Estilo de combate"), "Must include level 1 features");
  console.log("✓ Test 8: Class saving throws and hit die passed");
}

function testToughFeat() {
  const p = { nivel: 4, hp_max: 30, hp_current: 30 };
  const ft = { id: 'tough', name: { es: 'Duro (Tough)' }, category: 'Origen' };
  const res = applyFeatPassives(p, ft);
  assert.strictEqual(res.hp_max, 38, "Tough feat at level 4 must add 2 * 4 = 8 HP (30 + 8 = 38)");
  console.log("✓ Test 9: Tough feat HP increase passed");
}

function testLevelUpProgression() {
  const p = {
    nivel: 2,
    raza: 'Elfo (Drow)',
    prof_bonus: '+2',
    hp_max: 20,
    hp_current: 20,
    rasgos: 'Dureza Enana',
    magic: { spells: { 0: [], 1: { slots_max: 2, slots_expended: 0, list: [] }, 2: { slots_max: 0, slots_expended: 0, list: [] } } }
  };
  const classData = {
    name: { es: 'Mago' },
    progression_table: [
      { level: 3, features: ['Trucos adicionales'], spell_slots: { '1': 4, '2': 2 } }
    ]
  };
  const res = applyLevelUp(p, 3, classData);
  assert.strictEqual(res.nivel, 3);
  assert.strictEqual(res.prof_bonus, '+2');
  assert.strictEqual(res.hp_max, 21, "Dwarf trait must add +1 HP on level up (20 + 1 = 21)");
  assert.strictEqual(res.magic.spells[1].slots_max, 4, "Level 1 slots must upgrade to 4");
  assert.strictEqual(res.magic.spells[2].slots_max, 2, "Level 2 slots must upgrade to 2");
  assert.ok(res.magic.spells[1].list.some(s => s.name.includes("Fuego feérico")), "Drow reaching level 3 must unlock Fuego feérico");
  console.log("✓ Test 10: Level up progression with spell slots, innate spells & HP passed");
}

testWarforgedAC();
testTortleAC();
testDwarfHP();
testLeoninClaws();
testElfPerceptionSkill();
testDrowInnateSpells();
testBackgroundSkills();
testClassSavesAndHitDie();
testToughFeat();
testLevelUpProgression();

console.log("\nALL 10 PASSIVE MECHANIC TESTS PASSED SUCCESSFULLY!");

