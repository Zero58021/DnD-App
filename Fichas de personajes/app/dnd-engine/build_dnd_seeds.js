// build_dnd_seeds.js
// Script to generate standardized dual 2014 / 2024 D&D compendium seed data
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const baseDir = __dirname;

// Helper to save JSON
function save(relPath, data) {
  const fullPath = path.join(baseDir, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, JSON.stringify(data, null, 2), 'utf8');
  console.log(`Saved ${relPath} (${Array.isArray(data) ? data.length : Object.keys(data).length} entries)`);
}

// -------------------------------------------------------------
// 1. FEATS (2024 & 2014)
// -------------------------------------------------------------
const feats2024 = [
  // ORIGIN FEATS (Level 1, no ASI)
  {
    id: "alert",
    ruleset: "2024",
    name: { es: "Alerta", en: "Alert" },
    category: "origin",
    level_prerequisite: 1,
    prerequisite_desc: { es: "Ninguno (Dote de Origen)", en: "None (Origin Feat)" },
    description: {
      es: "Suma tu bonificador por competencia a las tiradas de iniciativa. Inmediatamente después de tirar iniciativa, puedes intercambiar tu resultado con el de un aliado voluntario que no esté incapacitado.",
      en: "Add your Proficiency Bonus to Initiative rolls. Immediately after rolling initiative, you can swap your initiative result with a willing ally who isn't incapacitated."
    }
  },
  {
    id: "crafter",
    ruleset: "2024",
    name: { es: "Artesano", en: "Crafter" },
    category: "origin",
    level_prerequisite: 1,
    prerequisite_desc: { es: "Ninguno (Dote de Origen)", en: "None (Origin Feat)" },
    description: {
      es: "Ganas competencia con 3 herramientas de artesano. Al comprar equipo no mágico recibes un 20% de descuento. Puedes fabricar objetos comunes a un ritmo acelerado durante descansos largos.",
      en: "Gain proficiency with 3 artisan's tools. 20% discount on nonmagical items. Accelerated crafting during long rests."
    }
  },
  {
    id: "healer",
    ruleset: "2024",
    name: { es: "Curandero", en: "Healer" },
    category: "origin",
    level_prerequisite: 1,
    prerequisite_desc: { es: "Ninguno (Dote de Origen)", en: "None (Origin Feat)" },
    description: {
      es: "Al usar un estuche de curaciones para estabilizar a una criatura, esta recupera 1 PG. Al usar curaciones mágicas o estuches, puedes relanzar dados de curación que saquen 1.",
      en: "Using healer's kit restores 1 HP on stabilize. Reroll 1s on healing dice from healer's kit or spells."
    }
  },
  {
    id: "lucky",
    ruleset: "2024",
    name: { es: "Afortunado", en: "Lucky" },
    category: "origin",
    level_prerequisite: 1,
    prerequisite_desc: { es: "Ninguno (Dote de Origen)", en: "None (Origin Feat)" },
    description: {
      es: "Ganas Puntos de Suerte iguales a tu bonificador de competencia. Puedes gastar 1 punto para obtener ventaja en un ataque, prueba o salvación, o imponer desventaja al ataque de un enemigo.",
      en: "Gain Luck Points equal to your Proficiency Bonus. Spend 1 point to give yourself Advantage on a d20 roll or impose Disadvantage on an enemy's attack."
    }
  },
  {
    id: "magic_initiate_cleric",
    ruleset: "2024",
    name: { es: "Iniciado en la Magia (Clérigo)", en: "Magic Initiate (Cleric)" },
    category: "origin",
    level_prerequisite: 1,
    prerequisite_desc: { es: "Ninguno (Dote de Origen)", en: "None (Origin Feat)" },
    description: {
      es: "Aprendes 2 trucos y 1 conjuro de nivel 1 de la lista de Clérigo. Puedes lanzar el conjuro de nivel 1 una vez por descanso largo sin gastar espacio de conjuro o usando tus propios espacios. Puedes elegir INT, WIS o CHA como característica mágica.",
      en: "Learn 2 cantrips and 1 1st-level spell from the Cleric spell list. Free cast once per long rest or using spell slots. Choose INT, WIS, or CHA."
    }
  },
  {
    id: "magic_initiate_druid",
    ruleset: "2024",
    name: { es: "Iniciado en la Magia (Druida)", en: "Magic Initiate (Druid)" },
    category: "origin",
    level_prerequisite: 1,
    prerequisite_desc: { es: "Ninguno (Dote de Origen)", en: "None (Origin Feat)" },
    description: {
      es: "Aprendes 2 trucos y 1 conjuro de nivel 1 de la lista de Druida. Lanzamiento gratuito 1 vez por descanso largo. Elige INT, WIS o CHA.",
      en: "Learn 2 cantrips and 1 1st-level spell from the Druid list. Free cast once per long rest. Choose INT, WIS, or CHA."
    }
  },
  {
    id: "magic_initiate_wizard",
    ruleset: "2024",
    name: { es: "Iniciado en la Magia (Mago)", en: "Magic Initiate (Wizard)" },
    category: "origin",
    level_prerequisite: 1,
    prerequisite_desc: { es: "Ninguno (Dote de Origen)", en: "None (Origin Feat)" },
    description: {
      es: "Aprendes 2 trucos y 1 conjuro de nivel 1 de la lista de Mago. Lanzamiento gratuito 1 vez por descanso largo. Elige INT, WIS o CHA.",
      en: "Learn 2 cantrips and 1 1st-level spell from the Wizard list. Free cast once per long rest. Choose INT, WIS, or CHA."
    }
  },
  {
    id: "musician",
    ruleset: "2024",
    name: { es: "Músico", en: "Musician" },
    category: "origin",
    level_prerequisite: 1,
    prerequisite_desc: { es: "Ninguno (Dote de Origen)", en: "None (Origin Feat)" },
    description: {
      es: "Tras finalizar un descanso corto o largo, tocas un instrumento e inspiras a tus aliados. Un número de criaturas igual a tu bonificador por competencia obtienen Inspiración Heroica.",
      en: "After finishing a Short or Long Rest, grant Heroic Inspiration to allies equal to your Proficiency Bonus."
    }
  },
  {
    id: "savage_attacker",
    ruleset: "2024",
    name: { es: "Atacante Salvaje", en: "Savage Attacker" },
    category: "origin",
    level_prerequisite: 1,
    prerequisite_desc: { es: "Ninguno (Dote de Origen)", en: "None (Origin Feat)" },
    description: {
      es: "Una vez por turno, al impactar a un objetivo con un arma, puedes tirar el daño del arma dos veces y quedarte con el resultado mayor.",
      en: "Once per turn when you hit a target with a weapon, roll damage twice and use the higher result."
    }
  },
  {
    id: "skilled",
    ruleset: "2024",
    name: { es: "Habilidoso", en: "Skilled" },
    category: "origin",
    level_prerequisite: 1,
    prerequisite_desc: { es: "Ninguno (Dote de Origen)", en: "None (Origin Feat)" },
    repeatable: true,
    description: {
      es: "Obtienes competencia en cualquier combinación de tres habilidades o herramientas a tu elección.",
      en: "Gain proficiency in any combination of 3 skills or tools of your choice."
    }
  },
  {
    id: "tavern_brawler",
    ruleset: "2024",
    name: { es: "Luchador de Taberna", en: "Tavern Brawler" },
    category: "origin",
    level_prerequisite: 1,
    prerequisite_desc: { es: "Ninguno (Dote de Origen)", en: "None (Origin Feat)" },
    description: {
      es: "Tus golpes desarmados infligen 1d4 + mod de FUE. Puedes empujar 5 pies a un objetivo al impactarlo con un ataque desarmado una vez por turno. Puedes relanzar los 1s en daño de golpe desarmado.",
      en: "Unarmed strikes deal 1d4 + STR. Push target 5 ft once per turn on hit. Reroll 1s on unarmed damage."
    }
  },
  {
    id: "tough",
    ruleset: "2024",
    name: { es: "Duro / Robusto", en: "Tough" },
    category: "origin",
    level_prerequisite: 1,
    prerequisite_desc: { es: "Ninguno (Dote de Origen)", en: "None (Origin Feat)" },
    description: {
      es: "Tus puntos de golpe máximos aumentan en 2 por cada nivel que tengas. Cada vez que subas de nivel, tus PG máximos aumentan en 2 adicionales.",
      en: "Your HP maximum increases by 2 for each level you have, and increases by 2 each time you level up."
    }
  },

  // GENERAL FEATS (Level 4+, +1 stat up to cap 20)
  {
    id: "ability_score_improvement",
    ruleset: "2024",
    name: { es: "Mejora de Característica", en: "Ability Score Improvement" },
    category: "general",
    level_prerequisite: 4,
    prerequisite_desc: { es: "Nivel 4+", en: "Level 4+" },
    repeatable: true,
    ability_score_increase: {
      eligible_abilities: ["STR", "DEX", "CON", "INT", "WIS", "CHA"],
      amount: 1
    },
    max_ability_cap: 20,
    description: {
      es: "Aumentas una puntuación de característica en +2 o dos puntuaciones en +1 cada una, hasta un máximo de 20.",
      en: "Increase one ability score by 2, or two ability scores by 1 each, up to a maximum of 20."
    }
  },
  {
    id: "war_caster",
    ruleset: "2024",
    name: { es: "Lanzador de Conjuros de Guerra", en: "War Caster" },
    category: "general",
    level_prerequisite: 4,
    prerequisite_desc: { es: "Nivel 4+, Rasgo de Lanzamiento de Conjuros", en: "Level 4+, Spellcasting feature" },
    ability_score_increase: {
      eligible_abilities: ["INT", "WIS", "CHA"],
      amount: 1
    },
    max_ability_cap: 20,
    description: {
      es: "Ventaja en tiradas de salvación de Constitución para mantener la concentración. Puedes realizar componentes somáticos sosteniendo armas o escudo. Como reacción ante provocación, puedes lanzar un conjuro en vez de un ataque de oportunidad.",
      en: "Advantage on CON saves to maintain concentration. Somatic components with weapons/shield in hand. Cast a spell as reaction instead of opportunity attack."
    }
  },
  {
    id: "sentinel",
    ruleset: "2024",
    name: { es: "Centinela", en: "Sentinel" },
    category: "general",
    level_prerequisite: 4,
    prerequisite_desc: { es: "Nivel 4+, FUE o DES 13+", en: "Level 4+, STR or DEX 13+" },
    ability_score_increase: {
      eligible_abilities: ["STR", "DEX"],
      amount: 1
    },
    max_ability_cap: 20,
    description: {
      es: "Al impactar un ataque de oportunidad, la velocidad del objetivo pasa a ser 0. Criaturas provocan ataques de oportunidad incluso si usan la acción de Destrabarse. Reacción para contraatacar si atacan a un aliado a 5 pies.",
      en: "Hit on opportunity attack reduces enemy speed to 0. Provoke even if Disengage. Reaction strike if enemy attacks nearby ally."
    }
  },
  {
    id: "great_weapon_master",
    ruleset: "2024",
    name: { es: "Maestro en Armas Grandes", en: "Great Weapon Master" },
    category: "general",
    level_prerequisite: 4,
    prerequisite_desc: { es: "Nivel 4+, FUE 13+", en: "Level 4+, STR 13+" },
    ability_score_increase: {
      eligible_abilities: ["STR"],
      amount: 1
    },
    max_ability_cap: 20,
    description: {
      es: "Al impactar un ataque con arma pesada, sumas tu bonificador por competencia al daño del arma. Al asestar un crítico o reducir a una criatura a 0 PG con arma cuerpo a cuerpo, puedes realizar un ataque adicional como acción adicional.",
      en: "Add PB to damage with Heavy weapons on hit. Bonus action extra attack on crit or reducing enemy to 0 HP."
    }
  },
  {
    id: "sharpshooter",
    ruleset: "2024",
    name: { es: "Tirador Experto", en: "Sharpshooter" },
    category: "general",
    level_prerequisite: 4,
    prerequisite_desc: { es: "Nivel 4+, DES 13+", en: "Level 4+, DEX 13+" },
    ability_score_increase: {
      eligible_abilities: ["DEX"],
      amount: 1
    },
    max_ability_cap: 20,
    description: {
      es: "Atacar a alcance largo no impone desventaja con armas a distancia. Tus ataques ignoran media cobertura y tres cuartos de cobertura. Estar a 5 pies de un enemigo no impone desventaja a tus ataques a distancia.",
      en: "Long range imposes no disadvantage. Ignore half and three-quarters cover. No disadvantage on ranged attacks from being within 5 ft of enemies."
    }
  },

  // FIGHTING STYLE FEATS
  {
    id: "fighting_style_archery",
    ruleset: "2024",
    name: { es: "Estilo de Combate: Arquería", en: "Fighting Style: Archery" },
    category: "fighting_style",
    level_prerequisite: 1,
    prerequisite_desc: { es: "Rasgo Estilo de Combate", en: "Fighting Style Feature" },
    description: {
      es: "Obtienes un bonificador de +2 a las tiradas de ataque que hagas con armas a distancia.",
      en: "Gain a +2 bonus to attack rolls made with ranged weapons."
    }
  },
  {
    id: "fighting_style_defense",
    ruleset: "2024",
    name: { es: "Estilo de Combate: Defensa", en: "Fighting Style: Defense" },
    category: "fighting_style",
    level_prerequisite: 1,
    prerequisite_desc: { es: "Rasgo Estilo de Combate", en: "Fighting Style Feature" },
    description: {
      es: "Mientras lleves armadura puesta, obtienes un bonificador de +1 a la Clase de Armadura.",
      en: "While wearing armor, gain a +1 bonus to Armor Class."
    }
  },
  {
    id: "fighting_style_great_weapon",
    ruleset: "2024",
    name: { es: "Estilo de Combate: Armas a Dos Manos", en: "Fighting Style: Great Weapon Fighting" },
    category: "fighting_style",
    level_prerequisite: 1,
    prerequisite_desc: { es: "Rasgo Estilo de Combate", en: "Fighting Style Feature" },
    description: {
      es: "Al blandir un arma a dos manos o versátil con ambas manos, cuando saques 1 o 2 en un dado de daño de arma, puedes tratarlo como un 3.",
      en: "When wielding two-handed/versatile weapon, treated rolls of 1 or 2 on damage dice as a 3."
    }
  },
  {
    id: "fighting_style_two_weapon",
    ruleset: "2024",
    name: { es: "Estilo de Combate: Dos Armas", en: "Fighting Style: Two-Weapon Fighting" },
    category: "fighting_style",
    level_prerequisite: 1,
    prerequisite_desc: { es: "Rasgo Estilo de Combate", en: "Fighting Style Feature" },
    description: {
      es: "Al combatir con dos armas, puedes sumar tu modificador de característica al daño del ataque adicional.",
      en: "Add your ability modifier to the damage of your off-hand attack."
    }
  },
  {
    id: "fighting_style_blessed_warrior",
    ruleset: "2024",
    name: { es: "Estilo de Combate: Guerrero Bendito", en: "Fighting Style: Blessed Warrior" },
    category: "fighting_style",
    level_prerequisite: 1,
    prerequisite_desc: { es: "Rasgo Estilo de Combate (Paladín)", en: "Fighting Style Feature (Paladin)" },
    description: {
      es: "Aprendes dos trucos de la lista de Clérigo. Utilizan Carisma como característica de lanzamiento.",
      en: "Learn two cantrips from the Cleric spell list using Charisma."
    }
  },
  {
    id: "fighting_style_druidic_warrior",
    ruleset: "2024",
    name: { es: "Estilo de Combate: Guerrero Druídico", en: "Fighting Style: Druidic Warrior" },
    category: "fighting_style",
    level_prerequisite: 1,
    prerequisite_desc: { es: "Rasgo Estilo de Combate (Explorador)", en: "Fighting Style Feature (Ranger)" },
    description: {
      es: "Aprendes dos trucos de la lista de Druida. Utilizan Sabiduría como característica de lanzamiento.",
      en: "Learn two cantrips from the Druid spell list using Wisdom."
    }
  },

  // EPIC BOON FEATS (Level 19+, cap up to 30)
  {
    id: "boon_of_combat_prowess",
    ruleset: "2024",
    name: { es: "Don Épico de Proeza en Combate", en: "Boon of Combat Prowess" },
    category: "epic_boon",
    level_prerequisite: 19,
    prerequisite_desc: { es: "Nivel 19+", en: "Level 19+" },
    ability_score_increase: {
      eligible_abilities: ["STR", "DEX", "CON", "INT", "WIS", "CHA"],
      amount: 1
    },
    max_ability_cap: 30,
    description: {
      es: "Aumenta una característica en +1 hasta un máximo de 30. Cuando fallas una tirada de ataque, puedes hacer que impacte en su lugar (1 vez por turno).",
      en: "Increase an ability score by 1 up to a max of 30. When you miss an attack roll, you can hit instead once per turn."
    }
  },
  {
    id: "boon_of_dimensional_travel",
    ruleset: "2024",
    name: { es: "Don Épico de Viaje Dimensional", en: "Boon of Dimensional Travel" },
    category: "epic_boon",
    level_prerequisite: 19,
    prerequisite_desc: { es: "Nivel 19+", en: "Level 19+" },
    ability_score_increase: {
      eligible_abilities: ["STR", "DEX", "CON", "INT", "WIS", "CHA"],
      amount: 1
    },
    max_ability_cap: 30,
    description: {
      es: "Aumenta una característica en +1 (máx 30). Inmediatamente tras usar la acción de Atacar o Lanzar un Conjuro, puedes teletransportarte hasta 30 pies a un espacio desocupado que puedas ver.",
      en: "Increase an ability score by 1 up to max 30. Immediately after taking Attack or Magic action, teleport up to 30 ft."
    }
  },
  {
    id: "boon_of_fate",
    ruleset: "2024",
    name: { es: "Don Épico del Destino", en: "Boon of Fate" },
    category: "epic_boon",
    level_prerequisite: 19,
    prerequisite_desc: { es: "Nivel 19+", en: "Level 19+" },
    ability_score_increase: {
      eligible_abilities: ["STR", "DEX", "CON", "INT", "WIS", "CHA"],
      amount: 1
    },
    max_ability_cap: 30,
    description: {
      es: "Aumenta una característica en +1 (máx 30). Cuando tú o una criatura a 60 pies hacéis una prueba, puedes sumar o restar 2d4 al resultado (recarga en tirada de iniciativa o descanso corto).",
      en: "Increase an ability score by 1 up to max 30. Add or subtract 2d4 to a d20 roll within 60 ft."
    }
  },
  {
    id: "boon_of_fortitude",
    ruleset: "2024",
    name: { es: "Don Épico de Entereza", en: "Boon of Fortitude" },
    category: "epic_boon",
    level_prerequisite: 19,
    prerequisite_desc: { es: "Nivel 19+", en: "Level 19+" },
    ability_score_increase: {
      eligible_abilities: ["STR", "DEX", "CON", "INT", "WIS", "CHA"],
      amount: 1
    },
    max_ability_cap: 30,
    description: {
      es: "Aumenta una característica en +1 (máx 30). Tus PG máximos aumentan en 40. Al recibir curación mágica, puedes recuperar PG adicionales iguales a tu CON.",
      en: "Increase an ability score by 1 up to max 30. Max HP increases by 40. Regain extra HP equal to CON on magical healing."
    }
  },
  {
    id: "boon_of_spell_recall",
    ruleset: "2024",
    name: { es: "Don Épico de Evocación de Conjuros", en: "Boon of Spell Recall" },
    category: "epic_boon",
    level_prerequisite: 19,
    prerequisite_desc: { es: "Nivel 19+, Rasgo de Lanzamiento de Conjuros", en: "Level 19+, Spellcasting" },
    ability_score_increase: {
      eligible_abilities: ["INT", "WIS", "CHA"],
      amount: 1
    },
    max_ability_cap: 30,
    description: {
      es: "Aumenta INT, WIS o CHA en +1 (máx 30). Al lanzar un conjuro de niveles 1 a 4 con un espacio de conjuro, tira 1d4. Si sacas un resultado igual al nivel del conjuro, el espacio no se gasta.",
      en: "Increase INT, WIS, or CHA by 1 up to max 30. Casting 1st-4th level spell slot: roll 1d4; if result equals spell level, slot is not expended."
    }
  },
  {
    id: "boon_of_truesight",
    ruleset: "2024",
    name: { es: "Don Épico de Visión Verdadera", en: "Boon of Truesight" },
    category: "epic_boon",
    level_prerequisite: 19,
    prerequisite_desc: { es: "Nivel 19+", en: "Level 19+" },
    ability_score_increase: {
      eligible_abilities: ["STR", "DEX", "CON", "INT", "WIS", "CHA"],
      amount: 1
    },
    max_ability_cap: 30,
    description: {
      es: "Aumenta una característica en +1 (máx 30). Obtienes Visión Verdadera con un alcance de 60 pies.",
      en: "Increase an ability score by 1 up to max 30. Gain Truesight out to 60 ft."
    }
  }
];

// Save 2024 feats
save('data/2024/feats.json', feats2024);

// -------------------------------------------------------------
// 2. BACKGROUNDS (2024 & 2014)
// -------------------------------------------------------------
const backgrounds2024 = [
  {
    id: "acolyte",
    ruleset: "2024",
    name: { es: "Acólito", en: "Acolyte" },
    allowed_ability_increases: ["INT", "WIS", "CHA"],
    granted_origin_feat_id: "magic_initiate_cleric",
    skill_proficiencies: ["insight", "religion"],
    tool_proficiencies: ["calligraphers_supplies"],
    starting_equipment: {
      option_a: ["Holy Symbol", "Prayer Book", "Parchment (10 sheets)", "Robe", "5 gp"],
      option_b_gp: 50
    },
    description: {
      es: "Dedicaste tu juventud al servicio de un templo, aprendiendo ritos sagrados, oraciones y teología divina.",
      en: "Devoted your youth to temple service, learning sacred rites and theological lore."
    }
  },
  {
    id: "artisan",
    ruleset: "2024",
    name: { es: "Artesano", en: "Artisan" },
    allowed_ability_increases: ["STR", "DEX", "INT"],
    granted_origin_feat_id: "crafter",
    skill_proficiencies: ["investigation", "persuasion"],
    tool_proficiencies: ["artisans_tools"],
    starting_equipment: {
      option_a: ["Artisan's Tools", "Abacus", "Traveler's Clothes", "Pouch", "15 gp"],
      option_b_gp: 50
    },
    description: {
      es: "Maestro en un oficio gremial, desde la forja hasta el grabado en cuero.",
      en: "Apprenticed in a guild, mastering a commercial craft."
    }
  },
  {
    id: "charlatan",
    ruleset: "2024",
    name: { es: "Charlatán", en: "Charlatan" },
    allowed_ability_increases: ["DEX", "CON", "CHA"],
    granted_origin_feat_id: "skilled",
    skill_proficiencies: ["deception", "sleight_of_hand"],
    tool_proficiencies: ["forgery_kit"],
    starting_equipment: {
      option_a: ["Forgery Kit", "Costume", "Fine Clothes", "15 gp"],
      option_b_gp: 50
    },
    description: {
      es: "Conoces la naturaleza humana y cómo sacarle provecho con trucos y palabras de miel.",
      en: "Know how to read people and take advantage of their desires."
    }
  },
  {
    id: "criminal",
    ruleset: "2024",
    name: { es: "Criminal", en: "Criminal" },
    allowed_ability_increases: ["DEX", "CON", "INT"],
    granted_origin_feat_id: "alert",
    skill_proficiencies: ["sleight_of_hand", "stealth"],
    tool_proficiencies: ["thieves_tools"],
    starting_equipment: {
      option_a: ["Thieves' Tools", "2 Daggers", "Crowbar", "Dark Common Clothes", "16 gp"],
      option_b_gp: 50
    },
    description: {
      es: "Tienes experiencia operando al margen de la ley en callejones, redes clandestinas o gremios de ladrones.",
      en: "Experienced with operating outside the law in alleys and black markets."
    }
  },
  {
    id: "entertainer",
    ruleset: "2024",
    name: { es: "Artista / Animador", en: "Entertainer" },
    allowed_ability_increases: ["STR", "DEX", "CHA"],
    granted_origin_feat_id: "musician",
    skill_proficiencies: ["acrobatics", "performance"],
    tool_proficiencies: ["musical_instrument"],
    starting_equipment: {
      option_a: ["Musical Instrument", "Costume", "Perfume", "11 gp"],
      option_b_gp: 50
    },
    description: {
      es: "Prosperas frente a un público con canciones, historias, teatro o acrobacias.",
      en: "Thrive in front of an audience with stories, dance, and song."
    }
  },
  {
    id: "farmer",
    ruleset: "2024",
    name: { es: "Granjero", en: "Farmer" },
    allowed_ability_increases: ["STR", "CON", "WIS"],
    granted_origin_feat_id: "tough",
    skill_proficiencies: ["animal_handling", "nature"],
    tool_proficiencies: ["carpenters_tools"],
    starting_equipment: {
      option_a: ["Carpenter's Tools", "Sickle", "Healer's Kit", "Iron Pot", "23 gp"],
      option_b_gp: 50
    },
    description: {
      es: "Creciste trabajando la tierra y cuidando ganado bajo cielos abiertos.",
      en: "Grew up close to the land, cultivating crops and tending livestock."
    }
  },
  {
    id: "guard",
    ruleset: "2024",
    name: { es: "Guardia", en: "Guard" },
    allowed_ability_increases: ["STR", "INT", "WIS"],
    granted_origin_feat_id: "alert",
    skill_proficiencies: ["athletics", "perception"],
    tool_proficiencies: ["gaming_set"],
    starting_equipment: {
      option_a: ["Spear", "Light Crossbow", "20 Bolts", "Gaming Set", "Manacles", "12 gp"],
      option_b_gp: 50
    },
    description: {
      es: "Patrullaste murallas, puertas y calles para mantener la paz y proteger a la población.",
      en: "Enforced the law and kept watch over settlements and gates."
    }
  },
  {
    id: "guide",
    ruleset: "2024",
    name: { es: "Guía", en: "Guide" },
    allowed_ability_increases: ["DEX", "CON", "WIS"],
    granted_origin_feat_id: "magic_initiate_druid",
    skill_proficiencies: ["stealth", "survival"],
    tool_proficiencies: ["cartographers_tools"],
    starting_equipment: {
      option_a: ["Cartographer's Tools", "Shortbow", "20 Arrows", "Bedroll", "Tent", "3 gp"],
      option_b_gp: 50
    },
    description: {
      es: "Conoces los senderos y peligros de tierras indómitas y bosques salvajes.",
      en: "Guide travelers through trackless wilderness, mountains, and marshes."
    }
  },
  {
    id: "hermit",
    ruleset: "2024",
    name: { es: "Ermitaño", en: "Hermit" },
    allowed_ability_increases: ["CON", "WIS", "CHA"],
    granted_origin_feat_id: "healer",
    skill_proficiencies: ["medicine", "religion"],
    tool_proficiencies: ["herbalism_kit"],
    starting_equipment: {
      option_a: ["Herbalism Kit", "Quarterstaff", "Bedroll", "Book of Philosophy", "15 gp"],
      option_b_gp: 50
    },
    description: {
      es: "Viviste en reclusión contemplativa buscando respuestas a grandes enigmas espirituales.",
      en: "Lived in quiet solitude, contemplating nature and the multiverse."
    }
  },
  {
    id: "merchant",
    ruleset: "2024",
    name: { es: "Mercader", en: "Merchant" },
    allowed_ability_increases: ["CON", "INT", "CHA"],
    granted_origin_feat_id: "lucky",
    skill_proficiencies: ["animal_handling", "persuasion"],
    tool_proficiencies: ["navigators_tools"],
    starting_equipment: {
      option_a: ["Navigator's Tools", "Mule & Cart", "Abacus", "Fine Clothes", "22 gp"],
      option_b_gp: 50
    },
    description: {
      es: "Comerciaste en caravanas, puertos o bazares, aprendiendo el arte de la negociación.",
      en: "Operated trade routes and markets buying and selling goods."
    }
  },
  {
    id: "noble",
    ruleset: "2024",
    name: { es: "Noble", en: "Noble" },
    allowed_ability_increases: ["STR", "INT", "CHA"],
    granted_origin_feat_id: "skilled",
    skill_proficiencies: ["history", "persuasion"],
    tool_proficiencies: ["gaming_set"],
    starting_equipment: {
      option_a: ["Fine Clothes", "Signet Ring", "Scroll of Pedigree", "29 gp"],
      option_b_gp: 50
    },
    description: {
      es: "Naciste en una familia aristocrática rodeado de privilegios y etiqueta cortesana.",
      en: "Born into wealth and privilege, educated in social etiquette and governance."
    }
  },
  {
    id: "sage",
    ruleset: "2024",
    name: { es: "Erudito", en: "Sage" },
    allowed_ability_increases: ["CON", "INT", "WIS"],
    granted_origin_feat_id: "magic_initiate_wizard",
    skill_proficiencies: ["arcana", "history"],
    tool_proficiencies: ["calligraphers_supplies"],
    starting_equipment: {
      option_a: ["Calligrapher's Supplies", "Quarterstaff", "Book of Lore", "Ink & Quill", "8 gp"],
      option_b_gp: 50
    },
    description: {
      es: "Pasaste años sumergido en bibliotecas, pergaminos e investigaciones arcanas.",
      en: "Dedicated life to scholarship, ancient texts, and arcane mystery."
    }
  },
  {
    id: "sailor",
    ruleset: "2024",
    name: { es: "Marinero", en: "Sailor" },
    allowed_ability_increases: ["STR", "DEX", "WIS"],
    granted_origin_feat_id: "tavern_brawler",
    skill_proficiencies: ["athletics", "perception"],
    tool_proficiencies: ["navigators_tools"],
    starting_equipment: {
      option_a: ["Navigator's Tools", "Dagger", "Silk Rope (50 ft)", "Belaying Pin", "10 gp"],
      option_b_gp: 50
    },
    description: {
      es: "Navegaste mares y costas trabajando en barcos bajo tormentas y calmas.",
      en: "Sailed the high seas enduring ship life and harsh weather."
    }
  },
  {
    id: "scribe",
    ruleset: "2024",
    name: { es: "Escriba", en: "Scribe" },
    allowed_ability_increases: ["DEX", "INT", "WIS"],
    granted_origin_feat_id: "skilled",
    skill_proficiencies: ["investigation", "perception"],
    tool_proficiencies: ["calligraphers_supplies"],
    starting_equipment: {
      option_a: ["Calligrapher's Supplies", "Ink & Parchment", "Fine Clothes", "23 gp"],
      option_b_gp: 50
    },
    description: {
      es: "Copiador y registrador oficial de contratos, edictos y crónicas.",
      en: "Recorded deeds, letters, and ledgers in administrative centers."
    }
  },
  {
    id: "soldier",
    ruleset: "2024",
    name: { es: "Soldado", en: "Soldier" },
    allowed_ability_increases: ["STR", "DEX", "CON"],
    granted_origin_feat_id: "savage_attacker",
    skill_proficiencies: ["athletics", "intimidation"],
    tool_proficiencies: ["gaming_set"],
    starting_equipment: {
      option_a: ["Spear", "Shortbow", "20 Arrows", "Gaming Set", "Uniform", "14 gp"],
      option_b_gp: 50
    },
    description: {
      es: "Entrenado en la disciplina castrense y combate bélico en un ejército o milicia.",
      en: "Trained in battlefield discipline and tactics within an army or mercenary company."
    }
  },
  {
    id: "wayfarer",
    ruleset: "2024",
    name: { es: "Caminante / Nómada", en: "Wayfarer" },
    allowed_ability_increases: ["DEX", "WIS", "CHA"],
    granted_origin_feat_id: "lucky",
    skill_proficiencies: ["insight", "stealth"],
    tool_proficiencies: ["thieves_tools"],
    starting_equipment: {
      option_a: ["Thieves' Tools", "2 Daggers", "Bedroll", "Gaming Set", "16 gp"],
      option_b_gp: 50
    },
    description: {
      es: "Creciste en los caminos o barrios humildes, sobreviviendo con astucia e intuición.",
      en: "Grew up on streets and backcountry roads learning survival by wit."
    }
  }
];

save('data/2024/backgrounds.json', backgrounds2024);

// -------------------------------------------------------------
// 3. SPECIES 2024 (Especies y Linajes)
// -------------------------------------------------------------
const species2024 = [
  {
    id: "elf",
    ruleset: "2024",
    name: { es: "Elfo", en: "Elf" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      {
        id: "fey_ancestry",
        name: { es: "Linaje Feérico", en: "Fey Ancestry" },
        desc: {
          es: "Tienes ventaja en las tiradas de salvación para evitar o terminar el estado Hechizado (Charmed).",
          en: "You have Advantage on saving throws you make to avoid or end the Charmed condition."
        }
      },
      {
        id: "keen_senses",
        name: { es: "Sentidos Agudos", en: "Keen Senses" },
        desc: {
          es: "Tienes competencia en la habilidad Percepción.",
          en: "You gain proficiency in the Perception skill."
        }
      },
      {
        id: "trance",
        name: { es: "Trance", en: "Trance" },
        desc: {
          es: "No necesitas dormir y la magia no te puede dormir. Puedes completar un descanso largo en 4 horas meditando.",
          en: "You don't need sleep, and magic can't put you to sleep. Finish a Long Rest in 4 hours."
        }
      }
    ],
    lineages: [
      {
        id: "drow",
        name: { es: "Drow (Elfo Oscuro)", en: "Drow" },
        darkvision_override_ft: 120,
        spellcasting_ability_options: ["INT", "WIS", "CHA"],
        spells_by_level: {
          "1": { "spell_id": "dancing_lights", "always_prepared": true },
          "3": { "spell_id": "faerie_fire", "always_prepared": true, "free_casts_long_rest": 1 },
          "5": { "spell_id": "darkness", "always_prepared": true, "free_casts_long_rest": 1 }
        }
      },
      {
        id: "high_elf",
        name: { es: "Alto Elfo", en: "High Elf" },
        spellcasting_ability_options: ["INT", "WIS", "CHA"],
        spells_by_level: {
          "1": { "spell_id": "prestidigitation", "always_prepared": true },
          "3": { "spell_id": "detect_magic", "always_prepared": true, "free_casts_long_rest": 1 },
          "5": { "spell_id": "misty_step", "always_prepared": true, "free_casts_long_rest": 1 }
        }
      },
      {
        id: "wood_elf",
        name: { es: "Elfo de los Bosques", en: "Wood Elf" },
        spellcasting_ability_options: ["INT", "WIS", "CHA"],
        spells_by_level: {
          "1": { "spell_id": "druidcraft", "always_prepared": true },
          "3": { "spell_id": "longstrider", "always_prepared": true, "free_casts_long_rest": 1 },
          "5": { "spell_id": "pass_without_trace", "always_prepared": true, "free_casts_long_rest": 1 }
        }
      }
    ]
  },
  {
    id: "goliath",
    ruleset: "2024",
    name: { es: "Goliat", en: "Goliath" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 35,
    passive_traits: [
      {
        id: "giant_ancestry",
        name: { es: "Ascendencia Gigante", en: "Giant Ancestry" },
        desc: {
          es: "Desciendes de un tipo de gigante. Puedes usar el beneficio de tu ancestro un número de veces igual a tu Bonificador de Competencia por Descanso Largo.",
          en: "Descended from giants. Use your chosen ancestry's benefit a number of times equal to your Proficiency Bonus per Long Rest."
        },
        uses_equal_proficiency_bonus: true,
        recharge: "long_rest"
      },
      {
        id: "large_form",
        name: { es: "Forma Grande (Nivel 5)", en: "Large Form (Level 5)" },
        desc: {
          es: "A partir del nivel 5, como acción adicional puedes convertirte en tamaño Grande durante 10 minutos (1 vez por descanso largo). Tienes ventaja en pruebas de Fuerza y tu velocidad aumenta 10 pies.",
          en: "At level 5, Bonus Action to become Large for 10 min once per Long Rest. Advantage on STR checks and +10 ft speed."
        }
      },
      {
        id: "powerful_build",
        name: { es: "Complexión Poderosa", en: "Powerful Build" },
        desc: {
          es: "Cuentas como un tamaño más grande al determinar tu capacidad de carga y peso que puedes empujar, arrastrar o levantar. Tienes ventaja en salvaciones para evitar ser derribado o empujado.",
          en: "Count as one size larger for carrying capacity. Advantage on saves against being pushed or knocked prone."
        }
      }
    ],
    lineages: [
      {
        id: "cloud_giant",
        name: { es: "Gigante de las Nubes (Nublado)", en: "Cloud Giant" },
        desc: { es: "Como acción adicional te teletransportas hasta 30 pies a un espacio desocupado que veas.", en: "Bonus action to teleport up to 30 ft." }
      },
      {
        id: "fire_giant",
        name: { es: "Gigante de Fuego", en: "Fire Giant" },
        desc: { es: "Al impactar un ataque con arma, sumas 1d10 de daño ígneo adicional.", en: "Add 1d10 fire damage on a weapon hit." }
      },
      {
        id: "frost_giant",
        name: { es: "Gigante de Escarcha", en: "Frost Giant" },
        desc: { es: "Al impactar un ataque, infliges 1d6 de daño de frío y reduces la velocidad del objetivo en 10 pies.", en: "Deal 1d6 cold damage and reduce target speed by 10 ft." }
      },
      {
        id: "hill_giant",
        name: { es: "Gigante de las Colinas", en: "Hill Giant" },
        desc: { es: "Al impactar a una criatura de tamaño Grande o menor, puedes derribarla al suelo (Prone).", en: "Knock target Large or smaller Prone on hit." }
      },
      {
        id: "stone_giant",
        name: { es: "Gigante de Piedra", en: "Stone Giant" },
        desc: { es: "Como reacción al recibir daño, reduces el daño recibido en 1d12 + tu modificador de Constitución.", en: "Reaction to reduce incoming damage by 1d12 + CON mod." }
      },
      {
        id: "storm_giant",
        name: { es: "Gigante de las Tormentas", en: "Storm Giant" },
        desc: { es: "Como reacción cuando recibes daño de un enemigo a 60 pies, ese enemigo recibe 1d8 de daño de rayo.", en: "Reaction when damaged to deal 1d8 lightning damage to attacker within 60 ft." }
      }
    ]
  },
  {
    id: "orc",
    ruleset: "2024",
    name: { es: "Orco", en: "Orc" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 120,
    passive_traits: [
      {
        id: "adrenaline_rush",
        name: { es: "Subidón de Adrenalina", en: "Adrenaline Rush" },
        desc: {
          es: "Como acción adicional puedes hacer la acción de Correr (Dash). Al hacerlo, ganas puntos de golpe temporales iguales a tu Bonificador de Competencia. Usos = PB por descanso largo.",
          en: "Bonus Action to Dash and gain Temporary HP equal to your Proficiency Bonus. Uses = PB per Long Rest."
        },
        uses_equal_proficiency_bonus: true,
        recharge: "long_rest"
      },
      {
        id: "relentless_endurance",
        name: { es: "Resistencia Implacable", en: "Relentless Endurance" },
        desc: {
          es: "Cuando tus PG se reducen a 0 pero no mueres directamente, puedes quedarte a 1 PG en su lugar (1 vez por descanso largo).",
          en: "Drop to 1 HP instead of 0 once per Long Rest."
        },
        recharge: "long_rest"
      }
    ]
  },
  {
    id: "human",
    ruleset: "2024",
    name: { es: "Humano", en: "Human" },
    creature_type: "Humanoid",
    size_options: ["Small", "Medium"],
    speed_ft: 30,
    passive_traits: [
      {
        id: "resourceful",
        name: { es: "Ingenioso / Recursos", en: "Resourceful" },
        desc: {
          es: "Obtienes Inspiración Heroica cada vez que terminas un Descanso Largo.",
          en: "Gain Heroic Inspiration whenever you finish a Long Rest."
        }
      },
      {
        id: "skillful",
        name: { es: "Habilidoso", en: "Skillful" },
        desc: {
          es: "Ganas competencia en una habilidad a tu elección.",
          en: "Gain proficiency in one skill of your choice."
        }
      },
      {
        id: "versatile",
        name: { es: "Versátil", en: "Versatile" },
        desc: {
          es: "Obtienes una Dote de Origen adicional de nivel 1 a tu elección.",
          en: "Gain one additional Origin Feat of your choice."
        }
      }
    ]
  },
  {
    id: "tiefling",
    ruleset: "2024",
    name: { es: "Tiflin / Tiefling", en: "Tiefling" },
    creature_type: "Humanoid",
    size_options: ["Small", "Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      {
        id: "otherworldly_presence",
        name: { es: "Presencia de Otro Mundo", en: "Otherworldly Presence" },
        desc: {
          es: "Conoces el truco Taumaturgia (Thaumaturgy).",
          en: "You know the Thaumaturgy cantrip."
        }
      }
    ],
    lineages: [
      {
        id: "abyssal",
        name: { es: "Legado Abisal", en: "Abyssal Legacy" },
        desc: { es: "Resistencia al daño de veneno. Conjuros de linaje vinculados a INT, WIS o CHA.", en: "Poison resistance. Abyssal lineage spells." },
        spellcasting_ability_options: ["INT", "WIS", "CHA"],
        spells_by_level: {
          "1": { "spell_id": "poison_spray", "always_prepared": true },
          "3": { "spell_id": "ray_of_sickness", "always_prepared": true, "free_casts_long_rest": 1 },
          "5": { "spell_id": "hold_person", "always_prepared": true, "free_casts_long_rest": 1 }
        }
      },
      {
        id: "chthonic",
        name: { es: "Legado Ctónico", en: "Chthonic Legacy" },
        desc: { es: "Resistencia al daño necrótico. Conjuros de linaje vinculados a INT, WIS o CHA.", en: "Necrotic resistance. Chthonic lineage spells." },
        spellcasting_ability_options: ["INT", "WIS", "CHA"],
        spells_by_level: {
          "1": { "spell_id": "chill_touch", "always_prepared": true },
          "3": { "spell_id": "false_life", "always_prepared": true, "free_casts_long_rest": 1 },
          "5": { "spell_id": "ray_of_enfeeblement", "always_prepared": true, "free_casts_long_rest": 1 }
        }
      },
      {
        id: "infernal",
        name: { es: "Legado Infernal", en: "Infernal Legacy" },
        desc: { es: "Resistencia al daño de fuego. Conjuros de linaje vinculados a INT, WIS o CHA.", en: "Fire resistance. Infernal lineage spells." },
        spellcasting_ability_options: ["INT", "WIS", "CHA"],
        spells_by_level: {
          "1": { "spell_id": "fire_bolt", "always_prepared": true },
          "3": { "spell_id": "hellish_rebuke", "always_prepared": true, "free_casts_long_rest": 1 },
          "5": { "spell_id": "darkness", "always_prepared": true, "free_casts_long_rest": 1 }
        }
      }
    ]
  },
  {
    id: "dwarf",
    ruleset: "2024",
    name: { es: "Enano", en: "Dwarf" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 120,
    passive_traits: [
      {
        id: "dwarven_resilience",
        name: { es: "Resistencia Enana", en: "Dwarven Resilience" },
        desc: { es: "Resistencia al daño de veneno y ventaja en salvaciones contra veneno.", en: "Resistance to poison damage and Advantage on saves vs poison." }
      },
      {
        id: "dwarven_toughness",
        name: { es: "Dureza Enana", en: "Dwarven Toughness" },
        desc: { es: "Tus PG máximos aumentan en 1 por cada nivel.", en: "Max HP increases by 1 for each level." }
      },
      {
        id: "stonecunning",
        name: { es: "Afinidad con la Piedra", en: "Stonecunning" },
        desc: { es: "Como acción adicional obtienes Sentido Sísmico (Tremorsense) a 60 pies en piedra durante 10 minutos (PB usos/descanso largo).", en: "Bonus action Tremorsense 60 ft on stone for 10 min. PB uses/Long Rest." },
        uses_equal_proficiency_bonus: true,
        recharge: "long_rest"
      }
    ]
  },
  {
    id: "halfling",
    ruleset: "2024",
    name: { es: "Mediano", en: "Halfling" },
    creature_type: "Humanoid",
    size_options: ["Small"],
    speed_ft: 30,
    passive_traits: [
      {
        id: "brave",
        name: { es: "Valiente", en: "Brave" },
        desc: { es: "Ventaja en tiradas de salvación contra el estado Asustado (Frightened).", en: "Advantage on saves vs Frightened." }
      },
      {
        id: "halfling_nimbleness",
        name: { es: "Agilidad Mediana", en: "Halfling Nimbleness" },
        desc: { es: "Puedes moverte a través del espacio de cualquier criatura que sea de un tamaño mayor que el tuyo.", en: "Move through space of any creature larger than you." }
      },
      {
        id: "lucky",
        name: { es: "Afortunado", en: "Lucky" },
        desc: { es: "Cuando saques un 1 en una tirada de d20 para un ataque, prueba o salvación, puedes relanzar el dado y debes usar el nuevo resultado.", en: "Reroll natural 1 on d20 test." }
      },
      {
        id: "naturally_stealthy",
        name: { es: "Sigiloso por Naturaleza", en: "Naturally Stealthy" },
        desc: { es: "Puedes intentar esconderte incluso cuando solo estás cubierto por una criatura de un tamaño mayor que tú.", en: "Hide behind creatures larger than you." }
      }
    ]
  },
  {
    id: "dragonborn",
    ruleset: "2024",
    name: { es: "Dracónido", en: "Dragonborn" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      {
        id: "breath_weapon",
        name: { es: "Arma de Aliento", en: "Breath Weapon" },
        desc: { es: "Al realizar la acción de Atacar, puedes sustituir un ataque por una exhalación mágica (cono de 15 pies o línea de 30 pies). Daño 1d10 (escala a 2d10 a nv 5, 3d10 a nv 11, 4d10 a nv 17). Usos = PB por descanso largo.", en: "Replace 1 attack with breath weapon dealing 1d10 scaling damage. PB uses/Long Rest." },
        uses_equal_proficiency_bonus: true,
        recharge: "long_rest"
      },
      {
        id: "draconic_flight",
        name: { es: "Vuelo Dracónico (Nivel 5)", en: "Draconic Flight (Level 5)" },
        desc: { es: "A partir de nivel 5, como acción adicional despliegas alas espectrales ganando velocidad de vuelo igual a tu velocidad durante 10 minutos (1 vez/descanso largo).", en: "Bonus action spectral wings for 10 min at level 5." },
        recharge: "long_rest"
      }
    ]
  },
  {
    id: "gnome",
    ruleset: "2024",
    name: { es: "Gnomo", en: "Gnome" },
    creature_type: "Humanoid",
    size_options: ["Small"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      {
        id: "gnomish_cunning",
        name: { es: "Astucia Gnómica", en: "Gnomish Cunning" },
        desc: { es: "Tienes ventaja en todas las tiradas de salvación de Inteligencia, Sabiduría y Carisma.", en: "Advantage on all INT, WIS, and CHA saving throws." }
      }
    ],
    lineages: [
      {
        id: "forest_gnome",
        name: { es: "Gnomo de los Bosques", en: "Forest Gnome" },
        spellcasting_ability_options: ["INT", "WIS", "CHA"],
        spells_by_level: {
          "1": { "spell_id": "minor_illusion", "always_prepared": true },
          "3": { "spell_id": "speak_with_animals", "always_prepared": true, "free_casts_long_rest": 1 }
        }
      },
      {
        id: "rock_gnome",
        name: { es: "Gnomo de las Rocas", en: "Rock Gnome" },
        spellcasting_ability_options: ["INT", "WIS", "CHA"],
        spells_by_level: {
          "1": { "spell_id": "mending", "always_prepared": true },
          "1_b": { "spell_id": "prestidigitation", "always_prepared": true }
        }
      }
    ]
  }
];

save('data/2024/species.json', species2024);

console.log("Seeds built successfully!");

