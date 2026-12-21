// levelUpHelper.js
// Non-invasive automatic progression helper for character level up

import { getEligibleInnateSpells, injectInnateSpells, getClassSpeedBonus } from './passivesHelper.js';

export function getProficiencyBonus(level) {
  const lvl = parseInt(level) || 1;
  if (lvl <= 4) return '+2';
  if (lvl <= 8) return '+3';
  if (lvl <= 12) return '+4';
  if (lvl <= 16) return '+5';
  return '+6';
}

const CLASS_NAME_MAP = {
  'artífice': 'artificer',
  'artifice': 'artificer',
  'artificer': 'artificer',
  'bárbaro': 'barbarian',
  'barbaro': 'barbarian',
  'barbarian': 'barbarian',
  'bardo': 'bard',
  'bard': 'bard',
  'cazador de sangre': 'blood_hunter',
  'blood hunter': 'blood_hunter',
  'blood_hunter': 'blood_hunter',
  'clérigo': 'cleric',
  'clerigo': 'cleric',
  'cleric': 'cleric',
  'druida': 'druid',
  'druid': 'druid',
  'guerrero': 'fighter',
  'fighter': 'fighter',
  'místico': 'mystic',
  'mistico': 'mystic',
  'mystic': 'mystic',
  'monje': 'monk',
  'monk': 'monk',
  'paladín': 'paladin',
  'paladin': 'paladin',
  'explorador': 'ranger',
  'ranger': 'ranger',
  'pícaro': 'rogue',
  'picaro': 'rogue',
  'rogue': 'rogue',
  'hechicero': 'sorcerer',
  'sorcerer': 'sorcerer',
  'brujo': 'warlock',
  'warlock': 'warlock',
  'mago': 'wizard',
  'wizard': 'wizard'
};

export function identifyClassId(classString) {
  if (!classString || typeof classString !== 'string') return null;
  const lower = classString.toLowerCase();
  for (const [key, id] of Object.entries(CLASS_NAME_MAP)) {
    if (lower.includes(key)) return id;
  }
  return null;
}

/**
 * Handles non-invasive level change:
 * - Updates prof_bonus
 * - Appends new level features to player.rasgos without overwriting
 * - Updates spell slots max for spellcasters if applicable
 */
export function applyLevelUp(player, newLevel, classData = null, subclassData = null) {
  const oldLevel = parseInt(player.nivel) || 1;
  const targetLevel = Math.min(20, Math.max(1, parseInt(newLevel) || 1));
  const newProf = getProficiencyBonus(targetLevel);

  let updatedRasgos = player.rasgos || '';
  let updatedMagic = player.magic ? { ...player.magic } : null;
  const parsedHpMax = parseInt(player.hp_max, 10);
  let updatedHpMax = Number.isFinite(parsedHpMax) ? parsedHpMax : 10;
  const parsedHpCur = parseInt(player.hp_current, 10);
  let updatedHpCurrent = Number.isFinite(parsedHpCur) ? parsedHpCur : updatedHpMax;
  const baseHitDice = player.hit_dice_current !== undefined ? (parseInt(player.hit_dice_current, 10) || 0) : oldLevel;
  let updatedHitDiceCurrent = baseHitDice;

  const isToughDwarf =
    ((player.raza && /enano|dwarf/i.test(player.raza) && !/montaña|mountain|duergar/i.test(player.raza)) ||
      (player.rasgos && /dureza enana|dwarven toughness/i.test(player.rasgos)));
  const hasTough = Boolean(player.rasgos && /(?:dote.*(?:duro|tough)|(?:duro|tough).*dote)/i.test(player.rasgos));

  if (targetLevel > oldLevel) {
    const deltaLevel = targetLevel - oldLevel;
    updatedHitDiceCurrent = Math.min(targetLevel, baseHitDice + deltaLevel);

    if (identifyClassId(player.clase) === 'monk') {
      if (!updatedMagic) updatedMagic = {};
      const prevKiMax = Number(updatedMagic.ki_max) > 0 ? Number(updatedMagic.ki_max) : oldLevel;
      const prevKiCur = updatedMagic.ki_current !== undefined && updatedMagic.ki_current !== null
        ? (Number(updatedMagic.ki_current) > 0 ? Number(updatedMagic.ki_current) : (prevKiMax === oldLevel && updatedMagic.ki_max === 0 ? oldLevel : 0))
        : prevKiMax;
      updatedMagic.ki_max = targetLevel;
      updatedMagic.ki_current = Math.min(targetLevel, prevKiCur + deltaLevel);
    }

    // Pasiva HP: Dureza Enana (+1 PG por nivel ganado)
    if (isToughDwarf) {
      updatedHpMax += deltaLevel * 1;
      if (updatedHpCurrent > 0) updatedHpCurrent += deltaLevel * 1;
    }

    // Pasiva HP: Dote Duro / Tough (+2 PG por nivel ganado)
    if (hasTough) {
      updatedHpMax += deltaLevel * 2;
      if (updatedHpCurrent > 0) updatedHpCurrent += deltaLevel * 2;
    }

    // Desbloqueo de Conjuros Innatos por nivel — solo comprobando player.raza para evitar falsos positivos en rasgos/subclases
    const speciesMatch = `${player.raza || ''}`.toLowerCase();
    const speciesAliasPairs = [
      ['drow', 'drow'], ['high_elf', 'alto elfo'], ['wood_elf', 'elfo de los bosques'],
      ['infernal', 'legado infernal'], ['abyssal', 'legado abisal'], ['chthonic', 'legado ctónico'],
      ['fairy', 'hada'], ['firbolg', 'firbolg'], ['githyanki', 'githyanki'], ['githzerai', 'githzerai'],
      ['pallid_elf', 'elfo pálido'], ['duergar', 'duergar'], ['deep_gnome', 'svirfneblin'],
      ['air_genasi', 'genasí de aire'], ['earth_genasi', 'genasí de tierra'],
      ['fire_genasi', 'genasí de fuego'], ['water_genasi', 'genasí de agua']
    ];
    for (const [k, aliasEs] of speciesAliasPairs) {
      if (speciesMatch.includes(k) || speciesMatch.includes(aliasEs)) {
        const eligible = getEligibleInnateSpells(k, null, targetLevel);
        if (eligible.length > 0) {
          updatedMagic = injectInnateSpells(updatedMagic, eligible);
        }
      }
    }
  } else if (targetLevel < oldLevel) {
    const deltaDown = oldLevel - targetLevel;
    updatedHitDiceCurrent = Math.min(targetLevel, baseHitDice);
    if (identifyClassId(player.clase) === 'monk') {
      if (!updatedMagic) updatedMagic = {};
      updatedMagic.ki_max = targetLevel;
      updatedMagic.ki_current = Math.min(targetLevel, Number(updatedMagic.ki_current) || 0);
    }
    if (isToughDwarf) {
      updatedHpMax = Math.max(1, updatedHpMax - deltaDown);
      updatedHpCurrent = Math.min(updatedHpCurrent, updatedHpMax);
    }
    if (hasTough) {
      updatedHpMax = Math.max(1, updatedHpMax - deltaDown * 2);
      updatedHpCurrent = Math.min(updatedHpCurrent, updatedHpMax);
    }
  }

  if (classData && classData.progression_table && targetLevel > oldLevel) {
    const newFeaturesToAdd = [];

    for (let lvl = oldLevel + 1; lvl <= targetLevel; lvl++) {
      const row = classData.progression_table.find(r => r.level === lvl);
      if (row && Array.isArray(row.features)) {
        for (const feat of row.features) {
          const featName = typeof feat === 'string' ? feat : (feat.es || feat.name?.es || feat.name || '');
          if (featName && !updatedRasgos.toLowerCase().includes(featName.toLowerCase())) {
            newFeaturesToAdd.push(`• Nivel ${lvl}: ${featName}`);
          }
        }
      }

      // Update spell slots if caster
      if (row && row.spell_slots && updatedMagic && updatedMagic.spells) {
        const updatedSpells = { ...updatedMagic.spells };
        for (const [slotLvl, maxSlots] of Object.entries(row.spell_slots)) {
          const sNum = parseInt(slotLvl);
          if (sNum >= 1 && sNum <= 9) {
            const currentLevelData = updatedSpells[sNum] || { slots_max: 0, slots_expended: 0, list: [] };
            updatedSpells[sNum] = {
              ...currentLevelData,
              slots_max: Math.max(currentLevelData.slots_max || 0, maxSlots)
            };
          }
        }
        updatedMagic.spells = updatedSpells;
      }

      // Update Warlock Pact Magic slots from progression resources
      if (row && row.resources && (row.resources.pact_slots_max !== undefined || row.resources.pact_slot_level !== undefined)) {
        if (!updatedMagic) updatedMagic = {};
        if (row.resources.pact_slots_max !== undefined) {
          updatedMagic.pact_slots_max = Math.max(updatedMagic.pact_slots_max || 0, Number(row.resources.pact_slots_max) || 0);
        }
        if (row.resources.pact_slot_level !== undefined) {
          const pLvl = parseInt(row.resources.pact_slot_level, 10);
          if (Number.isFinite(pLvl) && pLvl >= 1 && pLvl <= 5) {
            updatedMagic.pact_slot_level = `${pLvl}º Nivel`;
          } else if (typeof row.resources.pact_slot_level === 'string' && row.resources.pact_slot_level) {
            updatedMagic.pact_slot_level = row.resources.pact_slot_level;
          }
        }
      }
    }

    if (newFeaturesToAdd.length > 0) {
      const block = `\n\n[Progresión de ${classData.name?.es || classData.name || 'Clase'}]:\n` + newFeaturesToAdd.join('\n');
      updatedRasgos = (updatedRasgos + block).trim();
    }
  }

  // Desbloqueo de rasgos de subclase por nivel si hay datos de subclase
  if (subclassData && Array.isArray(subclassData.features) && targetLevel > oldLevel) {
    const newSubclassFeatures = [];
    for (let lvl = oldLevel + 1; lvl <= targetLevel; lvl++) {
      const feats = subclassData.features.filter(f => (f.level || 3) === lvl);
      for (const f of feats) {
        const featName = f.name?.es || f.name || '';
        const featDesc = f.description?.es || f.description || '';
        if (featName && !updatedRasgos.toLowerCase().includes(featName.toLowerCase())) {
          newSubclassFeatures.push(`• Nivel ${lvl} (${subclassData.name?.es || subclassData.name}): ${featName} - ${featDesc}`);
        }
      }
    }
    if (newSubclassFeatures.length > 0) {
      updatedRasgos = (updatedRasgos + '\n\n' + newSubclassFeatures.join('\n')).trim();
    }
  }

  const effectiveClass = classData?.name?.es || classData?.name || player.clase || '';
  const oldSpeedBonus = getClassSpeedBonus(effectiveClass, oldLevel);
  const newSpeedBonus = getClassSpeedBonus(effectiveClass, targetLevel);
  const currSpeed = parseInt(player.velocidad);
  const fallbackSpeed = parseInt(player.velocidad_base) || 30;
  const updatedVelocidad = Math.max(0, (Number.isFinite(currSpeed) ? currSpeed : fallbackSpeed) + (newSpeedBonus - oldSpeedBonus));

  return {
    ...player,
    nivel: targetLevel,
    prof_bonus: newProf,
    hp_max: updatedHpMax,
    hp_current: updatedHpCurrent,
    hit_dice_current: updatedHitDiceCurrent,
    velocidad: updatedVelocidad,
    rasgos: updatedRasgos,
    ...(updatedMagic ? { magic: updatedMagic } : {})
  };
}

export default {
  getProficiencyBonus,
  identifyClassId,
  applyLevelUp
};

