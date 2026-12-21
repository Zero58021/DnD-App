// test_level_up_helper.js
import assert from 'assert';
import { applyLevelUp, identifyClassId, getProficiencyBonus } from '../../src/utils/levelUpHelper.js';
import { dndDb } from '../db/dndDatabase.js';

console.log("Testing Level Up Helper non-invasive mechanics...");

// 1. Identify Class ID
assert.strictEqual(identifyClassId('Paladín'), 'paladin');
assert.strictEqual(identifyClassId('Guerrero / Mago'), 'fighter');
assert.strictEqual(identifyClassId('Pez'), null); // Homebrew custom class
console.log('[PASS] identifyClassId');

// 2. Proficiency Bonus scaling
assert.strictEqual(getProficiencyBonus(1), '+2');
assert.strictEqual(getProficiencyBonus(4), '+2');
assert.strictEqual(getProficiencyBonus(5), '+3');
assert.strictEqual(getProficiencyBonus(9), '+4');
assert.strictEqual(getProficiencyBonus(13), '+5');
assert.strictEqual(getProficiencyBonus(17), '+6');
console.log('[PASS] getProficiencyBonus scaling (1-20)');

// 3. Non-invasive level up from 1 to 5 for Paladin
const initialPlayer = {
  name: 'Sir Arthur',
  clase: 'Paladín',
  nivel: 1,
  prof_bonus: '+2',
  rasgos: 'Notas personales del jugador: Nací en una granja.',
  magic: {
    spells: {
      1: { slots_max: 2, slots_expended: 1, list: [{ name: 'Escudo Sagrado' }] }
    }
  }
};

const paladinClass = dndDb.getClassById('paladin', { ruleset: '2024', locale: 'es' });
const updatedPlayer = applyLevelUp(initialPlayer, 5, paladinClass);

assert.strictEqual(updatedPlayer.nivel, 5, 'Level should be 5');
assert.strictEqual(updatedPlayer.prof_bonus, '+3', 'Prof bonus should be +3 at level 5');
assert(updatedPlayer.rasgos.includes('Notas personales del jugador: Nací en una granja.'), 'Original text must be preserved');
assert(updatedPlayer.rasgos.includes('Extra Attack') || updatedPlayer.rasgos.includes('Faithful Steed') || updatedPlayer.rasgos.includes('Nivel 5'), 'New features must be appended');
assert.strictEqual(updatedPlayer.magic.spells[1].slots_expended, 1, 'Expended slots must be preserved');
assert.strictEqual(updatedPlayer.magic.spells[1].list.length, 1, 'Custom spell list must be preserved');
assert.strictEqual(updatedPlayer.magic.spells[2].slots_max, 2, '2nd level spell slots must be unlocked at level 5');
console.log('[PASS] Non-invasive level up preserved user text, custom spells, expended slots, and added new features');

console.log("All level up helper tests passed!");

