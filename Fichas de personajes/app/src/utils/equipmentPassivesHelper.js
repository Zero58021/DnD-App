// equipmentPassivesHelper.js
// Deterministic, idempotent ledger-based engine that sums mechanical passive bonuses
// from equipped items (player.equipamiento_slots) onto a D&D character sheet and cleanly
// reverts them when unequipped.

import { EQUIPMENT_SLOT_KEYS, ATTRIBUTE_KEYS, SKILL_KEYS } from './characterSchema.js';
import { stripAccents, parseAutoVariantsFromItem } from './shopVariantsHelper.js';

const PASIVAS_BLOCK_START = '[Pasivas de Equipo Puesto]:';
const COMP_BLOCK_START = '[Equipo Puesto]:';

const SKILL_ES_LABELS = {
  acrobacias: 'Acrobacias',
  atletismo: 'Atletismo',
  arcano: 'C. Arcano',
  engano: 'Engaño',
  historia: 'Historia',
  interpretacion: 'Interpretación',
  intimidacion: 'Intimidación',
  investigacion: 'Investigación',
  juego_manos: 'Juego de Manos',
  medicina: 'Medicina',
  naturaleza: 'Naturaleza',
  percepcion: 'Percepción',
  perspicacia: 'Perspicacia',
  persuasion: 'Persuasión',
  religion: 'Religión',
  sigilo: 'Sigilo',
  supervivencia: 'Supervivencia',
  trato_animales: 'T. con Animales'
};

const ATTR_ES_LABELS = {
  fuerza: 'FUE',
  destreza: 'DES',
  constitucion: 'CON',
  inteligencia: 'INT',
  sabiduria: 'SAB',
  carisma: 'CAR',
  belleza: 'BEL'
};

const SKILL_NAME_TO_KEY = {
  acrobacias: 'acrobacias',
  atletismo: 'atletismo',
  nadar: 'atletismo',
  arcano: 'arcano',
  arcanos: 'arcano',
  'conocimiento arcano': 'arcano',
  'c. arcano': 'arcano',
  engano: 'engano',
  historia: 'historia',
  interpretacion: 'interpretacion',
  intimidacion: 'intimidacion',
  intimidar: 'intimidacion',
  investigacion: 'investigacion',
  'juego de manos': 'juego_manos',
  medicina: 'medicina',
  naturaleza: 'naturaleza',
  percepcion: 'percepcion',
  perspicacia: 'perspicacia',
  persuasion: 'persuasion',
  religion: 'religion',
  sigilo: 'sigilo',
  supervivencia: 'supervivencia',
  'trato con animales': 'trato_animales',
  't. con animales': 'trato_animales'
};

const ATTR_NAME_TO_KEY = {
  fuerza: 'fuerza',
  fue: 'fuerza',
  str: 'fuerza',
  destreza: 'destreza',
  des: 'destreza',
  dex: 'destreza',
  constitucion: 'constitucion',
  con: 'constitucion',
  inteligencia: 'inteligencia',
  int: 'inteligencia',
  sabiduria: 'sabiduria',
  sab: 'sabiduria',
  wis: 'sabiduria',
  carisma: 'carisma',
  car: 'carisma',
  cha: 'carisma',
  belleza: 'belleza',
  bel: 'belleza'
};

const WEAPON_CATEGORY_DEFAULTS = {
  espada: { damage: '1d8 cortante', ranged: false, finesse: false },
  hacha: { damage: '1d8 cortante', ranged: false, finesse: false },
  maza: { damage: '1d6 contundente', ranged: false, finesse: false },
  lanza: { damage: '1d6 perforante', ranged: false, finesse: false },
  daga: { damage: '1d4 perforante', ranged: false, finesse: true },
  baston: { damage: '1d6 contundente', ranged: false, finesse: false },
  arco: { damage: '1d8 perforante', ranged: true, finesse: false },
  martillo: { damage: '1d8 contundente', ranged: false, finesse: false },
  mayal: { damage: '1d8 contundente', ranged: false, finesse: false },
  guadana: { damage: '1d10 necrotico', ranged: false, finesse: false }
};

function calcAttrMod(attrKey, scoreVal) {
  if (attrKey === 'belleza') {
    const parsed = parseInt(scoreVal, 10);
    const num = Number.isFinite(parsed) ? parsed : 50;
    return Math.floor((num - 50) / 10);
  }
  const parsed = parseInt(scoreVal, 10);
  const num = Number.isFinite(parsed) ? parsed : 10;
  return Math.floor((num - 10) / 2);
}

function formatSigned(n) {
  const num = Number(n) || 0;
  return num >= 0 ? `+${num}` : String(num);
}

function parseSignedInt(val, fallback = 0) {
  if (typeof val === 'number' && Number.isFinite(val)) return Math.round(val);
  const m = String(val ?? '').match(/[+-]?\d+/);
  return m ? parseInt(m[0], 10) : fallback;
}

function extractTrailingBonus(name) {
  const m = String(name || '').match(/(?:\(\s*\+(\d+)\s*\)|\+\s*(\d+)\s*$)/);
  if (!m) return null;
  return parseInt(m[1] || m[2], 10);
}

function normalizeItemLookupKey(name) {
  return stripAccents(name)
    .replace(/\s+/g, ' ')
    .replace(/["""'']/g, '"')
    .trim();
}

/**
 * Splits a slot textarea string into clean equipped item entries.
 * Strips bullets (•, -, *) and parses optional quantities (x2, 2x).
 * Enforces max 5 rings in 'anillos'.
 */
export function parseEquippedSlots(equipamientoSlots = {}) {
  const result = {};
  for (const slotId of EQUIPMENT_SLOT_KEYS) {
    const raw = String(equipamientoSlots?.[slotId] || '').trim();
    if (!raw) {
      result[slotId] = [];
      continue;
    }
    const entries = [];
    const lines = raw.split(/[\r\n;]+/);
    for (const rawLine of lines) {
      let cleaned = rawLine.replace(/^\s*[•\-*·]+\s*/, '').trim();
      if (!cleaned) continue;
      let qty = 1;
      const leadQty = cleaned.match(/^(\d+)\s*[xX]\s+(.+)$/);
      const trailQty = cleaned.match(/^(.+?)\s+[xX](\d+)$/);
      if (leadQty) {
        qty = Math.max(1, parseInt(leadQty[1], 10) || 1);
        cleaned = leadQty[2].trim();
      } else if (trailQty) {
        cleaned = trailQty[1].trim();
        qty = Math.max(1, parseInt(trailQty[2], 10) || 1);
      }
      if (!cleaned) continue;
      entries.push({ name: cleaned, qty, slotId });
    }
    result[slotId] = slotId === 'anillos' ? entries.slice(0, 5) : entries;
  }
  return result;
}

/**
 * Checks whether an item name is currently equipped in any slot.
 */
export function isItemNameEquipped(equipamientoSlots, itemName) {
  const target = normalizeItemLookupKey(itemName);
  if (!target) return false;
  const parsed = parseEquippedSlots(equipamientoSlots);
  for (const slotId of EQUIPMENT_SLOT_KEYS) {
    for (const entry of parsed[slotId]) {
      if (normalizeItemLookupKey(entry.name) === target) return true;
    }
  }
  return false;
}

/**
 * Builds fast lookup indexes over shop items (including variants) and D&D 5e catalog items.
 */
export function buildEquipmentCatalogContext({ shopData = null, equipment5eItems = [] } = {}) {
  const shopMap = new Map();
  const cat5eMap = new Map();

  if (shopData && typeof shopData === 'object') {
    for (const vendor of Object.values(shopData)) {
      const items = Array.isArray(vendor?.items) ? vendor.items : [];
      for (const item of items) {
        if (!item || !item.name) continue;
        const baseKey = normalizeItemLookupKey(item.name);
        if (baseKey && !shopMap.has(baseKey)) {
          shopMap.set(baseKey, {
            name: item.name,
            desc: item.desc || '',
            rarity: item.rarity || '',
            category: item.category || '',
            priceNum: item.priceNum,
            priceCoin: item.priceCoin,
            image: item.image || null,
            source: 'shop'
          });
        }
        const variants = parseAutoVariantsFromItem(item);
        for (const v of variants) {
          const vName = v.itemName || item.name;
          const vKey = normalizeItemLookupKey(vName);
          if (vKey && !shopMap.has(vKey)) {
            shopMap.set(vKey, {
              name: vName,
              desc: v.desc !== undefined ? v.desc : (item.desc || ''),
              rarity: v.rarity || item.rarity || '',
              category: item.category || '',
              priceNum: v.priceNum,
              priceCoin: v.priceCoin,
              bonus: v.bonus ?? null,
              image: item.image || null,
              source: 'shop_variant'
            });
          }
        }
      }
    }
  }

  if (Array.isArray(equipment5eItems)) {
    for (const item of equipment5eItems) {
      if (!item || !item.name) continue;
      const key = normalizeItemLookupKey(item.name);
      if (key && !cat5eMap.has(key)) {
        cat5eMap.set(key, {
          name: item.name,
          desc: item.description || '',
          category: item.category || '',
          sheetId: item.sheetId || '',
          details: item.details || {},
          suggestedSlot: item.suggestedSlot || null,
          source: 'dnd5e'
        });
      }
      if (item.rawName) {
        const rawKey = normalizeItemLookupKey(item.rawName);
        if (rawKey && !cat5eMap.has(rawKey)) {
          cat5eMap.set(rawKey, cat5eMap.get(key));
        }
      }
    }
  }

  return { shopMap, cat5eMap };
}

function resolveItemRecord(player, itemName, catalogContext) {
  const key = normalizeItemLookupKey(itemName);
  const { shopMap, cat5eMap } = catalogContext || {};

  // 1. Player's own inventory / equipamiento / armas first
  for (const listName of ['inventory', 'equipamiento', 'armas']) {
    const list = Array.isArray(player?.[listName]) ? player[listName] : [];
    for (const entry of list) {
      if (!entry) continue;
      const eName = typeof entry === 'string' ? entry : (entry.name || '');
      if (normalizeItemLookupKey(eName) === key) {
        const shopFallback = shopMap?.get(key);
        const catFallback = cat5eMap?.get(key);
        const eDesc = (typeof entry === 'object' && entry.desc) ? String(entry.desc) : '';
        return {
          name: eName,
          desc: eDesc || shopFallback?.desc || catFallback?.desc || '',
          rarity: (typeof entry === 'object' && entry.rarity) || shopFallback?.rarity || '',
          category: (typeof entry === 'object' && entry.category) || shopFallback?.category || catFallback?.category || '',
          sheetId: catFallback?.sheetId || '',
          details: catFallback?.details || {},
          bonus: shopFallback?.bonus ?? null,
          image: (typeof entry === 'object' && entry.image) || shopFallback?.image || null,
          source: eDesc ? 'player' : (shopFallback ? 'shop' : (catFallback ? 'dnd5e' : 'player'))
        };
      }
    }
  }

  // 2. Shop items & variants
  if (shopMap?.has(key)) return shopMap.get(key);

  // 3. D&D 5e catalog
  if (cat5eMap?.has(key)) return cat5eMap.get(key);

  // 4. Synthetic fallback so typed lines like "Anillo +1 a la CA" still work
  return {
    name: itemName,
    desc: itemName,
    rarity: '',
    category: '',
    sheetId: '',
    details: {},
    bonus: null,
    image: null,
    source: 'typed'
  };
}

function isConsumableItem(item) {
  const cat = stripAccents(item?.category || '');
  if (/^(pocion|bomba|aceite|granada|pergamino|liquido|polvo|comida|bebida|racion)/.test(cat)) {
    return true;
  }
  const nameNorm = stripAccents(item?.name || '');
  if (/^(pocion de |bomba de |aceite de |aceite escurridizo|polvo de |pergamino de |bocadillo |chorizo |queso |lonchas |rollo durum|ayran |kebab )/.test(nameNorm)) {
    return true;
  }
  const descNorm = stripAccents(item?.desc || '').slice(0, 220);
  if (/^(cuando bebes|al comerlo|consumirlo otorga|quien lo coma|al beber|como accion,\s*la lanzas|como accion adicional,\s*bebes|como accion adicional,\s*consumes)/.test(descNorm)) {
    return true;
  }
  return false;
}

function parseArmorFormulaFromAcString(acStr) {
  const norm = stripAccents(acStr || '');
  if (!norm || norm === '-' || norm === '—') return null;
  if (norm.startsWith('+') && norm.includes('2')) return { isShield: true, baseShield: 2 };
  const m = norm.match(/^(\d+)\s*(?:\+\s*des(?:\s*\(max\.?\s*\+?(\d+)\))?)?/);
  if (!m) return null;
  const base = parseInt(m[1], 10);
  if (!Number.isFinite(base)) return null;
  const usesDex = norm.includes('des');
  const dexCap = m[2] ? parseInt(m[2], 10) : (usesDex ? null : 0);
  return {
    isArmor: true,
    base,
    usesDex,
    dexCap
  };
}

function emptyPassives(itemName) {
  return {
    itemName,
    skippedConsumable: false,
    caFlat: 0,
    armorFormula: null, // { base, usesDex, dexCap, unarmoredOnly }
    isShield: false,
    baseShieldAc: 0,
    magicShieldBonus: 0,
    attrsFlat: {},
    attrsFloor: {},
    savesAllFlat: 0,
    savesFlat: {},
    savesProf: [],
    skillsAllFlat: 0,
    skillsFlat: {},
    skillsProf: [],
    initFlat: 0,
    speedFlat: 0,
    speedFloor: 0,
    passivePerceptionFlat: 0,
    spellDcFlat: 0,
    spellAttackFlat: 0,
    weaponAttack: null, // { bonus, damageDice, extraDamage, ranged, finesse, label }
    globalMeleeDamageFlat: 0,
    traitNotes: [],
    profNotes: [],
    situationalModifiers: [] // [{ id, itemName, label, effects: { caFlat, initFlat, speedFlat, savesAllFlat, skillsAllFlat, skillsFlat, globalMeleeDamageFlat } }]
  };
}

function makeSitId(itemName, suffix) {
  const cleanItem = stripAccents(itemName).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const cleanSuf = stripAccents(suffix).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  return `${cleanItem}__${cleanSuf}`;
}

/**
 * Extracts all mechanical passive bonuses (permanent + situational) from a single resolved item.
 */
export function extractItemPassives(item, slotId = '') {
  const name = String(item?.name || '').trim();
  const res = emptyPassives(name);
  if (!name) return res;

  if (isConsumableItem(item)) {
    res.skippedConsumable = true;
    return res;
  }

  const nameNorm = stripAccents(name);
  const descRaw = String(item?.desc || '');
  const descNorm = stripAccents(descRaw);
  const catNorm = stripAccents(item?.category || '');
  const hasExplicitBonus = item?.bonus !== null && item?.bonus !== undefined && item?.bonus !== '' && Number.isFinite(Number(item.bonus));
  const trailingBonus = hasExplicitBonus ? Number(item.bonus) : extractTrailingBonus(name);

  // --- 1. D&D 5e Catalog Armor / Shield / Weapon ---
  if (item?.details?.ac) {
    const parsedAc = parseArmorFormulaFromAcString(item.details.ac);
    if (parsedAc?.isShield) {
      res.isShield = true;
      res.baseShieldAc = parsedAc.baseShield;
    } else if (parsedAc?.isArmor) {
      res.armorFormula = {
        base: parsedAc.base,
        usesDex: parsedAc.usesDex,
        dexCap: parsedAc.dexCap,
        unarmoredOnly: false
      };
    }
  }

  if (item?.sheetId === 'armas' && item?.details?.damage && item.details.damage !== '—') {
    const propsNorm = stripAccents(item.details.properties || '');
    res.weaponAttack = {
      bonus: 0,
      damageDice: item.details.damage,
      extraDamage: '',
      ranged: catNorm.includes('distancia'),
      finesse: propsNorm.includes('sutil')
    };
  }

  // --- 2. Curated Shop Item Rules (exact, reliable handling) ---
  let handledCurated = false;

  if (nameNorm === 'anillo de proteccion' || nameNorm === 'capa de proteccion' || nameNorm === 'tunica de las estrellas') {
    res.caFlat += 1;
    res.savesAllFlat += 1;
    handledCurated = true;
  } else if (nameNorm === 'piedra de la buena suerte') {
    res.savesAllFlat += 1;
    res.skillsAllFlat += 1;
    res.initFlat += 1;
    handledCurated = true;
  } else if (nameNorm === 'amuleto de salud') {
    res.attrsFloor.constitucion = 19;
    handledCurated = true;
  } else if (nameNorm === 'amuleto del viajero' || nameNorm.startsWith('amuleto del viajero')) {
    const bonus = trailingBonus ?? 2;
    res.skillsFlat.supervivencia = (res.skillsFlat.supervivencia || 0) + bonus;
    handledCurated = true;
  } else if (nameNorm.startsWith('armadura +')) {
    const bonus = trailingBonus ?? 1;
    res.caFlat += bonus;
    handledCurated = true;
  } else if (nameNorm === 'armadura de placas enana') {
    res.caFlat += 2;
    handledCurated = true;
  } else if (nameNorm === 'malla de ifrit') {
    res.caFlat += 3;
    res.traitNotes.push('Inmunidad a daño de fuego');
    res.profNotes.push('Idioma Abisal (Malla de Ifrit)');
    handledCurated = true;
  } else if (nameNorm === 'malla elfica') {
    res.caFlat += 1;
    res.profNotes.push('Competencia con armadura media (Malla Élfica)');
    handledCurated = true;
  } else if (nameNorm === 'armadura del exterminador') {
    res.caFlat += 1;
    res.globalMeleeDamageFlat += 2;
    res.traitNotes.push('Ventaja en Intimidación (Armadura del Exterminador)');
    handledCurated = true;
  } else if (nameNorm === 'armadura del pendenciero' || nameNorm === 'malla de placas embrujada' || nameNorm === 'armadura ruina de magos') {
    res.caFlat += 1;
    if (nameNorm === 'armadura ruina de magos') {
      res.traitNotes.push('Dote Azote de Magos mientras se lleva puesta');
    }
    handledCurated = true;
  } else if (nameNorm === 'cota de malla demoniaca') {
    res.caFlat += 2;
    res.attrsFlat.fuerza = (res.attrsFlat.fuerza || 0) + 2;
    handledCurated = true;
  } else if (nameNorm === 'vena de hierro') {
    res.caFlat += 2;
    handledCurated = true;
  } else if (nameNorm === 'tunica del archimago') {
    res.armorFormula = { base: 15, usesDex: true, dexCap: null, unarmoredOnly: true };
    res.spellDcFlat += 2;
    res.spellAttackFlat += 2;
    res.traitNotes.push('Ventaja en salvaciones contra conjuros y efectos mágicos');
    handledCurated = true;
  } else if (nameNorm === 'armadura del furia de batalla (armor of the battlerager)' || nameNorm.startsWith('armadura del furia de batalla')) {
    res.armorFormula = { base: 14, usesDex: true, dexCap: 2, unarmoredOnly: false };
    res.traitNotes.push('Desventaja en Sigilo; golpes desarmados 1d8+FUE perforante');
    handledCurated = true;
  } else if (nameNorm.startsWith('capa poseida')) {
    const bonus = trailingBonus ?? 1;
    res.initFlat += bonus;
    res.skillsFlat.percepcion = (res.skillsFlat.percepcion || 0) + bonus;
    res.traitNotes.push('Entra en furia 1/combate al recibir daño por primera vez');
    handledCurated = true;
  } else if (nameNorm === 'capucha de verdugo') {
    res.skillsFlat.intimidacion = (res.skillsFlat.intimidacion || 0) + 1;
    res.skillsFlat.persuasion = (res.skillsFlat.persuasion || 0) + 1;
    handledCurated = true;
  } else if (nameNorm === 'vestido estival') {
    res.skillsFlat.sigilo = (res.skillsFlat.sigilo || 0) + 1;
    handledCurated = true;
  } else if (nameNorm === 'sinfonia') {
    res.skillsFlat.interpretacion = (res.skillsFlat.interpretacion || 0) + 1;
    handledCurated = true;
  } else if (nameNorm === 'lazo invernal') {
    res.skillsFlat.intimidacion = (res.skillsFlat.intimidacion || 0) - 1;
    res.traitNotes.push('Protección contra frío ambiental leve');
    handledCurated = true;
  } else if (nameNorm === 'diosa del olimpo') {
    res.skillsFlat.sigilo = (res.skillsFlat.sigilo || 0) - 1;
    res.situationalModifiers.push({
      id: makeSitId(name, 'cortes'),
      itemName: name,
      label: '+1 Persuasión (cortes reales / banquetes)',
      effects: { skillsFlat: { persuasion: 1 } }
    });
    handledCurated = true;
  } else if (nameNorm === 'sombra escarlata') {
    res.situationalModifiers.push({
      id: makeSitId(name, 'penumbra'),
      itemName: name,
      label: '+1 Sigilo (penumbra u oscuridad)',
      effects: { skillsFlat: { sigilo: 1 } }
    });
    res.situationalModifiers.push({
      id: makeSitId(name, 'luz'),
      itemName: name,
      label: '-1 Sigilo (lugar iluminado)',
      effects: { skillsFlat: { sigilo: -1 } }
    });
    handledCurated = true;
  } else if (nameNorm === 'ronin del ocaso') {
    res.situationalModifiers.push({
      id: makeSitId(name, 'altura_lluvia'),
      itemName: name,
      label: '+1 Intimidación (lugar elevado o lluvia)',
      effects: { skillsFlat: { intimidacion: 1 } }
    });
    handledCurated = true;
  } else if (nameNorm === 'hechicera de la noche') {
    res.situationalModifiers.push({
      id: makeSitId(name, 'campesinos'),
      itemName: name,
      label: '+1 Intimidación (campesinos / supersticiosos)',
      effects: { skillsFlat: { intimidacion: 1 } }
    });
    res.situationalModifiers.push({
      id: makeSitId(name, 'maleficio'),
      itemName: name,
      label: '+1 Engaño (fingiendo maleficio)',
      effects: { skillsFlat: { engano: 1 } }
    });
    handledCurated = true;
  } else if (nameNorm === 'corsaria de gala') {
    res.situationalModifiers.push({
      id: makeSitId(name, 'ocultar'),
      itemName: name,
      label: '+1 Juego de Manos (ocultar / sacar objetos)',
      effects: { skillsFlat: { juego_manos: 1 } }
    });
    handledCurated = true;
  } else if (nameNorm === 'capitana de la guardia') {
    res.situationalModifiers.push({
      id: makeSitId(name, 'autoritario'),
      itemName: name,
      label: '+1 Persuasión y Engaño (tono autoritario)',
      effects: { skillsFlat: { persuasion: 1, engano: 1 } }
    });
    handledCurated = true;
  } else if (nameNorm === 'maestro de alta mar') {
    res.situationalModifiers.push({
      id: makeSitId(name, 'marineros'),
      itemName: name,
      label: '+1 Persuasión e Intimidación (marineros / piratas)',
      effects: { skillsFlat: { persuasion: 1, intimidacion: 1 } }
    });
    handledCurated = true;
  } else if (nameNorm === 'el escudo de panico') {
    res.isShield = true;
    res.baseShieldAc = 2;
    res.passivePerceptionFlat += 2;
    res.traitNotes.push('No puedes ser sorprendido; desventaja en Sigilo');
    handledCurated = true;
  } else if (nameNorm === 'el amuleto chismoso') {
    res.passivePerceptionFlat -= 2;
    res.traitNotes.push('Ventaja en 1 prueba de Persuasión o Intimidación tras descanso largo');
    handledCurated = true;
  } else if (nameNorm === 'la daga impaciente') {
    res.initFlat += 2;
    res.weaponAttack = { bonus: 0, damageDice: '1d4 perforante', extraDamage: '', ranged: false, finesse: true };
    handledCurated = true;
  } else if (nameNorm.startsWith('botas de pies ligeros')) {
    const bonus = trailingBonus ?? 1;
    res.speedFlat += 10;
    res.initFlat += bonus;
    res.traitNotes.push('Inmune a Dormir 1/día');
    handledCurated = true;
  } else if (nameNorm === 'botas de zancadas y brincos') {
    res.speedFloor = Math.max(res.speedFloor, 30);
    res.traitNotes.push('Salto x3 y velocidad no reducida por armadura pesada o carga');
    handledCurated = true;
  } else if (nameNorm === 'amuleto de la avaricia') {
    res.situationalModifiers.push({
      id: makeSitId(name, 'dungeon'),
      itemName: name,
      label: 'Dentro de mazmorra: +1 Atq/Daño, +1 Iniciativa, +5 pies Vel.',
      effects: { initFlat: 1, speedFlat: 5, globalMeleeDamageFlat: 1, attackBonusAll: 1 }
    });
    handledCurated = true;
  } else if (nameNorm === 'diente de sierpe') {
    res.situationalModifiers.push({
      id: makeSitId(name, 'bosque'),
      itemName: name,
      label: 'En bosques: +1 Habilidades y +1 Salvaciones',
      effects: { skillsAllFlat: 1, savesAllFlat: 1 }
    });
    handledCurated = true;
  } else if (nameNorm === 'ojo de kraken') {
    res.situationalModifiers.push({
      id: makeSitId(name, 'agua'),
      itemName: name,
      label: 'En agua: +2 Atletismo (Nadar)',
      effects: { skillsFlat: { atletismo: 2 } }
    });
    handledCurated = true;
  } else if (nameNorm.startsWith('escudo del cataro')) {
    const bonus = trailingBonus ?? 1;
    res.isShield = true;
    res.baseShieldAc = 2;
    res.magicShieldBonus = bonus;
    res.traitNotes.push('+1 a tiradas de salvación contra miedo');
    handledCurated = true;
  } else if (
    nameNorm === 'egida del guardian del enjambre (hivekeeper\'s aegis)' ||
    nameNorm.startsWith('egida del guardian del enjambre') ||
    nameNorm.startsWith('cepo / trampa') ||
    nameNorm === 'aegis mimica'
  ) {
    res.isShield = true;
    res.baseShieldAc = 2;
    res.magicShieldBonus = 1;
    handledCurated = true;
  } else if (nameNorm.startsWith('escudo de la vanguardia') || nameNorm.startsWith('escudo del avatar')) {
    res.isShield = true;
    res.baseShieldAc = 2;
    res.magicShieldBonus = trailingBonus ?? 1;
    handledCurated = true;
  } else if (nameNorm.startsWith('guarda de los celadores de rosas')) {
    res.isShield = true;
    res.baseShieldAc = 2;
    res.situationalModifiers.push({
      id: makeSitId(name, 'flor_vidrio'),
      itemName: name,
      label: 'Menos de 50% PG: +1 CA y +1 Salvaciones',
      effects: { caFlat: 1, savesAllFlat: 1 }
    });
    handledCurated = true;
  } else if (nameNorm.startsWith('escama de tarrasque')) {
    res.isShield = true;
    res.baseShieldAc = 2;
    res.traitNotes.push('Resistencia defensiva contra magia');
    handledCurated = true;
  } else if (nameNorm === 'trono de los imperios') {
    res.skillsProf.push('persuasion', 'intimidacion');
    res.traitNotes.push('Dote Líder Inspirador; si tienes Cetro y Corona de los Imperios, Carisma = 20');
    handledCurated = true;
  } else if (nameNorm === 'baston de los bosques') {
    res.spellAttackFlat += 2;
    res.weaponAttack = { bonus: 2, damageDice: '1d6 contundente', extraDamage: '', ranged: false, finesse: false };
    handledCurated = true;
  } else if (nameNorm.startsWith('baston del cultista')) {
    const bonus = trailingBonus ?? 1;
    res.spellAttackFlat += bonus;
    res.weaponAttack = { bonus: 0, damageDice: '1d6 contundente', extraDamage: '', ranged: false, finesse: false };
    handledCurated = true;
  } else if (nameNorm === 'baston de fuerza') {
    res.weaponAttack = { bonus: 3, damageDice: '1d6 contundente', extraDamage: '', ranged: false, finesse: false };
    handledCurated = true;
  } else if (nameNorm === 'baston de escarcha') {
    res.traitNotes.push('Resistencia al daño de frío');
    res.weaponAttack = { bonus: 0, damageDice: '1d6 contundente', extraDamage: '', ranged: false, finesse: false };
    handledCurated = true;
  } else if (nameNorm === 'baston de fuego') {
    res.traitNotes.push('Resistencia al daño de fuego');
    res.weaponAttack = { bonus: 0, damageDice: '1d6 contundente', extraDamage: '', ranged: false, finesse: false };
    handledCurated = true;
  } else if (nameNorm === 'talisman del bien puro' || nameNorm === 'talisman del mal definitivo') {
    res.spellAttackFlat += 2;
    res.traitNotes.push('+2 ataque de conjuros (si eres Clérigo/Paladín de alineamiento acorde)');
    handledCurated = true;
  } else if (nameNorm === 'espada de venganza') {
    res.initFlat += 2;
    res.weaponAttack = { bonus: 2, damageDice: '1d8 cortante', extraDamage: '', ranged: false, finesse: false };
    handledCurated = true;
  } else if (nameNorm === 'tridente del atormentador') {
    res.weaponAttack = { bonus: 2, damageDice: '1d6 perforante', extraDamage: '+1d6 fuego', ranged: false, finesse: false };
    handledCurated = true;
  } else if (nameNorm.startsWith('aguijon')) {
    res.weaponAttack = { bonus: 1, damageDice: '1d8 contundente', extraDamage: '+1d8 veneno', ranged: false, finesse: false };
    handledCurated = true;
  } else if (nameNorm.startsWith('martillo sobrecargado')) {
    res.weaponAttack = { bonus: 1, damageDice: '1d8 contundente', extraDamage: '+1d4 trueno', ranged: false, finesse: false };
    handledCurated = true;
  } else if (nameNorm === 'espada de la corona solar') {
    res.weaponAttack = { bonus: 1, damageDice: '1d8 cortante', extraDamage: '+1d6 radiante', ranged: false, finesse: false };
    handledCurated = true;
  } else if (nameNorm === 'elbrus, la hoja vinculante') {
    res.weaponAttack = { bonus: 4, damageDice: '1d4 perforante', extraDamage: '', ranged: false, finesse: true };
    res.traitNotes.push('Rango de crítico reducido en 1');
    handledCurated = true;
  } else if (nameNorm.startsWith('brazales con filos')) {
    const bonus = nameNorm.includes('comun') ? 0 : (trailingBonus ?? 1);
    res.weaponAttack = { bonus, damageDice: '1d6 perforante', extraDamage: '', ranged: false, finesse: true };
    handledCurated = true;
  } else if (nameNorm.startsWith('arma +')) {
    const bonus = trailingBonus ?? 1;
    res.weaponAttack = { bonus, damageDice: '1d8 cortante', extraDamage: '', ranged: false, finesse: false };
    handledCurated = true;
  } else if (nameNorm.startsWith('arma sedienta')) {
    const bonus = trailingBonus ?? 1;
    res.weaponAttack = { bonus, damageDice: '1d8 cortante', extraDamage: '', ranged: false, finesse: false };
    handledCurated = true;
  } else if (nameNorm.startsWith('hacha forjada por dragones')) {
    const bonus = trailingBonus ?? 1;
    res.weaponAttack = { bonus, damageDice: '1d8 cortante', extraDamage: '', ranged: false, finesse: false };
    res.traitNotes.push(`+${bonus} CD de Arma de Aliento (Dracónido)`);
    handledCurated = true;
  } else if (nameNorm.startsWith('voltio')) {
    res.weaponAttack = { bonus: 1, damageDice: '2d6 relampago', extraDamage: '', ranged: true, finesse: false };
    handledCurated = true;
  } else if (nameNorm === 'ladrona de nueve vidas' || nameNorm === 'tridente de la floracion de gemas' || nameNorm === 'guja del corazon sombrio') {
    const isLance = nameNorm.includes('tridente');
    res.weaponAttack = { bonus: 2, damageDice: isLance ? '1d6 perforante' : '1d8 cortante', extraDamage: '', ranged: false, finesse: false };
    handledCurated = true;
  } else if (nameNorm === 'martillo arrojadizo enano') {
    res.weaponAttack = { bonus: 3, damageDice: '1d8 contundente', extraDamage: '', ranged: false, finesse: false };
    handledCurated = true;
  } else if (nameNorm === 'maza del pacto negro (mace of the black pact)' || nameNorm.startsWith('maza del pacto negro')) {
    res.weaponAttack = { bonus: 3, damageDice: '1d6 contundente', extraDamage: '', ranged: false, finesse: false };
    handledCurated = true;
  } else if (nameNorm === 'lanza de platalunar') {
    res.weaponAttack = { bonus: 1, damageDice: '1d6 perforante', extraDamage: '', ranged: false, finesse: false };
    handledCurated = true;
  } else if (nameNorm === 'matadragones' || nameNorm === 'matagigantes' || nameNorm === 'maza castigadora' || nameNorm.startsWith('armamento proteico') || nameNorm.startsWith('hoja espejo') || nameNorm === 'cimitarra de la luna fatuo' || nameNorm === 'hacha del firmamento' || nameNorm.startsWith('maza de la dulce ilusion') || nameNorm.startsWith('columna del depredador')) {
    const isMace = nameNorm.includes('maza');
    const isAxe = nameNorm.includes('hacha');
    res.weaponAttack = {
      bonus: 1,
      damageDice: isMace ? '1d6 contundente' : (isAxe ? '1d8 cortante' : '1d8 cortante'),
      extraDamage: '',
      ranged: false,
      finesse: false
    };
    handledCurated = true;
  } else if (nameNorm.startsWith('hoja glitch')) {
    res.weaponAttack = { bonus: 2, damageDice: '1d8 cortante', extraDamage: '', ranged: false, finesse: false };
    handledCurated = true;
  } else if (nameNorm === 'arma del cantarunas') {
    res.weaponAttack = { bonus: 2, damageDice: '1d8 cortante', extraDamage: '', ranged: false, finesse: false };
    handledCurated = true;
  } else if (nameNorm === 'anillo de calidez' || nameNorm === 'botas de las tierras invernales') {
    res.traitNotes.push('Resistencia al daño de frío');
    handledCurated = true;
  } else if (nameNorm === 'capa aracnida') {
    res.traitNotes.push('Resistencia al veneno; velocidad trepando igual a caminar');
    handledCurated = true;
  } else if (nameNorm === 'garra de dragon') {
    res.traitNotes.push('Resistencia al fuego; +1 daño por dado de fuego (máx. +3)');
    handledCurated = true;
  } else if (nameNorm === 'anillo de natacion') {
    res.traitNotes.push('Velocidad nadando: 40 pies');
    handledCurated = true;
  } else if (nameNorm === 'capa de la mantarraya') {
    res.traitNotes.push('Respirar bajo el agua; velocidad nadando: 60 pies');
    handledCurated = true;
  }

  // --- 3. Generic Regex Fallback for Custom / Typed / Unlisted Items ---
  if (!handledCurated) {
    // Generic Shield detection
    if (!res.isShield && (catNorm.includes('escudo') || /^escudo\b/.test(nameNorm))) {
      res.isShield = true;
      res.baseShieldAc = 2;
    }

    // CA flat bonus (skipping "durante X", "si...", "cuando...")
    const caRegex = /(?:obtienes|recibes|otorga|proporciona|ganas|bonificador(?:\s+adicional)?(?:\s+de)?|armadura:)\s*(?:un\s+)?(?:bonificador(?:\s+adicional)?(?:\s+de)?\s+)?\+(\d+)\s+a\s+(?:tu\s+|la\s+)?(?:ca|clase de armadura)/gi;
    for (const m of descNorm.matchAll(caRegex)) {
      const snippet = descNorm.slice(m.index, m.index + 90);
      if (/\bdurante\b|\bsi\s+tienes\b|\bpor\s+1\s+(?:min|hora|asalto)/.test(snippet)) continue;
      res.caFlat += parseInt(m[1], 10) || 0;
    }
    // Simple typed line like "Anillo +1 a la CA"
    if (res.caFlat === 0) {
      const simpleCa = descNorm.match(/(?:^|\s)\+(\d+)\s*(?:a\s+la\s+|de\s+)?ca\b/);
      if (simpleCa && !/\bdurante\b|\bsi\b/.test(descNorm)) {
        res.caFlat += parseInt(simpleCa[1], 10) || 0;
      }
    }

    // Ability score floor: "tu puntuación de Constitución es de 19 mientras..."
    const floorAttrRegex = /tu puntuacion de (fuerza|destreza|constitucion|inteligencia|sabiduria|carisma|belleza)\s+es\s+(?:de\s+)?(\d+)/gi;
    for (const m of descNorm.matchAll(floorAttrRegex)) {
      const aKey = ATTR_NAME_TO_KEY[m[1]];
      const targetVal = parseInt(m[2], 10);
      if (aKey && Number.isFinite(targetVal)) {
        res.attrsFloor[aKey] = Math.max(res.attrsFloor[aKey] || 0, targetVal);
      }
    }

    // All saving throws flat bonus (unconditional)
    const savAllRegex = /([+-]\d+)\s+a\s+(?:todas\s+)?(?:tus\s+|las\s+)?tiradas de salvacion(?!\s+(?:para|contra|en|dentro|de\s+(?:fuerza|destreza|constitucion|inteligencia|sabiduria|carisma)))/gi;
    for (const m of descNorm.matchAll(savAllRegex)) {
      res.savesAllFlat += parseInt(m[1], 10) || 0;
    }

    // Initiative flat bonus
    const initRegex = /([+-]\d+)\s+a\s+(?:la\s+|tus\s+tiradas\s+de\s+)?iniciativa/gi;
    for (const m of descNorm.matchAll(initRegex)) {
      res.initFlat += parseInt(m[1], 10) || 0;
    }

    // Passive perception flat bonus
    const passPercRegex = /([+-]\d+)\s+a\s+(?:la\s+|tu\s+)?percepcion pasiva/gi;
    for (const m of descNorm.matchAll(passPercRegex)) {
      res.passivePerceptionFlat += parseInt(m[1], 10) || 0;
    }
    const passPercReduce = descNorm.match(/percepcion pasiva se reduce en\s*-?(\d+)/i);
    if (passPercReduce) {
      res.passivePerceptionFlat -= parseInt(passPercReduce[1], 10) || 0;
    }

    // Speed increase
    const speedInc = descNorm.match(/(?:aumento|bonificador)\s+de\s+velocidad\s+de\s+(\d+)\s*pies|tu velocidad aumenta en\s+(\d+)\s*pies/i);
    if (speedInc) {
      res.speedFlat += parseInt(speedInc[1] || speedInc[2], 10) || 0;
    }

    // Skills flat bonus (split unconditional vs conditional -> situational)
    const skillPattern = /([+-]\d+)\s+(?:a|en)\s+(?:las\s+(?:tiradas|pruebas)\s+de\s+)?(acrobacias|atletismo|(?:conocimiento\s+)?arcano|arcanos|engano|historia|interpretacion|intimidacion|intimidar|investigacion|juego de manos|medicina|naturaleza|percepcion|perspicacia|persuasion|religion|sigilo|supervivencia|trato con animales)/gi;
    for (const m of descNorm.matchAll(skillPattern)) {
      const val = parseInt(m[1], 10) || 0;
      const sKey = SKILL_NAME_TO_KEY[m[2].replace(/\s+/g, ' ').trim()];
      if (!sKey || val === 0) continue;
      const afterText = descNorm.slice(m.index + m[0].length, m.index + m[0].length + 65);
      const isConditional = /^\s*(si\s|cuando\s|contra\s|en penumbra|en lugares|en cortes|en los bosques|en bosque|dentro de|al tratar|al dar ordenes|para ocultar|mientras llueve)/.test(afterText);
      if (isConditional) {
        const labelCond = afterText.split(/[.,;]/)[0].trim();
        res.situationalModifiers.push({
          id: makeSitId(name, `${sKey}_${val}`),
          itemName: name,
          label: `${formatSigned(val)} ${SKILL_ES_LABELS[sKey]}${labelCond ? ` (${labelCond})` : ''}`,
          effects: { skillsFlat: { [sKey]: val } }
        });
      } else {
        res.skillsFlat[sKey] = (res.skillsFlat[sKey] || 0) + val;
      }
    }

    // Generic magic weapon bonus if equipped in armas
    if (!res.weaponAttack && (slotId === 'armas' || WEAPON_CATEGORY_DEFAULTS[catNorm])) {
      const wepBonusMatch = descNorm.match(/\+(\d+)\s+a\s+(?:las\s+tiradas\s+de\s+)?ataque\s+y\s+(?:de\s+|al\s+)?dano/);
      const defaultWep = WEAPON_CATEGORY_DEFAULTS[catNorm];
      if (wepBonusMatch) {
        res.weaponAttack = {
          bonus: parseInt(wepBonusMatch[1], 10) || 0,
          damageDice: defaultWep?.damage || '1d8 cortante',
          extraDamage: '',
          ranged: Boolean(defaultWep?.ranged),
          finesse: Boolean(defaultWep?.finesse)
        };
      }
    }
  }

  return res;
}

/**
 * Formats a concise human-readable badge string summarizing an item's passive bonuses
 * (for backpack previews and equipped slot chips).
 */
export function formatItemPassiveSummary(passives) {
  if (!passives || passives.skippedConsumable) return '';
  const parts = [];
  if (passives.armorFormula) {
    const capTxt = passives.armorFormula.dexCap === 0
      ? ''
      : (passives.armorFormula.dexCap ? `+DES(máx ${passives.armorFormula.dexCap})` : '+DES');
    parts.push(`CA ${passives.armorFormula.base}${capTxt}`);
  }
  const totalShield = (passives.baseShieldAc || 0) + (passives.magicShieldBonus || 0);
  if (totalShield > 0) parts.push(`+${totalShield} CA (Escudo)`);
  if (passives.caFlat) parts.push(`${formatSigned(passives.caFlat)} CA`);
  for (const [k, v] of Object.entries(passives.attrsFloor || {})) {
    parts.push(`${ATTR_ES_LABELS[k] || k} ${v}`);
  }
  for (const [k, v] of Object.entries(passives.attrsFlat || {})) {
    if (v) parts.push(`${formatSigned(v)} ${ATTR_ES_LABELS[k] || k}`);
  }
  if (passives.savesAllFlat) parts.push(`${formatSigned(passives.savesAllFlat)} Salv.`);
  if (passives.skillsAllFlat) parts.push(`${formatSigned(passives.skillsAllFlat)} Hab.`);
  for (const [k, v] of Object.entries(passives.skillsFlat || {})) {
    if (v) parts.push(`${formatSigned(v)} ${SKILL_ES_LABELS[k] || k}`);
  }
  if (passives.passivePerceptionFlat) parts.push(`${formatSigned(passives.passivePerceptionFlat)} Perc.Pas.`);
  if (passives.initFlat) parts.push(`${formatSigned(passives.initFlat)} Inic.`);
  if (passives.speedFlat) parts.push(`${formatSigned(passives.speedFlat)} pies`);
  if (passives.speedFloor) parts.push(`Vel. mín. ${passives.speedFloor}`);
  if (passives.spellDcFlat) parts.push(`${formatSigned(passives.spellDcFlat)} CD Conj.`);
  if (passives.spellAttackFlat) parts.push(`${formatSigned(passives.spellAttackFlat)} Atq. Conj.`);
  if (passives.weaponAttack?.bonus) parts.push(`${formatSigned(passives.weaponAttack.bonus)} Atq/Daño`);
  if (passives.globalMeleeDamageFlat) parts.push(`${formatSigned(passives.globalMeleeDamageFlat)} Daño c/c`);
  if (passives.skillsProf?.length) {
    parts.push(`Comp: ${passives.skillsProf.map(s => SKILL_ES_LABELS[s] || s).join(', ')}`);
  }
  if (parts.length === 0 && passives.situationalModifiers?.length > 0) {
    parts.push(`Situacional (${passives.situationalModifiers.length})`);
  }
  return parts.join(', ');
}

export function getItemPassivePreview(player, item, catalogContext) {
  const name = typeof item === 'string' ? item : (item?.name || '');
  if (!name) return '';
  const resolved = resolveItemRecord(player, name, catalogContext);
  const merged = (item && typeof item === 'object')
    ? { ...resolved, ...item, desc: item.desc || resolved.desc, category: item.category || resolved.category }
    : resolved;
  return formatItemPassiveSummary(extractItemPassives(merged));
}

function replaceDelimitedSection(fullText, headerLine, newLines) {
  const text = String(fullText || '');
  const escaped = headerLine.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const sectionRegex = new RegExp(`(?:\\n\\n|\\n)?${escaped}\\n(?:• [^\\n]*\\n?)*`, 'g');
  const stripped = text.replace(sectionRegex, '').trim();
  if (!newLines || newLines.length === 0) {
    return stripped;
  }
  const block = `${headerLine}\n${newLines.join('\n')}`;
  return stripped ? `${stripped}\n\n${block}` : block;
}

function computeBaseAttrsWithoutEquipment(player, prev) {
  const baseScores = {};
  for (const attrKey of ATTRIBUTE_KEYS) {
    const raw = player?.atributos?.[attrKey]?.score;
    const defaultScore = attrKey === 'belleza' ? 50 : 10;
    const parsed = parseInt(raw, 10);
    const current = Number.isFinite(parsed) ? parsed : defaultScore;
    const prevAppliedDelta = Number(prev?.attrsDelta?.[attrKey]) || 0;
    baseScores[attrKey] = current - prevAppliedDelta;
  }
  return baseScores;
}

function createEmptyLedger() {
  return {
    version: 1,
    totalCaDelta: 0,
    armorFormulaDelta: 0,
    shieldBaseDelta: 0,
    flatCaDelta: 0,
    attrsDelta: {},
    conHpDelta: 0,
    savesDelta: {},
    savesProfGranted: [],
    skillsDelta: {},
    skillsProfGranted: [],
    initDelta: 0,
    speedDelta: 0,
    passivePerceptionDelta: 0,
    spellDcDelta: 0,
    spellAttackDelta: 0,
    globalMeleeDamageDelta: 0,
    globalAttackBonusDelta: 0,
    activeSummaryBadges: [],
    equippedItemsMeta: {},
    situationalToggles: []
  };
}

/**
 * Reconciles all equipped items in `player.equipamiento_slots` against `player`'s stats
 * using a persisted ledger (`player.equipment_passive_state`).
 * Completely idempotent: running it multiple times yields identical results.
 */
export function reconcileEquipmentPassives(player, catalogContext = {}) {
  if (!player || typeof player !== 'object') return player;

  const isFirstInit = !player.equipment_passive_state || typeof player.equipment_passive_state !== 'object';
  const prev = isFirstInit ? createEmptyLedger() : { ...createEmptyLedger(), ...player.equipment_passive_state };

  const parsedSlots = parseEquippedSlots(player.equipamiento_slots || {});
  const situationalActiveMap = (player.equipped_situational_active && typeof player.equipped_situational_active === 'object')
    ? { ...player.equipped_situational_active }
    : {};

  // Gather resolved equipped items & passives
  const allEquipped = [];
  const equippedItemsMeta = {};
  for (const slotId of EQUIPMENT_SLOT_KEYS) {
    equippedItemsMeta[slotId] = [];
    for (const entry of parsedSlots[slotId]) {
      const resolved = resolveItemRecord(player, entry.name, catalogContext);
      const passives = extractItemPassives(resolved, slotId);
      const badge = formatItemPassiveSummary(passives);
      equippedItemsMeta[slotId].push({
        name: entry.name,
        qty: entry.qty,
        rarity: resolved.rarity || '',
        badge
      });
      allEquipped.push({ entry, resolved, passives });
    }
  }

  // Check if Trono + Corona + Cetro de los Imperios set is complete
  const hasOwnedOrEquipped = (targetNorm) => {
    if (allEquipped.some(x => normalizeItemLookupKey(x.entry.name).includes(targetNorm))) return true;
    for (const listName of ['inventory', 'equipamiento']) {
      const arr = Array.isArray(player[listName]) ? player[listName] : [];
      if (arr.some(it => normalizeItemLookupKey(typeof it === 'string' ? it : it?.name).includes(targetNorm))) {
        return true;
      }
    }
    return false;
  };
  const hasImperiosSet = hasOwnedOrEquipped('trono de los imperios')
    && hasOwnedOrEquipped('corona de los imperios')
    && hasOwnedOrEquipped('cetro de los imperios');

  // Collect situational toggles and prune stale ones
  const situationalToggles = [];
  const validSitIds = new Set();
  for (const { passives } of allEquipped) {
    for (const sit of passives.situationalModifiers || []) {
      if (validSitIds.has(sit.id)) continue;
      validSitIds.add(sit.id);
      situationalToggles.push({
        id: sit.id,
        itemName: sit.itemName,
        label: sit.label,
        active: Boolean(situationalActiveMap[sit.id]),
        effects: sit.effects
      });
    }
  }
  const nextSituationalActive = {};
  for (const id of validSitIds) {
    if (situationalActiveMap[id]) nextSituationalActive[id] = true;
  }

  // Aggregate permanent bonuses
  const attrsFlat = {};
  const attrsFloor = {};
  let bestNormalArmor = null; // { base, usesDex, dexCap }
  let bestUnarmoredArmor = null;
  let hasShield = false;
  let maxBaseShieldAc = 0;
  let flatCaSum = 0;
  let savesAllSum = 0;
  const savesSpecific = {};
  const savesProfSet = new Set();
  let skillsAllSum = 0;
  const skillsSpecific = {};
  const skillsProfSet = new Set();
  let initSum = 0;
  let speedFlatSum = 0;
  let speedFloor = 0;
  let passivePercSum = 0;
  let spellDcSum = 0;
  let spellAtkSum = 0;
  let globalMeleeDmgSum = 0;
  let globalAtkBonusSum = 0;
  const traitNotesSet = new Set();
  const profNotesSet = new Set();
  const equippedWeaponMap = new Map(); // normalizedName -> { entry, passives }

  for (const { entry, passives } of allEquipped) {
    if (passives.skippedConsumable) continue;
    const qty = entry.qty || 1;
    // Don't stack identical rings? Actually D&D allows multiple rings of different names,
    // and user might equip "Anillo de Protección x2" intentionally -> respect qty for non-armor/non-shield rings.
    const mult = entry.slotId === 'anillos' ? Math.min(5, qty) : 1;

    if (passives.armorFormula) {
      if (passives.armorFormula.unarmoredOnly) {
        bestUnarmoredArmor = passives.armorFormula;
      } else {
        bestNormalArmor = passives.armorFormula;
      }
    }
    if (passives.isShield) {
      hasShield = true;
      maxBaseShieldAc = Math.max(maxBaseShieldAc, passives.baseShieldAc || 2);
      flatCaSum += passives.magicShieldBonus || 0;
    }
    flatCaSum += (passives.caFlat || 0) * mult;

    for (const [k, v] of Object.entries(passives.attrsFlat || {})) {
      attrsFlat[k] = (attrsFlat[k] || 0) + v * mult;
    }
    for (const [k, v] of Object.entries(passives.attrsFloor || {})) {
      attrsFloor[k] = Math.max(attrsFloor[k] || 0, v);
    }

    savesAllSum += (passives.savesAllFlat || 0) * mult;
    for (const [k, v] of Object.entries(passives.savesFlat || {})) {
      savesSpecific[k] = (savesSpecific[k] || 0) + v * mult;
    }
    for (const k of passives.savesProf || []) savesProfSet.add(k);

    skillsAllSum += (passives.skillsAllFlat || 0) * mult;
    for (const [k, v] of Object.entries(passives.skillsFlat || {})) {
      skillsSpecific[k] = (skillsSpecific[k] || 0) + v * mult;
    }
    for (const k of passives.skillsProf || []) skillsProfSet.add(k);

    initSum += (passives.initFlat || 0) * mult;
    speedFlatSum += (passives.speedFlat || 0) * mult;
    if (passives.speedFloor) speedFloor = Math.max(speedFloor, passives.speedFloor);
    passivePercSum += (passives.passivePerceptionFlat || 0) * mult;
    spellDcSum += (passives.spellDcFlat || 0) * mult;
    spellAtkSum += (passives.spellAttackFlat || 0) * mult;
    globalMeleeDmgSum += (passives.globalMeleeDamageFlat || 0) * mult;

    for (const t of passives.traitNotes || []) traitNotesSet.add(`• ${entry.name}: ${t}`);
    for (const pNote of passives.profNotes || []) profNotesSet.add(`• ${pNote}`);

    if (passives.weaponAttack && (entry.slotId === 'armas' || entry.slotId === 'guantes')) {
      equippedWeaponMap.set(normalizeItemLookupKey(entry.name), { entry, passives });
    }
  }

  if (hasImperiosSet) {
    attrsFloor.carisma = Math.max(attrsFloor.carisma || 0, 20);
  }

  // Apply enabled situational toggles
  for (const sit of situationalToggles) {
    if (!sit.active || !sit.effects) continue;
    const ef = sit.effects;
    if (ef.caFlat) flatCaSum += ef.caFlat;
    if (ef.initFlat) initSum += ef.initFlat;
    if (ef.speedFlat) speedFlatSum += ef.speedFlat;
    if (ef.savesAllFlat) savesAllSum += ef.savesAllFlat;
    if (ef.skillsAllFlat) skillsAllSum += ef.skillsAllFlat;
    if (ef.globalMeleeDamageFlat) globalMeleeDmgSum += ef.globalMeleeDamageFlat;
    if (ef.attackBonusAll) globalAtkBonusSum += ef.attackBonusAll;
    for (const [k, v] of Object.entries(ef.skillsFlat || {})) {
      skillsSpecific[k] = (skillsSpecific[k] || 0) + v;
    }
  }

  // --- Compute base attributes (without previous equipment deltas) & apply new attrs ---
  const baseAttrScores = computeBaseAttrsWithoutEquipment(player, prev);
  const nextAtributos = { ...(player.atributos || {}) };
  const nextAttrsDelta = {};

  for (const attrKey of ATTRIBUTE_KEYS) {
    const baseVal = baseAttrScores[attrKey];
    let targetVal = baseVal + (attrsFlat[attrKey] || 0);
    if (attrsFloor[attrKey] && targetVal < attrsFloor[attrKey]) {
      targetVal = attrsFloor[attrKey];
    }
    const delta = targetVal - baseVal;
    if (delta !== 0) nextAttrsDelta[attrKey] = delta;
    const newModNum = calcAttrMod(attrKey, targetVal);
    nextAtributos[attrKey] = {
      score: String(targetVal),
      mod: formatSigned(newModNum)
    };
  }

  // Sync CON modifier -> hp_max
  const level = Math.max(1, parseInt(player.nivel, 10) || 1);
  const baseConMod = calcAttrMod('constitucion', baseAttrScores.constitucion);
  const nextConMod = calcAttrMod('constitucion', parseInt(nextAtributos.constitucion?.score, 10) || 10);
  const nextConHpDelta = (nextConMod - baseConMod) * level;
  const dConHp = nextConHpDelta - (Number(prev.conHpDelta) || 0);
  let nextHpMax = Number.isFinite(parseInt(player.hp_max, 10)) ? parseInt(player.hp_max, 10) : 10;
  let nextHpCurrent = Number.isFinite(parseInt(player.hp_current, 10)) ? parseInt(player.hp_current, 10) : nextHpMax;
  if (dConHp !== 0) {
    nextHpMax = Math.max(1, nextHpMax + dConHp);
    if (dConHp > 0 && nextHpCurrent > 0) {
      nextHpCurrent = Math.min(nextHpMax, nextHpCurrent + dConHp);
    } else if (dConHp < 0) {
      nextHpCurrent = Math.min(nextHpMax, nextHpCurrent);
    }
  }

  // --- CA Delta (with safe initial baseline detection for existing characters) ---
  const dexMod = calcAttrMod('destreza', parseInt(nextAtributos.destreza?.score, 10) || 10);
  const activeArmorFormula = bestNormalArmor || bestUnarmoredArmor;
  let nextArmorFormulaDelta = 0;
  if (activeArmorFormula) {
    const effectiveDex = activeArmorFormula.usesDex
      ? (activeArmorFormula.dexCap !== null ? Math.min(dexMod, activeArmorFormula.dexCap) : dexMod)
      : 0;
    const armorAc = activeArmorFormula.base + effectiveDex;
    const unarmoredBase = 10 + dexMod;
    nextArmorFormulaDelta = armorAc - unarmoredBase;
  }

  const nextShieldBaseDelta = hasShield ? maxBaseShieldAc : 0;
  const nextTotalCaDelta = nextArmorFormulaDelta + nextShieldBaseDelta + flatCaSum;

  const currentCa = Number.isFinite(parseInt(player.ca, 10)) ? parseInt(player.ca, 10) : 10;
  let prevTotalCaDelta = Number(prev.totalCaDelta) || 0;

  // SAFE INITIAL BASELINE: if character has never been reconciled and already wears base armor
  // whose computed AC equals their saved player.ca (e.g. Azu CA 11 with Cuero, Avrylith CA 16 with Cuero),
  // assume that armor's formula AC was already baked into player.ca!
  if (isFirstInit && activeArmorFormula && nextArmorFormulaDelta !== 0) {
    const effectiveDex = activeArmorFormula.usesDex
      ? (activeArmorFormula.dexCap !== null ? Math.min(dexMod, activeArmorFormula.dexCap) : dexMod)
      : 0;
    const expectedArmorAc = activeArmorFormula.base + effectiveDex;
    if (currentCa === expectedArmorAc) {
      prevTotalCaDelta = nextArmorFormulaDelta;
    }
  }
  const nextCa = currentCa + (nextTotalCaDelta - prevTotalCaDelta);

  // --- Speed Delta ---
  const currentSpeed = Number.isFinite(parseInt(player.velocidad, 10)) ? parseInt(player.velocidad, 10) : 30;
  const baseSpeed = currentSpeed - (Number(prev.speedDelta) || 0);
  let targetSpeed = baseSpeed + speedFlatSum;
  if (speedFloor > 0 && targetSpeed < speedFloor) {
    targetSpeed = speedFloor;
  }
  const nextSpeedDelta = targetSpeed - baseSpeed;
  const nextSpeed = Math.max(0, baseSpeed + nextSpeedDelta);

  // --- Initiative & Passive Perception ---
  const nextInitOffset = (Number(player.iniciativa_offset) || 0) + (initSum - (Number(prev.initDelta) || 0));
  const nextPassivePercOffset = (Number(player.passive_perception_offset) || 0) + (passivePercSum - (Number(prev.passivePerceptionDelta) || 0));

  // --- Saving Throws ---
  const nextSalvaciones = {};
  const nextSavesDelta = {};
  const prevSavesProfGranted = new Set(Array.isArray(prev.savesProfGranted) ? prev.savesProfGranted : []);
  const nextSavesProfGranted = [];
  for (const attrKey of ATTRIBUTE_KEYS) {
    const existing = player.salvaciones?.[attrKey] || { prof: false, customOffset: 0 };
    const wantDelta = savesAllSum + (savesSpecific[attrKey] || 0);
    const prevDelta = Number(prev.savesDelta?.[attrKey]) || 0;
    let nextProf = Boolean(existing.prof);
    if (savesProfSet.has(attrKey) && !nextProf) {
      nextProf = true;
      nextSavesProfGranted.push(attrKey);
    } else if (savesProfSet.has(attrKey) && prevSavesProfGranted.has(attrKey)) {
      nextSavesProfGranted.push(attrKey);
    } else if (!savesProfSet.has(attrKey) && prevSavesProfGranted.has(attrKey)) {
      nextProf = false;
    }
    if (wantDelta !== 0) nextSavesDelta[attrKey] = wantDelta;
    nextSalvaciones[attrKey] = {
      ...existing,
      prof: nextProf,
      customOffset: (Number(existing.customOffset) || 0) + (wantDelta - prevDelta)
    };
  }

  // --- Skills ---
  const nextHabilidades = {};
  const nextSkillsDelta = {};
  const prevSkillsProfGranted = new Set(Array.isArray(prev.skillsProfGranted) ? prev.skillsProfGranted : []);
  const nextSkillsProfGranted = [];
  for (const skillKey of SKILL_KEYS) {
    const existing = player.habilidades?.[skillKey] || { prof: false, customOffset: 0 };
    const wantDelta = skillsAllSum + (skillsSpecific[skillKey] || 0);
    const prevDelta = Number(prev.skillsDelta?.[skillKey]) || 0;
    let nextProf = Boolean(existing.prof);
    if (skillsProfSet.has(skillKey) && !nextProf) {
      nextProf = true;
      nextSkillsProfGranted.push(skillKey);
    } else if (skillsProfSet.has(skillKey) && prevSkillsProfGranted.has(skillKey)) {
      nextSkillsProfGranted.push(skillKey);
    } else if (!skillsProfSet.has(skillKey) && prevSkillsProfGranted.has(skillKey)) {
      nextProf = false;
    }
    if (wantDelta !== 0) nextSkillsDelta[skillKey] = wantDelta;
    nextHabilidades[skillKey] = {
      ...existing,
      prof: nextProf,
      customOffset: (Number(existing.customOffset) || 0) + (wantDelta - prevDelta)
    };
  }

  // --- Magic (Spell Save DC & Spell Attack Bonus) ---
  const nextMagic = player.magic ? { ...player.magic } : {};
  const dSpellDc = spellDcSum - (Number(prev.spellDcDelta) || 0);
  const dSpellAtk = spellAtkSum - (Number(prev.spellAttackDelta) || 0);
  if (dSpellDc !== 0) {
    const curDc = Number.isFinite(parseInt(nextMagic.spell_save_dc, 10)) ? parseInt(nextMagic.spell_save_dc, 10) : 10;
    nextMagic.spell_save_dc = curDc + dSpellDc;
  }
  if (dSpellAtk !== 0) {
    const curAtk = parseSignedInt(nextMagic.spell_attack_bonus, 2);
    nextMagic.spell_attack_bonus = formatSigned(curAtk + dSpellAtk);
  }

  // --- Attacks (auto-add equipped weapons, apply/revert magic & global bonuses) ---
  const profNum = parseSignedInt(player.prof_bonus, 2);
  const strMod = calcAttrMod('fuerza', parseInt(nextAtributos.fuerza?.score, 10) || 10);
  const curDexMod = calcAttrMod('destreza', parseInt(nextAtributos.destreza?.score, 10) || 10);

  let nextAtaques = Array.isArray(player.ataques)
    ? player.ataques.map((a) => (a && typeof a === 'object' ? { ...a } : {}))
    : [];

  // Remove auto-created weapon attacks whose weapon is no longer equipped
  nextAtaques = nextAtaques.filter((a) => {
    if (!a.autoEquippedKey) return true;
    return equippedWeaponMap.has(a.autoEquippedKey);
  });

  // Add newly equipped weapons if not already in attacks list
  for (const [wKey, { entry, passives }] of equippedWeaponMap.entries()) {
    const exists = nextAtaques.some((a) => {
      if (a.autoEquippedKey === wKey) return true;
      const aNorm = normalizeItemLookupKey(a.nombre || a.name || '');
      return aNorm === wKey;
    });
    if (!exists) {
      const wep = passives.weaponAttack;
      const abilityMod = wep.finesse
        ? Math.max(strMod, curDexMod)
        : (wep.ranged ? curDexMod : strMod);
      const totalAtk = profNum + abilityMod + (wep.bonus || 0);
      const rawDice = String(wep.damageDice || '1d8 cortante').trim();
      const diceMatch = rawDice.match(/^(\d+d\d+)(.*)$/i);
      const flatDmgMod = abilityMod + (wep.bonus || 0);
      const modPart = flatDmgMod > 0 ? `+${flatDmgMod}` : (flatDmgMod < 0 ? String(flatDmgMod) : '');
      const baseDmg = diceMatch ? `${diceMatch[1]}${modPart}${diceMatch[2] ? ` ${diceMatch[2].trim()}` : ''}` : rawDice;
      const fullDmg = wep.extraDamage ? `${baseDmg} ${wep.extraDamage}` : baseDmg;
      nextAtaques.push({
        nombre: entry.name,
        name: entry.name,
        bono: formatSigned(totalAtk),
        bonus: formatSigned(totalAtk),
        dano: fullDmg.trim(),
        damage: fullDmg.trim(),
        type: 'Equipo',
        autoEquippedKey: wKey,
        appliedEqAtkDelta: 0,
        appliedEqDmgDelta: 0
      });
    }
  }

  // Apply / revert global melee damage, global attack bonuses, and specific magic weapon bonuses on pre-existing attacks
  nextAtaques = nextAtaques.map((atk) => {
    const isEmpty = !String(atk.nombre || atk.name || '').trim() && !String(atk.dano || atk.damage || '').trim();
    if (isEmpty) return atk;
    const isRanged = /arco|ballesta|honda|dardo|distancia/i.test(`${atk.nombre || atk.name || ''} ${atk.type || ''}`);
    const matchedEquippedWep = !atk.autoEquippedKey
      ? equippedWeaponMap.get(normalizeItemLookupKey(atk.nombre || atk.name || ''))
      : null;
    const specificWepBonus = Number(matchedEquippedWep?.passives?.weaponAttack?.bonus) || 0;
    const targetAtkDelta = globalAtkBonusSum + specificWepBonus;
    const targetDmgDelta = (isRanged ? 0 : globalMeleeDmgSum) + specificWepBonus;
    const prevAtkDelta = Number(atk.appliedEqAtkDelta) || 0;
    const prevDmgDelta = Number(atk.appliedEqDmgDelta) || 0;
    const dAtk = targetAtkDelta - prevAtkDelta;
    const dDmg = targetDmgDelta - prevDmgDelta;
    if (dAtk === 0 && dDmg === 0) return atk;

    const updated = { ...atk };
    if (dAtk !== 0) {
      const curBono = parseSignedInt(updated.bono !== undefined ? updated.bono : updated.bonus, 0);
      const newBono = formatSigned(curBono + dAtk);
      updated.bono = newBono;
      updated.bonus = newBono;
      updated.appliedEqAtkDelta = targetAtkDelta;
    }
    if (dDmg !== 0) {
      const rawDano = String(updated.dano || updated.damage || '').trim();
      const dm = rawDano.match(/^(\d+d\d+(?:\s*[+-]\s*(?:FL|FUE|FUERZA|STR|DES|DESTREZA|DEX|CON|INT|SAB|WIS|CAR|CHA|BEL|BELLEZA))?)(\s*[+-]\s*\d+)?(.*)$/i);
      if (dm) {
        const curFlat = dm[2] ? parseInt(dm[2].replace(/\s+/g, ''), 10) : 0;
        const nextFlat = curFlat + dDmg;
        const flatStr = nextFlat > 0 ? `+${nextFlat}` : (nextFlat < 0 ? String(nextFlat) : '');
        const newDano = `${dm[1]}${flatStr}${dm[3] || ''}`.trim();
        updated.dano = newDano;
        updated.damage = newDano;
        updated.appliedEqDmgDelta = targetDmgDelta;
      }
    }
    return updated;
  });

  // --- Rasgos & Competencias blocks ---
  const nextRasgos = replaceDelimitedSection(player.rasgos, PASIVAS_BLOCK_START, Array.from(traitNotesSet));
  const nextComps = replaceDelimitedSection(player.competencias_idiomas, COMP_BLOCK_START, Array.from(profNotesSet));

  // --- Build human-readable summary badges ---
  const badges = [];
  if (nextTotalCaDelta !== 0) badges.push(`🛡️ ${formatSigned(nextTotalCaDelta)} CA`);
  for (const [k, v] of Object.entries(nextAttrsDelta)) {
    if (v) badges.push(`💪 ${formatSigned(v)} ${ATTR_ES_LABELS[k] || k}`);
  }
  if (nextConHpDelta !== 0) badges.push(`❤️ ${formatSigned(nextConHpDelta)} PG Máx`);
  if (savesAllSum !== 0) badges.push(`🎲 ${formatSigned(savesAllSum)} Salvaciones`);
  if (skillsAllSum !== 0) badges.push(`🎯 ${formatSigned(skillsAllSum)} Habilidades`);
  const nonUniformSkills = {};
  for (const [k, v] of Object.entries(nextSkillsDelta)) {
    const diff = v - skillsAllSum;
    if (diff !== 0) nonUniformSkills[k] = diff;
  }
  for (const [k, v] of Object.entries(nonUniformSkills)) {
    badges.push(`✨ ${formatSigned(v)} ${SKILL_ES_LABELS[k] || k}`);
  }
  if (passivePercSum !== 0) badges.push(`👁️ ${formatSigned(passivePercSum)} Perc. Pasiva`);
  if (initSum !== 0) badges.push(`⚡ ${formatSigned(initSum)} Iniciativa`);
  if (nextSpeedDelta !== 0) badges.push(`🏃 ${formatSigned(nextSpeedDelta)} pies Vel.`);
  if (spellDcSum !== 0) badges.push(`🔮 ${formatSigned(spellDcSum)} CD Conj.`);
  if (spellAtkSum !== 0) badges.push(`✨ ${formatSigned(spellAtkSum)} Atq. Conj.`);
  if (globalMeleeDmgSum !== 0) badges.push(`⚔️ ${formatSigned(globalMeleeDmgSum)} Daño c/c`);
  if (globalAtkBonusSum !== 0) badges.push(`🎯 ${formatSigned(globalAtkBonusSum)} Ataque`);

  const nextLedger = {
    version: 1,
    totalCaDelta: nextTotalCaDelta,
    armorFormulaDelta: nextArmorFormulaDelta,
    shieldBaseDelta: nextShieldBaseDelta,
    flatCaDelta: flatCaSum,
    attrsDelta: nextAttrsDelta,
    conHpDelta: nextConHpDelta,
    savesDelta: nextSavesDelta,
    savesProfGranted: nextSavesProfGranted,
    skillsDelta: nextSkillsDelta,
    skillsProfGranted: nextSkillsProfGranted,
    initDelta: initSum,
    speedDelta: nextSpeedDelta,
    passivePerceptionDelta: passivePercSum,
    spellDcDelta: spellDcSum,
    spellAttackDelta: spellAtkSum,
    globalMeleeDamageDelta: globalMeleeDmgSum,
    globalAttackBonusDelta: globalAtkBonusSum,
    activeSummaryBadges: badges,
    equippedItemsMeta,
    situationalToggles: situationalToggles.map(({ id, itemName, label, active }) => ({
      id,
      itemName,
      label,
      active
    }))
  };

  return {
    ...player,
    atributos: nextAtributos,
    hp_max: nextHpMax,
    hp_current: nextHpCurrent,
    ca: nextCa,
    velocidad: nextSpeed,
    iniciativa_offset: nextInitOffset,
    passive_perception_offset: nextPassivePercOffset,
    salvaciones: nextSalvaciones,
    habilidades: nextHabilidades,
    magic: nextMagic,
    ataques: nextAtaques,
    rasgos: nextRasgos,
    competencias_idiomas: nextComps,
    equipped_situational_active: nextSituationalActive,
    equipment_passive_state: nextLedger
  };
}

/**
 * Prevents double-applying equipment deltas when a remote (non-bench) PLAYER sends
 * a PUT /api/players/:id containing both client-reconciled allowedFields (velocidad,
 * iniciativa_offset, magic, ataques) and restricted fields (ca, atributos, salvaciones,
 * habilidades, equipment_passive_state) that the server ignored.
 */
export function revertClientEquipmentDeltasForPlayerRole(serverPlayer, updates, clientLedger) {
  if (!clientLedger || typeof clientLedger !== 'object') return updates;
  const serverLedger = (serverPlayer?.equipment_passive_state && typeof serverPlayer.equipment_passive_state === 'object')
    ? serverPlayer.equipment_passive_state
    : createEmptyLedger();

  const adjusted = { ...updates };

  if (adjusted.velocidad !== undefined) {
    const dSpeed = (Number(clientLedger.speedDelta) || 0) - (Number(serverLedger.speedDelta) || 0);
    if (dSpeed !== 0) {
      adjusted.velocidad = Math.max(0, (parseInt(adjusted.velocidad, 10) || 0) - dSpeed);
    }
  }
  if (adjusted.iniciativa_offset !== undefined) {
    const dInit = (Number(clientLedger.initDelta) || 0) - (Number(serverLedger.initDelta) || 0);
    if (dInit !== 0) {
      adjusted.iniciativa_offset = (Number(adjusted.iniciativa_offset) || 0) - dInit;
    }
  }
  if (adjusted.magic && typeof adjusted.magic === 'object') {
    const dDc = (Number(clientLedger.spellDcDelta) || 0) - (Number(serverLedger.spellDcDelta) || 0);
    const dAtk = (Number(clientLedger.spellAttackDelta) || 0) - (Number(serverLedger.spellAttackDelta) || 0);
    if (dDc !== 0 || dAtk !== 0) {
      const m = { ...adjusted.magic };
      if (dDc !== 0) {
        m.spell_save_dc = (parseInt(m.spell_save_dc, 10) || 10) - dDc;
      }
      if (dAtk !== 0) {
        m.spell_attack_bonus = formatSigned(parseSignedInt(m.spell_attack_bonus, 2) - dAtk);
      }
      adjusted.magic = m;
    }
  }

  return adjusted;
}

export default {
  parseEquippedSlots,
  isItemNameEquipped,
  buildEquipmentCatalogContext,
  extractItemPassives,
  formatItemPassiveSummary,
  getItemPassivePreview,
  reconcileEquipmentPassives,
  revertClientEquipmentDeltasForPlayerRole
};
