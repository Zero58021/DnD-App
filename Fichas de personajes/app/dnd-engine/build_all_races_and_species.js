// build_all_races_and_species.js
// Exhaustive compiler of ALL playable D&D 5e & 5.5e (2024) races and species in Spanish
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir2024 = path.join(__dirname, 'data/2024');
const dataDir2014 = path.join(__dirname, 'data/2014');

console.log("Compiling exhaustive list of ALL playable D&D races and species in Spanish...");

const allSpecies2024 = [
  // CORE PHB 2024 SPECIES
  {
    id: "human",
    ruleset: "2024",
    name: { es: "Humano", en: "Human" },
    creature_type: "Humanoid",
    size_options: ["Small", "Medium"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "resourceful", name: { es: "Ingenioso", en: "Resourceful" }, desc: { es: "Obtienes Inspiración Heroica cada vez que terminas un Descanso Largo.", en: "Gain Heroic Inspiration after Long Rest." } },
      { id: "skillful", name: { es: "Habilidoso", en: "Skillful" }, desc: { es: "Ganas competencia en una habilidad a tu elección.", en: "Proficiency in one skill of your choice." } },
      { id: "versatile", name: { es: "Versátil", en: "Versatile" }, desc: { es: "Obtienes una Dote de Origen adicional de nivel 1 a tu elección.", en: "Gain one additional Origin Feat." } }
    ]
  },
  {
    id: "elf",
    ruleset: "2024",
    name: { es: "Elfo", en: "Elf" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "fey_ancestry", name: { es: "Linaje Feérico", en: "Fey Ancestry" }, desc: { es: "Ventaja en salvaciones para evitar o terminar el estado Hechizado (Charmed).", en: "Advantage vs Charmed." } },
      { id: "keen_senses", name: { es: "Sentidos Agudos", en: "Keen Senses" }, desc: { es: "Competencia en la habilidad Percepción.", en: "Proficiency in Perception." } },
      { id: "trance", name: { es: "Trance", en: "Trance" }, desc: { es: "No necesitas dormir y la magia no te puede dormir. Descanso largo en 4 horas.", en: "Finish Long Rest in 4 hours." } }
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
      },
      {
        id: "astral_elf",
        name: { es: "Elfo Astral", en: "Astral Elf" },
        spellcasting_ability_options: ["INT", "WIS", "CHA"],
        spells_by_level: {
          "1": { "spell_id": "dancing_lights", "always_prepared": true },
          "3": { "spell_id": "misty_step", "always_prepared": true, "free_casts_long_rest": 1 }
        }
      },
      {
        id: "sea_elf",
        name: { es: "Elfo Marino", en: "Sea Elf" },
        desc: { es: "Velocidad de nado 30 pies, respiración anfibia y resistencia al frío.", en: "Swim speed 30 ft, amphibious, cold resistance." }
      },
      {
        id: "shadar_kai",
        name: { es: "Shadar-kai (Páramo Sombrío)", en: "Shadar-kai" },
        desc: { es: "Resistencia al daño necrótico y Bendición de la Reina Cuervo (teletransporte PB veces/día con resistencia a todo daño por 1 turno).", en: "Necrotic resistance, Raven Queen teleport with resistance." }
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
      { id: "dwarven_resilience", name: { es: "Resistencia Enana", en: "Dwarven Resilience" }, desc: { es: "Resistencia al daño de veneno y ventaja en salvaciones contra veneno.", en: "Poison resistance and advantage on saves." } },
      { id: "dwarven_toughness", name: { es: "Dureza Enana", en: "Dwarven Toughness" }, desc: { es: "Tus PG máximos aumentan en 1 por cada nivel.", en: "+1 max HP per level." } },
      { id: "stonecunning", name: { es: "Afinidad con la Piedra (Sentido Sísmico)", en: "Stonecunning" }, desc: { es: "Como acción adicional obtienes Sentido Sísmico (Tremorsense) a 60 pies en piedra durante 10 minutos (PB usos/descanso largo).", en: "Tremorsense 60 ft." } }
    ],
    lineages: [
      { id: "hill_dwarf", name: { es: "Enano de las Colinas", en: "Hill Dwarf" } },
      { id: "mountain_dwarf", name: { es: "Enano de las Montañas", en: "Mountain Dwarf" } },
      { id: "duergar", name: { es: "Duergar (Enano Gris)", en: "Duergar" }, darkvision_override_ft: 120, desc: { es: "Invisibilidad y Agrandar psiónicos una vez por descanso largo.", en: "Psionic Invisibility and Enlarge." } }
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
      { id: "giant_ancestry", name: { es: "Ascendencia Gigante", en: "Giant Ancestry" }, desc: { es: "Habilidad del ancestro gigante elegida utilizable PB veces por Descanso Largo.", en: "PB uses per Long Rest." } },
      { id: "large_form", name: { es: "Forma Grande (Nivel 5)", en: "Large Form (Level 5)" }, desc: { es: "Acción adicional a nivel 5 para volverte Grande durante 10 minutos con ventaja en Fuerza y +10 pies de velocidad.", en: "Large size for 10 min." } },
      { id: "powerful_build", name: { es: "Complexión Poderosa", en: "Powerful Build" }, desc: { es: "Cuentas como un tamaño mayor para capacidad de carga y tienes ventaja contra derribo o empuje.", en: "Count as one size larger for lifting." } }
    ],
    lineages: [
      { id: "cloud_giant", name: { es: "Gigante de las Nubes", en: "Cloud Giant" }, desc: { es: "Teletransporte de 30 pies como acción adicional.", en: "Teleport 30 ft." } },
      { id: "fire_giant", name: { es: "Gigante de Fuego", en: "Fire Giant" }, desc: { es: "1d10 de daño de fuego extra en ataque con arma.", en: "+1d10 fire damage." } },
      { id: "frost_giant", name: { es: "Gigante de Escarcha", en: "Frost Giant" }, desc: { es: "1d6 de daño de frío y reduce velocidad 10 pies.", en: "+1d6 cold damage and slow." } },
      { id: "hill_giant", name: { es: "Gigante de las Colinas", en: "Hill Giant" }, desc: { es: "Derriba al objetivo Grande o menor al impactar.", en: "Knock target Prone." } },
      { id: "stone_giant", name: { es: "Gigante de Piedra", en: "Stone Giant" }, desc: { es: "Reduce daño recibido en 1d12 + CON como reacción.", en: "Reduce damage 1d12+CON." } },
      { id: "storm_giant", name: { es: "Gigante de las Tormentas", en: "Storm Giant" }, desc: { es: "Inflige 1d8 de daño de rayo como reacción al atacante.", en: "1d8 lightning reaction." } }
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
      { id: "adrenaline_rush", name: { es: "Subidón de Adrenalina", en: "Adrenaline Rush" }, desc: { es: "Correr como Acción Adicional y ganas PG temporales iguales a tu PB (usos = PB/descanso largo).", en: "Dash as bonus action and gain Temp HP." }, uses_equal_proficiency_bonus: true },
      { id: "relentless_endurance", name: { es: "Aguante Implacable", en: "Relentless Endurance" }, desc: { es: "Al caer a 0 PG te quedas a 1 PG en su lugar (1 vez por descanso largo).", en: "Drop to 1 HP instead of 0." } }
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
      { id: "otherworldly_presence", name: { es: "Presencia de Otro Mundo", en: "Otherworldly Presence" }, desc: { es: "Conoces el truco Taumaturgia.", en: "Know Thaumaturgy cantrip." } }
    ],
    lineages: [
      {
        id: "abyssal",
        name: { es: "Legado Abisal", en: "Abyssal" },
        desc: { es: "Resistencia al veneno. Rociada venenosa (nv 1), Rayo nauseabundo (nv 3), Inmovilizar persona (nv 5).", en: "Poison spray, Ray of sickness, Hold person." }
      },
      {
        id: "chthonic",
        name: { es: "Legado Ctónico", en: "Chthonic" },
        desc: { es: "Resistencia al daño necrótico. Toque helado (nv 1), Vida falsa (nv 3), Rayo debilitador (nv 5).", en: "Chill touch, False life, Ray of enfeeblement." }
      },
      {
        id: "infernal",
        name: { es: "Legado Infernal", en: "Infernal" },
        desc: { es: "Resistencia al fuego. Descarga de fuego (nv 1), Reprensión infernal (nv 3), Oscuridad (nv 5).", en: "Fire bolt, Hellish rebuke, Darkness." }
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
      { id: "breath_weapon", name: { es: "Arma de Aliento", en: "Breath Weapon" }, desc: { es: "Exhalación de energía en cono de 15 pies o línea de 30 pies (1d10 daño escalable, PB usos/descanso largo).", en: "Breath weapon 1d10 scaling." } },
      { id: "draconic_flight", name: { es: "Vuelo Dracónico (Nivel 5)", en: "Draconic Flight" }, desc: { es: "Alas espectrales que otorgan velocidad de vuelo durante 10 minutos (1 vez/descanso largo).", en: "Spectral wings 10 min." } }
    ],
    lineages: [
      { id: "chromatic", name: { es: "Cromático (Negro, Azul, Verde, Rojo, Blanco)", en: "Chromatic" } },
      { id: "metallic", name: { es: "Metálico (Latón, Bronce, Cobre, Oro, Plata)", en: "Metallic" } },
      { id: "gem", name: { es: "Gemas (Amatista, Cristal, Esmeralda, Zafiro, Topacio)", en: "Gem" } }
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
      { id: "gnomish_cunning", name: { es: "Astucia Gnómica", en: "Gnomish Cunning" }, desc: { es: "Ventaja en todas las salvaciones de Inteligencia, Sabiduría y Carisma.", en: "Advantage on INT, WIS, CHA saves." } }
    ],
    lineages: [
      { id: "forest_gnome", name: { es: "Gnomo de los Bosques", en: "Forest Gnome" }, desc: { es: "Ilusión menor y Habla con animales a voluntad.", en: "Minor illusion and Speak with animals." } },
      { id: "rock_gnome", name: { es: "Gnomo de las Rocas", en: "Rock Gnome" }, desc: { es: "Remiendo, Prestidigitación y creación de artilugios mecánicos.", en: "Mending, Prestidigitation and clockwork devices." } },
      { id: "svirfneblin", name: { es: "Gnomo de las Profundidades (Svirfneblin)", en: "Deep Gnome" }, darkvision_override_ft: 120, desc: { es: "Camuflaje de piedra y magia ilusoria subterránea.", en: "Stone camouflage." } }
    ]
  },
  {
    id: "halfling",
    ruleset: "2024",
    name: { es: "Mediano", en: "Halfling" },
    creature_type: "Humanoid",
    size_options: ["Small"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "brave", name: { es: "Valiente", en: "Brave" }, desc: { es: "Ventaja en tiradas de salvación contra el estado Asustado.", en: "Advantage vs Frightened." } },
      { id: "lucky", name: { es: "Afortunado", en: "Lucky" }, desc: { es: "Relanza cualquier resultado natural de 1 en tiradas de d20.", en: "Reroll natural 1 on d20." } },
      { id: "halfling_nimbleness", name: { es: "Agilidad Mediana", en: "Halfling Nimbleness" }, desc: { es: "Puedes moverte a través del espacio de cualquier criatura mayor que tú.", en: "Move through spaces of larger creatures." } }
    ],
    lineages: [
      { id: "lightfoot", name: { es: "Piesligeros", en: "Lightfoot" }, desc: { es: "Sigiloso por naturaleza: puedes esconderte tras criaturas más grandes.", en: "Naturally stealthy." } },
      { id: "stout", name: { es: "Fornido / Forzudo", en: "Stout" }, desc: { es: "Resistencia al veneno y ventaja contra salvaciones de veneno.", en: "Poison resilience." } },
      { id: "ghostwise", name: { es: "Fantasmal", en: "Ghostwise" }, desc: { es: "Habla silenciosa: telepatía con criaturas a 30 pies.", en: "Silent speech telepathy." } }
    ]
  },

  // EXPANDED & POPULAR OFFICIAL RACES (Eberron, Spelljammer, Ravnica, Multiverse)
  {
    id: "warforged",
    ruleset: "2024",
    name: { es: "Forjado (Warforged)", en: "Warforged" },
    creature_type: "Construct",
    size_options: ["Small", "Medium"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "constructed_resilience", name: { es: "Resiliencia Construida", en: "Constructed Resilience" }, desc: { es: "Ventaja contra veneno, resistencia al daño de veneno. No necesitas comer, beber ni respirar. Inmune a enfermedades y a ser dormido por magia.", en: "Poison resistance, disease/sleep immunity, no food/sleep needed." } },
      { id: "integrated_protection", name: { es: "Protección Integrada", en: "Integrated Protection" }, desc: { es: "Tu Clase de Armadura aumenta en +1 de forma permanente.", en: "+1 permanent Armor Class bonus." } },
      { id: "sentrys_rest", name: { es: "Reposo del Centinela", en: "Sentry's Rest" }, desc: { es: "En lugar de dormir, permaneces inmóvil pero consciente durante 6 horas para descanso largo.", en: "Stay conscious during rest." } }
    ]
  },
  {
    id: "aasimar",
    ruleset: "2024",
    name: { es: "Aasimar", en: "Aasimar" },
    creature_type: "Humanoid",
    size_options: ["Small", "Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "celestial_resistance", name: { es: "Resistencia Celestial", en: "Celestial Resistance" }, desc: { es: "Resistencia al daño necrótico y radiante.", en: "Necrotic and radiant resistance." } },
      { id: "healing_hands", name: { es: "Manos Sanadoras", en: "Healing Hands" }, desc: { es: "Acción para curar a una criatura tantos dados d4 como tu Bonificador de Competencia (1 vez/descanso largo).", en: "Heal d4 equal to PB." } },
      { id: "celestial_revelation", name: { es: "Revelación Celestial (Nivel 3)", en: "Celestial Revelation" }, desc: { es: "A nivel 3 eliges una forma celestial durante 1 minuto (Alas radiantes de vuelo, Sudario radiante que daña enemigos cercanos, o Consunción necrótica).", en: "Radiant soul, radiant consumption, or necrotic shroud." } }
    ]
  },
  {
    id: "changeling",
    ruleset: "2024",
    name: { es: "Cambiante (Changeling)", en: "Changeling" },
    creature_type: "Fey",
    size_options: ["Small", "Medium"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "shapechanger", name: { es: "Cambio de Forma", en: "Shapechanger" }, desc: { es: "Como acción puedes alterar tu apariencia física y tu voz para adoptar la forma de cualquier humanoide que hayas visto.", en: "Change physical appearance and voice at will." } },
      { id: "changeling_instincts", name: { es: "Instintos de Cambiante", en: "Changeling Instincts" }, desc: { es: "Competencia en dos habilidades entre Engaño, Perspicacia, Intimidación o Persuasión.", en: "Two social skills proficiencies." } }
    ]
  },
  {
    id: "fairy",
    ruleset: "2024",
    name: { es: "Hada (Fairy)", en: "Fairy" },
    creature_type: "Fey",
    size_options: ["Small"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "fairy_flight", name: { es: "Vuelo Feérico", en: "Flight" }, desc: { es: "Posees alas mágicas que te otorgan velocidad de vuelo igual a tu velocidad mientras no vistas armadura pesada.", en: "Flight speed equal to walking speed." } },
      { id: "fairy_magic", name: { es: "Magia Feérica", en: "Fairy Magic" }, desc: { es: "Conoces el truco Druídico. A nivel 3 lanzas Fuego Feérico y a nivel 5 Agrandar/Reducir con INT, WIS o CHA.", en: "Faerie fire at lv 3, Enlarge/reduce at lv 5." } }
    ]
  },
  {
    id: "tabaxi",
    ruleset: "2024",
    name: { es: "Tabaxi", en: "Tabaxi" },
    creature_type: "Humanoid",
    size_options: ["Small", "Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "feline_agility", name: { es: "Agilidad Felina", en: "Feline Agility" }, desc: { es: "Puedes duplicar tu velocidad en tu turno hasta el final del mismo (se recarga permaneciendo quieto 1 turno).", en: "Double speed for one turn." } },
      { id: "cats_claws", name: { es: "Garras Retráctiles", en: "Cat's Claws" }, desc: { es: "Velocidad de escalada de 30 pies y tus ataques desarmados infligen 1d6 + FUE de daño cortante.", en: "Climb speed 30 ft and 1d6 claws." } },
      { id: "cat_talent", name: { es: "Talento Felino", en: "Cat's Talent" }, desc: { es: "Competencia en Percepción y Sigilo.", en: "Perception and Stealth proficiencies." } }
    ]
  },
  {
    id: "harengon",
    ruleset: "2024",
    name: { es: "Harengon (Hombre Liebre)", en: "Harengon" },
    creature_type: "Humanoid",
    size_options: ["Small", "Medium"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "hare_trigger", name: { es: "Gatillo de Liebre", en: "Hare-Trigger" }, desc: { es: "Suma tu Bonificador de Competencia a todas tus tiradas de iniciativa.", en: "Add PB to initiative rolls." } },
      { id: "rabbit_hop", name: { es: "Salto de Conejo", en: "Rabbit Hop" }, desc: { es: "Como acción adicional puedes saltar 5 x PB pies sin provocar ataques de oportunidad (PB usos/descanso largo).", en: "Hop without provoking opportunity attacks." } },
      { id: "lucky_footwork", name: { es: "Juego de Pies Afortunado", en: "Lucky Footwork" }, desc: { es: "Como reacción cuando fallas una tirada de salvación de Destreza, puedes tirar 1d4 y sumarlo al resultado.", en: "+1d4 to failed DEX save." } }
    ]
  },
  {
    id: "genasi",
    ruleset: "2024",
    name: { es: "Genasí (Genasi)", en: "Genasi" },
    creature_type: "Humanoid",
    size_options: ["Small", "Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    lineages: [
      { id: "air_genasi", name: { es: "Genasí de Aire", en: "Air Genasi" }, desc: { es: "Resistencia al rayo, contener respiración indefinidamente, Caída de pluma (nv 3), Levitar (nv 5).", en: "Lightning resistance, Feather fall, Levitate." } },
      { id: "earth_genasi", name: { es: "Genasí de Tierra", en: "Earth Genasi" }, desc: { es: "Caminar por terreno difícil de tierra/roca sin coste, Pasar sin rastro (nv 3), Hoja afilada (nv 5).", en: "Pass without trace, earth walk." } },
      { id: "fire_genasi", name: { es: "Genasí de Fuego", en: "Fire Genasi" }, desc: { es: "Resistencia al fuego, Llama sagrada/Descarga de fuego, Manos ardientes (nv 3), Pirotecnia (nv 5).", en: "Fire resistance, Burning hands, Flame blade." } },
      { id: "water_genasi", name: { es: "Genasí de Agua", en: "Water Genasi" }, desc: { es: "Resistencia al ácido, velocidad de nado 30 pies, respiración anfibia, Crear o destruir agua (nv 3).", en: "Acid resistance, swim speed, water breathing." } }
    ]
  },
  {
    id: "tortle",
    ruleset: "2024",
    name: { es: "Tortuga (Tortle)", en: "Tortle" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "natural_armor", name: { es: "Caparazón Natural (CA 17)", en: "Natural Armor" }, desc: { es: "Tu caparazón te otorga una Clase de Armadura base fija de 17 (no puedes vestir armadura, pero sí usar escudo).", en: "Base AC 17." } },
      { id: "shell_defense", name: { es: "Defensa en el Caparazón", en: "Shell Defense" }, desc: { es: "Como acción te retraes en tu caparazón ganando +4 a la CA y ventaja en salvaciones de FUE y CON.", en: "+4 AC and advantage on STR/CON saves." } },
      { id: "hold_breath", name: { es: "Contener la Respiración", en: "Hold Breath" }, desc: { es: "Puedes contener la respiración bajo el agua hasta 1 hora.", en: "Hold breath for 1 hour." } }
    ]
  },
  {
    id: "yuan_ti",
    ruleset: "2024",
    name: { es: "Yuan-ti", en: "Yuan-ti" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "magic_resistance", name: { es: "Resistencia Mágica", en: "Magic Resistance" }, desc: { es: "Tienes ventaja en todas las tiradas de salvación contra conjuros.", en: "Advantage on saving throws against spells." } },
      { id: "poison_resilience", name: { es: "Resiliencia Serpentina", en: "Poison Resilience" }, desc: { es: "Inmune al veneno y al estado Envenenado.", en: "Poison immunity." } },
      { id: "serpentine_magic", name: { es: "Magia Serpentina", en: "Serpentine Magic" }, desc: { es: "Rociada venenosa a voluntad, Sugestión a nivel 3 y hablar ilimitadamente con serpientes.", en: "Animal friendship with snakes, Suggestion." } }
    ]
  },
  {
    id: "satyr",
    ruleset: "2024",
    name: { es: "Sátiro (Satyr)", en: "Satyr" },
    creature_type: "Fey",
    size_options: ["Medium"],
    speed_ft: 35,
    darkvision_ft: 0,
    passive_traits: [
      { id: "magic_resistance", name: { es: "Resistencia Mágica", en: "Magic Resistance" }, desc: { es: "Ventaja en tiradas de salvación contra todos los conjuros.", en: "Advantage on saves vs spells." } },
      { id: "mirthful_leaps", name: { es: "Saltos Alegres", en: "Mirthful Leaps" }, desc: { es: "Suma 1d8 a cualquier salto de longitud o altura.", en: "+1d8 to jump distance." } },
      { id: "ram", name: { es: "Pezuñas y Cornamenta", en: "Ram" }, desc: { es: "Golpe desarmado que inflige 1d6 + FUE de daño contundente.", en: "1d6 bludgeoning unarmed strike." } }
    ]
  },
  {
    id: "centaur",
    ruleset: "2024",
    name: { es: "Centauro (Centaur)", en: "Centaur" },
    creature_type: "Fey",
    size_options: ["Medium"],
    speed_ft: 40,
    darkvision_ft: 0,
    passive_traits: [
      { id: "hooves", name: { es: "Pezuñas", en: "Hooves" }, desc: { es: "Tus pezuñas infligen 1d6 + FUE de daño contundente.", en: "1d6 hooves attack." } },
      { id: "charge", name: { es: "Carga Equina", en: "Charge" }, desc: { es: "Al moverte 30 pies y golpear con arma, puedes hacer un ataque con pezuñas como acción adicional.", en: "Bonus action hooves on 30 ft charge." } },
      { id: "equine_build", name: { es: "Anatomía Equina", en: "Equine Build" }, desc: { es: "Cuentas como Grande para capacidad de carga; escalar cuesta el doble de movimiento.", en: "Count as Large for lifting." } }
    ]
  },
  {
    id: "goblin",
    ruleset: "2024",
    name: { es: "Goblin", en: "Goblin" },
    creature_type: "Humanoid",
    size_options: ["Small"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "fury_of_the_small", name: { es: "Furia del Pequeño", en: "Fury of the Small" }, desc: { es: "Al dañar a una criatura mayor que tú, sumas tu PB al daño (PB usos/descanso largo).", en: "Add PB damage vs larger creatures." } },
      { id: "nimble_escape", name: { es: "Huida Escurridiza", en: "Nimble Escape" }, desc: { es: "Puedes realizar la acción de Destrabarse o Esconderse como Acción Adicional en cada turno.", en: "Disengage or Hide as Bonus Action." } }
    ]
  },
  {
    id: "bugbear",
    ruleset: "2024",
    name: { es: "Bicho Oso (Bugbear)", en: "Bugbear" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "long_limbed", name: { es: "Extremidades Largas (+5 pies)", en: "Long-Limbed" }, desc: { es: "Tu alcance para realizar ataques cuerpo a cuerpo en tu turno aumenta en 5 pies.", en: "+5 ft melee reach on your turn." } },
      { id: "surprise_attack", name: { es: "Asalto Sorpresa (+2d6)", en: "Surprise Attack" }, desc: { es: "Si impactas a una criatura que aún no ha actuado en el combate, infliges 2d6 de daño extra.", en: "+2d6 damage vs targets that haven't acted." } },
      { id: "sneaky", name: { es: "Furtivo", en: "Sneaky" }, desc: { es: "Competencia en Sigilo y puedes pasar por espacios reducidos de tamaño Pequeño sin apretarte.", en: "Stealth proficiency and squeeze small spaces." } }
    ]
  },
  {
    id: "dhampir",
    ruleset: "2024",
    name: { es: "Dhampiro (Dhampir)", en: "Dhampir" },
    creature_type: "Humanoid",
    size_options: ["Small", "Medium"],
    speed_ft: 35,
    darkvision_ft: 60,
    passive_traits: [
      { id: "vampiric_bite", name: { es: "Mordisco Vampírico", en: "Vampiric Bite" }, desc: { es: "Ataque desarmado (1d4 + CON). Al estar herido, recuperas PG o ganas un bonificador a tu siguiente prueba igual al daño infligido (PB usos/descanso largo).", en: "Bite that heals or buffs checks." } },
      { id: "spider_climb", name: { es: "Paso de Araña", en: "Spider Climb" }, desc: { es: "Velocidad de escalada igual a tu velocidad; a partir de nivel 3 escalas paredes y techos sin manos libres.", en: "Climb walls hands-free at lv 3." } }
    ]
  },
  {
    id: "aarakocra",
    ruleset: "2024",
    name: { es: "Aarakocra", en: "Aarakocra" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "flight", name: { es: "Vuelo de Aarakocra", en: "Flight" }, desc: { es: "Posees velocidad de vuelo igual a tu velocidad mientras no lleves armadura pesada o intermedia.", en: "Fly speed equal to walking speed." } },
      { id: "talons", name: { es: "Garras Rapaces", en: "Talons" }, desc: { es: "Tus garras infligen 1d6 + FUE de daño cortante en ataques desarmados.", en: "1d6 slashing unarmed strikes." } },
      { id: "wind_caller", name: { es: "Invocador del Viento", en: "Wind Caller" }, desc: { es: "A partir de nivel 3 puedes lanzar Ráfaga de Viento (Gust of Wind) una vez por descanso largo.", en: "Gust of wind at level 3." } }
    ]
  },
  {
    id: "autognome",
    ruleset: "2024",
    name: { es: "Autognomo (Autognome)", en: "Autognome" },
    creature_type: "Construct",
    size_options: ["Small"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "armored_casing", name: { es: "Carcasa Blindada (CA 13 + DES)", en: "Armored Casing" }, desc: { es: "Tu armadura natural te da una CA base de 13 + mod de Destreza.", en: "Base AC 13 + DEX." } },
      { id: "built_for_success", name: { es: "Construido para el Éxito", en: "Built for Success" }, desc: { es: "Puedes sumar 1d4 a una tirada de ataque, prueba o salvación tras ver el resultado (PB usos/descanso largo).", en: "+1d4 to d20 rolls PB uses." } },
      { id: "healing_machine", name: { es: "Mecanismo Sanador", en: "Healing Machine" }, desc: { es: "El truco Remiendo (Mending) te puede curar gastando un dado de golpe.", en: "Mending heals using Hit Die." } }
    ]
  },
  {
    id: "eladrin",
    ruleset: "2024",
    name: { es: "Eladrín (Eladrin)", en: "Eladrin" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "fey_step", name: { es: "Paso Feérico Estacional", en: "Fey Step" }, desc: { es: "Como acción adicional te teletransportas hasta 30 pies y aplicas el efecto de tu estación (Otoño: hechizar; Invierno: asustar; Primavera: teletransportar a aliado; Verano: daño de fuego a enemigos). Usos = PB/descanso largo.", en: "Fey step with seasonal effects." } },
      { id: "trance", name: { es: "Trance Feérico", en: "Trance" }, desc: { es: "Meditas 4 horas para un descanso largo y puedes cambiar tu estación sintonizada cada día.", en: "Change seasonal affinity on long rest." } }
    ],
    lineages: [
      { id: "autumn", name: { es: "Eladrín de Otoño (Paz y Hechizo)", en: "Autumn" } },
      { id: "winter", name: { es: "Eladrín de Invierno (Tristeza y Miedo)", en: "Winter" } },
      { id: "spring", name: { es: "Eladrín de Primavera (Alegría y Vínculo)", en: "Spring" } },
      { id: "summer", name: { es: "Eladrín de Verano (Ira y Fuego)", en: "Summer" } }
    ]
  },
  {
    id: "firbolg",
    ruleset: "2024",
    name: { es: "Firbolg", en: "Firbolg" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "firbolg_magic", name: { es: "Magia Firbolg", en: "Firbolg Magic" }, desc: { es: "Disfrazarse (Detectar magia y Disfrazarse para parecer hasta 3 pies más bajo).", en: "Disguise self and detect magic." } },
      { id: "hidden_step", name: { es: "Paso Oculto (Invisibilidad)", en: "Hidden Step" }, desc: { es: "Como acción adicional te vuelves invisible hasta el inicio de tu próximo turno o hasta que ataques (PB usos/descanso largo).", en: "Bonus action invisibility." } },
      { id: "speech_beast_leaf", name: { es: "Habla con Bestia y Hoja", en: "Speech of Beast and Leaf" }, desc: { es: "Puedes comunicar ideas simples a bestias y plantas con ventaja en pruebas de Carisma.", en: "Communicate with beasts and plants." } },
      { id: "powerful_build", name: { es: "Complexión Poderosa", en: "Powerful Build" }, desc: { es: "Cuentas como un tamaño mayor para capacidad de carga.", en: "Count as Large for lifting." } }
    ]
  },
  {
    id: "giff",
    ruleset: "2024",
    name: { es: "Giff (Hombre Hipopótamo)", en: "Giff" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "astral_spark", name: { es: "Chispa Astral", en: "Astral Spark" }, desc: { es: "Al golpear con un arma infliges daño de fuerza extra igual a tu PB (PB usos/descanso largo).", en: "Add PB force damage to weapon hits." } },
      { id: "firearms_mastery", name: { es: "Maestría en Armas de Fuego", en: "Firearms Mastery" }, desc: { es: "Competencia con todas las armas de fuego e ignoras la propiedad de recarga.", en: "Firearms proficiency, ignore loading." } }
    ]
  },
  {
    id: "githyanki",
    ruleset: "2024",
    name: { es: "Githyanki", en: "Githyanki" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "astral_knowledge", name: { es: "Conocimiento Astral", en: "Astral Knowledge" }, desc: { es: "Tras cada descanso largo obtienes competencia en una habilidad y un arma a tu elección del plano astral.", en: "Gain skill and weapon proficiency on rest." } },
      { id: "githyanki_psionics", name: { es: "Psiónica Githyanki", en: "Githyanki Psionics" }, desc: { es: "Mano de mago invisible (nv 1), Salto (nv 3), Paso brumoso (nv 5) con INT, WIS o CHA.", en: "Mage hand, Jump, Misty step." } }
    ]
  },
  {
    id: "githzerai",
    ruleset: "2024",
    name: { es: "Githzerai", en: "Githzerai" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "mental_discipline", name: { es: "Disciplina Mental", en: "Mental Discipline" }, desc: { es: "Ventaja en tiradas de salvación para evitar o terminar los estados Hechizado y Asustado.", en: "Advantage vs Charmed and Frightened." } },
      { id: "githzerai_psionics", name: { es: "Psiónica Githzerai", en: "Githzerai Psionics" }, desc: { es: "Mano de mago (nv 1), Escudo (nv 3), Detectar pensamientos (nv 5) con INT, WIS o CHA.", en: "Mage hand, Shield, Detect thoughts." } }
    ]
  },
  {
    id: "grung",
    ruleset: "2024",
    name: { es: "Grung (Hombre Rana)", en: "Grung" },
    creature_type: "Humanoid",
    size_options: ["Small"],
    speed_ft: 25,
    darkvision_ft: 0,
    passive_traits: [
      { id: "amphibious", name: { es: "Anfibio", en: "Amphibious" }, desc: { es: "Puedes respirar aire y agua; velocidad de escalada de 25 pies.", en: "Breathe air and water, climb speed 25 ft." } },
      { id: "poisonous_skin", name: { es: "Piel Venenosa", en: "Poisonous Skin" }, desc: { es: "Cualquier criatura que te agarre o haga contacto con tu piel debe superar salvación CON CD 12 o quedar Envenenada.", en: "Poison skin contact DC 12." } },
      { id: "standing_leap", name: { es: "Salto sin Impulso", en: "Standing Leap" }, desc: { es: "Tu salto de longitud es de hasta 25 pies y de altura de hasta 15 pies con o sin carrera.", en: "High jump 15 ft, long jump 25 ft." } }
    ]
  },
  {
    id: "hadozee",
    ruleset: "2024",
    name: { es: "Hadozee (Hombre Mono Alado)", en: "Hadozee" },
    creature_type: "Humanoid",
    size_options: ["Small", "Medium"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "glide", name: { es: "Planeo con Membranas", en: "Glide" }, desc: { es: "Al caer puedes planear horizontalmente hasta 5 pies por cada pie que desciendes y no sufres daño de caída.", en: "Glide horizontally and take 0 fall damage." } },
      { id: "dexterous_feet", name: { es: "Pies Ágiles Prensiles", en: "Dexterous Feet" }, desc: { es: "Acción adicional para manipular objetos o usar herramientas con los pies.", en: "Use object with feet as bonus action." } }
    ]
  },
  {
    id: "half_elf",
    ruleset: "2024",
    name: { es: "Semielfo (Half-Elf)", en: "Half-Elf" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "fey_ancestry", name: { es: "Linaje Feérico", en: "Fey Ancestry" }, desc: { es: "Ventaja contra hechizado y la magia no te puede dormir.", en: "Advantage vs charm, immune to magical sleep." } },
      { id: "skill_versatility", name: { es: "Versatilidad en Habilidades", en: "Skill Versatility" }, desc: { es: "Competencia en dos habilidades a tu elección.", en: "Proficiency in two skills of choice." } }
    ]
  },
  {
    id: "half_orc",
    ruleset: "2024",
    name: { es: "Semiorco (Half-Orc)", en: "Half-Orc" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "relentless_endurance", name: { es: "Aguante Implacable", en: "Relentless Endurance" }, desc: { es: "Al caer a 0 PG te quedas a 1 PG en su lugar (1 vez/descanso largo).", en: "Drop to 1 HP instead of 0." } },
      { id: "savage_attacks", name: { es: "Ataques Salvajes", en: "Savage Attacks" }, desc: { es: "Al asestar un golpe crítico cuerpo a cuerpo tiras un dado adicional del arma.", en: "Extra weapon damage die on crit." } }
    ]
  },
  {
    id: "hexblood",
    ruleset: "2024",
    name: { es: "Sangre Maligna (Hexblood)", en: "Hexblood" },
    creature_type: "Fey",
    size_options: ["Small", "Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "hex_magic", name: { es: "Magia de Bruja", en: "Hex Magic" }, desc: { es: "Disfrazarse y Maleficio (Hex) preparados permanentemente (1 lanzamiento gratis/descanso largo).", en: "Disguise self and Hex." } },
      { id: "eerie_token", name: { es: "Fetiche Espeluznante", en: "Eerie Token" }, desc: { es: "Como acción te arrancas un mechón de pelo o uña para crear un fetiche que permite enviar mensajes telepáticos y ver/oír a través de él a 10 millas.", en: "Telepathic sensory token." } }
    ]
  },
  {
    id: "hobgoblin",
    ruleset: "2024",
    name: { es: "Hobgoblin", en: "Hobgoblin" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "fey_gift", name: { es: "Regalo Feérico", en: "Fey Gift" }, desc: { es: "Acción adicional de Ayudar a un aliado a 30 pies y otorgarle hospitalidad feérica (temporal HP, velocidad o desventaja a atacantes). Usos = PB/descanso largo.", en: "Bonus action Help with fey buffs." } },
      { id: "fortune_from_the_many", name: { es: "Fortuna de la Multitud", en: "Fortune from the Many" }, desc: { es: "Suma hasta +3 a una tirada fallada según aliados visibles a 30 pies.", en: "+1 to +3 bonus on failed roll." } }
    ]
  },
  {
    id: "kalashtar",
    ruleset: "2024",
    name: { es: "Kalashtar", en: "Kalashtar" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "mind_link", name: { es: "Vínculo Mental Telepático", en: "Mind Link" }, desc: { es: "Telepatía bidireccional a 10 x PB pies con cualquier criatura.", en: "Telepathy 10xPB ft." } },
      { id: "severed_from_dreams", name: { es: "Inmune a Sueños Mágicos", en: "Severed from Dreams" }, desc: { es: "Inmune a conjuros que afecten el sueño.", en: "Immune to dream spells." } },
      { id: "mental_discipline", name: { es: "Disciplina Mental", en: "Mental Discipline" }, desc: { es: "Resistencia al daño psíquico y ventaja en salvaciones de Sabiduría.", en: "Psychic resistance and WIS save advantage." } }
    ]
  },
  {
    id: "kender",
    ruleset: "2024",
    name: { es: "Kender", en: "Kender" },
    creature_type: "Humanoid",
    size_options: ["Small"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "fearless", name: { es: "Intrépido", en: "Fearless" }, desc: { es: "Inmune a la condición Asustado (Frightened).", en: "Immune to Frightened condition." } },
      { id: "taunt", name: { es: "Provocación Audaz", en: "Taunt" }, desc: { es: "Como acción adicional desatas una burla que obliga a salvar SAB o tener desventaja en ataques contra cualquiera que no seas tú (PB usos/descanso largo).", en: "Taunt bonus action DC save." } },
      { id: "kender_curiosity", name: { es: "Bolsas de Kender", en: "Kender Ace" }, desc: { es: "Sacas objetos comunes o herramientas improvisadas de tus bolsillos.", en: "Pull random utility items from pockets." } }
    ]
  },
  {
    id: "kenku",
    ruleset: "2024",
    name: { es: "Kenku", en: "Kenku" },
    creature_type: "Humanoid",
    size_options: ["Small", "Medium"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "kenku_recall", name: { es: "Recuerdos de Kenku", en: "Kenku Recall" }, desc: { es: "Ventaja en cualquier prueba de habilidad en la que tengas competencia (PB usos/descanso largo).", en: "Advantage on proficient skill checks PB times." } },
      { id: "mimicry", name: { es: "Mimetismo Acústico", en: "Mimicry" }, desc: { es: "Puedes imitar perfectamente sonidos y voces que hayas escuchado.", en: "Mimic voices and sounds perfectly." } }
    ]
  },
  {
    id: "kobold",
    ruleset: "2024",
    name: { es: "Kobold", en: "Kobold" },
    creature_type: "Humanoid",
    size_options: ["Small"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "draconic_cry", name: { es: "Grito Dracónico", en: "Draconic Cry" }, desc: { es: "Acción adicional para lanzar un grito bélico que otorga ventaja en tiradas de ataque a ti y todos tus aliados contra enemigos a 10 pies (PB usos/descanso largo).", en: "Grant advantage to allies on attacks." } },
      { id: "kobold_legacy", name: { es: "Legado de Kobold", en: "Kobold Legacy" }, desc: { es: "Elige entre un truco de hechicero a voluntad, ventaja contra asustado o habilidad extra.", en: "Sorcerer cantrip, fear save advantage, or skill." } }
    ]
  },
  {
    id: "leonin",
    ruleset: "2024",
    name: { es: "Leonin (Hombre León)", en: "Leonin" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 35,
    darkvision_ft: 60,
    passive_traits: [
      { id: "daunting_roar", name: { es: "Rugido Aterrador", en: "Daunting Roar" }, desc: { es: "Acción adicional para rugir: criaturas a 10 pies deben superar salvación CON o quedar Asustadas (1 vez/descanso corto o largo).", en: "Roar frightens foes within 10 ft." } },
      { id: "claws", name: { es: "Garras Leoninas", en: "Claws" }, desc: { es: "1d6 + FUE de daño cortante en ataques desarmados.", en: "1d6 slashing unarmed strikes." } }
    ]
  },
  {
    id: "lizardfolk",
    ruleset: "2024",
    name: { es: "Hombre Lagarto (Lizardfolk)", en: "Lizardfolk" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "bite", name: { es: "Mordisco Alimenticio", en: "Hungry Jaws" }, desc: { es: "Mordisco desarmado (1d6 + FUE). Como acción adicional muerdes ganando PG temporales iguales a tu PB (PB usos/descanso largo).", en: "Bite grants temp HP." } },
      { id: "natural_armor", name: { es: "Piel Escamosa (CA 13 + DES)", en: "Natural Armor" }, desc: { es: "Armadura natural de 13 + mod de Destreza.", en: "AC 13 + DEX." } },
      { id: "hold_breath", name: { es: "Contener la Respiración", en: "Hold Breath" }, desc: { es: "Puedes contener la respiración hasta 15 minutos bajo el agua.", en: "Hold breath for 15 minutes." } }
    ]
  },
  {
    id: "loxodon",
    ruleset: "2024",
    name: { es: "Loxodonte (Hombre Elefante)", en: "Loxodon" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "trunk", name: { es: "Trompa Prensil", en: "Trunk" }, desc: { es: "Tu trompa puede agarrar, levantar hasta 5 x FUE libras, abrir puertas y realizar ataques de agarre desarmado.", en: "Prehensile trunk grasps and lifts." } },
      { id: "natural_armor_lox", name: { es: "Piel Gruesa (CA 12 + CON)", en: "Natural Armor" }, desc: { es: "Armadura natural de 12 + mod de Constitución.", en: "AC 12 + CON." } },
      { id: "serene_mind", name: { es: "Mente Serena", en: "Serene Mind" }, desc: { es: "Ventaja en salvaciones contra ser Hechizado o Asustado.", en: "Advantage vs Charmed and Frightened." } }
    ]
  },
  {
    id: "minotaur",
    ruleset: "2024",
    name: { es: "Minotauro (Minotaur)", en: "Minotaur" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "horns", name: { es: "Cornamenta Poderosa", en: "Horns" }, desc: { es: "Ataque desarmado con cuernos que inflige 1d6 + FUE de daño perforante.", en: "1d6 piercing horn attack." } },
      { id: "goring_rush", name: { es: "Acometida Cornígera", en: "Goring Rush" }, desc: { es: "Tras usar la acción de Correr y moverte al menos 20 pies, puedes realizar un ataque con cuernos como acción adicional.", en: "Bonus action horn attack after Dash." } },
      { id: "hammering_horns", name: { es: "Embestida Empujadora", en: "Hammering Horns" }, desc: { es: "Al impactar un ataque cuerpo a cuerpo, puedes usar acción adicional para empujar al objetivo hasta 10 pies (salvación FUE).", en: "Push target 10 ft as bonus action." } }
    ]
  },
  {
    id: "owlin",
    ruleset: "2024",
    name: { es: "Owlin (Hombre Búho)", en: "Owlin" },
    creature_type: "Humanoid",
    size_options: ["Small", "Medium"],
    speed_ft: 30,
    darkvision_ft: 120,
    passive_traits: [
      { id: "silent_flight", name: { es: "Vuelo Silencioso", en: "Flight" }, desc: { es: "Velocidad de vuelo igual a tu velocidad mientras no lleves armadura pesada o intermedia.", en: "Fly speed equal to walk speed." } },
      { id: "silent_feathers", name: { es: "Plumaje Silencioso", en: "Silent Feathers" }, desc: { es: "Competencia en la habilidad Sigilo.", en: "Stealth proficiency." } }
    ]
  },
  {
    id: "plasmoid",
    ruleset: "2024",
    name: { es: "Plasmoide (Criatura Amorfa)", en: "Plasmoid" },
    creature_type: "Ooze",
    size_options: ["Small", "Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "amorphous", name: { es: "Amorfo", en: "Amorphous" }, desc: { es: "Puedes atravesar espacios tan estrechos como 1 pulgada sin apretarte y tienes ventaja para escapar de agarres.", en: "Squeeze 1-inch spaces, advantage vs grapples." } },
      { id: "pseudopod", name: { es: "Pseudópodo Manipulador", en: "Pseudopod" }, desc: { es: "Como acción adicional extiendes un pseudópodo de hasta 10 pies para manipular objetos, abrir puertas o recoger cosas de hasta 10 libras.", en: "10 ft pseudopod manipulator." } },
      { id: "resilience_ooze", name: { es: "Resistencia de Lodo", en: "Acid/Poison Resistance" }, desc: { es: "Resistencia al daño de ácido y veneno; ventaja contra envenenado; contener respiración 1 hora.", en: "Acid and poison resistance." } }
    ]
  },
  {
    id: "reborn",
    ruleset: "2024",
    name: { es: "Renacido (Reborn)", en: "Reborn" },
    creature_type: "Humanoid",
    size_options: ["Small", "Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "faded_memories", name: { es: "Recuerdos de una Vida Pasada", en: "Knowledge from a Past Life" }, desc: { es: "Al hacer una prueba de habilidad, puedes tirar 1d6 y sumarlo al total (PB usos/descanso largo).", en: "+1d6 to skill checks PB times." } },
      { id: "deathless_nature", name: { es: "Naturaleza Inmortal", en: "Deathless Nature" }, desc: { es: "Ventaja en salvaciones de muerte y contra veneno; no necesitas comer, beber ni respirar; descanso largo de 4 horas inmóvil.", en: "No food/sleep/breath, death save advantage." } }
    ]
  },
  {
    id: "shifter",
    ruleset: "2024",
    name: { es: "Mutante Licántropo (Shifter)", en: "Shifter" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "shifting", name: { es: "Mutación Bestial", en: "Shifting" }, desc: { es: "Acción adicional para transformarte durante 1 minuto ganando PG temporales (2 x PB) y el beneficio de tu subraza (PB usos/descanso largo).", en: "Bonus action beast transformation." } }
    ],
    lineages: [
      { id: "beasthide", name: { es: "Piel de Bestia (+1 CA y más PG)", en: "Beasthide" } },
      { id: "longtooth", name: { es: "Dientes Largos (Ataque de mordisco extra)", en: "Longtooth" } },
      { id: "swiftstride", name: { es: "Paso Veloz (+10 pies velocidad y reacción)", en: "Swiftstride" } },
      { id: "wildhunt", name: { es: "Caza Salvaje (Ventaja en SAB y nadie tiene ventaja contra ti)", en: "Wildhunt" } }
    ]
  },
  {
    id: "simic_hybrid",
    ruleset: "2024",
    name: { es: "Híbrido Simic (Simic Hybrid)", en: "Simic Hybrid" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "animal_enhancement_1", name: { es: "Adaptación Animal Nivel 1", en: "Animal Enhancement" }, desc: { es: "Elige una: Planeo de manta raya (evita daño caída), Trepar ágil o Respiración subacuática.", en: "Glide, climb, or swim." } },
      { id: "animal_enhancement_5", name: { es: "Adaptación Animal Nivel 5", en: "Animal Enhancement" }, desc: { es: "Elige una: Pinzas de cangrejo prensiles (1d6), Escupir ácido o Caparazón blindado (+1 CA).", en: "Grappling appendages, acid spit, or carapace." } }
    ]
  },
  {
    id: "thri_kreen",
    ruleset: "2024",
    name: { es: "Thri-kreen (Hombre Mantis)", en: "Thri-kreen" },
    creature_type: "Monstrosity",
    size_options: ["Small", "Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "chameleon_carapace", name: { es: "Caparazón Camaleónico (CA 13 + DES)", en: "Chameleon Carapace" }, desc: { es: "Armadura natural de 13 + DES y puedes cambiar el color de tu caparazón para tener Ventaja en pruebas de Sigilo.", en: "AC 13+DEX and advantage on Stealth." } },
      { id: "secondary_arms", name: { es: "Brazos Secundarios", en: "Secondary Arms" }, desc: { es: "Tienes dos brazos más pequeños con los que puedes manipular objetos ligeros o blandir un arma ligera adicional.", en: "Wield additional light weapons." } },
      { id: "thri_kreen_telepathy", name: { es: "Telepatía Antenaria", en: "Telepathy" }, desc: { es: "Telepatía a 120 pies con cualquier criatura.", en: "Telepathy 120 ft." } },
      { id: "sleepless", name: { es: "Insomne", en: "Sleepless" }, desc: { es: "No duermes; meditas 4 horas consciente para un descanso largo.", en: "Meditate 4 hours fully alert." } }
    ]
  },
  {
    id: "triton",
    ruleset: "2024",
    name: { es: "Tritón (Triton)", en: "Triton" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "amphibious", name: { es: "Anfibio", en: "Amphibious" }, desc: { es: "Respiras aire y agua; velocidad de nado 30 pies.", en: "Breathe air and water, swim speed 30 ft." } },
      { id: "control_air_water", name: { es: "Control del Aire y Agua", en: "Control Air and Water" }, desc: { es: "Niebla (nv 1), Ráfaga de viento (nv 3), Muro de agua (nv 5) con INT, WIS o CHA.", en: "Fog cloud, Gust of wind, Wall of water." } },
      { id: "emissary_sea", name: { es: "Emisario del Mar", en: "Emissary of the Sea" }, desc: { es: "Puedes comunicarte telepáticamente con cualquier bestia acuática.", en: "Communicate with beasts with swim speed." } },
      { id: "guardians_depths", name: { es: "Guardián de las Profundidades", en: "Guardians of the Depths" }, desc: { es: "Resistencia al daño de frío e ignoras la presión oceánica.", en: "Cold resistance." } }
    ]
  },
  {
    id: "vedalken",
    ruleset: "2024",
    name: { es: "Vedalken", en: "Vedalken" },
    creature_type: "Humanoid",
    size_options: ["Medium"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "tireless_precision", name: { es: "Precisión Incansable (+1d4)", en: "Tireless Precision" }, desc: { es: "Suma 1d4 a cualquier prueba de la habilidad y herramienta elegidas.", en: "+1d4 to chosen skill and tool." } },
      { id: "vedalken_dispassion", name: { es: "Desapasionamiento Vedalken", en: "Vedalken Dispassion" }, desc: { es: "Ventaja en todas las tiradas de salvación de Inteligencia, Sabiduría y Carisma.", en: "Advantage on INT, WIS, CHA saves." } },
      { id: "partially_amphibious", name: { es: "Respiración Anfibia Parcial", en: "Partially Amphibious" }, desc: { es: "Puedes respirar bajo el agua hasta 1 hora por descanso largo.", en: "Breathe underwater for 1 hour." } }
    ]
  },
  {
    id: "verdan",
    ruleset: "2024",
    name: { es: "Verdan", en: "Verdan" },
    creature_type: "Humanoid",
    size_options: ["Small", "Medium"],
    speed_ft: 30,
    darkvision_ft: 0,
    passive_traits: [
      { id: "telepathic_insight", name: { es: "Perspicacia Telepática", en: "Telepathic Insight" }, desc: { es: "Telepatía a 30 pies y ventaja en salvaciones de Sabiduría y Carisma.", en: "Telepathy 30 ft and save advantage." } },
      { id: "healing_empathy", name: { es: "Empatía Sanadora", en: "Healing Insight" }, desc: { es: "Al tirar un 1 o 2 en un dado de golpe para curarte, puedes relanzarlo.", en: "Reroll 1s and 2s on hit dice." } }
    ]
  },
  {
    id: "custom_lineage",
    ruleset: "2024",
    name: { es: "Linaje Personalizado (Homebrew/Custom)", en: "Custom Lineage" },
    creature_type: "Humanoid",
    size_options: ["Small", "Medium"],
    speed_ft: 30,
    darkvision_ft: 60,
    passive_traits: [
      { id: "custom_feat", name: { es: "Dote Inicial a Elección", en: "Feat" }, desc: { es: "Ganas una Dote a tu elección que cumplas sus requisitos.", en: "One feat of choice." } },
      { id: "variable_trait", name: { es: "Rasgo Variable", en: "Variable Trait" }, desc: { es: "Eliges entre Visión en la Oscuridad (60 pies) o competencia en una habilidad adicional.", en: "Darkvision 60 ft or one skill proficiency." } }
    ]
  }
];

// Write 2024 Species
fs.writeFileSync(path.join(dataDir2024, 'species.json'), JSON.stringify(allSpecies2024, null, 2), 'utf8');
console.log(`Saved ${allSpecies2024.length} playable species in data/2024/species.json`);

// BUILD 2014 RACES with classic Racial Ability Score Increases (ASIs)
const allRaces2014 = allSpecies2024.map(s => {
  let asis;
  if (s.id === 'elf') asis = { DEX: 2 };
  else if (s.id === 'dwarf') asis = { CON: 2 };
  else if (s.id === 'halfling') asis = { DEX: 2 };
  else if (s.id === 'dragonborn') asis = { STR: 2, CHA: 1 };
  else if (s.id === 'gnome') asis = { INT: 2 };
  else if (s.id === 'tiefling') asis = { CHA: 2, INT: 1 };
  else if (s.id === 'orc') asis = { STR: 2, CON: 1 };
  else if (s.id === 'goliath') asis = { STR: 2, CON: 1 };
  else if (s.id === 'half_elf') asis = { CHA: 2, any_two: 1 };
  else if (s.id === 'warforged') asis = { CON: 2, any_one: 1 };
  else if (s.id === 'aasimar') asis = { CHA: 2 };
  else if (s.id === 'tabaxi') asis = { DEX: 2, CHA: 1 };
  else if (s.id === 'tortle') asis = { STR: 2, WIS: 1 };
  else if (s.id === 'yuan_ti') asis = { CHA: 2, INT: 1 };
  else if (s.id === 'centaur') asis = { STR: 2, WIS: 1 };
  else if (s.id === 'goblin') asis = { DEX: 2, CON: 1 };
  else if (s.id === 'bugbear') asis = { STR: 2, DEX: 1 };
  else asis = { choice_plus_two: 1, choice_plus_one: 1 };

  return {
    ...s,
    ruleset: "2014",
    ability_score_increases: asis
  };
});

fs.writeFileSync(path.join(dataDir2014, 'races.json'), JSON.stringify(allRaces2014, null, 2), 'utf8');
console.log(`Saved ${allRaces2014.length} playable races in data/2014/races.json`);
console.log("Exhaustive races & species compilation completed!");
