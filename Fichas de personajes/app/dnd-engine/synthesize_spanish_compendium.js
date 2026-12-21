// synthesize_spanish_compendium.js
// Synthesize downloaded Spanish SRD 5.2.1 and compendiums into normalized JSON database
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const compendioDir = path.join(__dirname, 'sources/compendio-srd/datos');
const dataDir2024 = path.join(__dirname, 'data/2024');
const dataDir2014 = path.join(__dirname, 'data/2014');

console.log("Synthesizing full Spanish compendium...");

// 1. WEAPON MASTERY MAPPINGS (2024 Rules)
const WEAPON_MASTERIES_MAP = {
  // Simple Melee
  "club": "slow",
  "garrote": "slow",
  "dagger": "nick",
  "daga": "nick",
  "greatclub": "push",
  "gran garrote": "push",
  "handaxe": "vex",
  "hacha de mano": "vex",
  "javelin": "slow",
  "jabalina": "slow",
  "light hammer": "nick",
  "martillo ligero": "nick",
  "mace": "sap",
  "maza": "sap",
  "quarterstaff": "topple",
  "baston": "topple",
  "bastón": "topple",
  "sickle": "nick",
  "hoz": "nick",
  "spear": "sap",
  "lanza": "sap",

  // Simple Ranged
  "light crossbow": "slow",
  "ballesta ligera": "slow",
  "dart": "vex",
  "dardo": "vex",
  "shortbow": "vex",
  "arco corto": "vex",
  "sling": "slow",
  "honda": "slow",

  // Martial Melee
  "battleaxe": "topple",
  "hacha de batalla": "topple",
  "flail": "sap",
  "mangual": "sap",
  "glaive": "graze",
  "guja": "graze",
  "greataxe": "cleave",
  "gran hacha": "cleave",
  "greatsword": "graze",
  "espadon": "graze",
  "espadón": "graze",
  "halberd": "cleave",
  "alabarda": "cleave",
  "lance": "topple",
  "lanza de caballeria": "topple",
  "lanza de caballería": "topple",
  "longsword": "sap",
  "espada larga": "sap",
  "maul": "topple",
  "gran martillo": "topple",
  "morningstar": "sap",
  "lucero del alba": "sap",
  "pike": "push",
  "pica": "push",
  "rapier": "vex",
  "estoque": "vex",
  "scimitar": "nick",
  "cimitirra": "nick",
  "cimitarra": "nick",
  "shortsword": "vex",
  "espada corta": "vex",
  "trident": "topple",
  "tridente": "topple",
  "war pick": "sap",
  "pico de guerra": "sap",
  "warhammer": "push",
  "martillo de guerra": "push",
  "whip": "slow",
  "latigo": "slow",
  "látigo": "slow",

  // Martial Ranged
  "blowgun": "vex",
  "cerbatana": "vex",
  "hand crossbow": "vex",
  "ballesta de mano": "vex",
  "heavy crossbow": "push",
  "ballesta pesada": "push",
  "longbow": "slow",
  "arco largo": "slow",
  "musket": "slow",
  "mosquete": "slow",
  "pistol": "vex",
  "pistola": "vex"
};

// 2. SYNTHESIZE SPELLS (339+ from compendio-srd)
function processSpells() {
  const conjurosPath = path.join(compendioDir, 'conjuros.json');
  if (!fs.existsSync(conjurosPath)) return;
  const rawConjuros = JSON.parse(fs.readFileSync(conjurosPath, 'utf8'));

  const HEALING_SPELL_IDS = [
    'cure-wounds', 'healing-word', 'mass-cure-wounds', 'mass-healing-word',
    'heal', 'mass-heal', 'prayer-of-healing', 'power-word-heal'
  ];

  const TRADEMARK_RENAMES = {
    "hideous_laughter": { en2024: "Hideous Laughter", en2014: "Tasha's Hideous Laughter" },
    "arcane_hand": { en2024: "Arcane Hand", en2014: "Bigby's Hand" },
    "faithful_hound": { en2024: "Faithful Hound", en2014: "Mordenkainen's Faithful Hound" },
    "resilient_sphere": { en2024: "Resilient Sphere", en2014: "Otiluke's Resilient Sphere" }
  };

  const spells2024List = [];
  const spells2014List = [];

  for (const item of rawConjuros) {
    const id = item.id.replace(/-/g, '_');
    const esData = item.es || {};
    const comun = item.comun || {};

    let desc = '';
    let higherLevels = '';
    if (Array.isArray(esData.bloques)) {
      for (const b of esData.bloques) {
        const text = b.txt || '';
        const lead = b.lead ? `${b.lead} ` : '';
        const fullText = (lead + text).trim();
        if (b.lead && /niveles superiores|espacio de conjuro/i.test(b.lead)) {
          higherLevels += (higherLevels ? '\n\n' : '') + fullText;
        } else if (fullText) {
          desc += (desc ? '\n\n' : '') + fullText;
        }
      }
    }

    const baseSchool = comun.escuela || 'Evocation';
    const isHealing = HEALING_SPELL_IDS.includes(item.id);
    const school2024 = isHealing ? 'Abjuration' : baseSchool;
    const school2014 = isHealing ? 'Evocation' : baseSchool;

    const classesList = (comun.clases || []).map(c => c.toLowerCase());
    const englishNameBase = id.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    const enName2024 = TRADEMARK_RENAMES[id]?.en2024 || comun.nombre_en || englishNameBase;
    const enName2014 = TRADEMARK_RENAMES[id]?.en2014 || comun.nombre_en || englishNameBase;

    const spellObj2024 = {
      id,
      ruleset: "2024",
      name: { es: esData.nombre || englishNameBase, en: enName2024 },
      level: comun.nivel !== undefined ? comun.nivel : 1,
      school: school2024,
      casting_time: { es: esData.tiempo || '1 Acción', en: comun.tiempo_en || '1 Action' },
      range: { es: esData.alcance || 'Toque', en: comun.alcance_en || 'Touch' },
      components: {
        verbal: (comun.componentes || []).includes('V'),
        somatic: (comun.componentes || []).includes('S'),
        material: (comun.componentes || []).includes('M'),
        material_description: { es: esData.comp || '', en: '' }
      },
      duration: { es: esData.dur || 'Instantáneo', en: comun.dur_en || 'Instantaneous' },
      concentration: Boolean(comun.concentracion),
      ritual: Boolean(comun.ritual),
      description: { es: desc, en: desc },
      higher_levels: { es: higherLevels, en: higherLevels },
      classes: classesList
    };

    const spellObj2014 = {
      ...spellObj2024,
      ruleset: "2014",
      name: { es: esData.nombre || englishNameBase, en: enName2014 },
      school: school2014
    };

    spells2024List.push(spellObj2024);
    spells2014List.push(spellObj2014);
  }

  fs.writeFileSync(path.join(dataDir2024, 'spells.json'), JSON.stringify(spells2024List, null, 2), 'utf8');
  fs.writeFileSync(path.join(dataDir2014, 'spells.json'), JSON.stringify(spells2014List, null, 2), 'utf8');
  console.log(`Synthesized ${spells2024List.length} Spanish spells for 2024 and 2014.`);
}

// 3. SYNTHESIZE WEAPONS (with Weapon Masteries)
function processWeapons() {
  const equipoPath = path.join(compendioDir, 'equipo.json');
  if (!fs.existsSync(equipoPath)) return;
  const rawEquipo = JSON.parse(fs.readFileSync(equipoPath, 'utf8'));

  const weaponsList = [];

  for (const item of rawEquipo) {
    if (item.tipo !== 'arma') continue;
    const es = item.es || {};
    const nombre = es.nombre ? es.nombre.split('(')[0].trim() : item.id;
    const normName = nombre.toLowerCase();

    // Determine mastery
    let mastery = null;
    for (const [wName, mast] of Object.entries(WEAPON_MASTERIES_MAP)) {
      if (normName.includes(wName) || item.id.includes(wName)) {
        mastery = mast;
        break;
      }
    }

    // Extract damage and properties from bloques
    let damage = '';
    let properties = [];
    let weight = '';
    let category = 'Marcial';

    if (Array.isArray(es.bloques)) {
      for (const b of es.bloques) {
        if (b.t === 'campos' && Array.isArray(b.filas)) {
          for (const fila of b.filas) {
            const key = (fila[0] || '').toLowerCase();
            const val = fila[1] || '';
            if (key.includes('daño')) damage = val;
            if (key.includes('propiedades')) properties = val.split(',').map(s => s.trim());
            if (key.includes('peso')) weight = val;
            if (key.includes('categoría') || key.includes('tipo')) category = val;
          }
        }
      }
    }

    weaponsList.push({
      id: item.id.replace(/-/g, '_'),
      name: { es: nombre, en: item.id.replace(/-/g, ' ') },
      damage: damage || '1d6',
      category,
      properties,
      weight,
      weapon_mastery: mastery,
      description: {
        es: es.bloques?.[0]?.v || `${nombre}: Arma ${category.toLowerCase()}${mastery ? `. Maestría: ${mastery.toUpperCase()}` : ''}.`,
        en: `${nombre} weapon.`
      }
    });
  }

  fs.writeFileSync(path.join(dataDir2024, 'weapons.json'), JSON.stringify(weaponsList, null, 2), 'utf8');
  console.log(`Synthesized ${weaponsList.length} Spanish weapons with 2024 Weapon Masteries.`);
}

// 4. SYNTHESIZE CONDITIONS (from compendio-srd)
function processConditions() {
  const estadosPath = path.join(compendioDir, 'estados.json');
  if (!fs.existsSync(estadosPath)) return;
  const rawEstados = JSON.parse(fs.readFileSync(estadosPath, 'utf8'));

  const conditionsList = rawEstados.map(e => ({
    id: e.id.replace(/-/g, '_'),
    name: { es: e.es?.nombre || e.id, en: e.id.replace(/-/g, ' ') },
    description: {
      es: e.es?.bloques?.map(b => b.v || (b.items ? b.items.join(' ') : '')).join('\n\n') || '',
      en: ''
    }
  }));

  fs.writeFileSync(path.join(dataDir2024, 'conditions.json'), JSON.stringify(conditionsList, null, 2), 'utf8');
  console.log(`Synthesized ${conditionsList.length} Spanish conditions.`);
}

processSpells();
processWeapons();
processConditions();
console.log("Spanish compendium synthesis completed successfully!");
