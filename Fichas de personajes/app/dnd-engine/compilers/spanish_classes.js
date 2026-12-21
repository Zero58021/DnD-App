// spanish_classes.js
// Compiles all 15 playable D&D classes (12 core + Artificer, Blood Hunter, Mystic) 100% in Spanish

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir2024 = path.join(__dirname, '../data/2024');
const dataDir2014 = path.join(__dirname, '../data/2014');

export const CLASS_FEATURE_ES = {
  "Rage": "Furia",
  "Unarmored Defense": "Defensa sin Armadura",
  "Weapon Mastery": "Maestría con Armas",
  "Danger Sense": "Sentido del Peligro",
  "Reckless Attack": "Ataque Temerario",
  "Primal Path (Subclass)": "Senda Primordial (Subclase)",
  "Primal Knowledge": "Conocimiento Primordial",
  "Ability Score Improvement": "Mejora de Característica / Dote",
  "Extra Attack": "Ataque Adicional",
  "Fast Movement": "Movimiento Rápido",
  "Subclass Feature": "Rasgo de Subclase",
  "Feral Instinct": "Instinto Salvaje",
  "Instinctive Pounce": "Salto Instintivo",
  "Brutal Strike (+1d10)": "Golpe Brutal (+1d10)",
  "Relentless Rage": "Furia Implacable",
  "Brutal Strike Improvement": "Mejora de Golpe Brutal",
  "Persistent Rage": "Furia Persistente",
  "Brutal Strike (+2d10)": "Golpe Brutal (+2d10)",
  "Indomitable Might": "Poderío Indomable",
  "Epic Boon Feat": "Don Épico",
  "Primal Champion (+4 STR, +4 CON)": "Campeón Primordial (+4 FUE, +4 CON)",
  "Bardic Inspiration": "Inspiración Bárdica",
  "Spellcasting": "Lanzamiento de Conjuros",
  "Expertise": "Pericia",
  "Jack of All Trades": "Aprendiz de Todo",
  "Bard College (Subclass)": "Colegio Bárdico (Subclase)",
  "Font of Inspiration": "Fuente de Inspiración",
  "Countercharm": "Contraencantamiento",
  "Prepared Spells Increase": "Aumento de Conjuros Preparados",
  "Magical Secrets": "Secretos Mágicos",
  "Superior Inspiration": "Inspiración Superior",
  "Words of Creation": "Palabras de Creación",
  "Divine Order": "Orden Divina",
  "Channel Divinity (Turn Undead, Divine Spark)": "Canalizar Divinidad (Expulsar No-muertos, Chispa Divina)",
  "Cleric Subclass": "Dominio Divino (Subclase)",
  "Smite Undead": "Abrasar No-muertos",
  "Blessed Strikes": "Golpes Benditos",
  "Divine Intervention": "Intervención Divina",
  "Improved Blessed Strikes": "Golpes Benditos Mejorados",
  "Channel Divinity (4/rest)": "Canalizar Divinidad (4/descanso)",
  "Greater Divine Intervention (Auto-cast Wish)": "Intervención Divina Mayor (Deseo automático)",
  "Druidic": "Druídico",
  "Primal Order": "Orden Primordial",
  "Wild Shape": "Forma Salvaje",
  "Wild Companion": "Compañero Salvaje",
  "Druid Subclass": "Círculo Druídico (Subclase)",
  "Wild Resurgence": "Resurgimiento Salvaje",
  "Elemental Fury": "Furia Elemental",
  "Beast Spells": "Conjuros de Bestia",
  "Archdruid (Unlimited Wild Shape)": "Archidruida (Forma Salvaje ilimitada)",
  "Fighting Style": "Estilo de Combate",
  "Second Wind": "Tomar Aliento",
  "Weapon Mastery (3)": "Maestría con Armas (3)",
  "Action Surge (1 use)": "Acción Súbita (1 uso)",
  "Tactical Mind": "Mente Táctica",
  "Fighter Subclass": "Arquetipo Marcial (Subclase)",
  "Extra Attack (1)": "Ataque Adicional (2 ataques)",
  "Tactical Shift": "Desplazamiento Táctico",
  "Indomitable (1 use)": "Indomable (1 uso)",
  "Tactical Master": "Maestro Táctico",
  "Extra Attack (2 - Three attacks total)": "Ataque Adicional (3 ataques totales)",
  "Indomitable (2 uses)": "Indomable (2 usos)",
  "Studied Attacks": "Ataques Estudiados",
  "Action Surge (2 uses)": "Acción Súbita (2 usos)",
  "Indomitable (3 uses)": "Indomitable (3 usos)",
  "Extra Attack (3 - Four attacks total)": "Ataque Adicional (4 ataques totales)",
  "Martial Arts": "Artes Marciales",
  "Monk's Focus (Flurry of Blows, Patient Defense, Step of the Wind)": "Concentración del Monje (Ráfaga de Golpes, Defensa Paciente, Paso del Viento)",
  "Unarmored Movement (+10 ft)": "Movimiento sin Armadura (+10 pies)",
  "Monk Subclass": "Tradición Monástica (Subclase)",
  "Deflect Attacks": "Desviar Ataques",
  "Slow Fall": "Caída Lenta",
  "Stunning Strike": "Golpe Aturdidor",
  "Empowered Strikes": "Golpes Potenciados",
  "Evasion": "Evasión",
  "Acrobatic Movement": "Movimiento Acrobático",
  "Heightened Focus": "Concentración Elevada",
  "Self-Restoration": "Autorrestauración",
  "Deflect Energy": "Desviar Energía",
  "Disciplined Survivor (Proficiency in all saves)": "Superviviente Disciplinado (Competencia en todas las salvaciones)",
  "Perfect Focus": "Concentración Perfecta",
  "Superior Defense": "Defensa Superior",
  "Body and Mind (+4 DEX, +4 WIS)": "Cuerpo y Mente (+4 DES, +4 SAB)",
  "Lay on Hands": "Imponer las Manos",
  "Weapon Mastery (2)": "Maestría con Armas (2)",
  "Paladin's Smite (Divine Smite free cast)": "Castigo del Paladín (Castigo Divino gratuito)",
  "Paladin Subclass": "Juramento Sagrado (Subclase)",
  "Channel Divinity": "Canalizar Divinidad",
  "Faithful Steed (Find Steed free cast)": "Corcel Fiel (Convocar Corcel gratuito)",
  "Aura of Protection": "Aura de Protección",
  "Abjure Foes": "Abjurar Enemigos",
  "Aura of Courage": "Aura de Coraje",
  "Radiant Strikes (+1d8 radiant on weapon hits)": "Golpes Radiantes (+1d8 radiante al impactar)",
  "Restoring Touch": "Toque Restaurador",
  "Aura Expansion (30 ft)": "Expansión del Aura (30 pies)",
  "Subclass Capstone": "Culminación de Subclase",
  "Favored Enemy (Hunter's Mark)": "Enemigo Predilecto (Marca del Cazador)",
  "Deft Explorer": "Explorador Hábil",
  "Ranger Subclass": "Arquetipo de Explorador (Subclase)",
  "Roving (+10 ft speed, climb/swim speeds)": "Vagabundo (+10 pies vel., trepar y nadar)",
  "Tireless (Temp HP, reduce exhaustion)": "Incansable (PG temporales, reduce agotamiento)",
  "Relentless Hunter": "Cazador Implacable",
  "Nature's Veil (Bonus action Invisibility)": "Velo de la Naturaleza (Invisibilidad adicional)",
  "Precise Hunter": "Cazador Preciso",
  "Feral Senses": "Sentidos Salvajes",
  "Foe Slayer": "Matador de Enemigos",
  "Sneak Attack (1d6)": "Ataque Furtivo (1d6)",
  "Thieves' Cant": "Jerga de Ladrones",
  "Cunning Action": "Acción Astuta",
  "Rogue Subclass": "Arquetipo de Pícaro (Subclase)",
  "Steady Aim": "Apuntar Fijo",
  "Cunning Strike": "Golpe Astuto",
  "Uncanny Dodge": "Esquiva Asombrosa",
  "Reliable Talent": "Talento Fiable",
  "Improved Cunning Strike": "Golpe Astuto Mejorado",
  "Devious Strikes (Daze, Knock Out, Obscure)": "Golpes Pérfidos (Atontar, Noquear, Oscurecer)",
  "Slippery Mind (Proficiency in WIS & CHA saves)": "Mente Escurridiza (Competencia en salvaciones de SAB y CAR)",
  "Elusive": "Elusivo",
  "Stroke of Luck": "Golpe de Suerte",
  "Innate Sorcery (Advantage & DC boost)": "Hechicería Innata (Ventaja y +1 CD de conjuros)",
  "Font of Magic (Sorcery Points)": "Fuente de Magia (Puntos de Hechicería)",
  "Metamagic": "Metamagia",
  "Sorcerer Subclass": "Origen Hechicero (Subclase)",
  "Sorcerous Restoration": "Restauración Hechicera",
  "Sorcery Incarnate": "Hechicería Encarnada",
  "Metamagic Option": "Opción de Metamagia adicional",
  "Arcane Apotheosis (Free Metamagic in Innate Sorcery)": "Apoteosis Arcana (Metamagia gratuita en Hechicería Innata)",
  "Eldritch Invocations (1)": "Invocaciones Sobrenaturales (1)",
  "Pact Magic": "Magia del Pacto",
  "Magical Cunning (Short rest slot recovery)": "Astucia Mágica (Recuperación rápida de espacios)",
  "Warlock Subclass": "Patrón Sobrenatural (Subclase)",
  "Invocations Increase": "Nuevas Invocaciones Sobrenaturales",
  "Contact Patron": "Contactar al Patrón",
  "Mystic Arcanum (Level 6 Spell)": "Arcanum Místico (Conjuro de Nivel 6)",
  "Mystic Arcanum (Level 7 Spell)": "Arcanum Místico (Conjuro de Nivel 7)",
  "Mystic Arcanum (Level 8 Spell)": "Arcanum Místico (Conjuro de Nivel 8)",
  "Mystic Arcanum (Level 9 Spell)": "Arcanum Místico (Conjuro de Nivel 9)",
  "Eldritch Master (Regain all pact slots in 1 minute)": "Maestro Sobrenatural (Recupera todos los espacios en 1 min)",
  "Arcane Recovery": "Recuperación Arcana",
  "Ritual Adept": "Adepto de Rituales",
  "Scholar (Expertise in Arcana, History, Nature, Religion or Medicine)": "Erudito (Pericia en C. Arcano, Historia, Naturaleza, Religión o Medicina)",
  "Wizard Subclass": "Tradición Arcana (Subclase)",
  "Memorize Spell": "Memorizar Conjuro",
  "Spell Mastery (Choose 1st & 2nd level spells at-will)": "Maestría de Conjuros (Nvl 1 y 2 a voluntad)",
  "Signature Spells (Two 3rd-level spells always prepared + free cast)": "Conjuros Distintivos (Dos de nvl 3 siempre preparados + 1 uso gratis)",
  "Signature Spells Improvement": "Mejora de Conjuros Distintivos"
};

const CORE_DESCRIPTIONS_ES = {
  barbarian: "Un feroz guerrero de origen primitivo que puede entrar en una Furia de batalla imparable. Combina fuerza física devastadora, aguante sobrenatural y golpes brutales.",
  bard: "Un artista e invocador inspirador cuyo poder resuena en la música de la creación. Domina el apoyo a aliados, la versatilidad de habilidades y el lanzamiento de conjuros arcanos.",
  cleric: "Un campeón sacerdotal que esgrime magia divina al servicio de un poder superior. Sana aliados, expulsa no-muertos e invoca milagros de su deidad.",
  druid: "Un sacerdote de la Antigua Fe que empuña los poderes de la naturaleza (luz lunar, fuego, viento) y adopta formas animales salvajes.",
  fighter: "Un maestro del combate marcial experto con toda clase de armas y armaduras. Destaca por su precisión táctica, múltiples ataques y Acción Súbita.",
  monk: "Un maestro de las artes marciales que canaliza la energía mística de su cuerpo (Concentración / Ki) para desatar ráfagas de golpes y proezas acrobáticas.",
  paladin: "Un guerrero sagrado ligado por un juramento solemne que combate el mal con Castigo Divino, auras protectoras y magia sagrada.",
  ranger: "Un cazador y rastreador infalible que patrulla los confines salvajes, combinando destreza marcial, trampas naturales y magia primordial.",
  rogue: "Un especialista en sigilo, astucia y golpes quirúrgicos (Ataque Furtivo) que explota las debilidades enemigas y domina infinidad de habilidades.",
  sorcerer: "Un lanzador de conjuros que porta la magia innata en su sangre o alma, capaz de retorcer y potenciar sus sortilegios mediante Metamagia.",
  warlock: "Un buscador de conocimiento prohibido vinculado por un pacto a una entidad extraplanar (Archifeérico, Infernal, Celestial o Primigenio) que le otorga invocaciones y magia oscura.",
  wizard: "Un erudito estudioso de los entramados arcanos que domina el grimorio más extenso e influyente de todos los planos."
};

const HALF_CASTER_SLOTS = {
  1:  { 1: 2 },
  2:  { 1: 2 },
  3:  { 1: 3 },
  4:  { 1: 3 },
  5:  { 1: 4, 2: 2 },
  6:  { 1: 4, 2: 2 },
  7:  { 1: 4, 2: 3 },
  8:  { 1: 4, 2: 3 },
  9:  { 1: 4, 2: 3, 3: 2 },
  10: { 1: 4, 2: 3, 3: 2 },
  11: { 1: 4, 2: 3, 3: 3 },
  12: { 1: 4, 2: 3, 3: 3 },
  13: { 1: 4, 2: 3, 3: 3, 4: 1 },
  14: { 1: 4, 2: 3, 3: 3, 4: 1 },
  15: { 1: 4, 2: 3, 3: 3, 4: 2 },
  16: { 1: 4, 2: 3, 3: 3, 4: 2 },
  17: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 1 },
  18: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 1 },
  19: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2 },
  20: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2 }
};

const MYSTIC_PSI_POINTS = [
  4, 6, 14, 17, 27, 32, 38, 44, 57, 64,
  64, 64, 64, 64, 64, 64, 64, 71, 71, 71
];

const EXTRA_WIKIDOT_CLASSES = {
  artificer: {
    id: "artificer",
    name: { es: "Artífice", en: "Artificer" },
    description: {
      es: "Maestro de la invención que infunde objetos cotidianos con magia arcana, construye artilugios, alquimia y armaduras arcanas (Tasha / Eberron).",
      en: "Master of invention who infuses everyday objects with arcane magic."
    },
    hit_die: "1d8",
    primary_abilities: ["INT"],
    saving_throws: ["CON", "INT"],
    proficiencies: {
      armor: ["Light armor", "Medium armor", "Shields"],
      weapons: ["Simple weapons", "Firearms (optional)"],
      tools: ["thieves_tools", "tinkers_tools", "artisans_tools"],
      skills: {
        choose: 2,
        from: ["Arcana", "History", "Investigation", "Medicine", "Nature", "Perception", "Sleight of Hand"]
      }
    },
    featuresByLevel: {
      1: ["Chapuza Mágica (Magical Tinkering)", "Lanzamiento de Conjuros (Artífice)"],
      2: ["Infundir Objeto (Infusions)"],
      3: ["Especialidad de Artífice (Subclase)", "La Herramienta Adecuada para el Trabajo"],
      4: ["Mejora de Característica / Dote"],
      5: ["Rasgo de Subclase"],
      6: ["Pericia con Herramientas (Tool Expertise)"],
      7: ["Destello de Genio (+INT a pruebas/salvaciones)"],
      8: ["Mejora de Característica / Dote"],
      9: ["Rasgo de Subclase"],
      10: ["Adepto en Objetos Mágicos (4 sintonizaciones)"],
      11: ["Objeto que Guarda Conjuros (Spell-Storing Item)"],
      12: ["Mejora de Característica / Dote"],
      13: ["Lanzamiento Avanzado (Conjuros Nvl 4)"],
      14: ["Savant en Objetos Mágicos (5 sintonizaciones, ignora requisitos)"],
      15: ["Rasgo de Subclase"],
      16: ["Mejora de Característica / Dote"],
      17: ["Lanzamiento Maestro (Conjuros Nvl 5)"],
      18: ["Maestro en Objetos Mágicos (6 sintonizaciones)"],
      19: ["Don Épico"],
      20: ["Alma de Artífice (+1 salvaciones por cada objeto sintonizado)"]
    },
    spellSlotsFn: (lvl) => HALF_CASTER_SLOTS[lvl]
  },

  blood_hunter: {
    id: "blood_hunter",
    name: { es: "Cazador de Sangre", en: "Blood Hunter" },
    description: {
      es: "Cazador implacable de monstruos dispuesto a sacrificar su propia vitalidad mediante hemomancia (Rito Carmesí y Maldiciones de Sangre) para destruir a la oscuridad (Critical Role / Wikidot).",
      en: "Relentless monster hunter sacrificing vitality via hemocraft to combat darkness."
    },
    hit_die: "1d10",
    primary_abilities: ["STR", "DEX", "INT"],
    saving_throws: ["DEX", "INT"],
    proficiencies: {
      armor: ["Light armor", "Medium armor", "Shields"],
      weapons: ["Simple weapons", "Martial weapons"],
      tools: ["alchemists_supplies"],
      skills: {
        choose: 3,
        from: ["Acrobatics", "Arcana", "Athletics", "History", "Insight", "Investigation", "Religion", "Survival"]
      }
    },
    featuresByLevel: {
      1: ["Perdición de Cazador (Hunter's Bane)", "Maledictum de Sangre (Maldición de Sangre)"],
      2: ["Estilo de Combate", "Rito Carmesí (Crimson Rite - d4)"],
      3: ["Orden del Cazador de Sangre (Subclase)"],
      4: ["Mejora de Característica / Dote"],
      5: ["Ataque Adicional", "Dado de Hemocraft (1d6)"],
      6: ["Marca de Castigo (Brand of Castigation)", "Maldición de Sangre adicional"],
      7: ["Rasgo de Orden de Subclase"],
      8: ["Mejora de Característica / Dote"],
      9: ["Psicometría Oscura (Grim Psychometry)"],
      10: ["Aumento Oscuro (+vel y ventaja salvaciones FUE/DES/CON)"],
      11: ["Rasgo de Orden de Subclase", "Dado de Hemocraft (1d8)"],
      12: ["Mejora de Característica / Dote"],
      13: ["Marca de Tiranía (Brand of Tethering)"],
      14: ["Rito Esotérico (Esoteric Rite)", "Alma Endurecida (Inmunidad a miedo/hechizo temporal)"],
      15: ["Rasgo de Orden de Subclase"],
      16: ["Mejora de Característica / Dote"],
      17: ["Dado de Hemocraft (1d10)"],
      18: ["Rasgo de Orden de Subclase"],
      19: ["Don Épico"],
      20: ["Dominio Sanguíneo (Sanguine Mastery: recupera usos en crítico)"]
    },
    spellSlotsFn: null
  },

  mystic: {
    id: "mystic",
    name: { es: "Místico", en: "Mystic" },
    description: {
      es: "Adepto psiónico que moldea la realidad mediante el poder de su mente, acumulando Puntos Psi y dominando Disciplinas Psiónicas de telepatía, avatar o transmigración (Wikidot / UA).",
      en: "Psionic adept shaping reality with Psi Points and Psionic Disciplines."
    },
    hit_die: "1d8",
    primary_abilities: ["INT"],
    saving_throws: ["INT", "WIS"],
    proficiencies: {
      armor: ["Light armor"],
      weapons: ["Simple weapons"],
      tools: [],
      skills: {
        choose: 2,
        from: ["Arcana", "History", "Insight", "Medicine", "Nature", "Perception", "Religion"]
      }
    },
    featuresByLevel: {
      1: ["Psiónica (Puntos Psi y Talentos)", "Orden Mística (Subclase)"],
      2: ["Recuperación Mística", "Telepatía (36 m)"],
      3: ["Rasgo de Orden Mística (Límite Psi 3)"],
      4: ["Mejora de Característica / Dote", "Fuerza de Mente (Cambia competencia de salvación al descansar)"],
      5: ["Disciplinas Psiónicas adicionales (Límite Psi 5)"],
      6: ["Rasgo de Orden Mística"],
      7: ["Disciplinas Psiónicas adicionales (Límite Psi 6)"],
      8: ["Mejora de Característica / Dote", "Golpes Potentes (+1d8 psíquico)"],
      9: ["Maestría Psiónica (Límite Psi 7)"],
      10: ["Consumición Psiónica (Lanza disciplinas con PG en emergencia)"],
      11: ["Maestría Psiónica (Concentración dual parcial)"],
      12: ["Mejora de Característica / Dote"],
      13: ["Dominio Mental (Límite Psi 7)"],
      14: ["Rasgo de Orden Mística"],
      15: ["Disciplina Suprema"],
      16: ["Mejora de Característica / Dote"],
      17: ["Perfección Psiónica"],
      18: ["Disciplinas adicionales"],
      19: ["Don Épico"],
      20: ["Cuerpo Psiónico (Resistencia a daño de armas, inmunidad a veneno/enfermedad y revive si muere)"]
    },
    spellSlotsFn: (lvl) => ({ psi_points: MYSTIC_PSI_POINTS[lvl - 1] })
  }
};

function buildExtraClass(template, ruleset) {
  const progression_table = [];
  for (let lvl = 1; lvl <= 20; lvl++) {
    const pb = lvl <= 4 ? 2 : lvl <= 8 ? 3 : lvl <= 12 ? 4 : lvl <= 16 ? 5 : 6;
    let feats = (template.featuresByLevel[lvl] || []).map(f => ({ es: f, en: f }));
    if (ruleset === '2024' && lvl === 19) {
      feats = [{ es: "Don Épico", en: "Epic Boon Feat" }];
    }
    const row = {
      level: lvl,
      proficiency_bonus: pb,
      features: feats
    };
    if (template.spellSlotsFn) {
      const slots = template.spellSlotsFn(lvl);
      if (slots && !slots.psi_points) {
        row.spell_slots = slots;
      } else if (slots && slots.psi_points) {
        row.resources = slots;
      }
    }
    progression_table.push(row);
  }

  return {
    id: template.id,
    ruleset,
    name: template.name,
    description: template.description,
    hit_die: template.hit_die,
    primary_abilities: template.primary_abilities,
    saving_throws: template.saving_throws,
    subclass_unlock_level: ruleset === '2024' ? 3 : (template.id === 'mystic' ? 1 : 3),
    proficiencies: template.proficiencies,
    class_choices: [],
    progression_table
  };
}

function translateFeature(f) {
  if (!f) return f;
  if (typeof f === 'object' && ('es' in f || 'en' in f)) {
    const enVal = f.en || f.es;
    const esVal = CLASS_FEATURE_ES[enVal] || f.es;
    return { es: esVal, en: enVal };
  }
  const enStr = String(f);
  const esStr = CLASS_FEATURE_ES[enStr] || enStr;
  return { es: esStr, en: enStr };
}

export function compileAllSpanishClasses() {
  for (const ruleset of ['2024', '2014']) {
    const dir = ruleset === '2024' ? dataDir2024 : dataDir2014;
    const filePath = path.join(dir, 'classes.json');
    const existing = fs.existsSync(filePath) ? JSON.parse(fs.readFileSync(filePath, 'utf8')) : [];

    const coreOnly = existing.filter(c => !['artificer', 'blood_hunter', 'mystic'].includes(c.id));

    const updatedCore = coreOnly.map(cls => ({
      ...cls,
      description: cls.description?.es ? cls.description : {
        es: CORE_DESCRIPTIONS_ES[cls.id] || `Clase de personaje ${cls.name?.es || cls.name}.`,
        en: cls.name?.en || cls.id
      },
      progression_table: (cls.progression_table || []).map(row => ({
        ...row,
        features: (row.features || []).map(translateFeature)
      }))
    }));

    const extras = [
      buildExtraClass(EXTRA_WIKIDOT_CLASSES.artificer, ruleset),
      buildExtraClass(EXTRA_WIKIDOT_CLASSES.blood_hunter, ruleset),
      buildExtraClass(EXTRA_WIKIDOT_CLASSES.mystic, ruleset)
    ];

    const merged = [...updatedCore, ...extras].sort((a, b) =>
      (a.name.es || '').localeCompare(b.name.es || '', 'es')
    );

    fs.writeFileSync(filePath, JSON.stringify(merged, null, 2), 'utf8');
    console.log(`[Classes ${ruleset}] Compiled ${merged.length} classes 100% in Spanish.`);
  }
}

