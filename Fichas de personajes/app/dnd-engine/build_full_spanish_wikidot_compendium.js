// build_full_spanish_wikidot_compendium.js
// Master compiler generating the complete 100% Spanish D&D 5e (2014) + 5.5e (2024) + dnd5e.wikidot.com Compendium

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { compileAllSpanishClasses } from './compilers/spanish_classes.js';
import { SUBCLASSES_PART_1 } from './compilers/spanish_subclasses_part1.js';
import { SUBCLASSES_PART_2 } from './compilers/spanish_subclasses_part2.js';
import { compileAllSpanishRaces } from './compilers/spanish_races_wikidot.js';
import { compileAllSpanishBackgroundsAndFeats } from './compilers/spanish_backgrounds_and_feats.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir2024 = path.join(__dirname, 'data/2024');
const dataDir2014 = path.join(__dirname, 'data/2014');

const MASTERY_DESC_ES = {
  cleave: 'Hender (Segundo ataque contra enemigo adyacente a 5 pies sin sumar mod. al daño)',
  graze: 'Rozar (Al fallar, inflige daño igual al modificador de característica usado)',
  nick: 'Mellar (El ataque extra con arma ligera se hace dentro de la acción de Atacar)',
  push: 'Empujar (Empuja al objetivo Grande o menor hasta 10 pies al impactar)',
  sap: 'Agotar (El objetivo sufre desventaja en su próximo ataque antes de tu siguiente turno)',
  slow: 'Ralentizar (Reduce la velocidad del objetivo en 10 pies hasta el inicio de tu siguiente turno)',
  topple: 'Derribar (Objetivo debe superar salvación CON o quedar Derribado)',
  vex: 'Hostigar (Obtienes Ventaja en tu próximo ataque contra ese objetivo antes del fin de tu siguiente turno)'
};

function compileAllSpanishSubclasses() {
  const allSubs = [...SUBCLASSES_PART_1, ...SUBCLASSES_PART_2];
  const subs2024 = allSubs.map(sc => ({
    ...sc,
    ruleset: '2024',
    subclass_unlock_level: 3
  }));

  const subs2014 = allSubs.map(sc => {
    const cid = sc.class_id;
    const unlockLvl = ['cleric', 'sorcerer', 'warlock', 'mystic'].includes(cid)
      ? 1
      : (['druid', 'wizard'].includes(cid) ? 2 : 3);
    return {
      ...sc,
      ruleset: '2014',
      subclass_unlock_level: unlockLvl
    };
  });

  const sortFn = (a, b) => (a.name.es || '').localeCompare(b.name.es || '', 'es');
  subs2024.sort(sortFn);
  subs2014.sort(sortFn);

  fs.writeFileSync(path.join(dataDir2024, 'subclasses.json'), JSON.stringify(subs2024, null, 2), 'utf8');
  fs.writeFileSync(path.join(dataDir2014, 'subclasses.json'), JSON.stringify(subs2014, null, 2), 'utf8');
  console.log(`[Subclasses] Compiled ${subs2024.length} subclasses (2024) & ${subs2014.length} subclasses (2014) 100% in Spanish.`);
}

function fixWeaponMasteryDescriptions() {
  const weaponsPath = path.join(dataDir2024, 'weapons.json');
  if (!fs.existsSync(weaponsPath)) return;
  const weapons = JSON.parse(fs.readFileSync(weaponsPath, 'utf8'));
  const updated = weapons.map(w => {
    const mKey = (w.weapon_mastery || '').toLowerCase();
    const masteryEs = MASTERY_DESC_ES[mKey] || '';
    const wName = w.name?.es || w.name || '';
    const descEs = masteryEs
      ? `${wName}: Arma ${(w.category || 'Marcial').toLowerCase()} (${w.damage || ''}). Maestría: ${masteryEs}.`
      : `${wName}: Arma ${(w.category || 'Marcial').toLowerCase()} (${w.damage || ''}).`;
    return {
      ...w,
      description: {
        es: descEs,
        en: w.description?.en || `${w.name?.en || w.id} weapon.`
      }
    };
  });
  fs.writeFileSync(weaponsPath, JSON.stringify(updated, null, 2), 'utf8');
  console.log(`[Weapons] Localized mastery descriptions for ${updated.length} weapons 100% in Spanish.`);
}

const ARTIFICER_SPELL_IDS = new Set([
  'cure_wounds', 'fire_bolt', 'mending', 'guidance', 'light', 'prestidigitation',
  'detect_magic', 'identify', 'faerie_fire', 'grease', 'sanctuary', 'heat_metal',
  'invisibility', 'levitate', 'magic_weapon', 'web', 'aid', 'lesser_restoration',
  'dispel_magic', 'fly', 'haste', 'revivify', 'protection_from_energy',
  'freedom_of_movement', 'greater_invisibility', 'stoneskin', 'fabricate',
  'animate_objects', 'creation', 'greater_restoration', 'wall_of_stone',
  'acid_splash', 'ray_of_frost', 'shocking_grasp', 'alarm', 'feather_fall',
  'jump', 'longstrider', 'purify_food_and_drink', 'blur', 'darkvision',
  'enlarge_reduce', 'spider_climb', 'blink', 'gaseous_form', 'glyph_of_warding',
  'protection_from_poison', 'rope_trick', 'see_invisibility', 'water_breathing',
  'water_walk', 'arcane_eye', 'faithful_hound', 'resilient_sphere',
  'secret_chest', 'arcane_hand'
]);

function tagArtificerSpells() {
  for (const dir of [dataDir2024, dataDir2014]) {
    const spellsPath = path.join(dir, 'spells.json');
    if (!fs.existsSync(spellsPath)) continue;
    const spells = JSON.parse(fs.readFileSync(spellsPath, 'utf8'));
    let count = 0;
    const updated = spells.map(s => {
      if (ARTIFICER_SPELL_IDS.has(s.id)) {
        const classes = Array.isArray(s.classes) ? [...s.classes] : [];
        if (!classes.includes('artificer')) {
          classes.push('artificer');
          count++;
        }
        return { ...s, classes };
      }
      return s;
    });
    fs.writeFileSync(spellsPath, JSON.stringify(updated, null, 2), 'utf8');
    console.log(`[Spells] Tagged ${count} Artificer spells in ${path.basename(dir)}/spells.json.`);
  }
}

function auditZeroEnglishLeakage() {
  const dirs = [
    ['2024', dataDir2024],
    ['2014', dataDir2014]
  ];
  let totalHits = 0;

  for (const [label, dir] of dirs) {
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'));
    for (const file of files) {
      const data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
      const checkNode = (node, p) => {
        if (!node) return;
        if (typeof node === 'object' && ('es' in node)) {
          const s = String(node.es || '');
          // Ignore known loanwords like Fighting Style / Weapon / Drow / Crit / Shadar-Kai / Bugbear / Wizard etc if standalone nouns, detect English sentences:
          if (/\b(you can|your attack|when you|creature takes|saving throw|hit points|once per turn|instead of|until the start|bonus action)\b/i.test(s)) {
            console.warn(`[ENGLISH LEAKAGE] ${label}/${file} @ ${p}: "${s.slice(0, 90)}"`);
            totalHits++;
          }
          return;
        }
        if (Array.isArray(node)) {
          node.forEach((v, i) => checkNode(v, `${p}[${i}]`));
        } else if (typeof node === 'object') {
          Object.entries(node).forEach(([k, v]) => {
            if (k !== 'en' && k !== 'en2024' && k !== 'en2014') {
              checkNode(v, `${p}.${k}`);
            }
          });
        }
      };
      checkNode(data, file);
    }
  }

  console.log(`\n[Audit] English sentence leakage count across all 2024 + 2014 Spanish fields: ${totalHits}`);
  if (totalHits > 0) {
    throw new Error(`Found ${totalHits} untranslated English sentences in Spanish fields!`);
  }
}

console.log('==============================================================');
console.log('Building Full 100% Spanish D&D + Wikidot Master Compendium...');
console.log('==============================================================');

compileAllSpanishClasses();
compileAllSpanishSubclasses();
compileAllSpanishRaces();
compileAllSpanishBackgroundsAndFeats();
fixWeaponMasteryDescriptions();
tagArtificerSpells();
auditZeroEnglishLeakage();

console.log('\nCOMPENDIUM BUILD & SPANISH AUDIT COMPLETE!');

