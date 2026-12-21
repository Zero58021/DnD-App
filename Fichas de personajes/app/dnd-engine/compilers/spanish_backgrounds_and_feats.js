// spanish_backgrounds_and_feats.js
// Expands 2024 & 2014 backgrounds (34+) and feats (70+) 100% in Spanish (dnd5e.wikidot.com + PHB 2024/2014)

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir2024 = path.join(__dirname, '../data/2024');
const dataDir2014 = path.join(__dirname, '../data/2014');

const EQUIP_ES_MAP = {
  'Holy Symbol': 'Símbolo Sagrado',
  'Prayer Book': 'Libro de Oraciones',
  'Parchment (10 sheets)': 'Pergamino (10 hojas)',
  'Robe': 'Túnica',
  'Artisan\'s Tools': 'Herramientas de artesano',
  '2 Pouches': '2 Bolsas',
  'Traveler\'s Clothes': 'Ropa de viajero',
  'Costume': 'Disfraz',
  'Fine Clothes': 'Ropa fina',
  'Forgery Kit': 'Kit de falsificación',
  'Disguise Kit': 'Kit de disfraz',
  'Thieves\' Tools': 'Herramientas de ladrón',
  'Crowbar': 'Palanca',
  '2 Daggers': '2 Dagas',
  'Musical Instrument': 'Instrumento musical',
  'Mirror': 'Espejo',
  'Perfume': 'Perfume',
  'Carpenter\'s Tools': 'Herramientas de carpintero',
  'Shovel': 'Pala',
  'Iron Pot': 'Olla de hierro',
  'Healer\'s Kit': 'Kit de sanador',
  'Spear': 'Lanza',
  'Light Crossbow': 'Ballesta ligera',
  '20 Bolts': '20 Virotes',
  'Quiver': 'Carcaj',
  'Gaming Set': 'Juego de azar',
  'Hooded Lantern': 'Linterna con capucha',
  'Manacles': 'Grilletes',
  'Shortbow': 'Arco corto',
  '20 Arrows': '20 Flechas',
  'Bedroll': 'Saco de dormir',
  'Tent': 'Tienda de campaña',
  'Herbalism Kit': 'Kit de herboristería',
  'Quarterstaff': 'Bastón',
  'Book (philosophy)': 'Libro de filosofía',
  'Oil (3 flasks)': 'Aceite (3 frascos)',
  'Navigator\'s Tools': 'Herramientas de navegante',
  'Book (history)': 'Libro de historia',
  'Ink': 'Tinta',
  'Ink Pen': 'Pluma',
  'Rope': 'Cuerda',
  'Calligrapher\'s Supplies': 'Suministros de calígrafo',
  'Lamp': 'Lámpara',
  'Book': 'Libro'
};

function translateEquipList(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.map(item => {
    if (EQUIP_ES_MAP[item]) return EQUIP_ES_MAP[item];
    return item.replace(/\bgp\b/g, 'po').replace(/\bsp\b/g, 'pp').replace(/\bcp\b/g, 'pc');
  });
}

function mkBg(id, esName, enName, abilities3, originFeatId, skills2, tools, equipEs, esDesc) {
  return {
    id,
    name: { es: esName, en: enName },
    allowed_ability_increases: abilities3,
    granted_origin_feat_id: originFeatId,
    skill_proficiencies: skills2,
    tool_proficiencies: tools,
    starting_equipment: {
      option_a: [...equipEs, '10 po'],
      option_b_gp: 50
    },
    description: { es: esDesc, en: esDesc }
  };
}

const EXTRA_WIKIDOT_BACKGROUNDS = [
  mkBg('folk_hero', 'Héroe del Pueblo', 'Folk Hero', ['STR', 'CON', 'WIS'], 'tough', ['animal_handling', 'survival'], ['artisans_tools', 'vehicles_land'],
    ['Herramientas de artesano', 'Pala', 'Olla de hierro', 'Ropa de viajero'],
    'Provienes de una familia humilde, pero una gesta heroica te convirtió en campeón de tu aldea ante tiranos o monstruos.'),
  mkBg('outlander', 'Forastero / Salvaje', 'Outlander', ['STR', 'DEX', 'CON'], 'tough', ['athletics', 'survival'], ['musical_instrument'],
    ['Bastón', 'Trampa de caza', 'Trofeo animal', 'Ropa de viajero'],
    'Creciste en tierras salvajes, estepas o montañas lejos de la civilización, acostumbrado a cazar y orientarte.'),
  mkBg('urchin', 'Pillo / Huérfano Callejero', 'Urchin', ['DEX', 'CON', 'INT'], 'lucky', ['sleight_of_hand', 'stealth'], ['disguise_kit', 'thieves_tools'],
    ['Cuchillo pequeño', 'Mapa de tu ciudad', 'Ratón mascota', 'Ropa común'],
    'Sobreviviste solo en los callejones de una gran ciudad robando comida y conociendo sus pasadizos secretos.'),
  mkBg('pirate', 'Pirata / Corsario', 'Pirate', ['STR', 'DEX', 'CHA'], 'tavern_brawler', ['athletics', 'perception'], ['navigators_tools', 'vehicles_water'],
    ['Garrote o alfanjes', 'Cuerda de seda (15 m)', 'Amuleto de la suerte', 'Ropa común'],
    'Surtiste los mares a bordo de un barco pirata; tu reputación despierta respeto o miedo en cualquier taberna portuaria.'),
  mkBg('spy', 'Espía / Agente Secreto', 'Spy', ['DEX', 'INT', 'CHA'], 'alert', ['deception', 'stealth'], ['gaming_set', 'thieves_tools'],
    ['Palanca', 'Ropa oscura con capucha', 'Sello de identidad falsa'],
    'Trabajaste para una corona o gremio secreto recopilando información confidencial, descifrando códigos y operando en las sombras.'),
  mkBg('knight', 'Caballero / Noble Armado', 'Knight', ['STR', 'CON', 'CHA'], 'skilled', ['history', 'persuasion'], ['gaming_set'],
    ['Ropa fina', 'Anillo de sello', 'Estandarte heráldico', 'Carta de linaje'],
    'Caballero titulado al servicio de una orden militar o casa nobiliaria; un séquito o escuderos atienden tus viajes.'),
  mkBg('archaeologist', 'Arqueólogo', 'Archaeologist', ['INT', 'WIS', 'CON'], 'alert', ['history', 'survival'], ['navigators_tools'],
    ['Mapa de ruina antigua', 'Pala o pico de minero', 'Linterna sorda', 'Ropa de viajero'],
    'Explorador de tumbas olvidadas y civilizaciones antiguas, experto en distinguir trampas, artefactos verdaderos y falsificaciones.'),
  mkBg('anthropologist', 'Antropólogo', 'Anthropologist', ['INT', 'WIS', 'CHA'], 'skilled', ['insight', 'religion'], [],
    ['Diario de viaje en cuero', 'Tinta y pluma', 'Atuendo tradicional extranjero'],
    'Estudioso de las culturas, lenguas y costumbres de pueblos lejanos tras haber convivido durante años con ellos.'),
  mkBg('courtier', 'Cortesano / Diplomático', 'Courtier', ['INT', 'WIS', 'CHA'], 'skilled', ['insight', 'persuasion'], [],
    ['Ropa fina de corte', 'Documentos diplomáticos sellados', 'Bolsa elegante'],
    'Experto en el juego de tronos, intrigas palaciegas, favores políticos y etiquetas de las grandes cortes reales.'),
  mkBg('haunted_one', 'Atormentado (Haunted One)', 'Haunted One', ['CON', 'WIS', 'CHA'], 'tough', ['arcana', 'investigation'], [],
    ['Paquete de cazador de monstruos', 'Estaca', 'Agua bendita', 'Recuerdo trágico'],
    'Un horror indescriptible marcó tu pasado dejando cicatrices invisibles y otorgándote una determinación sombría frente a los monstruos.'),
  mkBg('feylost', 'Perdido en las Tierras Feéricas', 'Feylost', ['DEX', 'WIS', 'CHA'], 'magic_initiate_druid', ['deception', 'survival'], ['musical_instrument'],
    ['Flauta feérica', 'Amuleto brillante', 'Ropa de viajero'],
    'Pasaste años extraviado en el Feywild; los espíritus de las hadas te recuerdan y tus sueños muestran visiones extrañas.'),
  mkBg('witchlight_hand', 'Artista del Carnaval Feérico', 'Witchlight Hand', ['DEX', 'CHA', 'WIS'], 'musician', ['performance', 'sleight_of_hand'], ['disguise_kit', 'musical_instrument'],
    ['Disfraz vistoso', 'Baraja de tarot o malabares', 'Linterna feérica'],
    'Trabajaste en ferias ambulantes y circos mágicos entreteniendo multitudes con trucos, ilusiones y música.'),
  mkBg('city_watch', 'Vigilante de la Ciudad / Detective', 'City Watch / Investigator', ['STR', 'INT', 'WIS'], 'alert', ['athletics', 'insight'], [],
    ['Uniforme de la guardia', 'Insignia de oficial', 'Silbato y grilletes'],
    'Patrullaste calles y resolviste crímenes dentro de las fuerzas del orden urbano con buen ojo para sospechosos.'),
  mkBg('astral_drifter', 'Vagabundo Astral (Spelljammer)', 'Astral Drifter', ['INT', 'WIS', 'CHA'], 'magic_initiate_cleric', ['insight', 'religion'], [],
    ['Carta estelar', 'Diario de viajes planares', 'Ropa de viajero'],
    'Vagaste décadas por el Mar Astral sin envejecer; presenciaste dioses olvidados y te concedieron un chispazo divino.'),
  mkBg('wildspacer', 'Viajero del Espacio Salvaje', 'Wildspacer', ['STR', 'DEX', 'CON'], 'tough', ['athletics', 'survival'], ['navigators_tools', 'vehicles_water'],
    ['Gancho con cuerda', 'Traje resistente al vacío', 'Brújula astronómica'],
    'Acostumbrado a navegar entre asteroides y naves spelljammer en el Espacio Salvaje sin sufrir mareos de gravedad cero.'),
  mkBg('smuggler', 'Contrabandista', 'Smuggler', ['DEX', 'CON', 'CHA'], 'lucky', ['athletics', 'deception'], ['vehicles_water'],
    ['Chaleco de cuero con bolsillos ocultos', 'Ropa común', 'Pase portuario falso'],
    'Sabes ocultar cargamentos prohibidos ante aduanas y guardacostas buscando rutas escondidas.'),
  mkBg('inheritor', 'Heredero de Reliquia', 'Inheritor', ['STR', 'WIS', 'CHA'], 'lucky', ['survival', 'arcana'], ['musical_instrument'],
    ['Reliquia familiar misteriosa', 'Ropa de viajero', 'Documento genealógico'],
    'Recibiste una extraña herencia mágica o mapa secreto cuyo propósito verdadero aún está por desvelarse.'),
  mkBg('rewarded', 'Recompensado / Afortunado', 'Rewarded', ['DEX', 'WIS', 'CHA'], 'lucky', ['insight', 'persuasion'], ['gaming_set'],
    ['Ropa fina', 'Carta de patrocinio', 'Monedas de recuerdo'],
    'La suerte o un encuentro sobrenatural cambió tu destino de forma inesperada concediéndote un don singular.')
];

function mkFeat(id, esName, enName, category, minLevel, esPrereq, esDesc, maxCap = null) {
  const obj = {
    id,
    name: { es: esName, en: enName },
    category,
    level_prerequisite: minLevel,
    prerequisite_desc: { es: esPrereq, en: esPrereq },
    description: { es: esDesc, en: esDesc }
  };
  if (maxCap) obj.max_ability_cap = maxCap;
  return obj;
}

const EXTRA_SPANISH_FEATS = [
  // DOTES GENERALES Y CLÁSICAS (5e + 2024)
  mkFeat('actor', 'Actor', 'Actor', 'general', 4, 'Nivel 4+, Carisma 13+', '+1 Carisma (máx 20). Ventaja en Engaño y Actuación al hacerte pasar por otro, e imitas con exactitud la voz de cualquier persona o sonido oído al menos 1 minuto.', 20),
  mkFeat('athlete', 'Atleta', 'Athlete', 'general', 4, 'Nivel 4+, Fuerza o Destreza 13+', '+1 Fuerza o Destreza (máx 20). Te levantas del suelo gastando solo 5 pies de movimiento, ganas velocidad de escalada igual a la tuya y saltas tras solo 5 pies de carrera.', 20),
  mkFeat('charger', 'Cargador (Charger)', 'Charger', 'general', 4, 'Nivel 4+, FUE o DES 13+', '+1 Fuerza o Destreza (máx 20). Ganas +10 pies de velocidad al usar Correr. Si te mueves al menos 10 pies en línea recta antes de impactar cuerpo a cuerpo añades +1d8 de daño o empujas al objetivo 10 pies.', 20),
  mkFeat('crossbow_expert', 'Experto en Ballestas', 'Crossbow Expert', 'general', 4, 'Nivel 4+, Destreza 13+', '+1 Destreza (máx 20). Ignoras la propiedad Carga de las ballestas, no sufres desventaja al disparar a 5 pies de enemigos y atacas con ballesta de mano en tu acción adicional.', 20),
  mkFeat('crusher', 'Aplastador (Crusher)', 'Crusher', 'general', 4, 'Nivel 4+', '+1 Fuerza o Constitución (máx 20). Una vez por turno al infligir daño contundente mueves al enemigo 5 pies; al sacar crítico contundente todos los ataques contra ese objetivo tienen ventaja hasta tu siguiente turno.', 20),
  mkFeat('defensive_duelist', 'Duelista Defensivo', 'Defensive Duelist', 'general', 4, 'Nivel 4+, Destreza 13+', '+1 Destreza (máx 20). Mientras sostengas un arma sutil, como reacción cuando te impacten cuerpo a cuerpo sumas tu bonificador por competencia a tu CA contra ese golpe y otros hasta el fin del turno.', 20),
  mkFeat('dual_wielder', 'Combatiente con Dos Armas (Dual Wielder)', 'Dual Wielder', 'general', 4, 'Nivel 4+, FUE o DES 13+', '+1 Fuerza o Destreza (máx 20). Cuando atacas con un arma ligera, realizas un ataque adicional extra con otra arma de una mano distinta (aunque no sea ligera) y sacas/guardas dos armas a la vez.', 20),
  mkFeat('dungeon_delver', 'Explorador de Mazmorras', 'Dungeon Delver', 'general', 4, 'Nivel 4+', 'Ventaja en Percepción/Investigación para detectar puertas secretas, ventaja en salvaciones contra trampas y resistencia al daño causado por trampas.', 20),
  mkFeat('durable', 'Duradero (Durable)', 'Durable', 'general', 4, 'Nivel 4+', '+1 Constitución (máx 20). Ventaja en salvaciones contra la muerte y como acción adicional gastas uno de tus Dados de Golpe para curarte al instante.', 20),
  mkFeat('elemental_adept', 'Adepto Elemental', 'Elemental Adept', 'general', 4, 'Nivel 4+, Capacidad de Lanzar Conjuros', '+1 Inteligencia, Sabiduría o Carisma (máx 20). Elige ácido, frío, fuego, rayo o trueno: tus conjuros ignoran resistencia a ese tipo y los resultados de 1 en sus dados de daño cuentan como 2.', 20),
  mkFeat('fey_touched', 'Tocado por las Hadas (Fey Touched)', 'Fey Touched', 'general', 4, 'Nivel 4+', '+1 Inteligencia, Sabiduría o Carisma (máx 20). Aprendes Paso brumoso y un conjuro de nivel 1 de Adivinación o Encantamiento siempre preparados con 1 lanzamiento gratis por descanso largo.', 20),
  mkFeat('grappler', 'Apresador (Grappler)', 'Grappler', 'general', 4, 'Nivel 4+, FUE o DES 13+', '+1 Fuerza o Destreza (máx 20). Cuando impactas desarmado dañas Y apresas simultáneamente; tienes ventaja en ataques contra objetivos apresados por ti y los mueves sin reducir tu velocidad.', 20),
  mkFeat('heavy_armor_master', 'Maestro en Armadura Pesada', 'Heavy Armor Master', 'general', 4, 'Nivel 4+, Competencia Armadura Pesada', '+1 Fuerza o Constitución (máx 20). Al vestir armadura pesada todo daño contundente, cortante y perforante de golpes se reduce en una cantidad igual a tu bonificador por competencia.', 20),
  mkFeat('inspiring_leader', 'Líder Inspirador', 'Inspiring Leader', 'general', 4, 'Nivel 4+, SAB o CAR 13+', '+1 Sabiduría o Carisma (máx 20). Tras cada descanso corto o largo das un discurso inspirador otorgando PG temporales iguales a tu nivel + mod SAB/CAR a hasta 6 aliados.', 20),
  mkFeat('keen_mind', 'Mente Aguda (Keen Mind)', 'Keen Mind', 'general', 4, 'Nivel 4+, Inteligencia 13+', '+1 Inteligencia (máx 20). Ganas competencia o Pericia en C. Arcano, Historia, Investigación, Naturaleza o Religión y usas Estudiar como acción adicional.', 20),
  mkFeat('lightly_armored', 'Ligeramente Acorazado', 'Lightly Armored', 'general', 4, 'Nivel 4+', '+1 Fuerza o Destreza (máx 20). Ganas competencia con armaduras ligeras y escudos.', 20),
  mkFeat('mage_slayer', 'Matamagos (Mage Slayer)', 'Mage Slayer', 'general', 4, 'Nivel 4+', '+1 Fuerza o Destreza (máx 20). Si fallas una salvación de INT, SAB o CAR puedes decidir superarla automáticamente (1/descanso); los enemigos golpeados por ti sufren desventaja en concentración.', 20),
  mkFeat('martial_weapon_training', 'Entrenamiento con Armas Marciales', 'Martial Weapon Training', 'general', 4, 'Nivel 4+', '+1 Fuerza o Destreza (máx 20). Obtienes competencia completa con todas las armas marciales.', 20),
  mkFeat('medium_armor_master', 'Maestro en Armadura Media', 'Medium Armor Master', 'general', 4, 'Nivel 4+, Competencia Armadura Media', '+1 Fuerza o Destreza (máx 20). Vestir armadura media permite sumar hasta +3 de modificador de Destreza a la CA sin sufrir desventaja en Sigilo.', 20),
  mkFeat('mobile', 'Veloz / Móvil (Speedy)', 'Speedy', 'general', 4, 'Nivel 4+, DES o CON 13+', '+1 Destreza o Constitución (máx 20). Tu velocidad aumenta +10 pies, Correr ignora terreno difícil y los ataques de oportunidad provocados por tu movimiento tienen desventaja.', 20),
  mkFeat('mounted_combatant', 'Combatiente Montado', 'Mounted Combatant', 'general', 4, 'Nivel 4+', '+1 Fuerza, Destreza o Sabiduría (máx 20). Ventaja cuerpo a cuerpo desde tu montura contra objetivos desmontados más pequeños; rediriges ataques hacia ti y tu montura gana Evasión.', 20),
  mkFeat('observant', 'Observador', 'Observant', 'general', 4, 'Nivel 4+, INT o SAB 13+', '+1 Inteligencia o Sabiduría (máx 20). Competencia o Pericia en Percepción o Investigación y puedes usar la acción de Buscar como acción adicional.', 20),
  mkFeat('piercer', 'Perforador (Piercer)', 'Piercer', 'general', 4, 'Nivel 4+', '+1 Fuerza o Destreza (máx 20). 1/turno repites un dado de daño perforante; al sacar impacto crítico perforante tiras un dado de daño adicional extra.', 20),
  mkFeat('poisoner', 'Envenenador', 'Poisoner', 'general', 4, 'Nivel 4+', '+1 Destreza o Inteligencia (máx 20). Tu daño de veneno ignora resistencia, aplicas venenos como acción adicional y fabricas dosis potentes (2d8 + Envenenado) con kit de envenenador.', 20),
  mkFeat('polearm_master', 'Maestro de Armas de Asta', 'Polearm Master', 'general', 4, 'Nivel 4+, FUE o DES 13+', '+1 Fuerza o Destreza (máx 20). Realizas un ataque extra con el extremo opuesto (1d4 contundente) como acción adicional y provocas ataque de oportunidad cuando un enemigo entra en tu alcance.', 20),
  mkFeat('resilient', 'Resiliente', 'Resilient', 'general', 4, 'Nivel 4+', '+1 a una característica elegida (máx 20) y ganas competencia permanente en las tiradas de salvación de esa característica.', 20),
  mkFeat('ritual_caster', 'Lanzador de Rituales', 'Ritual Caster', 'general', 4, 'Nivel 4+, INT, SAB o CAR 13+', '+1 INT, SAB o CAR (máx 20). Aprendes conjuros con la etiqueta Ritual siempre preparados y puedes lanzar un ritual en su tiempo normal como acción en combate 1/día.', 20),
  mkFeat('shadow_touched', 'Tocado por las Sombras (Shadow Touched)', 'Shadow Touched', 'general', 4, 'Nivel 4+', '+1 Inteligencia, Sabiduría o Carisma (máx 20). Aprendes Invisibilidad y un conjuro de nivel 1 de Ilusión o Nigromancia siempre preparados con 1 uso gratuito/día.', 20),
  mkFeat('shield_master', 'Maestro de Escudos', 'Shield Master', 'general', 4, 'Nivel 4+, Competencia con Escudos', '+1 Fuerza (máx 20). Al atacar empujas o derribas con tu escudo gratis al impactar cuerpo a cuerpo; como reacción anulas todo daño en salvaciones de DES superadas.', 20),
  mkFeat('skill_expert', 'Experto en Habilidades', 'Skill Expert', 'general', 4, 'Nivel 4+', '+1 a cualquier característica (máx 20), ganas competencia en 1 habilidad nueva y Pericia (doble bono) en una habilidad en la que ya seas competente.', 20),
  mkFeat('skulker', 'Acechador (Skulker)', 'Skulker', 'general', 4, 'Nivel 4+, Destreza 13+', '+1 Destreza (máx 20). Ganas Vista Ciega 10 pies, tienes ventaja en Sigilo al esconderte en combate y fallar un disparo oculto no revela tu posición.', 20),
  mkFeat('slasher', 'Cortador (Slasher)', 'Slasher', 'general', 4, 'Nivel 4+', '+1 Fuerza o Destreza (máx 20). 1/turno al hacer daño cortante reduces la velocidad del objetivo en 10 pies; al sacar crítico el enemigo tiene desventaja en ataques hasta tu próximo turno.', 20),
  mkFeat('spell_sniper', 'Francotirador de Conjuros', 'Spell Sniper', 'general', 4, 'Nivel 4+, Lanzar Conjuros', '+1 INT, SAB o CAR (máx 20). Ignoras media y tres cuartos de cobertura con conjuros, disparas a distancia cuerpo a cuerpo sin desventaja y aumentas +60 pies el alcance de tus conjuros de ataque.', 20),
  mkFeat('telekinetic', 'Telequinético', 'Telekinetic', 'general', 4, 'Nivel 4+', '+1 INT, SAB o CAR (máx 20). Aprendes Mano de mago invisible (+30 pies alcance) y como acción adicional empujas o atraes 5 pies a una criatura a 30 pies (FUE).', 20),
  mkFeat('telepathic', 'Telépata', 'Telepathic', 'general', 4, 'Nivel 4+', '+1 INT, SAB o CAR (máx 20). Hablas telepáticamente hasta 60 pies sin compartir idioma y lanzas Detectar pensamientos gratis 1/día sin componentes.', 20),
  mkFeat('weapon_master', 'Maestro de Armas', 'Weapon Master', 'general', 4, 'Nivel 4+', '+1 Fuerza o Destreza (máx 20) y desbloqueas la propiedad de Maestría de un arma adicional cambiable tras descanso largo.', 20),

  // DOTES RACIALES CLÁSICAS (Xanathar's / Fizban's / Wikidot)
  mkFeat('elven_accuracy', 'Precisión Élfica', 'Elven Accuracy', 'racial', 4, 'Elfo o Semielfo', '+1 DES, INT, SAB o CAR (máx 20). Siempre que tengas ventaja en una tirada de ataque con DES, INT, SAB o CAR tiras un TRES d20 y te quedas el mayor.', 20),
  mkFeat('bountiful_luck', 'Suerte Abundante', 'Bountiful Luck', 'racial', 4, 'Mediano', 'Cuando un aliado a 30 pies saca un 1 en ataque, prueba o salvación usas tu reacción para permitirle repetir el dado.', 20),
  mkFeat('dwarven_fortitude', 'Fortaleza Enana', 'Dwarven Fortitude', 'racial', 4, 'Enano', '+1 Constitución (máx 20). Siempre que uses la acción de Esquivar en combate puedes gastar un Dado de Golpe para curarte 1d8/d10/d12 + CON.', 20),
  mkFeat('infernal_constitution', 'Constitución Infernal', 'Infernal Constitution', 'racial', 4, 'Tiefling / Tiflin', '+1 Constitución (máx 20). Ganas resistencia al daño de frío y veneno, y ventaja en salvaciones contra envenenamiento.', 20),
  mkFeat('dragon_hide', 'Piel de Dragón / Regalo de Dragón', 'Dragon Hide / Gift of the Dragon', 'racial', 4, 'Dracónido', '+1 FUE, CON o CAR (máx 20). Ganas armadura natural CA 13 + DES y garras retráctiles (1d4 + FUE cortante).', 20),
  mkFeat('fey_teleportation', 'Teletransportación Feérica', 'Fey Teleportation', 'racial', 4, 'Alto Elfo', '+1 INT o CAR (máx 20), idioma Silvano y lanzas Paso brumoso gratis 1 vez por descanso corto.', 20),

  // DONES ÉPICOS ADICIONALES (2024 NIVEL 19)
  mkFeat('boon_of_irresistible_offense', 'Don del Ataque Imparable', 'Boon of Irresistible Offense', 'epic_boon', 19, 'Nivel 19+', '+1 Fuerza o Destreza (máx 30). Tus ataques con arma ignoran resistencia a daño físico; al sacar 20 en el dado añades un daño adicional igual al total de esa característica.', 30),
  mkFeat('boon_of_the_night_spirit', 'Don del Espíritu de la Noche', 'Boon of the Night Spirit', 'epic_boon', 19, 'Nivel 19+', '+1 a cualquier característica (máx 30). En luz tenue u oscuridad te vuelves Invisible como acción adicional y tienes resistencia a todo daño salvo radiante y psíquico.', 30),
  mkFeat('boon_of_recovery', 'Don de la Recuperación', 'Boon of Recovery', 'epic_boon', 19, 'Nivel 19+', '+1 a cualquier característica (máx 30). Última Defensa: al caer a 0 PG vuelves automáticamente con mitad de tus PG máximos; reserva de 10d10 curativos.', 30),
  mkFeat('boon_of_speed', 'Don de la Velocidad', 'Boon of Speed', 'epic_boon', 19, 'Nivel 19+', '+1 a cualquier característica (máx 30). Tu velocidad aumenta +30 pies de forma permanente y puedes Destrabarte como acción adicional librándote de agarres.', 30),
  mkFeat('boon_of_skill', 'Don de la Pericia Suprema', 'Boon of Skill', 'epic_boon', 19, 'Nivel 19+', '+1 a cualquier característica (máx 30). Ganas competencia en TODAS las 18 habilidades del juego y Pericia en una elegida.', 30),

  // ESTILOS DE COMBATE ADICIONALES (2024 / TCE)
  mkFeat('fighting_style_dueling', 'Estilo: Duelista', 'Dueling', 'fighting_style', 1, 'Rasgo Estilo de Combate', 'Mientras empuñes un arma cuerpo a cuerpo en una sola mano y ninguna otra arma, sumas +2 a todas las tiradas de daño con esa arma.'),
  mkFeat('fighting_style_protection', 'Estilo: Protección', 'Protection', 'fighting_style', 1, 'Rasgo Estilo de Combate', 'Cuando un enemigo ataca a un aliado a 5 pies de ti y llevas escudo, impones desventaja a ese ataque y a todos los ataques contra ese aliado hasta tu próximo turno como reacción.'),
  mkFeat('fighting_style_interception', 'Estilo: Intercepción', 'Interception', 'fighting_style', 1, 'Rasgo Estilo de Combate', 'Como reacción cuando un aliado a 5 pies recibe daño de un ataque, reduces ese daño en 1d10 + tu bonificador por competencia.'),
  mkFeat('fighting_style_blind_fighting', 'Estilo: Lucha a Ciegas', 'Blind Fighting', 'fighting_style', 1, 'Rasgo Estilo de Combate', 'Obtienes Vista Ciega (Blindsight) en un radio de 10 pies, percibiendo criaturas invisibles o en oscuridad mágica.'),
  mkFeat('fighting_style_thrown_weapon', 'Estilo: Armas Arrojadizas', 'Thrown Weapon Fighting', 'fighting_style', 1, 'Rasgo Estilo de Combate', 'Sacas el arma como parte del ataque a distancia y sumas +2 al daño con armas arrojadizas.'),
  mkFeat('fighting_style_unarmed', 'Estilo: Lucha Desarmada', 'Unarmed Fighting', 'fighting_style', 1, 'Rasgo Estilo de Combate', 'Tus golpes desarmados infligen 1d6 + FUE (o 1d8 + FUE si no sujetas armas/escudo), más 1d4 automático al iniciar turno agarrando a un enemigo.')
];

export function compileAllSpanishBackgroundsAndFeats() {
  // 1. Backgrounds
  const bg2024Path = path.join(dataDir2024, 'backgrounds.json');
  const existing2024Bgs = fs.existsSync(bg2024Path) ? JSON.parse(fs.readFileSync(bg2024Path, 'utf8')) : [];
  const bgMap = new Map();

  for (const b of existing2024Bgs) {
    bgMap.set(b.id, {
      ...b,
      starting_equipment: b.starting_equipment ? {
        ...b.starting_equipment,
        option_a: translateEquipList(b.starting_equipment.option_a)
      } : b.starting_equipment
    });
  }

  for (const extra of EXTRA_WIKIDOT_BACKGROUNDS) {
    if (!bgMap.has(extra.id)) {
      bgMap.set(extra.id, { ...extra, ruleset: '2024' });
    }
  }

  const allBgs2024 = Array.from(bgMap.values()).sort((a, b) =>
    (a.name?.es || '').localeCompare(b.name?.es || '', 'es')
  );
  const allBgs2014 = allBgs2024.map(b => ({ ...b, ruleset: '2014' }));

  fs.writeFileSync(bg2024Path, JSON.stringify(allBgs2024, null, 2), 'utf8');
  fs.writeFileSync(path.join(dataDir2014, 'backgrounds.json'), JSON.stringify(allBgs2014, null, 2), 'utf8');
  console.log(`[Backgrounds] Compiled ${allBgs2024.length} backgrounds (2024 & 2014) 100% in Spanish.`);

  // 2. Feats
  const feats2024Path = path.join(dataDir2024, 'feats.json');
  const existingFeats = fs.existsSync(feats2024Path) ? JSON.parse(fs.readFileSync(feats2024Path, 'utf8')) : [];
  const featMap = new Map();

  for (const f of existingFeats) {
    featMap.set(f.id, f);
  }
  for (const extra of EXTRA_SPANISH_FEATS) {
    if (!featMap.has(extra.id)) {
      featMap.set(extra.id, { ...extra, ruleset: '2024' });
    }
  }

  const allFeats2024 = Array.from(featMap.values()).sort((a, b) =>
    (a.name?.es || '').localeCompare(b.name?.es || '', 'es')
  );
  const allFeats2014 = allFeats2024.map(f => ({
    ...f,
    ruleset: '2014',
    level_prerequisite: f.category === 'epic_boon' ? 20 : 1
  }));

  fs.writeFileSync(feats2024Path, JSON.stringify(allFeats2024, null, 2), 'utf8');
  fs.writeFileSync(path.join(dataDir2014, 'feats.json'), JSON.stringify(allFeats2014, null, 2), 'utf8');
  console.log(`[Feats] Compiled ${allFeats2024.length} feats (2024 & 2014) 100% in Spanish.`);
}

