// build_classes_and_spells.js
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function save(relPath, data) {
  const fullPath = path.join(__dirname, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, JSON.stringify(data, null, 2), 'utf8');
  console.log(`Saved ${relPath} (${Array.isArray(data) ? data.length : Object.keys(data).length} entries)`);
}

function getProfBonus(lvl) {
  if (lvl <= 4) return 2;
  if (lvl <= 8) return 3;
  if (lvl <= 12) return 4;
  if (lvl <= 16) return 5;
  return 6;
}

const fullCasterSlots = [
  { "1": 2 },
  { "1": 3 },
  { "1": 4, "2": 2 },
  { "1": 4, "2": 3 },
  { "1": 4, "2": 3, "3": 2 },
  { "1": 4, "2": 3, "3": 3 },
  { "1": 4, "2": 3, "3": 3, "4": 1 },
  { "1": 4, "2": 3, "3": 3, "4": 2 },
  { "1": 4, "2": 3, "3": 3, "4": 3, "5": 1 },
  { "1": 4, "2": 3, "3": 3, "4": 3, "5": 2 },
  { "1": 4, "2": 3, "3": 3, "4": 3, "5": 2, "6": 1 },
  { "1": 4, "2": 3, "3": 3, "4": 3, "5": 2, "6": 1 },
  { "1": 4, "2": 3, "3": 3, "4": 3, "5": 2, "6": 1, "7": 1 },
  { "1": 4, "2": 3, "3": 3, "4": 3, "5": 2, "6": 1, "7": 1 },
  { "1": 4, "2": 3, "3": 3, "4": 3, "5": 2, "6": 1, "7": 1, "8": 1 },
  { "1": 4, "2": 3, "3": 3, "4": 3, "5": 2, "6": 1, "7": 1, "8": 1 },
  { "1": 4, "2": 3, "3": 3, "4": 3, "5": 2, "6": 1, "7": 1, "8": 1, "9": 1 },
  { "1": 4, "2": 3, "3": 3, "4": 3, "5": 3, "6": 1, "7": 1, "8": 1, "9": 1 },
  { "1": 4, "2": 3, "3": 3, "4": 3, "5": 3, "6": 2, "7": 1, "8": 1, "9": 1 },
  { "1": 4, "2": 3, "3": 3, "4": 3, "5": 3, "6": 2, "7": 2, "8": 1, "9": 1 }
];

const halfCasterSlots = [
  { "1": 2 }, // Paladin prepares from level 1 in 2024!
  { "1": 2 },
  { "1": 3 },
  { "1": 3 },
  { "1": 4, "2": 2 },
  { "1": 4, "2": 2 },
  { "1": 4, "2": 3 },
  { "1": 4, "2": 3 },
  { "1": 4, "2": 3, "3": 2 },
  { "1": 4, "2": 3, "3": 2 },
  { "1": 4, "2": 3, "3": 3 },
  { "1": 4, "2": 3, "3": 3 },
  { "1": 4, "2": 3, "3": 3, "4": 1 },
  { "1": 4, "2": 3, "3": 3, "4": 1 },
  { "1": 4, "2": 3, "3": 3, "4": 2 },
  { "1": 4, "2": 3, "3": 3, "4": 2 },
  { "1": 4, "2": 3, "3": 3, "4": 3, "5": 1 },
  { "1": 4, "2": 3, "3": 3, "4": 3, "5": 1 },
  { "1": 4, "2": 3, "3": 3, "4": 3, "5": 2 },
  { "1": 4, "2": 3, "3": 3, "4": 3, "5": 2 }
];

const warlockSlots = [
  { pact_slots: 1, slot_level: 1 },
  { pact_slots: 2, slot_level: 1 },
  { pact_slots: 2, slot_level: 2 },
  { pact_slots: 2, slot_level: 2 },
  { pact_slots: 2, slot_level: 3 },
  { pact_slots: 2, slot_level: 3 },
  { pact_slots: 2, slot_level: 4 },
  { pact_slots: 2, slot_level: 4 },
  { pact_slots: 2, slot_level: 5 },
  { pact_slots: 2, slot_level: 5 },
  { pact_slots: 3, slot_level: 5 },
  { pact_slots: 3, slot_level: 5 },
  { pact_slots: 3, slot_level: 5 },
  { pact_slots: 3, slot_level: 5 },
  { pact_slots: 3, slot_level: 5 },
  { pact_slots: 3, slot_level: 5 },
  { pact_slots: 4, slot_level: 5 },
  { pact_slots: 4, slot_level: 5 },
  { pact_slots: 4, slot_level: 5 },
  { pact_slots: 4, slot_level: 5 }
];

// -------------------------------------------------------------
// CLASSES 2024
// -------------------------------------------------------------
const classes2024 = [
  {
    id: "barbarian",
    ruleset: "2024",
    name: { es: "Bárbaro", en: "Barbarian" },
    hit_die: "1d12",
    primary_abilities: ["STR"],
    saving_throws: ["STR", "CON"],
    subclass_unlock_level: 3,
    weapon_mastery_count_lv1: 2,
    proficiencies: {
      armor: ["Light armor", "Medium armor", "Shields"],
      weapons: ["Simple weapons", "Martial weapons"],
      tools: [],
      skills: { choose: 2, from: ["Animal Handling", "Athletics", "Intimidation", "Nature", "Perception", "Survival"] }
    },
    class_choices: [
      {
        id: "brutal_strike",
        level: 9,
        name: { es: "Golpe Brutal (Opciones Nv. 9)", en: "Brutal Strike (Options Lv. 9)" },
        options: [
          {
            id: "forceful_blow",
            name: { es: "Golpe Contundente", en: "Forceful Blow" },
            desc: { es: "Empuja al objetivo hasta 15 pies y puedes moverte hasta la mitad de tu velocidad hacia él sin provocar ataques de oportunidad.", en: "Push target 15 ft and move up to half speed toward it without provoking opportunity attacks." }
          },
          {
            id: "hamstring_blow",
            name: { es: "Golpe a los Tendones", en: "Hamstring Blow" },
            desc: { es: "Reduce la velocidad del objetivo en 15 pies hasta el inicio de tu próximo turno.", en: "Reduce target speed by 15 ft until start of your next turn." }
          }
        ]
      }
    ],
    progression_table: Array.from({ length: 20 }, (_, idx) => {
      const lvl = idx + 1;
      const pb = getProfBonus(lvl);
      const rages = lvl >= 20 ? 999 : lvl >= 17 ? 6 : lvl >= 12 ? 5 : lvl >= 6 ? 4 : lvl >= 3 ? 3 : 2;
      const rage_dmg = lvl >= 16 ? 4 : lvl >= 9 ? 3 : 2;
      const features = [];
      if (lvl === 1) features.push("Rage", "Unarmored Defense", "Weapon Mastery");
      if (lvl === 2) features.push("Danger Sense", "Reckless Attack");
      if (lvl === 3) features.push("Primal Path (Subclass)", "Primal Knowledge");
      if (lvl === 4) features.push("Ability Score Improvement");
      if (lvl === 5) features.push("Extra Attack", "Fast Movement");
      if (lvl === 6) features.push("Subclass Feature");
      if (lvl === 7) features.push("Feral Instinct", "Instinctive Pounce");
      if (lvl === 8) features.push("Ability Score Improvement");
      if (lvl === 9) features.push("Brutal Strike (+1d10)");
      if (lvl === 10) features.push("Subclass Feature");
      if (lvl === 11) features.push("Relentless Rage");
      if (lvl === 12) features.push("Ability Score Improvement");
      if (lvl === 13) features.push("Brutal Strike Improvement");
      if (lvl === 14) features.push("Subclass Feature");
      if (lvl === 15) features.push("Persistent Rage");
      if (lvl === 16) features.push("Ability Score Improvement");
      if (lvl === 17) features.push("Brutal Strike (+2d10)");
      if (lvl === 18) features.push("Indomitable Might");
      if (lvl === 19) features.push("Epic Boon Feat");
      if (lvl === 20) features.push("Primal Champion (+4 STR, +4 CON)");
      return {
        level: lvl,
        proficiency_bonus: pb,
        features,
        resources: { rages_max: rages, rage_damage: rage_dmg }
      };
    })
  },
  {
    id: "bard",
    ruleset: "2024",
    name: { es: "Bardo", en: "Bard" },
    hit_die: "1d8",
    primary_abilities: ["CHA"],
    saving_throws: ["DEX", "CHA"],
    subclass_unlock_level: 3,
    spellcasting: {
      ability: "CHA",
      prepare_from_level: 1,
      ritual_casting: true
    },
    proficiencies: {
      armor: ["Light armor"],
      weapons: ["Simple weapons"],
      tools: ["Three musical instruments"],
      skills: { choose: 3, from: ["Any 3 skills"] }
    },
    progression_table: Array.from({ length: 20 }, (_, idx) => {
      const lvl = idx + 1;
      const pb = getProfBonus(lvl);
      const die = lvl >= 15 ? "1d12" : lvl >= 10 ? "1d10" : lvl >= 5 ? "1d8" : "1d6";
      const features = [];
      if (lvl === 1) features.push("Bardic Inspiration", "Spellcasting");
      if (lvl === 2) features.push("Expertise", "Jack of All Trades");
      if (lvl === 3) features.push("Bard College (Subclass)");
      if (lvl === 4) features.push("Ability Score Improvement");
      if (lvl === 5) features.push("Font of Inspiration");
      if (lvl === 6) features.push("Countercharm", "Subclass Feature");
      if (lvl === 7) features.push("Prepared Spells Increase");
      if (lvl === 8) features.push("Ability Score Improvement");
      if (lvl === 9) features.push("Prepared Spells Increase");
      if (lvl === 10) features.push("Magical Secrets", "Subclass Feature");
      if (lvl === 11) features.push("Prepared Spells Increase");
      if (lvl === 12) features.push("Ability Score Improvement");
      if (lvl === 13) features.push("Prepared Spells Increase");
      if (lvl === 14) features.push("Subclass Feature");
      if (lvl === 15) features.push("Prepared Spells Increase");
      if (lvl === 16) features.push("Ability Score Improvement");
      if (lvl === 17) features.push("Prepared Spells Increase");
      if (lvl === 18) features.push("Superior Inspiration");
      if (lvl === 19) features.push("Epic Boon Feat");
      if (lvl === 20) features.push("Words of Creation");
      return {
        level: lvl,
        proficiency_bonus: pb,
        features,
        resources: { bardic_inspiration_die: die },
        spell_slots: fullCasterSlots[idx]
      };
    })
  },
  {
    id: "cleric",
    ruleset: "2024",
    name: { es: "Clérigo", en: "Cleric" },
    hit_die: "1d8",
    primary_abilities: ["WIS"],
    saving_throws: ["WIS", "CHA"],
    subclass_unlock_level: 3,
    spellcasting: {
      ability: "WIS",
      prepare_from_level: 1,
      ritual_casting: true
    },
    class_choices: [
      {
        id: "divine_order",
        level: 1,
        name: { es: "Orden Divina (Nivel 1)", en: "Divine Order (Level 1)" },
        options: [
          {
            id: "protector",
            name: { es: "Protector", en: "Protector" },
            desc: { es: "Entrenado para la batalla: ganas competencia con Armas Marciales y Armaduras Pesadas.", en: "Trained for battle: gain proficiency with Martial weapons and Heavy armor." }
          },
          {
            id: "thaumaturge",
            name: { es: "Taumaturgo", en: "Thaumaturge" },
            desc: { es: "Profundo vínculo místico: aprendes un truco adicional de Clérigo y sumas tu modificador de Sabiduría a pruebas de Inteligencia (Arcanos o Religión).", en: "Gain an extra Cleric cantrip and add WIS modifier to INT (Arcana or Religion) checks." }
          }
        ]
      },
      {
        id: "blessed_strikes",
        level: 7,
        name: { es: "Golpes Benditos (Nivel 7)", en: "Blessed Strikes (Level 7)" },
        options: [
          {
            id: "divine_strike",
            name: { es: "Golpe Divino", en: "Divine Strike" },
            desc: { es: "Una vez por turno al impactar un ataque con arma, infliges 1d8 de daño radiante o necrótico adicional (sube a 2d8 a nv 14).", en: "Extra 1d8 radiant/necrotic damage on weapon hit once per turn." }
          },
          {
            id: "potent_spellcasting",
            name: { es: "Lanzamiento de Conjuros Potente", en: "Potent Spellcasting" },
            desc: { es: "Suma tu modificador de Sabiduría al daño que infliges con cualquier truco de Clérigo.", en: "Add WIS mod to damage dealt with any Cleric cantrip." }
          }
        ]
      }
    ],
    progression_table: Array.from({ length: 20 }, (_, idx) => {
      const lvl = idx + 1;
      const pb = getProfBonus(lvl);
      const chDiv = lvl >= 18 ? 4 : lvl >= 11 ? 3 : lvl >= 6 ? 3 : lvl >= 2 ? 2 : 0;
      const features = [];
      if (lvl === 1) features.push("Spellcasting", "Divine Order");
      if (lvl === 2) features.push("Channel Divinity (Turn Undead, Divine Spark)");
      if (lvl === 3) features.push("Cleric Subclass");
      if (lvl === 4) features.push("Ability Score Improvement");
      if (lvl === 5) features.push("Smite Undead");
      if (lvl === 6) features.push("Subclass Feature");
      if (lvl === 7) features.push("Blessed Strikes");
      if (lvl === 8) features.push("Ability Score Improvement");
      if (lvl === 9) features.push("Prepared Spells Increase");
      if (lvl === 10) features.push("Divine Intervention");
      if (lvl === 11) features.push("Prepared Spells Increase");
      if (lvl === 12) features.push("Ability Score Improvement");
      if (lvl === 13) features.push("Prepared Spells Increase");
      if (lvl === 14) features.push("Improved Blessed Strikes");
      if (lvl === 15) features.push("Prepared Spells Increase");
      if (lvl === 16) features.push("Ability Score Improvement");
      if (lvl === 17) features.push("Subclass Feature");
      if (lvl === 18) features.push("Channel Divinity (4/rest)");
      if (lvl === 19) features.push("Epic Boon Feat");
      if (lvl === 20) features.push("Greater Divine Intervention (Auto-cast Wish)");
      return {
        level: lvl,
        proficiency_bonus: pb,
        features,
        resources: { channel_divinity_max: chDiv },
        spell_slots: fullCasterSlots[idx]
      };
    })
  },
  {
    id: "druid",
    ruleset: "2024",
    name: { es: "Druida", en: "Druid" },
    hit_die: "1d8",
    primary_abilities: ["WIS"],
    saving_throws: ["INT", "WIS"],
    subclass_unlock_level: 3,
    spellcasting: {
      ability: "WIS",
      prepare_from_level: 1,
      ritual_casting: true
    },
    class_choices: [
      {
        id: "primal_order",
        level: 1,
        name: { es: "Orden Primigenia (Nivel 1)", en: "Primal Order (Level 1)" },
        options: [
          {
            id: "magician",
            name: { es: "Mago de la Naturaleza (Magician)", en: "Magician" },
            desc: { es: "Conoces un truco adicional de Druida y sumas tu modificador de Sabiduría a pruebas de Inteligencia (Naturaleza o Manejo de Animales).", en: "Extra cantrip and add WIS to Nature or Animal Handling checks." }
          },
          {
            id: "warden",
            name: { es: "Guardián (Warden)", en: "Warden" },
            desc: { es: "Entrenado para salvaguardar la naturaleza con armas marciales y armaduras intermedias.", en: "Gain proficiency with Martial weapons and Medium armor." }
          }
        ]
      },
      {
        id: "elemental_fury",
        level: 7,
        name: { es: "Furia Elemental (Nivel 7)", en: "Elemental Fury (Level 7)" },
        options: [
          {
            id: "primal_strike",
            name: { es: "Golpe Primigenio", en: "Primal Strike" },
            desc: { es: "Una vez por turno al impactar con arma o forma salvaje, infliges 1d8 de daño de frío, fuego, rayo o trueno adicional.", en: "Extra 1d8 cold/fire/lightning/thunder damage on weapon/beast attack." }
          },
          {
            id: "potent_spellcasting",
            name: { es: "Lanzamiento Potente", en: "Potent Spellcasting" },
            desc: { es: "Suma tu modificador de Sabiduría al daño de trucos de Druida.", en: "Add WIS mod to damage dealt by Druid cantrips." }
          }
        ]
      }
    ],
    progression_table: Array.from({ length: 20 }, (_, idx) => {
      const lvl = idx + 1;
      const pb = getProfBonus(lvl);
      const ws = lvl >= 20 ? 999 : lvl >= 17 ? 4 : lvl >= 6 ? 3 : lvl >= 2 ? 2 : 0;
      const features = [];
      if (lvl === 1) features.push("Druidic", "Spellcasting", "Primal Order");
      if (lvl === 2) features.push("Wild Shape", "Wild Companion");
      if (lvl === 3) features.push("Druid Subclass");
      if (lvl === 4) features.push("Ability Score Improvement");
      if (lvl === 5) features.push("Wild Resurgence");
      if (lvl === 6) features.push("Subclass Feature");
      if (lvl === 7) features.push("Elemental Fury");
      if (lvl === 8) features.push("Ability Score Improvement");
      if (lvl === 9) features.push("Prepared Spells Increase");
      if (lvl === 10) features.push("Subclass Feature");
      if (lvl === 11) features.push("Prepared Spells Increase");
      if (lvl === 12) features.push("Ability Score Improvement");
      if (lvl === 13) features.push("Prepared Spells Increase");
      if (lvl === 14) features.push("Subclass Feature");
      if (lvl === 15) features.push("Prepared Spells Increase");
      if (lvl === 16) features.push("Ability Score Improvement");
      if (lvl === 17) features.push("Prepared Spells Increase");
      if (lvl === 18) features.push("Beast Spells");
      if (lvl === 19) features.push("Epic Boon Feat");
      if (lvl === 20) features.push("Archdruid (Unlimited Wild Shape)");
      return {
        level: lvl,
        proficiency_bonus: pb,
        features,
        resources: { wild_shape_max: ws },
        spell_slots: fullCasterSlots[idx]
      };
    })
  },
  {
    id: "fighter",
    ruleset: "2024",
    name: { es: "Guerrero", en: "Fighter" },
    hit_die: "1d10",
    primary_abilities: ["STR", "DEX"],
    saving_throws: ["STR", "CON"],
    subclass_unlock_level: 3,
    weapon_mastery_count_lv1: 3,
    proficiencies: {
      armor: ["All armor", "Shields"],
      weapons: ["Simple weapons", "Martial weapons"],
      tools: [],
      skills: { choose: 2, from: ["Acrobatics", "Animal Handling", "Athletics", "History", "Insight", "Intimidation", "Perception", "Survival"] }
    },
    progression_table: Array.from({ length: 20 }, (_, idx) => {
      const lvl = idx + 1;
      const pb = getProfBonus(lvl);
      const secWind = lvl >= 10 ? 4 : lvl >= 4 ? 3 : 2;
      const wmCount = lvl >= 16 ? 6 : lvl >= 10 ? 5 : lvl >= 4 ? 4 : 3;
      const features = [];
      if (lvl === 1) features.push("Fighting Style", "Second Wind", "Weapon Mastery (3)");
      if (lvl === 2) features.push("Action Surge (1 use)", "Tactical Mind");
      if (lvl === 3) features.push("Fighter Subclass");
      if (lvl === 4) features.push("Ability Score Improvement");
      if (lvl === 5) features.push("Extra Attack (1)", "Tactical Shift");
      if (lvl === 6) features.push("Ability Score Improvement");
      if (lvl === 7) features.push("Subclass Feature");
      if (lvl === 8) features.push("Ability Score Improvement");
      if (lvl === 9) features.push("Indomitable (1 use)", "Tactical Master");
      if (lvl === 10) features.push("Subclass Feature");
      if (lvl === 11) features.push("Extra Attack (2 - Three attacks total)");
      if (lvl === 12) features.push("Ability Score Improvement");
      if (lvl === 13) features.push("Indomitable (2 uses)", "Studied Attacks");
      if (lvl === 14) features.push("Ability Score Improvement");
      if (lvl === 15) features.push("Subclass Feature");
      if (lvl === 16) features.push("Ability Score Improvement");
      if (lvl === 17) features.push("Action Surge (2 uses)", "Indomitable (3 uses)");
      if (lvl === 18) features.push("Subclass Feature");
      if (lvl === 19) features.push("Epic Boon Feat");
      if (lvl === 20) features.push("Extra Attack (3 - Four attacks total)");
      return {
        level: lvl,
        proficiency_bonus: pb,
        features,
        resources: { second_wind_max: secWind, weapon_mastery_count: wmCount }
      };
    })
  },
  {
    id: "monk",
    ruleset: "2024",
    name: { es: "Monje", en: "Monk" },
    hit_die: "1d8",
    primary_abilities: ["DEX", "WIS"],
    saving_throws: ["STR", "DEX"],
    subclass_unlock_level: 3,
    proficiencies: {
      armor: [],
      weapons: ["Simple weapons", "Martial weapons with Light property"],
      tools: ["One artisan's tool or musical instrument"],
      skills: { choose: 2, from: ["Acrobatics", "Athletics", "History", "Insight", "Religion", "Stealth"] }
    },
    progression_table: Array.from({ length: 20 }, (_, idx) => {
      const lvl = idx + 1;
      const pb = getProfBonus(lvl);
      const die = lvl >= 17 ? "1d12" : lvl >= 11 ? "1d10" : lvl >= 5 ? "1d8" : "1d6";
      const unarmoredSpeed = lvl >= 18 ? 30 : lvl >= 14 ? 25 : lvl >= 10 ? 20 : lvl >= 6 ? 15 : lvl >= 2 ? 10 : 0;
      const features = [];
      if (lvl === 1) features.push("Martial Arts", "Unarmored Defense");
      if (lvl === 2) features.push("Monk's Focus (Flurry of Blows, Patient Defense, Step of the Wind)", "Unarmored Movement (+10 ft)");
      if (lvl === 3) features.push("Monk Subclass", "Deflect Attacks");
      if (lvl === 4) features.push("Ability Score Improvement", "Slow Fall");
      if (lvl === 5) features.push("Extra Attack", "Stunning Strike");
      if (lvl === 6) features.push("Empowered Strikes", "Subclass Feature");
      if (lvl === 7) features.push("Evasion");
      if (lvl === 8) features.push("Ability Score Improvement");
      if (lvl === 9) features.push("Acrobatic Movement");
      if (lvl === 10) features.push("Heightened Focus", "Self-Restoration");
      if (lvl === 11) features.push("Subclass Feature");
      if (lvl === 12) features.push("Ability Score Improvement");
      if (lvl === 13) features.push("Deflect Energy");
      if (lvl === 14) features.push("Disciplined Survivor (Proficiency in all saves)");
      if (lvl === 15) features.push("Perfect Focus");
      if (lvl === 16) features.push("Ability Score Improvement");
      if (lvl === 17) features.push("Subclass Feature");
      if (lvl === 18) features.push("Superior Defense");
      if (lvl === 19) features.push("Epic Boon Feat");
      if (lvl === 20) features.push("Body and Mind (+4 DEX, +4 WIS)");
      return {
        level: lvl,
        proficiency_bonus: pb,
        features,
        resources: { focus_points_max: lvl, martial_arts_die: die, unarmored_movement_ft: unarmoredSpeed }
      };
    })
  },
  {
    id: "paladin",
    ruleset: "2024",
    name: { es: "Paladín", en: "Paladin" },
    hit_die: "1d10",
    primary_abilities: ["STR", "CHA"],
    saving_throws: ["WIS", "CHA"],
    subclass_unlock_level: 3,
    weapon_mastery_count_lv1: 2,
    spellcasting: {
      ability: "CHA",
      prepare_from_level: 1,
      always_prepared_features: [
        { level: 2, spell_id: "divine_smite", free_casts_long_rest: 1 },
        { level: 5, spell_id: "find_steed", free_casts_long_rest: 1 }
      ]
    },
    progression_table: Array.from({ length: 20 }, (_, idx) => {
      const lvl = idx + 1;
      const pb = getProfBonus(lvl);
      const loh = lvl * 5;
      const features = [];
      if (lvl === 1) features.push("Lay on Hands", "Spellcasting", "Weapon Mastery (2)");
      if (lvl === 2) features.push("Fighting Style", "Paladin's Smite (Divine Smite free cast)");
      if (lvl === 3) features.push("Paladin Subclass", "Channel Divinity");
      if (lvl === 4) features.push("Ability Score Improvement");
      if (lvl === 5) features.push("Extra Attack", "Faithful Steed (Find Steed free cast)");
      if (lvl === 6) features.push("Aura of Protection");
      if (lvl === 7) features.push("Subclass Feature");
      if (lvl === 8) features.push("Ability Score Improvement");
      if (lvl === 9) features.push("Abjure Foes");
      if (lvl === 10) features.push("Aura of Courage");
      if (lvl === 11) features.push("Radiant Strikes (+1d8 radiant on weapon hits)");
      if (lvl === 12) features.push("Ability Score Improvement");
      if (lvl === 13) features.push("Prepared Spells Increase");
      if (lvl === 14) features.push("Restoring Touch");
      if (lvl === 15) features.push("Subclass Feature");
      if (lvl === 16) features.push("Ability Score Improvement");
      if (lvl === 17) features.push("Prepared Spells Increase");
      if (lvl === 18) features.push("Aura Expansion (30 ft)");
      if (lvl === 19) features.push("Epic Boon Feat");
      if (lvl === 20) features.push("Subclass Capstone");
      return {
        level: lvl,
        proficiency_bonus: pb,
        features,
        resources: { lay_on_hands_pool: loh },
        spell_slots: halfCasterSlots[idx]
      };
    })
  },
  {
    id: "ranger",
    ruleset: "2024",
    name: { es: "Explorador", en: "Ranger" },
    hit_die: "1d10",
    primary_abilities: ["DEX", "WIS"],
    saving_throws: ["STR", "DEX"],
    subclass_unlock_level: 3,
    weapon_mastery_count_lv1: 2,
    spellcasting: {
      ability: "WIS",
      prepare_from_level: 1,
      always_prepared_features: [
        { level: 1, spell_id: "hunters_mark", free_casts_long_rest: 2 }
      ]
    },
    progression_table: Array.from({ length: 20 }, (_, idx) => {
      const lvl = idx + 1;
      const pb = getProfBonus(lvl);
      const features = [];
      if (lvl === 1) features.push("Spellcasting", "Favored Enemy (Hunter's Mark)", "Weapon Mastery (2)");
      if (lvl === 2) features.push("Deft Explorer", "Fighting Style");
      if (lvl === 3) features.push("Ranger Subclass");
      if (lvl === 4) features.push("Ability Score Improvement");
      if (lvl === 5) features.push("Extra Attack");
      if (lvl === 6) features.push("Roving (+10 ft speed, climb/swim speeds)");
      if (lvl === 7) features.push("Subclass Feature");
      if (lvl === 8) features.push("Ability Score Improvement");
      if (lvl === 9) features.push("Prepared Spells Increase");
      if (lvl === 10) features.push("Tireless (Temp HP, reduce exhaustion)");
      if (lvl === 11) features.push("Subclass Feature");
      if (lvl === 12) features.push("Ability Score Improvement");
      if (lvl === 13) features.push("Relentless Hunter");
      if (lvl === 14) features.push("Nature's Veil (Bonus action Invisibility)");
      if (lvl === 15) features.push("Subclass Feature");
      if (lvl === 16) features.push("Ability Score Improvement");
      if (lvl === 17) features.push("Prepared Spells Increase", "Precise Hunter");
      if (lvl === 18) features.push("Feral Senses");
      if (lvl === 19) features.push("Epic Boon Feat");
      if (lvl === 20) features.push("Foe Slayer");
      return {
        level: lvl,
        proficiency_bonus: pb,
        features,
        resources: { hunters_mark_free_casts: pb },
        spell_slots: halfCasterSlots[idx]
      };
    })
  },
  {
    id: "rogue",
    ruleset: "2024",
    name: { es: "Pícaro", en: "Rogue" },
    hit_die: "1d8",
    primary_abilities: ["DEX"],
    saving_throws: ["DEX", "INT"],
    subclass_unlock_level: 3,
    weapon_mastery_count_lv1: 2,
    class_choices: [
      {
        id: "cunning_strike",
        level: 5,
        name: { es: "Ataque Astuto (Nivel 5)", en: "Cunning Strike (Level 5)" },
        options: [
          {
            id: "poison",
            name: { es: "Envenenar (Coste 1d6)", en: "Poison (Cost 1d6)" },
            desc: { es: "Gasta 1d6 de daño de Ataque Furtivo: el objetivo debe superar salvación CON o queda Envenenado durante 1 minuto.", en: "Forfeit 1d6 Sneak Attack: target must save CON or be Poisoned for 1 min." }
          },
          {
            id: "trip",
            name: { es: "Derribar (Coste 1d6)", en: "Trip (Cost 1d6)" },
            desc: { es: "Gasta 1d6 de daño: objetivo Grande o menor debe superar salvación DES o cae Derribado (Prone).", en: "Forfeit 1d6: target must save DEX or fall Prone." }
          },
          {
            id: "withdraw",
            name: { es: "Retirada (Coste 1d6)", en: "Withdraw (Cost 1d6)" },
            desc: { es: "Gasta 1d6 de daño: muévete hasta la mitad de tu velocidad inmediatamente tras el ataque sin provocar ataques de oportunidad.", en: "Forfeit 1d6: move up to half speed immediately without provoking opportunity attacks." }
          }
        ]
      }
    ],
    progression_table: Array.from({ length: 20 }, (_, idx) => {
      const lvl = idx + 1;
      const pb = getProfBonus(lvl);
      const saDice = Math.ceil(lvl / 2);
      const features = [];
      if (lvl === 1) features.push("Expertise", "Sneak Attack (1d6)", "Thieves' Cant", "Weapon Mastery (2)");
      if (lvl === 2) features.push("Cunning Action");
      if (lvl === 3) features.push("Rogue Subclass", "Steady Aim");
      if (lvl === 4) features.push("Ability Score Improvement");
      if (lvl === 5) features.push("Cunning Strike", "Uncanny Dodge");
      if (lvl === 6) features.push("Expertise");
      if (lvl === 7) features.push("Evasion", "Reliable Talent");
      if (lvl === 8) features.push("Ability Score Improvement");
      if (lvl === 9) features.push("Subclass Feature");
      if (lvl === 10) features.push("Ability Score Improvement");
      if (lvl === 11) features.push("Improved Cunning Strike");
      if (lvl === 12) features.push("Ability Score Improvement");
      if (lvl === 13) features.push("Subclass Feature");
      if (lvl === 14) features.push("Devious Strikes (Daze, Knock Out, Obscure)");
      if (lvl === 15) features.push("Slippery Mind (Proficiency in WIS & CHA saves)");
      if (lvl === 16) features.push("Ability Score Improvement");
      if (lvl === 17) features.push("Subclass Feature");
      if (lvl === 18) features.push("Elusive");
      if (lvl === 19) features.push("Epic Boon Feat");
      if (lvl === 20) features.push("Stroke of Luck");
      return {
        level: lvl,
        proficiency_bonus: pb,
        features,
        resources: { sneak_attack_dice: `${saDice}d6` }
      };
    })
  },
  {
    id: "sorcerer",
    ruleset: "2024",
    name: { es: "Hechicero", en: "Sorcerer" },
    hit_die: "1d6",
    primary_abilities: ["CHA"],
    saving_throws: ["CON", "CHA"],
    subclass_unlock_level: 3,
    spellcasting: {
      ability: "CHA",
      prepare_from_level: 1,
      ritual_casting: false
    },
    progression_table: Array.from({ length: 20 }, (_, idx) => {
      const lvl = idx + 1;
      const pb = getProfBonus(lvl);
      const features = [];
      if (lvl === 1) features.push("Innate Sorcery (Advantage & DC boost)", "Spellcasting");
      if (lvl === 2) features.push("Font of Magic (Sorcery Points)", "Metamagic");
      if (lvl === 3) features.push("Sorcerer Subclass");
      if (lvl === 4) features.push("Ability Score Improvement");
      if (lvl === 5) features.push("Sorcerous Restoration");
      if (lvl === 6) features.push("Subclass Feature");
      if (lvl === 7) features.push("Prepared Spells Increase", "Sorcery Incarnate");
      if (lvl === 8) features.push("Ability Score Improvement");
      if (lvl === 9) features.push("Prepared Spells Increase");
      if (lvl === 10) features.push("Metamagic Option");
      if (lvl === 11) features.push("Prepared Spells Increase");
      if (lvl === 12) features.push("Ability Score Improvement");
      if (lvl === 13) features.push("Prepared Spells Increase");
      if (lvl === 14) features.push("Subclass Feature");
      if (lvl === 15) features.push("Prepared Spells Increase");
      if (lvl === 16) features.push("Ability Score Improvement");
      if (lvl === 17) features.push("Metamagic Option");
      if (lvl === 18) features.push("Subclass Feature");
      if (lvl === 19) features.push("Epic Boon Feat");
      if (lvl === 20) features.push("Arcane Apotheosis (Free Metamagic in Innate Sorcery)");
      return {
        level: lvl,
        proficiency_bonus: pb,
        features,
        resources: { sorcery_points_max: lvl },
        spell_slots: fullCasterSlots[idx]
      };
    })
  },
  {
    id: "warlock",
    ruleset: "2024",
    name: { es: "Brujo", en: "Warlock" },
    hit_die: "1d8",
    primary_abilities: ["CHA"],
    saving_throws: ["WIS", "CHA"],
    subclass_unlock_level: 3,
    spellcasting: {
      ability: "CHA",
      prepare_from_level: 1,
      ritual_casting: true
    },
    class_choices: [
      {
        id: "eldritch_invocations",
        level: 1,
        name: { es: "Invocaciones Sobrenaturales (Nivel 1+)", en: "Eldritch Invocations (Level 1+)" },
        options: [
          { id: "pact_of_the_blade", name: { es: "Pacto del Filo", en: "Pact of the Blade" }, desc: { es: "Conjura un arma mágica y ataca usando tu Carisma.", en: "Summon a pact weapon using Charisma for attacks." } },
          { id: "pact_of_the_tome", name: { es: "Pacto del Tomo", en: "Pact of the Tome" }, desc: { es: "Ganas un grimorio con 3 trucos y 2 rituales de nivel 1 de cualquier clase.", en: "Grimoire with 3 cantrips and 2 1st-level rituals from any class." } },
          { id: "pact_of_the_chain", name: { es: "Pacto de la Cadena", en: "Pact of the Chain" }, desc: { es: "Conjura un familiar especial (Quasit, Imp, Sprite, Pseudodragon, etc.).", en: "Summon an enhanced familiar." } },
          { id: "agonizing_blast", name: { es: "Descarga Agónica", en: "Agonizing Blast" }, desc: { es: "Suma tu modificador de Carisma al daño de la Descarga Sobrenatural u otro truco.", en: "Add CHA mod to Eldritch Blast damage." } }
        ]
      }
    ],
    progression_table: Array.from({ length: 20 }, (_, idx) => {
      const lvl = idx + 1;
      const pb = getProfBonus(lvl);
      const pSlots = warlockSlots[idx];
      const invocations = lvl >= 18 ? 10 : lvl >= 15 ? 9 : lvl >= 12 ? 8 : lvl >= 9 ? 7 : lvl >= 7 ? 6 : lvl >= 5 ? 5 : lvl >= 2 ? lvl : 1;
      const features = [];
      if (lvl === 1) features.push("Eldritch Invocations (1)", "Pact Magic");
      if (lvl === 2) features.push("Magical Cunning (Short rest slot recovery)");
      if (lvl === 3) features.push("Warlock Subclass");
      if (lvl === 4) features.push("Ability Score Improvement");
      if (lvl === 5) features.push("Invocations Increase");
      if (lvl === 6) features.push("Subclass Feature");
      if (lvl === 7) features.push("Invocations Increase");
      if (lvl === 8) features.push("Ability Score Improvement");
      if (lvl === 9) features.push("Contact Patron");
      if (lvl === 10) features.push("Subclass Feature");
      if (lvl === 11) features.push("Mystic Arcanum (Level 6 Spell)");
      if (lvl === 12) features.push("Ability Score Improvement");
      if (lvl === 13) features.push("Mystic Arcanum (Level 7 Spell)");
      if (lvl === 14) features.push("Subclass Feature");
      if (lvl === 15) features.push("Mystic Arcanum (Level 8 Spell)");
      if (lvl === 16) features.push("Ability Score Improvement");
      if (lvl === 17) features.push("Mystic Arcanum (Level 9 Spell)");
      if (lvl === 18) features.push("Invocations Increase");
      if (lvl === 19) features.push("Epic Boon Feat");
      if (lvl === 20) features.push("Eldritch Master (Regain all pact slots in 1 minute)");
      return {
        level: lvl,
        proficiency_bonus: pb,
        features,
        resources: { pact_slots_max: pSlots.pact_slots, pact_slot_level: pSlots.slot_level, invocations_known: invocations }
      };
    })
  },
  {
    id: "wizard",
    ruleset: "2024",
    name: { es: "Mago", en: "Wizard" },
    hit_die: "1d6",
    primary_abilities: ["INT"],
    saving_throws: ["INT", "WIS"],
    subclass_unlock_level: 3,
    spellcasting: {
      ability: "INT",
      prepare_from_level: 1,
      ritual_casting: true
    },
    progression_table: Array.from({ length: 20 }, (_, idx) => {
      const lvl = idx + 1;
      const pb = getProfBonus(lvl);
      const features = [];
      if (lvl === 1) features.push("Arcane Recovery", "Spellcasting", "Ritual Adept");
      if (lvl === 2) features.push("Scholar (Expertise in Arcana, History, Nature, Religion or Medicine)");
      if (lvl === 3) features.push("Wizard Subclass");
      if (lvl === 4) features.push("Ability Score Improvement");
      if (lvl === 5) features.push("Memorize Spell");
      if (lvl === 6) features.push("Subclass Feature");
      if (lvl === 7) features.push("Prepared Spells Increase");
      if (lvl === 8) features.push("Ability Score Improvement");
      if (lvl === 9) features.push("Prepared Spells Increase");
      if (lvl === 10) features.push("Subclass Feature");
      if (lvl === 11) features.push("Prepared Spells Increase");
      if (lvl === 12) features.push("Ability Score Improvement");
      if (lvl === 13) features.push("Prepared Spells Increase");
      if (lvl === 14) features.push("Subclass Feature");
      if (lvl === 15) features.push("Spell Mastery (Choose 1st & 2nd level spells at-will)");
      if (lvl === 16) features.push("Ability Score Improvement");
      if (lvl === 17) features.push("Prepared Spells Increase");
      if (lvl === 18) features.push("Signature Spells (Two 3rd-level spells always prepared + free cast)");
      if (lvl === 19) features.push("Epic Boon Feat");
      if (lvl === 20) features.push("Signature Spells Improvement");
      return {
        level: lvl,
        proficiency_bonus: pb,
        features,
        spell_slots: fullCasterSlots[idx]
      };
    })
  }
];

save('data/2024/classes.json', classes2024);

// -------------------------------------------------------------
// CLASSES 2014 (Legacy ruleset: Cleric/Sorcerer/Warlock at lv 1, Druid/Wizard at lv 2, others lv 3)
// -------------------------------------------------------------
const classes2014 = classes2024.map(c => {
  let unlock = 3;
  if (["cleric", "sorcerer", "warlock"].includes(c.id)) unlock = 1;
  else if (["druid", "wizard"].includes(c.id)) unlock = 2;
  
  const prog2014 = c.progression_table.map(row => {
    const featCopy = [...row.features].filter(f => !f.includes("Epic Boon") && !f.includes("Weapon Mastery") && !f.includes("Brutal Strike") && !f.includes("Cunning Strike"));
    if (row.level === 19) {
      featCopy.push("Ability Score Improvement");
    }
    return {
      ...row,
      features: featCopy
    };
  });

  return {
    ...c,
    ruleset: "2014",
    subclass_unlock_level: unlock,
    weapon_mastery_count_lv1: 0,
    class_choices: [],
    progression_table: prog2014
  };
});

save('data/2014/classes.json', classes2014);

// -------------------------------------------------------------
// RACES 2014 (Legacy races with ASIs tied to race/subrace)
// -------------------------------------------------------------
const races2014 = [
  {
    id: "human",
    ruleset: "2014",
    name: { es: "Humano", en: "Human" },
    speed_ft: 30,
    ability_score_increases: { STR: 1, DEX: 1, CON: 1, INT: 1, WIS: 1, CHA: 1 },
    languages: ["Common", "Choice of one extra"],
    passive_traits: [
      { id: "extra_language", name: { es: "Idioma Adicional", en: "Extra Language" }, desc: { es: "Hablas, lees y escribes Común y un idioma adicional a tu elección.", en: "Speak, read, and write Common and one extra." } }
    ]
  },
  {
    id: "elf",
    ruleset: "2014",
    name: { es: "Elfo", en: "Elf" },
    speed_ft: 30,
    darkvision_ft: 60,
    ability_score_increases: { DEX: 2 },
    languages: ["Common", "Elvish"],
    passive_traits: [
      { id: "keen_senses", name: { es: "Sentidos Agudos", en: "Keen Senses" }, desc: { es: "Competencia en Percepción.", en: "Proficiency in Perception." } },
      { id: "fey_ancestry", name: { es: "Linaje Feérico", en: "Fey Ancestry" }, desc: { es: "Ventaja en salvaciones contra hechizado y la magia no te puede dormir.", en: "Advantage against charm and sleep immunity." } },
      { id: "trance", name: { es: "Trance", en: "Trance" }, desc: { es: "Meditas durante 4 horas en lugar de dormir.", en: "Meditate 4 hours instead of sleep." } }
    ],
    lineages: [
      { id: "high_elf", name: { es: "Alto Elfo", en: "High Elf" }, ability_score_increases: { INT: 1 } },
      { id: "wood_elf", name: { es: "Elfo de los Bosques", en: "Wood Elf" }, ability_score_increases: { WIS: 1 } },
      { id: "drow", name: { es: "Drow", en: "Drow" }, ability_score_increases: { CHA: 1 } }
    ]
  },
  {
    id: "dwarf",
    ruleset: "2014",
    name: { es: "Enano", en: "Dwarf" },
    speed_ft: 25,
    darkvision_ft: 60,
    ability_score_increases: { CON: 2 },
    languages: ["Common", "Dwarvish"],
    passive_traits: [
      { id: "dwarven_resilience", name: { es: "Resistencia Enana", en: "Dwarven Resilience" }, desc: { es: "Ventaja contra veneno y resistencia al daño por veneno.", en: "Advantage against poison and poison resistance." } }
    ],
    lineages: [
      { id: "hill_dwarf", name: { es: "Enano de las Colinas", en: "Hill Dwarf" }, ability_score_increases: { WIS: 1 } },
      { id: "mountain_dwarf", name: { es: "Enano de las Montañas", en: "Mountain Dwarf" }, ability_score_increases: { STR: 2 } }
    ]
  },
  {
    id: "half_elf",
    ruleset: "2014",
    name: { es: "Semielfo", en: "Half-Elf" },
    speed_ft: 30,
    darkvision_ft: 60,
    ability_score_increases: { CHA: 2, choice_of_two_different: 1 },
    languages: ["Common", "Elvish", "Choice of one extra"],
    passive_traits: [
      { id: "fey_ancestry", name: { es: "Linaje Feérico", en: "Fey Ancestry" }, desc: { es: "Ventaja contra encantamiento y no duermes por magia.", en: "Advantage against charm and immune to magical sleep." } },
      { id: "skill_versatility", name: { es: "Versatilidad en Habilidades", en: "Skill Versatility" }, desc: { es: "Competencia en dos habilidades a tu elección.", en: "Proficiency in two skills of your choice." } }
    ]
  },
  {
    id: "half_orc",
    ruleset: "2014",
    name: { es: "Semiorco", en: "Half-Orc" },
    speed_ft: 30,
    darkvision_ft: 60,
    ability_score_increases: { STR: 2, CON: 1 },
    languages: ["Common", "Orc"],
    passive_traits: [
      { id: "relentless_endurance", name: { es: "Aguante Implacable", en: "Relentless Endurance" }, desc: { es: "Al caer a 0 PG te quedas a 1 PG una vez por descanso largo.", en: "Drop to 1 HP instead of 0 once per Long Rest." } },
      { id: "savage_attacks", name: { es: "Ataques Salvajes", en: "Savage Attacks" }, desc: { es: "Al asestar un crítico cuerpo a cuerpo, tira un dado adicional de daño del arma.", en: "Extra weapon damage die on melee critical hit." } }
    ]
  },
  {
    id: "tiefling",
    ruleset: "2014",
    name: { es: "Tiflin", en: "Tiefling" },
    speed_ft: 30,
    darkvision_ft: 60,
    ability_score_increases: { INT: 1, CHA: 2 },
    languages: ["Common", "Infernal"],
    passive_traits: [
      { id: "hellish_resistance", name: { es: "Resistencia Infernal", en: "Hellish Resistance" }, desc: { es: "Resistencia al daño de fuego.", en: "Resistance to fire damage." } },
      { id: "infernal_legacy", name: { es: "Legado Infernal", en: "Infernal Legacy" }, desc: { es: "Taumaturgia a nivel 1, Reprensión Infernal a nivel 3, Oscuridad a nivel 5.", en: "Thaumaturgy at lv 1, Hellish Rebuke at lv 3, Darkness at lv 5." } }
    ]
  }
];

save('data/2014/races.json', races2014);

// -------------------------------------------------------------
// BACKGROUNDS 2014 (Legacy)
// -------------------------------------------------------------
const backgrounds2014 = [
  {
    id: "acolyte",
    ruleset: "2014",
    name: { es: "Acólito", en: "Acolyte" },
    skill_proficiencies: ["insight", "religion"],
    languages: ["Two of your choice"],
    feature_2014: {
      name: { es: "Refugio del Creyente", en: "Shelter of the Faithful" },
      desc: { es: "Tú y tus compañeros podéis recibir curación y cuidado gratuito en templos de tu fe.", en: "Free healing and care at temples of your faith." }
    }
  },
  {
    id: "criminal",
    ruleset: "2014",
    name: { es: "Criminal", en: "Criminal" },
    skill_proficiencies: ["deception", "stealth"],
    tool_proficiencies: ["thieves_tools", "one gaming set"],
    feature_2014: {
      name: { es: "Contacto Criminal", en: "Criminal Contact" },
      desc: { es: "Tienes un contacto de confianza que actúa como tu enlace con una red criminal.", en: "Reliable contact linking you to criminal underworld." }
    }
  },
  {
    id: "soldier",
    ruleset: "2014",
    name: { es: "Soldado", en: "Soldier" },
    skill_proficiencies: ["athletics", "intimidation"],
    tool_proficiencies: ["vehicles_land", "one gaming set"],
    feature_2014: {
      name: { es: "Rango Militar", en: "Military Rank" },
      desc: { es: "Los soldados reconocen tu autoridad e influencia.", en: "Soldiers recognize your authority and rank." }
    }
  }
];

save('data/2014/backgrounds.json', backgrounds2014);

// -------------------------------------------------------------
// 4. SPELLS 2024 & 2014
// -------------------------------------------------------------
const spellsCore = [
  {
    id: "cure_wounds",
    name: { es: "Curar Heridas", en: "Cure Wounds" },
    level: 1,
    school_2014: "Evocation",
    school_2024: "Abjuration", // Updated in 2024!
    casting_time: { es: "1 Acción", en: "1 Action" },
    range: { es: "Toque", en: "Touch" },
    components: { verbal: true, somatic: true },
    duration: { es: "Instantáneo", en: "Instantaneous" },
    concentration: false,
    ritual: false,
    description_2024: {
      es: "Una criatura que toques recupera una cantidad de Puntos de Golpe igual a 2d8 + tu modificador de característica para el lanzamiento de conjuros.",
      en: "A creature you touch regains Hit Points equal to 2d8 + your spellcasting ability modifier."
    },
    description_2014: {
      es: "Una criatura que toques recupera una cantidad de Puntos de Golpe igual a 1d8 + tu modificador de característica.",
      en: "A creature you touch regains 1d8 + spellcasting ability modifier HP."
    },
    higher_levels: {
      es: "Al lanzarlo usando un espacio de nivel 2 o superior, la curación aumenta en 2d8 (en 2024) / 1d8 (en 2014) por cada nivel superior.",
      en: "Healing increases per slot level above 1st."
    },
    classes: ["bard", "cleric", "druid", "paladin", "ranger"]
  },
  {
    id: "healing_word",
    name: { es: "Palabra de Curación", en: "Healing Word" },
    level: 1,
    school_2014: "Evocation",
    school_2024: "Abjuration", // Updated in 2024!
    casting_time: { es: "1 Acción Adicional", en: "1 Bonus Action" },
    range: { es: "60 pies", en: "60 feet" },
    components: { verbal: true },
    duration: { es: "Instantáneo", en: "Instantaneous" },
    concentration: false,
    ritual: false,
    description_2024: {
      es: "Una criatura visible a tu alcance recupera 2d4 + tu modificador de característica para el lanzamiento de conjuros.",
      en: "A creature you can see regains 2d4 + spellcasting ability modifier HP."
    },
    description_2014: {
      es: "Una criatura visible a tu alcance recupera 1d4 + tu modificador de característica.",
      en: "A creature you can see regains 1d4 + spellcasting ability modifier HP."
    },
    higher_levels: {
      es: "Aumenta en 2d4 (en 2024) / 1d4 (en 2014) por nivel de espacio superior.",
      en: "Healing increases per slot level above 1st."
    },
    classes: ["bard", "cleric", "druid"]
  },
  {
    id: "divine_smite",
    name: { es: "Castigo Divino", en: "Divine Smite" },
    level: 1,
    school_2014: "Evocation",
    school_2024: "Evocation",
    casting_time: { es: "1 Acción Adicional", en: "1 Bonus Action" },
    range: { es: "Personal", en: "Self" },
    components: { verbal: true },
    duration: { es: "Instantáneo", en: "Instantaneous" },
    concentration: false,
    ritual: false,
    description_2024: {
      es: "Inmediatamente después de impactar a un objetivo con un ataque de arma cuerpo a cuerpo o ataque desarmado, infliges 2d8 de daño radiante adicional al objetivo (3d8 si es muerto viviente o infernal).",
      en: "Immediately after hitting with a weapon/unarmed strike, deal 2d8 extra radiant damage (3d8 vs fiend/undead)."
    },
    description_2014: {
      es: "Rasgo clásico de paladín al impactar un ataque cuerpo a cuerpo.",
      en: "Classic paladin feature triggering on melee attack hit."
    },
    higher_levels: {
      es: "+1d8 de daño radiante por nivel de espacio por encima de 1º.",
      en: "+1d8 radiant damage per slot level above 1st."
    },
    classes: ["paladin"]
  },
  {
    id: "hunters_mark",
    name: { es: "Marca del Cazador", en: "Hunter's Mark" },
    level: 1,
    school_2014: "Divination",
    school_2024: "Divination",
    casting_time: { es: "1 Acción Adicional", en: "1 Bonus Action" },
    range: { es: "90 pies", en: "90 feet" },
    components: { verbal: true },
    duration: { es: "Concentración, hasta 1 hora", en: "Concentration, up to 1 hour" },
    concentration: true,
    ritual: false,
    description_2024: {
      es: "Eliges una criatura visible dentro del alcance para marcarla místicamente. Hasta que termine el conjuro, infliges 1d6 de daño de fuerza adicional cada vez que impactas a la criatura con una tirada de ataque.",
      en: "Mystically mark a creature. Deal extra 1d6 force damage whenever you hit it with an attack roll."
    },
    description_2014: {
      es: "Eliges una criatura e infliges 1d6 de daño adicional con ataques de arma.",
      en: "Mark creature, deal 1d6 weapon damage on hits."
    },
    higher_levels: {
      es: "La duración se amplía a 8 horas (nivel 3-4) o 24 horas (nivel 5+).",
      en: "Duration increases to 8 hours or 24 hours."
    },
    classes: ["ranger"]
  },
  {
    id: "hideous_laughter",
    name: { es: "Risa Horrible (Hideous Laughter)", en: "Hideous Laughter" },
    level: 1,
    school_2014: "Enchantment",
    school_2024: "Enchantment",
    legacy_name_2014: "Tasha's Hideous Laughter", // Renamed in SRD 5.2.1
    casting_time: { es: "1 Acción", en: "1 Action" },
    range: { es: "30 pies", en: "30 feet" },
    components: { verbal: true, somatic: true, material: true },
    duration: { es: "Concentración, hasta 1 minuto", en: "Concentration, up to 1 minute" },
    concentration: true,
    ritual: false,
    description_2024: {
      es: "Una criatura percibe todo como hilarantemente cómico. Falla salvación de SAB: cae Derribada e Incapacitada de la risa.",
      en: "Target perceives everything as hilarious. Fails WIS save: falls Prone and Incapacitated with laughter."
    },
    description_2014: {
      es: "Risa incontenible de Tasha: objetivo cae al suelo riendo incontrolablemente.",
      en: "Target falls prone laughing."
    },
    classes: ["bard", "wizard", "warlock"]
  },
  {
    id: "arcane_hand",
    name: { es: "Mano Arcana (Arcane Hand)", en: "Arcane Hand" },
    level: 5,
    school_2014: "Evocation",
    school_2024: "Evocation",
    legacy_name_2014: "Bigby's Hand", // Renamed in SRD 5.2.1
    casting_time: { es: "1 Acción", en: "1 Action" },
    range: { es: "120 pies", en: "120 feet" },
    components: { verbal: true, somatic: true, material: true },
    duration: { es: "Concentración, hasta 1 minuto", en: "Concentration, up to 1 minute" },
    concentration: true,
    ritual: false,
    description_2024: {
      es: "Creas una mano resplandeciente Grande que puede golpear (Clenched Fist), empujar (Forceful Hand), agarrar (Grasping Hand) o interponerse (Interposing Hand).",
      en: "Creates a Large shimmering hand executing Clenched Fist, Forceful Hand, Grasping Hand, or Interposing Hand."
    },
    description_2014: {
      es: "Mano de Bigby con cuatro funciones de combate.",
      en: "Bigby's Hand with four tactical functions."
    },
    classes: ["wizard", "sorcerer", "artificer"]
  },
  {
    id: "fireball",
    name: { es: "Bola de Fuego", en: "Fireball" },
    level: 3,
    school_2014: "Evocation",
    school_2024: "Evocation",
    casting_time: { es: "1 Acción", en: "1 Action" },
    range: { es: "150 pies", en: "150 feet" },
    components: { verbal: true, somatic: true, material: true },
    duration: { es: "Instantáneo", en: "Instantaneous" },
    concentration: false,
    ritual: false,
    description_2024: {
      es: "Una esfera brillante explota en un radio de 20 pies infligiendo 8d6 de daño de fuego (salvación de DES mitad).",
      en: "Bright streak flashes and blossoms into a 20-foot radius sphere of flame dealing 8d6 fire damage (DEX save half)."
    },
    description_2014: {
      es: "Explosión ígnea de radio 20 pies infligiendo 8d6 de daño por fuego.",
      en: "20-foot radius fiery explosion dealing 8d6 fire damage."
    },
    higher_levels: {
      es: "+1d6 por nivel de espacio superior.",
      en: "+1d6 per slot level above 3rd."
    },
    classes: ["sorcerer", "wizard"]
  },
  {
    id: "find_steed",
    name: { es: "Encontrar Corcel", en: "Find Steed" },
    level: 2,
    school_2014: "Conjuration",
    school_2024: "Conjuration",
    casting_time: { es: "1 Acción", en: "1 Action" },
    range: { es: "30 pies", en: "30 feet" },
    components: { verbal: true, somatic: true },
    duration: { es: "Instantáneo", en: "Instantaneous" },
    concentration: false,
    ritual: false,
    description_2024: {
      es: "Conjuras un espíritu de otro mundo en forma de montura celestial, feérica o infernal.",
      en: "Summon an otherworldly spirit serving as a loyal celestial, fey, or fiendish mount."
    },
    description_2014: {
      es: "Conjuras una montura leal vinculada espiritualmente a ti.",
      en: "Summon a loyal steed."
    },
    classes: ["paladin"]
  },
  {
    id: "eldritch_blast",
    name: { es: "Descarga Sobrenatural", en: "Eldritch Blast" },
    level: 0,
    school_2014: "Evocation",
    school_2024: "Evocation",
    casting_time: { es: "1 Acción", en: "1 Action" },
    range: { es: "120 pies", en: "120 feet" },
    components: { verbal: true, somatic: true },
    duration: { es: "Instantáneo", en: "Instantaneous" },
    concentration: false,
    ritual: false,
    description_2024: {
      es: "Un rayo de energía crepitante hacia una criatura a tu alcance infligiendo 1d10 de daño de fuerza. Rayos adicionales a niveles 5, 11 y 17.",
      en: "A beam of crackling energy dealing 1d10 force damage. Additional beams at levels 5, 11, and 17."
    },
    description_2014: {
      es: "Rayo de energía que inflige 1d10 de daño de fuerza.",
      en: "Beam of energy dealing 1d10 force damage."
    },
    classes: ["warlock"]
  }
];

const spells2024 = spellsCore.map(s => ({
  id: s.id,
  ruleset: "2024",
  name: s.name,
  level: s.level,
  school: s.school_2024,
  casting_time: s.casting_time,
  range: s.range,
  components: s.components,
  duration: s.duration,
  concentration: s.concentration,
  ritual: s.ritual,
  description: s.description_2024,
  higher_levels: s.higher_levels,
  classes: s.classes
}));

const spells2014 = spellsCore.map(s => ({
  id: s.id,
  ruleset: "2014",
  name: s.legacy_name_2014 ? { es: s.name.es, en: s.legacy_name_2014 } : s.name,
  level: s.level,
  school: s.school_2014,
  casting_time: s.casting_time,
  range: s.range,
  components: s.components,
  duration: s.duration,
  concentration: s.concentration,
  ritual: s.ritual,
  description: s.description_2014,
  higher_levels: s.higher_levels,
  classes: s.classes
}));

save('data/2024/spells.json', spells2024);
save('data/2014/spells.json', spells2014);

console.log("All classes, races, backgrounds, and spells built!");

