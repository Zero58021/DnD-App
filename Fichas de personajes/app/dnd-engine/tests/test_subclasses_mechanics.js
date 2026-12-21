// test_subclasses_mechanics.js
// Verification of Subclass integration and mechanics

import assert from 'assert';
import fs from 'fs';
import { applySubclassPassives } from '../../src/utils/passivesHelper.js';

console.log("Running Subclass mechanics verification tests...\n");

// 1. Verify JSON data
const sc2024 = JSON.parse(fs.readFileSync(new URL('../data/2024/subclasses.json', import.meta.url), 'utf8'));
const sc2014 = JSON.parse(fs.readFileSync(new URL('../data/2014/subclasses.json', import.meta.url), 'utf8'));

assert.ok(sc2024.length >= 140, `Must have >= 140 2024 subclasses, got ${sc2024.length}`);
assert.ok(sc2014.length >= 140, `Must have >= 140 2014 subclasses, got ${sc2014.length}`);

// Verify all 15 classes have subclasses and 0 English descriptions exist
const expectedClasses = [
  'artificer', 'barbarian', 'bard', 'blood_hunter', 'cleric', 'druid',
  'fighter', 'monk', 'mystic', 'paladin', 'ranger', 'rogue', 'sorcerer', 'warlock', 'wizard'
];
for (const cid of expectedClasses) {
  assert.ok(sc2024.some(s => s.class_id === cid), `2024 subclasses missing for ${cid}`);
}
for (const sc of sc2024) {
  assert.ok(!/\b(you can|your attack|when you|creature takes|saving throw)\b/i.test(sc.description.es), `English leaked in ${sc.id}`);
  for (const f of sc.features) {
    assert.ok(!/\b(you can|your attack|when you|creature takes|saving throw)\b/i.test(f.description.es), `English leaked in ${sc.id} feature ${f.name.es}`);
  }
}
console.log(`✓ Test 1: Subclass compendium files verified (2024: ${sc2024.length}, 2014: ${sc2014.length}, 15 classes covered, 0 English leaks)`);

// 2. Test Champion Subclass passive
function testChampionSubclass() {
  const p = { clase: 'Guerrero', nivel: 3, rasgos: '' };
  const champion = sc2024.find(s => s.id === 'fighter_champion');
  assert.ok(champion, "Fighter Champion must exist");

  const res = applySubclassPassives(p, champion, 3);
  assert.ok(res.clase.includes("Campeón"), "Clase must include Campeón");
  assert.ok(res.rasgos.includes("Crítico Mejorado"), "Must include Crítico Mejorado");
  assert.ok(res.rasgos.includes("Atleta Notable"), "Must include Atleta Notable");
  console.log("✓ Test 2: Fighter Champion passives applied");
}

// 3. Test Cleric Life Domain Subclass Spells and Armor
function testLifeClericSubclass() {
  const p = { clase: 'Clérigo', nivel: 3, magic: null, competencias_idiomas: '' };
  const lifeCleric = sc2024.find(s => s.id === 'cleric_life');
  assert.ok(lifeCleric, "Cleric Life must exist");

  const res = applySubclassPassives(p, lifeCleric, 3);
  assert.ok(res.magic?.spells[1]?.list.some(s => s.name === 'Bendecir'), "Must have Bendecir in spellbook");
  assert.ok(res.magic?.spells[1]?.list.some(s => s.name === 'Curar heridas'), "Must have Curar heridas in spellbook");
  assert.ok(res.magic?.spells[2]?.list.some(s => s.name === 'Arma espiritual'), "Must have Arma espiritual at level 3");
  assert.ok(res.competencias_idiomas.includes("Armadura Pesada"), "Must grant heavy armor proficiency");
  console.log("✓ Test 3: Cleric Life domain spells & heavy armor proficiency applied");
}

// 4. Test Rogue Assassin Subclass passives
function testAssassinSubclass() {
  const p = { clase: 'Pícaro', nivel: 3, rasgos: '' };
  const assassin = sc2024.find(s => s.id === 'rogue_assassin');
  assert.ok(assassin, "Rogue Assassin must exist");

  const res = applySubclassPassives(p, assassin, 3);
  assert.ok(res.rasgos.includes("Asesinar"), "Must include Asesinar feature");
  console.log("✓ Test 4: Rogue Assassin passives applied");
}

testChampionSubclass();
testLifeClericSubclass();
testAssassinSubclass();

console.log("\nALL SUBCLASS MECHANIC TESTS PASSED SUCCESSFULLY!");
