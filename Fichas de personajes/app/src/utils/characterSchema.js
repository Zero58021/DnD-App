// characterSchema.js
// Complete character schema and normalization helper for persistence, import, and JSON export.

export const ATTRIBUTE_KEYS = [
  'fuerza',
  'destreza',
  'constitucion',
  'inteligencia',
  'sabiduria',
  'carisma',
  'belleza'
];

export const SAVING_THROW_KEYS = [...ATTRIBUTE_KEYS];

export const SKILL_KEYS = [
  'acrobacias',
  'atletismo',
  'arcano',
  'engano',
  'historia',
  'interpretacion',
  'intimidacion',
  'investigacion',
  'juego_manos',
  'medicina',
  'naturaleza',
  'percepcion',
  'perspicacia',
  'persuasion',
  'religion',
  'sigilo',
  'supervivencia',
  'trato_animales'
];

export const EQUIPMENT_SLOT_KEYS = [
  'casco',
  'capa',
  'pechera',
  'ropa',
  'amuleto',
  'guantes',
  'anillos',
  'pierna',
  'botas',
  'armas',
  'mascotas'
];

export const STORY_DETAIL_KEYS = [
  // Datos físicos y personales
  'alineamiento',
  'edad',
  'altura',
  'peso',
  'ojos',
  'pelo',
  'piel',
  'cumple',
  'signo',
  // Rasgos de rol (D&D)
  'personalidad',
  'ideales',
  'vinculos',
  'defectos',
  // Psicología, gustos y aspiraciones
  'virtudes',
  'debilidades',
  'aficiones',
  'habilidad',
  'gustos',
  'desagrado',
  'miedos',
  'suenos',
  'metas',
  'datos_extra'
];

export const STICKER_LAYER_KEYS = [
  'principal_stickers',
  'spellbook_stickers',
  'equipamiento_stickers',
  'story_stickers',
  'personal_notes_stickers',
  'rasgos_stickers'
];

export const COIN_KEYS = ['ppt', 'po', 'pe', 'pp', 'pc'];

function computeAttrMod(attrKey, scoreVal) {
  const isBelleza = attrKey === 'belleza';
  const fallback = isBelleza ? 50 : 10;
  const parsed = parseInt(scoreVal, 10);
  const num = Number.isFinite(parsed) ? parsed : fallback;
  const modNum = isBelleza ? Math.floor((num - 50) / 10) : Math.floor((num - 10) / 2);
  return modNum >= 0 ? `+${modNum}` : String(modNum);
}

export function normalizeSpellEntry(sp) {
  if (!sp) return null;
  if (typeof sp === 'string') {
    return {
      name: sp,
      prepared: false,
      innate: false,
      free_casts_long_rest: 0,
      free_casts_expended: 0,
      desc: '',
      casting_time: '1 Acción',
      range: 'Toque',
      components: 'V, S',
      duration: 'Instantáneo',
      concentration: false,
      ritual: false,
      school: 'Evocación'
    };
  }
  if (typeof sp !== 'object') return null;

  return {
    ...sp,
    name: String(sp.name || 'Conjuro'),
    prepared: Boolean(sp.prepared),
    innate: Boolean(sp.innate),
    free_casts_long_rest: Number(sp.free_casts_long_rest) || 0,
    free_casts_expended: Number(sp.free_casts_expended) || 0,
    desc: sp.desc !== undefined && sp.desc !== null ? String(sp.desc) : '',
    casting_time: sp.casting_time !== undefined && sp.casting_time !== null ? String(sp.casting_time) : '1 Acción',
    range: sp.range !== undefined && sp.range !== null ? String(sp.range) : 'Toque',
    components: sp.components !== undefined && sp.components !== null ? String(sp.components) : 'V, S',
    duration: sp.duration !== undefined && sp.duration !== null ? String(sp.duration) : 'Instantáneo',
    concentration: Boolean(sp.concentration),
    ritual: Boolean(sp.ritual),
    school: sp.school !== undefined && sp.school !== null ? String(sp.school) : 'Evocación'
  };
}

export function normalizeMagicStructure(rawMagic = {}, rawPlayer = {}) {
  const safeMagic = rawMagic && typeof rawMagic === 'object' ? rawMagic : {};
  const baseSpells = safeMagic.spells && typeof safeMagic.spells === 'object' ? safeMagic.spells : {};

  const rawCantrips = Array.isArray(baseSpells[0])
    ? baseSpells[0]
    : (Array.isArray(baseSpells['0']) ? baseSpells['0'] : []);

  const spells = {
    0: rawCantrips.map(normalizeSpellEntry).filter(Boolean)
  };

  for (let i = 1; i <= 9; i++) {
    const src = baseSpells[i] || baseSpells[String(i)] || {};
    const rawList = Array.isArray(src) ? src : (Array.isArray(src.list) ? src.list : []);
    spells[i] = {
      slots_max: Number(src?.slots_max) || 0,
      slots_expended: Number(src?.slots_expended) || 0,
      list: rawList.map(normalizeSpellEntry).filter(Boolean)
    };
  }

  const parsedSaveDc = parseInt(safeMagic.spell_save_dc, 10);
  const kiMax = safeMagic.ki_max !== undefined && safeMagic.ki_max !== null
    ? (Number(safeMagic.ki_max) || 0)
    : (Number(rawPlayer?.ki_max) || 0);
  const kiCurrent = safeMagic.ki_current !== undefined && safeMagic.ki_current !== null
    ? (Number(safeMagic.ki_current) || 0)
    : (Number(rawPlayer?.ki_current) || 0);

  return {
    ...safeMagic,
    spell_class: safeMagic.spell_class !== undefined && safeMagic.spell_class !== null ? String(safeMagic.spell_class) : '',
    spell_ability: safeMagic.spell_ability !== undefined && safeMagic.spell_ability !== null ? String(safeMagic.spell_ability) : '',
    spell_save_dc: Number.isFinite(parsedSaveDc) ? parsedSaveDc : 10,
    spell_attack_bonus: safeMagic.spell_attack_bonus !== undefined && safeMagic.spell_attack_bonus !== null
      ? String(safeMagic.spell_attack_bonus)
      : '+2',
    pact_slots_max: Number(safeMagic.pact_slots_max) || 0,
    pact_slots_expended: Number(safeMagic.pact_slots_expended) || 0,
    pact_slot_level: safeMagic.pact_slot_level || '1º Nivel',
    ki_max: kiMax,
    ki_current: kiCurrent,
    spells
  };
}

function normalizeItemList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter(item => item !== null && item !== undefined)
    .map(item => {
      if (typeof item === 'string') {
        return { name: item, qty: 1, desc: '', image: null };
      }
      if (typeof item !== 'object') return null;
      const parsedQty = Number(item.qty);
      return {
        ...item,
        name: String(item.name || ''),
        qty: Number.isFinite(parsedQty) ? parsedQty : 1,
        desc: item.desc !== undefined && item.desc !== null ? String(item.desc) : '',
        image: item.image ?? null
      };
    })
    .filter(Boolean);
}

function normalizeAttacksList(ataques) {
  if (!Array.isArray(ataques)) return [];
  return ataques
    .filter(a => a && typeof a === 'object')
    .map(a => {
      const nombre = a.nombre !== undefined && a.nombre !== null ? String(a.nombre) : String(a.name || '');
      const bono = a.bono !== undefined && a.bono !== null
        ? String(a.bono)
        : (a.bonus !== undefined && a.bonus !== null ? String(a.bonus) : '');
      const dano = a.dano !== undefined && a.dano !== null ? String(a.dano) : String(a.damage || '');
      return {
        ...a,
        nombre,
        name: nombre,
        bono,
        bonus: bono,
        dano,
        damage: dano,
        type: a.type !== undefined && a.type !== null ? String(a.type) : ''
      };
    });
}

function normalizeCheckMap(rawMap, keys) {
  const safeMap = rawMap && typeof rawMap === 'object' ? rawMap : {};
  const result = {};
  for (const key of keys) {
    const entry = safeMap[key] && typeof safeMap[key] === 'object' ? safeMap[key] : {};
    result[key] = {
      prof: Boolean(entry.prof),
      customOffset: Number(entry.customOffset) || 0
    };
  }
  return result;
}

/**
 * Normalizes a character object so ALL tabs and sections are always present and well-formed:
 * header/identity, main sheet, attacks, inventory/equipment, equipment slots, story + 23 story_details,
 * personal notes, images, all 6 sticker layers, and full spellbook/magic structure.
 */
export function normalizeCharacter(raw = {}, options = {}) {
  const {
    keepId = true,
    generateId = false,
    idx = 0,
    targetGroup = null,
    overrideBench = undefined,
    defaultName = 'Nuevo Personaje',
    defaultClase = 'Aventurero'
  } = options;

  const safeRaw = raw && typeof raw === 'object' ? raw : {};

  const parsedLevel = parseInt(safeRaw.nivel, 10);
  const lvl = Math.min(20, Math.max(1, Number.isFinite(parsedLevel) ? parsedLevel : 1));

  const parsedHpMax = parseInt(safeRaw.hp_max, 10);
  const hpMax = Number.isFinite(parsedHpMax) ? parsedHpMax : 10;

  const parsedHpCurrent = parseInt(safeRaw.hp_current, 10);
  const hpCurrent = Number.isFinite(parsedHpCurrent) ? parsedHpCurrent : hpMax;

  const parsedXp = parseInt(safeRaw.xp, 10);
  const parsedCa = parseInt(safeRaw.ca, 10);
  const parsedHpTemp = parseInt(safeRaw.hp_temp, 10);
  const parsedHpTempMax = parseInt(safeRaw.hp_temp_max, 10);
  const parsedHitDiceCur = parseInt(safeRaw.hit_dice_current, 10);
  const parsedSpeed = parseInt(safeRaw.velocidad, 10);

  const isBench = overrideBench !== undefined ? Boolean(overrideBench) : Boolean(safeRaw.inBench);

  const rawAttrs = safeRaw.atributos && typeof safeRaw.atributos === 'object' ? safeRaw.atributos : {};
  const atributos = {};
  for (const key of ATTRIBUTE_KEYS) {
    const src = rawAttrs[key] && typeof rawAttrs[key] === 'object' ? rawAttrs[key] : {};
    const defaultScore = key === 'belleza' ? '50' : '10';
    const hasScore = src.score !== undefined && src.score !== null && src.score !== '';
    const score = hasScore ? String(src.score) : defaultScore;
    const mod = (src.mod !== undefined && src.mod !== null && src.mod !== '')
      ? String(src.mod)
      : computeAttrMod(key, score);
    atributos[key] = { score, mod };
  }

  const salvaciones = normalizeCheckMap(safeRaw.salvaciones, SAVING_THROW_KEYS);
  const habilidades = normalizeCheckMap(safeRaw.habilidades, SKILL_KEYS);

  const rawMoney = safeRaw.money && typeof safeRaw.money === 'object' ? safeRaw.money : {};
  const money = {};
  for (const coin of COIN_KEYS) {
    money[coin] = Number(rawMoney[coin]) || 0;
  }

  const rawSlots = safeRaw.equipamiento_slots && typeof safeRaw.equipamiento_slots === 'object'
    ? safeRaw.equipamiento_slots
    : {};
  const equipamiento_slots = {};
  for (const slot of EQUIPMENT_SLOT_KEYS) {
    equipamiento_slots[slot] = rawSlots[slot] !== undefined && rawSlots[slot] !== null
      ? String(rawSlots[slot])
      : '';
  }

  const rawStoryDetails = safeRaw.story_details && typeof safeRaw.story_details === 'object'
    ? safeRaw.story_details
    : {};
  const story_details = {};
  for (const key of STORY_DETAIL_KEYS) {
    story_details[key] = rawStoryDetails[key] !== undefined && rawStoryDetails[key] !== null
      ? String(rawStoryDetails[key])
      : '';
  }

  const normalized = {
    ...safeRaw,
    name: String(safeRaw.name || defaultName).trim() || defaultName,
    clase: safeRaw.clase !== undefined && safeRaw.clase !== null && String(safeRaw.clase) !== ''
      ? String(safeRaw.clase)
      : defaultClase,
    subclase: safeRaw.subclase !== undefined && safeRaw.subclase !== null ? String(safeRaw.subclase) : '',
    nivel: lvl,
    xp: Number.isFinite(parsedXp) ? parsedXp : 0,
    raza: safeRaw.raza !== undefined && safeRaw.raza !== null ? String(safeRaw.raza) : '',
    origen: safeRaw.origen !== undefined && safeRaw.origen !== null ? String(safeRaw.origen) : '',
    group: targetGroup || safeRaw.group || 'Grupo Principal',
    owner: safeRaw.owner || null,
    inBench: isBench,
    benchStatus: safeRaw.benchStatus || (isBench ? 'reserve' : 'approved'),
    theme: safeRaw.theme || 'dark',
    sheet_background: safeRaw.sheet_background && typeof safeRaw.sheet_background === 'string'
      ? safeRaw.sheet_background
      : null,
    sheet_layouts: (safeRaw.sheet_layouts && typeof safeRaw.sheet_layouts === 'object' && !Array.isArray(safeRaw.sheet_layouts))
      ? safeRaw.sheet_layouts
      : {},
    avatar: safeRaw.avatar || null,

    ca: Number.isFinite(parsedCa) ? parsedCa : 10,
    iniciativa_offset: Number.isFinite(Number(safeRaw.iniciativa_offset)) ? Number(safeRaw.iniciativa_offset) : 0,
    passive_perception_offset: Number.isFinite(Number(safeRaw.passive_perception_offset)) ? Number(safeRaw.passive_perception_offset) : 0,
    equipped_situational_active: (safeRaw.equipped_situational_active && typeof safeRaw.equipped_situational_active === 'object' && !Array.isArray(safeRaw.equipped_situational_active))
      ? safeRaw.equipped_situational_active
      : {},
    equipment_passive_state: (safeRaw.equipment_passive_state && typeof safeRaw.equipment_passive_state === 'object' && !Array.isArray(safeRaw.equipment_passive_state))
      ? safeRaw.equipment_passive_state
      : null,
    death_saves: {
      successes: Math.min(3, Math.max(0, parseInt(safeRaw.death_saves?.successes, 10) || 0)),
      failures: Math.min(3, Math.max(0, parseInt(safeRaw.death_saves?.failures, 10) || 0))
    },
    condiciones: safeRaw.condiciones !== undefined && safeRaw.condiciones !== null ? String(safeRaw.condiciones) : '',
    hp_max: hpMax,
    hp_current: hpCurrent,
    hp_temp: Number.isFinite(parsedHpTemp) ? parsedHpTemp : 0,
    hp_temp_max: Number.isFinite(parsedHpTempMax) ? parsedHpTempMax : 0,
    hit_die: safeRaw.hit_die || '1d8',
    hit_dice_current: Number.isFinite(parsedHitDiceCur) ? parsedHitDiceCur : lvl,
    prof_bonus: safeRaw.prof_bonus !== undefined && safeRaw.prof_bonus !== null && String(safeRaw.prof_bonus) !== ''
      ? String(safeRaw.prof_bonus)
      : '+2',
    inspiracion: safeRaw.inspiracion !== undefined && safeRaw.inspiracion !== null ? String(safeRaw.inspiracion) : '0',
    reputacion: safeRaw.reputacion !== undefined && safeRaw.reputacion !== null ? String(safeRaw.reputacion) : '0',
    velocidad: Number.isFinite(parsedSpeed) ? parsedSpeed : 30,

    atributos,
    salvaciones,
    habilidades,
    money,

    ataques: normalizeAttacksList(safeRaw.ataques),
    ataques_notas: safeRaw.ataques_notas !== undefined && safeRaw.ataques_notas !== null ? String(safeRaw.ataques_notas) : '',
    equipamiento_slots,
    inventory: normalizeItemList(safeRaw.inventory),
    equipamiento: normalizeItemList(safeRaw.equipamiento),
    armas: normalizeItemList(safeRaw.armas),
    cart: Array.isArray(safeRaw.cart) ? safeRaw.cart : [],

    rasgos: safeRaw.rasgos !== undefined && safeRaw.rasgos !== null ? String(safeRaw.rasgos) : '',
    competencias_idiomas: safeRaw.competencias_idiomas !== undefined && safeRaw.competencias_idiomas !== null
      ? String(safeRaw.competencias_idiomas)
      : '',
    idiomas: safeRaw.idiomas !== undefined && safeRaw.idiomas !== null ? String(safeRaw.idiomas) : '',
    relaciones: safeRaw.relaciones !== undefined && safeRaw.relaciones !== null ? String(safeRaw.relaciones) : '',

    historia: safeRaw.historia !== undefined && safeRaw.historia !== null ? String(safeRaw.historia) : '',
    story_details,
    story_image: safeRaw.story_image || null,
    story_images: Array.isArray(safeRaw.story_images) ? safeRaw.story_images.filter(Boolean) : [],
    personal_notes: safeRaw.personal_notes !== undefined && safeRaw.personal_notes !== null
      ? String(safeRaw.personal_notes)
      : '',

    magic: normalizeMagicStructure(safeRaw.magic, safeRaw)
  };

  for (const layerKey of STICKER_LAYER_KEYS) {
    normalized[layerKey] = Array.isArray(safeRaw[layerKey]) ? safeRaw[layerKey] : [];
  }

  if (keepId) {
    if (safeRaw.id) {
      normalized.id = safeRaw.id;
    } else if (generateId) {
      normalized.id = `p${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
    }
  } else {
    delete normalized.id;
  }

  return normalized;
}

export default {
  ATTRIBUTE_KEYS,
  SAVING_THROW_KEYS,
  SKILL_KEYS,
  EQUIPMENT_SLOT_KEYS,
  STORY_DETAIL_KEYS,
  STICKER_LAYER_KEYS,
  COIN_KEYS,
  normalizeSpellEntry,
  normalizeMagicStructure,
  normalizeCharacter
};
