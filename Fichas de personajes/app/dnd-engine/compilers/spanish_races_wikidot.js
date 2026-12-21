// spanish_races_wikidot.js
// Adds all missing playable races, Plane Shift / UA / Monster races, and standalone subraces from dnd5e.wikidot.com 100% in Spanish

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir2024 = path.join(__dirname, '../data/2024');
const dataDir2014 = path.join(__dirname, '../data/2014');

function mkRace(id, esName, enName, creatureType, sizeOptions, speedFt, darkvisionFt, traits, extras = {}) {
  return {
    id,
    name: { es: esName, en: enName },
    creature_type: creatureType,
    size_options: sizeOptions,
    speed_ft: speedFt,
    darkvision_ft: darkvisionFt,
    passive_traits: traits.map(([tid, tEs, tEn, dEs]) => ({
      id: tid,
      name: { es: tEs, en: tEn },
      desc: { es: dEs, en: dEs }
    })),
    ...extras
  };
}

const WIKIDOT_EXTRA_RACES = [
  // RAZAS NUEVAS DE WIKIDOT / PLANE SHIFT / EXTRA SOURCES
  mkRace('human_variant', 'Humano Variante', 'Variant Human', 'Humanoid', ['Medium'], 30, 0, [
    ['skills_variant', 'Versatilidad en Habilidades', 'Skills', 'Obtienes competencia en una habilidad a tu elección.'],
    ['feat_lv1', 'Talento Inicial (Dote Nivel 1)', 'Bonus Feat', 'Ganas una Dote cualquiera a tu elección desde nivel 1.']
  ], { ability_score_increases: { choice_plus_one: 2 } }),

  mkRace('pallid_elf', 'Elfo Pálido (Wildemount)', 'Pallid Elf', 'Humanoid', ['Medium'], 30, 60, [
    ['fey_ancestry', 'Linaje Feérico', 'Fey Ancestry', 'Ventaja contra ser Hechizado y la magia no puede dormirte.'],
    ['incisive_sense', 'Sentido Incisivo', 'Incisive Sense', 'Tienes ventaja en todas las pruebas de Inteligencia (Investigación) y Sabiduría (Perspicacia).'],
    ['blessing_moon_weaver', 'Bendición de la Tejedora Lunar', 'Blessing of the Moon Weaver', 'Conoces el truco Luz; a nivel 3 lanzas Dormir y a nivel 5 Invisibilidad (1 uso/descanso largo).']
  ], { ability_score_increases: { DEX: 2, WIS: 1 } }),

  mkRace('avariel', 'Elfo Alado (Avariel)', 'Avariel Elf', 'Humanoid', ['Medium'], 30, 60, [
    ['fey_ancestry', 'Linaje Feérico', 'Fey Ancestry', 'Ventaja en salvaciones contra Hechizado e inmunidad al sueño mágico.'],
    ['flight_avariel', 'Alas de Avariel', 'Flight', 'Posees alas emplumadas que otorgan velocidad de vuelo de 30 pies mientras no lleves armadura pesada ni media.']
  ], { ability_score_increases: { DEX: 2 } }),

  mkRace('sea_elf', 'Elfo Marino (Sea Elf)', 'Sea Elf', 'Humanoid', ['Medium'], 30, 60, [
    ['child_sea', 'Hijo del Mar', 'Child of the Sea', 'Velocidad de nado de 30 pies, puedes respirar aire y agua, y tienes resistencia al daño de frío.'],
    ['friend_sea', 'Amigo del Océano', 'Friend of the Sea', 'Puedes comunicarte con cualquier bestia que tenga velocidad de nado.'],
    ['keen_senses', 'Sentidos Agudos y Trance', 'Keen Senses', 'Competencia en Percepción, Linaje Feérico y Descanso Largo en 4 horas.']
  ], { ability_score_increases: { DEX: 2, CON: 1 } }),

  mkRace('shadar_kai', 'Shadar-Kai (Elfo Sombrío)', 'Shadar-Kai', 'Humanoid', ['Medium'], 30, 60, [
    ['blessing_raven_queen', 'Bendición de la Reina Cuervo', 'Blessing of the Raven Queen', 'Como acción adicional te teletransportas 30 pies; desde nivel 3 obtienes resistencia a TODO tipo de daño hasta el inicio de tu próximo turno tras teletransportarte (PB usos/descanso largo).'],
    ['necrotic_resistance', 'Resistencia Necrótica', 'Necrotic Resistance', 'Resistencia permanente al daño necrótico y Linaje Feérico.']
  ], { ability_score_increases: { DEX: 2, CON: 1 } }),

  mkRace('drow', 'Drow (Elfo Oscuro)', 'Drow', 'Humanoid', ['Medium'], 30, 120, [
    ['superior_darkvision', 'Visión en la Oscuridad Superior', 'Superior Darkvision', 'Ves en oscuridad hasta 120 pies.'],
    ['drow_magic', 'Magia Drow', 'Drow Magic', 'Conoces el truco Luces danzantes. A nivel 3 lanzas Fuego feérico y a nivel 5 Oscuridad (1/día).'],
    ['fey_ancestry', 'Linaje Feérico y Trance', 'Fey Ancestry', 'Ventaja contra Hechizado, Percepción gratis y Descanso Largo en 4 horas.']
  ], {
    ability_score_increases: { DEX: 2, CHA: 1 },
    spells_by_level: {
      1: { spell_id: 'dancing_lights', always_prepared: true },
      3: { spell_id: 'faerie_fire', always_prepared: true, free_casts_long_rest: 1 },
      5: { spell_id: 'darkness', always_prepared: true, free_casts_long_rest: 1 }
    }
  }),

  mkRace('high_elf', 'Alto Elfo', 'High Elf', 'Humanoid', ['Medium'], 30, 60, [
    ['high_elf_magic', 'Magia de Alto Elfo', 'High Elf Magic', 'Conoces el truco Prestidigitación. A nivel 3 lanzas Detectar magia y a nivel 5 Paso brumoso (1/descanso largo).'],
    ['fey_ancestry', 'Linaje Feérico y Sentidos Agudos', 'Fey Ancestry', 'Ventaja contra Hechizado, Percepción gratis y Trance de 4 horas.']
  ], {
    ability_score_increases: { DEX: 2, INT: 1 },
    spells_by_level: {
      1: { spell_id: 'prestidigitation', always_prepared: true },
      3: { spell_id: 'detect_magic', always_prepared: true, free_casts_long_rest: 1 },
      5: { spell_id: 'misty_step', always_prepared: true, free_casts_long_rest: 1 }
    }
  }),

  mkRace('wood_elf', 'Elfo de los Bosques', 'Wood Elf', 'Humanoid', ['Medium'], 35, 60, [
    ['fleet_foot', 'Pies Ligeros (35 pies)', 'Fleet of Foot', 'Tu velocidad base aumenta a 35 pies.'],
    ['wood_elf_magic', 'Magia Silvestre y Máscara de la Espesura', 'Wood Elf Magic', 'Puedes esconderte incluso estando ligeramente oscurecido por follaje o niebla. Truco Saber druídico, Zancada prodigiosa (nv 3) y Pasar sin rastro (nv 5).']
  ], {
    ability_score_increases: { DEX: 2, WIS: 1 },
    spells_by_level: {
      1: { spell_id: 'druidcraft', always_prepared: true },
      3: { spell_id: 'longstrider', always_prepared: true, free_casts_long_rest: 1 },
      5: { spell_id: 'pass_without_trace', always_prepared: true, free_casts_long_rest: 1 }
    }
  }),

  mkRace('astral_elf', 'Elfo Astral (Spelljammer)', 'Astral Elf', 'Humanoid', ['Medium'], 30, 60, [
    ['starlight_step', 'Paso de Luz Estelar', 'Starlight Step', 'Como acción adicional te teletransportas 30 pies (PB usos/descanso largo).'],
    ['astral_fire', 'Fuego Astral y Trance Astral', 'Astral Fire', 'Elige un truco (Luces danzantes, Luz o Llama sagrada). Cambias una competencia en habilidad o arma tras cada Trance de 4 horas.']
  ]),

  mkRace('duergar', 'Duergar (Enano Gris)', 'Duergar', 'Humanoid', ['Medium'], 30, 120, [
    ['duergar_magic', 'Magia Psiónica Duergar', 'Duergar Magic', 'A nivel 3 lanzas Agrandar/Reducir (sobre ti) y a nivel 5 Invisibilidad (1 uso/descanso largo).'],
    ['psionic_fortitude', 'Fortaleza Psiónica y Resistencia Enana', 'Psionic Fortitude', 'Ventaja en salvaciones contra ilusiones, hechizos, parálisis y resistencia al veneno.']
  ], { ability_score_increases: { CON: 2, STR: 1 } }),

  mkRace('hill_dwarf', 'Enano de las Colinas', 'Hill Dwarf', 'Humanoid', ['Medium'], 25, 60, [
    ['dwarven_toughness', 'Dureza Enana (+1 PG/nivel)', 'Dwarven Toughness', 'Tus Puntos de Golpe máximos aumentan en +1 por cada nivel que tengas.'],
    ['dwarven_resilience', 'Resistencia Enana', 'Dwarven Resilience', 'Resistencia al veneno y ventaja en salvaciones contra veneno.']
  ], { ability_score_increases: { CON: 2, WIS: 1 } }),

  mkRace('mountain_dwarf', 'Enano de las Montañas', 'Mountain Dwarf', 'Humanoid', ['Medium'], 25, 60, [
    ['dwarven_armor', 'Entrenamiento Marcial Enano', 'Armor Training', 'Competencia con armaduras ligeras y medias, hachas de batalla, hachas de mano, martillos ligeros y martillos de guerra.'],
    ['dwarven_resilience', 'Resistencia Enana', 'Dwarven Resilience', 'Resistencia al veneno y ventaja en salvaciones contra veneno.']
  ], { ability_score_increases: { CON: 2, STR: 2 } }),

  mkRace('deep_gnome', 'Gnomo de las Profundidades (Svirfneblin)', 'Deep Gnome (Svirfneblin)', 'Humanoid', ['Small'], 30, 120, [
    ['gift_svirfneblin', 'Don de los Svirfneblin', 'Gift of the Svirfneblin', 'Visión oscuridad 120 pies. A nivel 3 lanzas Disfrazarse y a nivel 5 Indetectable (Nondetection) gratis.'],
    ['stone_camouflage', 'Camuflaje Pétreo y Astucia Gnoma', 'Svirfneblin Camouflage', 'Ventaja en Sigilo en terreno rocoso (PB usos/día) y ventaja en salvaciones de INT, SAB y CAR contra magia.']
  ], { ability_score_increases: { INT: 2, DEX: 1 } }),

  mkRace('air_genasi', 'Genasí de Aire', 'Air Genasi', 'Humanoid', ['Medium'], 35, 60, [
    ['unending_breath', 'Aliento Interminable y Resistencia Eléctrica', 'Unending Breath', 'Velocidad 35 pies, resistencia al rayo y aguantas la respiración indefinidamente.'],
    ['mingle_wind', 'Mezclarse con el Viento', 'Mingle with the Wind', 'Truco Agarre electrizante, Caída de pluma (nv 3) y Levitar (nv 5) gratis.']
  ]),

  mkRace('earth_genasi', 'Genasí de Tierra', 'Earth Genasi', 'Humanoid', ['Medium'], 30, 60, [
    ['earth_walk', 'Caminar de Tierra y Fusión Pétrea', 'Merge with Stone', 'Ignoras terreno difícil de tierra/roca. Conoces el truco Guarda contra hojas (acción adicional PB/día) y lanzas Pasar sin rastro a nv 5.']
  ]),

  mkRace('fire_genasi', 'Genasí de Fuego', 'Fire Genasi', 'Humanoid', ['Medium'], 30, 60, [
    ['fire_res_genasi', 'Resistencia Ígnea y Alcanzar la Llama', 'Reach to the Blaze', 'Resistencia al fuego. Truco Producir llama, Manos ardientes (nv 3) y Espada flamígera (nv 5).']
  ]),

  mkRace('water_genasi', 'Genasí de Agua', 'Water Genasi', 'Humanoid', ['Medium'], 30, 60, [
    ['amphibious_genasi', 'Anfibio y Llamada de la Ola', 'Call to the Wave', 'Resistencia al ácido, velocidad de nado 30 pies y respiras agua y aire. Truco Salpicadura ácida, Crear o destruir agua (nv 3) y Caminar sobre las aguas (nv 5).']
  ]),

  mkRace('locathah', 'Locathah (Wikidot)', 'Locathah', 'Humanoid', ['Medium'], 30, 0, [
    ['natural_armor_loc', 'Armadura Natural (CA 12 + DES)', 'Natural Armor', 'Tu piel escamosa otorga una CA base de 12 + modificador de Destreza.'],
    ['observant_athletic', 'Observador y Atlético', 'Observant & Athletic', 'Competencia en Atletismo y Percepción; velocidad de nado 30 pies y ventaja contra miedo, parálisis, sueño, veneno y aturdido.'],
    ['limited_amphibious', 'Anfibio Limitado', 'Limited Amphibiousness', 'Respiras agua y aire, pero necesitas sumergirte en agua al menos cada 4 horas.']
  ], { ability_score_increases: { STR: 2, DEX: 1 } }),

  mkRace('siren', 'Sirena Alada (Plane Shift Ixalan)', 'Siren', 'Humanoid', ['Medium'], 25, 0, [
    ['flight_siren', 'Vuelo (30 pies)', 'Flight', 'Posees alas marinas que otorgan velocidad de vuelo de 30 pies (sin armadura media ni pesada).'],
    ['siren_song', 'Canto de Sirena', 'Siren\'s Song', 'Conoces el conjuro Amistad animal y puedes encantar con tu voz melodiosa. Competencia en Trato con Animales.']
  ], { ability_score_increases: { CHA: 2 } }),

  mkRace('merfolk', 'Sirenio / Merfolk (Zendikar / Ixalan)', 'Merfolk', 'Humanoid', ['Medium'], 30, 0, [
    ['amphibious_merfolk', 'Anfibio y Velocidad Acuática', 'Amphibious', 'Puedes respirar aire y agua y posees velocidad de nado de 30 pies.'],
    ['lore_waters', 'Saber de las Aguas o Vientos', 'Lore of the Waters', 'Obtienes competencia en Supervivencia/Naturaleza o un truco de druida o mago según tu linaje de mar o río.']
  ], { ability_score_increases: { CHA: 2, WIS: 1 } }),

  mkRace('naga', 'Naga (Plane Shift Amonkhet)', 'Naga', 'Monstrosity', ['Medium'], 30, 0, [
    ['speed_burst_naga', 'Impulso de Velocidad', 'Speed Burst', 'Como acción adicional bajas el torso al suelo para ganar +5 pies de velocidad hasta el final de tu turno.'],
    ['natural_weapons_naga', 'Mordisco Venenoso y Constricción', 'Natural Weapons', 'Tu mordisco inflige 1d4 perforante + 1d4 veneno (CON); tus anillos serpentinos apresan objetivos al golpear (1d6 contundente).'],
    ['poison_immunity', 'Inmunidad al Veneno', 'Poison Immunity', 'Eres completamente INMUNE al daño de veneno y al estado Envenenado.']
  ], { ability_score_increases: { CON: 2, INT: 1 } }),

  mkRace('aven', 'Aven (Plane Shift Amonkhet)', 'Aven', 'Humanoid', ['Medium'], 25, 0, [
    ['flight_aven', 'Vuelo Aviano (30 pies)', 'Flight', 'Posees alas con velocidad de vuelo de 30 pies mientras no vistas armadura media o pesada.'],
    ['keen_sight_aven', 'Ojo de Halcón o Cabeza de Ibis', 'Hawkeye / Ibis-Headed', 'Competencia en Percepción sin desventaja en ataques a larga distancia (Halcón), o sumas +1d4 a pruebas de Historia, Arcano y Religión (Ibis).']
  ], { ability_score_increases: { DEX: 2, WIS: 2 } }),

  mkRace('khenra', 'Khenra (Plane Shift Amonkhet)', 'Khenra', 'Humanoid', ['Medium'], 35, 0, [
    ['khenra_twins', 'Gemelo Khenra', 'Khenra Twins', 'Si tienes un gemelo vivo dentro de 30 pies repites un 1 en cualquier d20; si no tienes gemelo eres INMUNE al estado Asustado.'],
    ['khenra_training', 'Entrenamiento con Armas Khenra', 'Khenra Weapon Training', 'Competencia con jabalina, khopesh y lanza corta; velocidad base 35 pies.']
  ], { ability_score_increases: { DEX: 2, STR: 1 } }),

  mkRace('kor', 'Kor (Plane Shift Zendikar)', 'Kor', 'Humanoid', ['Medium'], 30, 0, [
    ['kor_climbing', 'Escalador Nato', 'Kor Climbing', 'Obtienes velocidad de escalada de 30 pies y competencia en Atletismo y Acrobacias.'],
    ['lucky_kor', 'Suerte y Valentía Kor', 'Lucky / Brave', 'Cuando sacas un 1 en ataque, prueba o salvación repites el dado; tienes ventaja contra el estado Asustado.']
  ], { ability_score_increases: { DEX: 2, WIS: 1 } }),

  mkRace('aetherborn', 'Nacido del Éter (Kaladesh)', 'Aetherborn', 'Humanoid', ['Medium'], 30, 60, [
    ['born_aether', 'Nacido del Éter', 'Born of Aether', 'Obtienes resistencia permanente al daño necrótico y competencia en Intimidación.'],
    ['drain_life', 'Toque Drenador de Vida (Opcional)', 'Menacing', 'Algunos nacidos del éter pueden drenar fuerza vital cuerpo a cuerpo para curarse en combate.']
  ], { ability_score_increases: { CHA: 2, choice_plus_one: 2 } }),

  mkRace('vampire_ps', 'Vampiro (Ixalan / Zendikar)', 'Vampire', 'Humanoid', ['Medium'], 30, 60, [
    ['vampiric_resistance', 'Resistencia Vampírica', 'Vampiric Resistance', 'Obtienes resistencia permanente al daño necrótico y Visión en la Oscuridad 60 pies.'],
    ['blood_thirst', 'Sed de Sangre', 'Blood Thirst', 'Mordisco natural (1d4 perforante + 1d6 necrótico) contra criaturas voluntarias o apresadas que te cura la misma vida que el daño necrótico infligido.']
  ], { ability_score_increases: { CHA: 2, WIS: 1 } }),

  mkRace('viashino', 'Viashino (UA / Ravnica)', 'Viashino', 'Humanoid', ['Medium'], 30, 0, [
    ['lashing_tail', 'Látigo de Cola y Mordisco', 'Lashing Tail / Bite', 'Mordisco 1d4 perforante. Como reacción cuando un enemigo falla o se mueve puedes azotarle con tu cola (1d4 cortante).'],
    ['wiry_frame', 'Complexión Ágil', 'Wiry Frame', 'Competencia en Acrobacias o Sigilo.']
  ], { ability_score_increases: { DEX: 2, STR: 1 } }),

  mkRace('glitchling', 'Glitchling (UA Constructo)', 'Glitchling', 'Construct', ['Medium'], 30, 0, [
    ['balance_existence', 'Equilibrio de la Existencia', 'Balance Existence', 'Antes de tirar un d20 puedes sustituir cualquier resultado de 9 o menos por un 10 garantizado (PB usos/día).'],
    ['armored_plating', 'Placa Blindada y Alas Mecánicas', 'Armored Plating', 'CA natural base 14 + DES y alas mecánicas que otorgan velocidad de vuelo de 30 pies hasta el fin de tu turno.']
  ]),

  mkRace('revenant', 'Retornado / Revenant (UA)', 'Revenant', 'Undead', ['Medium'], 30, 60, [
    ['relentless_nature', 'Naturaleza Implacable', 'Relentless Nature', 'Si estás por debajo de la mitad de tu vida regeneras 1 PG al inicio de tu turno; siempre conoces la dirección y distancia de tu objetivo jurado de venganza, y si mueres revives a las 24 horas hasta cumplir tu venganza.']
  ], { ability_score_increases: { CON: 1 } }),

  mkRace('gnoll', 'Gnoll (Monstruoso Jugable)', 'Gnoll', 'Humanoid', ['Medium'], 30, 60, [
    ['rampage', 'Alboroto (Rampage)', 'Rampage', 'Cuando reduces a un enemigo a 0 PG cuerpo a cuerpo, puedes usar tu acción adicional para moverte hasta la mitad de velocidad y realizar un ataque de Mordisco (1d4 + FUE).'],
    ['keen_smell', 'Olfato Agudo', 'Keen Smell', 'Competencia en Percepción o Supervivencia y Visión en la Oscuridad 60 pies.']
  ], { ability_score_increases: { STR: 2, CON: 1 } }),

  mkRace('kuo_toa', 'Kuo-Toa (Profundidades)', 'Kuo-Toa', 'Humanoid', ['Medium'], 30, 120, [
    ['amphibious_kuotoa', 'Anfibio y Percepción Sobrenatural', 'Otherworldly Perception', 'Respiras agua y aire, velocidad de nado 30 pies y sientes la presencia de criaturas invisibles o etéreas a 30 pies.'],
    ['slippery', 'Piel Resbaladiza', 'Slippery', 'Tienes ventaja en todas las pruebas y salvaciones para escapar de agarres o ataduras.']
  ], { ability_score_increases: { WIS: 2, DEX: 1 } }),

  mkRace('grimlock', 'Grimlock (Subterráneo)', 'Grimlock', 'Humanoid', ['Medium'], 30, 0, [
    ['blindsight_grim', 'Vista Ciega (Blindsight 30 pies)', 'Blindsight', 'Eres ciego pero percibes tu entorno a 30 pies mediante Vista Ciega por oído y olfato agudos; inmunidad a efectos visuales.'],
    ['stone_camouflage_grim', 'Camuflaje en Roca', 'Stone Camouflage', 'Ventaja en pruebas de Sigilo para esconderte en terreno rocoso.']
  ], { ability_score_increases: { STR: 2, CON: 1 } }),

  mkRace('skeleton', 'Esqueleto Despierto (Monstruoso)', 'Skeleton', 'Undead', ['Medium'], 30, 60, [
    ['undead_fortitude_sk', 'Naturaleza No-muerta y Pertenencias Óseas', 'Undead Nature', 'No necesitas comer, beber, respirar ni dormir; inmunidad al veneno y al estado Envenenado.'],
    ['play_dead', 'Hacerse el Muerto', 'False Appearance', 'Mientras permanezcas inmóvil eres indistinguible de un esqueleto inanimado corriente.']
  ], { ability_score_increases: { DEX: 2, CON: 1 } }),

  mkRace('zombie', 'Zombi Consciente (Monstruoso)', 'Zombie', 'Undead', ['Medium'], 25, 60, [
    ['undead_fortitude_zb', 'Fortaleza de No-muerto', 'Undead Fortitude', 'Si el daño te reduciría a 0 PG (que no sea radiante ni crítico) puedes tirar salvación CON (CD 5 + daño) para quedarte a 1 PG en su lugar.'],
    ['undead_resilience', 'Inmunidad al Veneno', 'Undead Nature', 'Inmune a daño y estado de veneno y no necesitas respirar ni dormir.']
  ], { ability_score_increases: { CON: 2, STR: 1 } })
];

export function compileAllSpanishRaces() {
  for (const ruleset of ['2024', '2014']) {
    const file = ruleset === '2024' ? 'species.json' : 'races.json';
    const filePath = path.join(ruleset === '2024' ? dataDir2024 : dataDir2014, file);
    const existing = JSON.parse(fs.readFileSync(filePath, 'utf8'));

    const existingIds = new Set(existing.map(r => r.id));
    const additions = WIKIDOT_EXTRA_RACES
      .filter(r => !existingIds.has(r.id))
      .map(r => ({
        ...r,
        ruleset
      }));

    const merged = [...existing, ...additions].sort((a, b) =>
      (a.name?.es || '').localeCompare(b.name?.es || '', 'es')
    );

    fs.writeFileSync(filePath, JSON.stringify(merged, null, 2), 'utf8');
    console.log(`[Races/Species ${ruleset}] Compiled ${merged.length} entries 100% in Spanish.`);
  }
}

