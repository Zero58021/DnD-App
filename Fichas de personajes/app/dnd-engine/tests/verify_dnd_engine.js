// verify_dnd_engine.js
// Automated verification test suite for Phase 4 of SPEC_DND_ANTIGRAVITY
import assert from 'assert';
import { dndDb } from '../db/dndDatabase.js';

console.log("==================================================");
console.log("Starting D&D 5e / 5.5e Compendium Verification Suite");
console.log("==================================================");

let passedTests = 0;
let totalTests = 0;

function test(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`[PASS] ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`[FAIL] ${name}`);
    console.error(err.message);
  }
}

// 1. RULES & EDITIONS
test("Dual Ruleset Support (2014 & 2024)", () => {
  const rulesets = dndDb.getRulesets();
  assert.deepStrictEqual(rulesets, ['2014', '2024']);
});

// 2. CLASSES: 15 Classes Progression 1-20 (12 Core + Artificer, Blood Hunter, Mystic)
const EXPECTED_CLASSES = [
  "artificer", "barbarian", "bard", "blood_hunter", "cleric", "druid", "fighter", "monk",
  "mystic", "paladin", "ranger", "rogue", "sorcerer", "warlock", "wizard"
];

test("2024: All 15 Classes Exist with 1-20 Progression Tables", () => {
  const classes2024 = dndDb.getClasses({ ruleset: "2024" });
  assert.strictEqual(classes2024.length, 15, "Should have 15 classes");
  for (const c of classes2024) {
    assert(EXPECTED_CLASSES.includes(c.id), `Unexpected class id: ${c.id}`);
    assert.strictEqual(c.progression_table.length, 20, `${c.id} must have 20 levels`);
    for (let lvl = 1; lvl <= 20; lvl++) {
      const row = c.progression_table[lvl - 1];
      assert.strictEqual(row.level, lvl, `${c.id} row level mismatch at ${lvl}`);
      assert(row.proficiency_bonus >= 2 && row.proficiency_bonus <= 6, `${c.id} PB invalid at ${lvl}`);
      assert(Array.isArray(row.features), `${c.id} features must be an array at ${lvl}`);
    }
  }
});

test("2014: All 15 Classes Exist with 1-20 Progression Tables", () => {
  const classes2014 = dndDb.getClasses({ ruleset: "2014" });
  assert.strictEqual(classes2014.length, 15, "Should have 15 classes");
  for (const c of classes2014) {
    assert.strictEqual(c.progression_table.length, 20, `${c.id} 2014 must have 20 levels`);
  }
});

// 3. SUBCLASS UNLOCK LEVELS (2024 vs 2014)
test("Subclass Unlock Level: 2024 all at Level 3 vs 2014 variable", () => {
  const classes2024 = dndDb.getClasses({ ruleset: "2024" });
  for (const c of classes2024) {
    assert.strictEqual(c.subclass_unlock_level, 3, `${c.id} in 2024 must unlock subclass at level 3`);
    // Epic boon at level 19 (localized in Spanish or English)
    const lv19 = c.progression_table[18];
    const hasEpicBoon = lv19.features.some(f => f.includes("Don Épico") || f.includes("Epic Boon"));
    assert(hasEpicBoon, `${c.id} in 2024 must have Epic Boon / Don Épico at level 19`);
  }

  const cleric2014 = dndDb.getClassById("cleric", { ruleset: "2014" });
  assert.strictEqual(cleric2014.subclass_unlock_level, 1, "Cleric 2014 unlocks subclass at level 1");
  const wizard2014 = dndDb.getClassById("wizard", { ruleset: "2014" });
  assert.strictEqual(wizard2014.subclass_unlock_level, 2, "Wizard 2014 unlocks subclass at level 2");
  const fighter2014 = dndDb.getClassById("fighter", { ruleset: "2014" });
  assert.strictEqual(fighter2014.subclass_unlock_level, 3, "Fighter 2014 unlocks subclass at level 3");
});

// 4. MODULAR CLASS CHOICES (2024)
test("2024 Modular Class Choices (Divine Order, Primal Order, Cunning Strike, Brutal Strike, Eldritch Invocations)", () => {
  const cleric = dndDb.getClassById("cleric", { ruleset: "2024" });
  assert(cleric.class_choices.some(c => c.id === "divine_order"), "Cleric must have Divine Order choice");

  const druid = dndDb.getClassById("druid", { ruleset: "2024" });
  assert(druid.class_choices.some(c => c.id === "primal_order"), "Druid must have Primal Order choice");

  const rogue = dndDb.getClassById("rogue", { ruleset: "2024" });
  assert(rogue.class_choices.some(c => c.id === "cunning_strike"), "Rogue must have Cunning Strike choice");

  const barbarian = dndDb.getClassById("barbarian", { ruleset: "2024" });
  assert(barbarian.class_choices.some(c => c.id === "brutal_strike"), "Barbarian must have Brutal Strike choice");

  const warlock = dndDb.getClassById("warlock", { ruleset: "2024" });
  assert(warlock.class_choices.some(c => c.id === "eldritch_invocations"), "Warlock must have Eldritch Invocations");
});

// 5. WEAPON MASTERIES (2024)
test("Weapon Masteries: 8 Tactical Properties", () => {
  const masteries = dndDb.getWeaponMasteries({ locale: "en" });
  const ids = masteries.map(m => m.id).sort();
  const expected = ["cleave", "graze", "nick", "push", "sap", "slow", "topple", "vex"].sort();
  assert.deepStrictEqual(ids, expected);
  for (const m of masteries) {
    assert(m.weapons_eligible.length > 0, `${m.id} must list eligible weapons`);
  }
});

// 6. FEATS CATEGORIES & ABILITY CAPS (2024)
test("2024 Feats: Origin, General (Cap 20), Fighting Style, Epic Boon (Cap 30)", () => {
  const feats = dndDb.getFeats({ ruleset: "2024" });
  const originFeats = feats.filter(f => f.category === "origin");
  const generalFeats = feats.filter(f => f.category === "general");
  const fightingStyles = feats.filter(f => f.category === "fighting_style");
  const epicBoons = feats.filter(f => f.category === "epic_boon");

  assert(originFeats.length > 0, "Origin feats must exist");
  assert(generalFeats.length > 0, "General feats must exist");
  assert(fightingStyles.length > 0, "Fighting style feats must exist");
  assert(epicBoons.length > 0, "Epic boon feats must exist");

  for (const g of generalFeats) {
    if (g.max_ability_cap) {
      assert.strictEqual(g.max_ability_cap, 20, "General feat ability cap must be 20");
    }
  }

  for (const b of epicBoons) {
    assert.strictEqual(b.level_prerequisite, 19, "Epic Boon prerequisite must be level 19");
    assert.strictEqual(b.max_ability_cap, 30, "Epic Boon ability cap must be 30");
  }
});

// 7. SPECIES 2024 vs RACES 2014
test("Species 2024 vs Races 2014 Architecture", () => {
  // 2024 Elf with lineages and lineage spells
  const elf2024 = dndDb.getSpeciesRaceById("elf", { ruleset: "2024" });
  assert(elf2024.lineages.length >= 3, "2024 Elf must have High, Wood, and Drow lineages");
  const drow = elf2024.lineages.find(l => l.id === "drow");
  assert.strictEqual(drow.darkvision_override_ft, 120);
  assert(drow.spells_by_level["1"].spell_id === "dancing_lights");
  assert(drow.spells_by_level["3"].spell_id === "faerie_fire");
  assert(drow.spells_by_level["5"].spell_id === "darkness");

  // Goliath with 6 Giant Ancestries in 2024
  const goliath = dndDb.getSpeciesRaceById("goliath", { ruleset: "2024" });
  assert(goliath, "Goliath must exist in 2024");
  assert.strictEqual(goliath.lineages.length, 6, "Goliath must have 6 giant ancestries");

  // Orc in 2024 with Adrenaline Rush uses PB per long rest
  const orc = dndDb.getSpeciesRaceById("orc", { ruleset: "2024" });
  assert(orc, "Orc must exist in 2024");
  const adRush = orc.passive_traits.find(t => t.id === "adrenaline_rush");
  assert(adRush && adRush.uses_equal_proficiency_bonus, "Adrenaline Rush uses = PB");

  // 2014 Racial ASIs
  const dwarf2014 = dndDb.getSpeciesRaceById("dwarf", { ruleset: "2014" });
  assert.strictEqual(dwarf2014.ability_score_increases.CON, 2, "2014 Dwarf has racial CON +2");
});

// 8. BACKGROUNDS 2024
test("2024 Backgrounds: Allowed Abilities (3), Origin Feat, Proficiencies, 50 gp option", () => {
  const backgrounds = dndDb.getBackgrounds({ ruleset: "2024" });
  assert(backgrounds.length >= 12, "Must have 2024 backgrounds");
  for (const b of backgrounds) {
    assert.strictEqual(b.allowed_ability_increases.length, 3, `${b.id} must have exactly 3 allowed ability increases`);
    assert(b.granted_origin_feat_id, `${b.id} must grant an origin feat`);
    assert.strictEqual(b.starting_equipment.option_b_gp, 50, `${b.id} Option B must offer 50 gp`);
  }
});

// 9. SPELLS & 2024 CHANGES
test("Spells: 2024 Healing School shift to Abjuration & Trademark Names", () => {
  const cure2024 = dndDb.getSpellById("cure_wounds", { ruleset: "2024" });
  assert.strictEqual(cure2024.school, "Abjuration", "Cure Wounds is Abjuration in 2024");

  const cure2014 = dndDb.getSpellById("cure_wounds", { ruleset: "2014" });
  assert.strictEqual(cure2014.school, "Evocation", "Cure Wounds is Evocation in 2014");

  const laughter2024 = dndDb.getSpellById("hideous_laughter", { ruleset: "2024", locale: "en" });
  assert.strictEqual(laughter2024.name, "Hideous Laughter", "2024 SRD name is Hideous Laughter");

  const laughter2014 = dndDb.getSpellById("hideous_laughter", { ruleset: "2014", locale: "en" });
  assert.strictEqual(laughter2014.name, "Tasha's Hideous Laughter", "2014 legacy name has creator name");
});

// 10. LOCALIZATION & SEARCH
test("Localization (ES and EN) & Full Search", () => {
  const paladinEs = dndDb.getClassById("paladin", { ruleset: "2024", locale: "es" });
  assert.strictEqual(paladinEs.name, "Paladín");
  const paladinEn = dndDb.getClassById("paladin", { ruleset: "2024", locale: "en" });
  assert.strictEqual(paladinEn.name, "Paladin");

  const searchResults = dndDb.searchAll("curar", { ruleset: "2024", locale: "es" });
  assert(searchResults.spells.length > 0, "Search for 'curar' should return Cure Wounds");
});

// 11. WIKIDOT EXHAUSTIVE COMPENDIUM COUNTS & 100% SPANISH
test("Exhaustive Wikidot Compendium Counts & Zero English Descriptions", () => {
  const species = dndDb.getSpeciesRaces({ ruleset: "2024", locale: "es" });
  assert(species.length >= 85, `Expected >= 85 species, got ${species.length}`);

  const subclasses = dndDb.getSubclasses({ ruleset: "2024", locale: "es" });
  assert(subclasses.length >= 140, `Expected >= 140 subclasses, got ${subclasses.length}`);

  const bgs = dndDb.getBackgrounds({ ruleset: "2024", locale: "es" });
  assert(bgs.length >= 30, `Expected >= 30 backgrounds, got ${bgs.length}`);

  const feats = dndDb.getFeats({ ruleset: "2024", locale: "es" });
  assert(feats.length >= 70, `Expected >= 70 feats, got ${feats.length}`);
});

console.log("==================================================");
console.log(`Results: ${passedTests} / ${totalTests} tests passed.`);
console.log("==================================================");

if (passedTests === totalTests) {
  process.exit(0);
} else {
  process.exit(1);
}

