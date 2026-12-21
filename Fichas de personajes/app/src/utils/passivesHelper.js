// passivesHelper.js
// Comprehensive passive trait, lineage, background, class, and feat mechanical application helper

export const SKILL_KEY_MAP = {
  acrobatics: 'acrobacias',
  athletics: 'atletismo',
  arcana: 'arcano',
  deception: 'engano',
  history: 'historia',
  performance: 'interpretacion',
  intimidation: 'intimidacion',
  investigation: 'investigacion',
  sleight_of_hand: 'juego_manos',
  'sleight of hand': 'juego_manos',
  medicine: 'medicina',
  nature: 'naturaleza',
  perception: 'percepcion',
  insight: 'perspicacia',
  persuasion: 'persuasion',
  religion: 'religion',
  stealth: 'sigilo',
  survival: 'supervivencia',
  animal_handling: 'trato_animales',
  'animal handling': 'trato_animales'
};

export const ABILITY_KEY_MAP = {
  STR: 'fuerza',
  DEX: 'destreza',
  CON: 'constitucion',
  INT: 'inteligencia',
  WIS: 'sabiduria',
  CHA: 'carisma'
};

// Known innate / lineage spell sets in Spanish
export const INNATE_SPELLS_CATALOG = {
  // Elf Drow
  'drow': [
    { level: 0, minCharLevel: 1, name: 'Luces danzantes', school: 'Evocación', casting_time: '1 Acción', range: '36 m', components: 'V, S, M', duration: 'Concentración, hasta 1 min', desc: 'Creas hasta cuatro luces tenues del tamaño de antorchas en el aire dentro del alcance.' },
    { level: 1, minCharLevel: 3, name: 'Fuego feérico', school: 'Evocación', casting_time: '1 Acción', range: '18 m', components: 'V', duration: 'Concentración, hasta 1 min', desc: 'Ilumina los contornos de criaturas u objetos en un cubo de 6 m (salvación DES). Ventaja en tiradas de ataque contra los afectados.', free_casts_long_rest: 1 },
    { level: 2, minCharLevel: 5, name: 'Oscuridad', school: 'Evocación', casting_time: '1 Acción', range: '18 m', components: 'V, M', duration: 'Concentración, hasta 10 min', desc: 'Crea una esfera de oscuridad mágica de 4,5 m de radio. La visión en la oscuridad no puede ver a través de ella.', free_casts_long_rest: 1 }
  ],
  // High Elf
  'high_elf': [
    { level: 0, minCharLevel: 1, name: 'Prestidigitación', school: 'Transmutación', casting_time: '1 Acción', range: '3 m', components: 'V, S', duration: 'Hasta 1 hora', desc: 'Crea efectos sensoriales menores, enciende/apaga velas, limpia o ensucia objetos pequeños.' },
    { level: 1, minCharLevel: 3, name: 'Detectar magia', school: 'Adivinación', casting_time: '1 Acción (Ritual)', range: 'Personal (9 m)', components: 'V, S', duration: 'Concentración, hasta 10 min', desc: 'Sientes la presencia de magia y la escuela correspondiente a 9 m.', free_casts_long_rest: 1 },
    { level: 2, minCharLevel: 5, name: 'Paso brumoso', school: 'Conjuración', casting_time: '1 Acción Adicional', range: 'Personal', components: 'V', duration: 'Instantáneo', desc: 'Rodeado brevemente de niebla plateada, te teletransportas hasta 9 metros a un espacio desocupado que puedas ver.', free_casts_long_rest: 1 }
  ],
  // Wood Elf
  'wood_elf': [
    { level: 0, minCharLevel: 1, name: 'Saber druídico', school: 'Transmutación', casting_time: '1 Acción', range: '9 m', components: 'V, S', duration: 'Instantáneo', desc: 'Predice el tiempo atmosférico de las próximas 24 horas o crea efectos sensoriales de la naturaleza.' },
    { level: 1, minCharLevel: 3, name: 'Zancada prodigiosa', school: 'Transmutación', casting_time: '1 Acción', range: 'Toque', components: 'V, S, M', duration: '1 hora', desc: 'La velocidad de la criatura tocada aumenta en 3 metros (10 pies) hasta que termine el conjuro.', free_casts_long_rest: 1 },
    { level: 2, minCharLevel: 5, name: 'Pasar sin rastro', school: 'Abjuración', casting_time: '1 Acción', range: 'Personal', components: 'V, S, M', duration: 'Concentración, hasta 1 hora', desc: 'Un velo de sombras y silencio te envuelve a ti y a tus aliados: +10 a las pruebas de Sigilo y no se pueden rastrear.', free_casts_long_rest: 1 }
  ],
  // Tiefling Infernal
  'infernal': [
    { level: 0, minCharLevel: 1, name: 'Taumaturgia', school: 'Transmutación', casting_time: '1 Acción', range: '9 m', components: 'V', duration: 'Hasta 1 min', desc: 'Manifiestas una pequeña maravilla o presagio sobrenatural (voz retumbante, llamas titilantes, portazos).' },
    { level: 0, minCharLevel: 1, name: 'Descarga de fuego', school: 'Evocación', casting_time: '1 Acción', range: '36 m', components: 'V, S', duration: 'Instantáneo', desc: 'Lanzas una mota de fuego a una criatura u objeto dentro del alcance (1d10 daño de fuego).' },
    { level: 1, minCharLevel: 3, name: 'Reprensión infernal', school: 'Evocación', casting_time: '1 Reacción', range: '18 m', components: 'V, S', duration: 'Instantáneo', desc: 'En respuesta a recibir daño, envuelves a tu atacante en llamas infernales (2d10 daño de fuego, salvación DES mitiga).', free_casts_long_rest: 1 },
    { level: 2, minCharLevel: 5, name: 'Oscuridad', school: 'Evocación', casting_time: '1 Acción', range: '18 m', components: 'V, M', duration: 'Concentración, hasta 10 min', desc: 'Crea una esfera de oscuridad mágica de 4,5 m de radio que la visión en la oscuridad normal no penetra.', free_casts_long_rest: 1 }
  ],
  // Tiefling Abyssal
  'abyssal': [
    { level: 0, minCharLevel: 1, name: 'Taumaturgia', school: 'Transmutación', casting_time: '1 Acción', range: '9 m', components: 'V', duration: 'Hasta 1 min', desc: 'Manifiestas prodigios sobrenaturales menores.' },
    { level: 0, minCharLevel: 1, name: 'Rociada venenosa', school: 'Conjuración', casting_time: '1 Acción', range: '3 m', components: 'V, S', duration: 'Instantáneo', desc: 'Extiendes la mano hacia una criatura visible y proyectas un chorro de gas nocivo (1d12 daño de veneno).' },
    { level: 1, minCharLevel: 3, name: 'Rayo nauseabundo', school: 'Nigromancia', casting_time: '1 Acción', range: '18 m', components: 'V, S', duration: 'Instantáneo', desc: 'Rayo de energía verdosa (2d8 daño veneno y envenenado si falla salvación de CON).', free_casts_long_rest: 1 },
    { level: 2, minCharLevel: 5, name: 'Inmovilizar persona', school: 'Encantamiento', casting_time: '1 Acción', range: '18 m', components: 'V, S, M', duration: 'Concentración, hasta 1 min', desc: 'Paralizas a un humanoide visible que falle una salvación de Sabiduría.', free_casts_long_rest: 1 }
  ],
  // Tiefling Chthonic
  'chthonic': [
    { level: 0, minCharLevel: 1, name: 'Taumaturgia', school: 'Transmutación', casting_time: '1 Acción', range: '9 m', components: 'V', duration: 'Hasta 1 min', desc: 'Manifiestas prodigios sobrenaturales menores.' },
    { level: 0, minCharLevel: 1, name: 'Toque helado', school: 'Nigromancia', casting_time: '1 Acción', range: '36 m', components: 'V, S', duration: '1 asalto', desc: 'Mano esquelética fantasmal (1d8 daño necrótico y el objetivo no puede recuperar PG hasta tu próximo turno).' },
    { level: 1, minCharLevel: 3, name: 'Vida falsa', school: 'Nigromancia', casting_time: '1 Acción', range: 'Personal', components: 'V, S, M', duration: '1 hora', desc: 'Te infundes de un simulacro nigromántico de vida ganando 1d4 + 4 puntos de golpe temporales.', free_casts_long_rest: 1 },
    { level: 2, minCharLevel: 5, name: 'Rayo debilitador', school: 'Nigromancia', casting_time: '1 Acción', range: '18 m', components: 'V, S', duration: 'Concentración, hasta 1 min', desc: 'Rayo de energía negra que reduce a la mitad el daño de ataques basados en Fuerza del objetivo.', free_casts_long_rest: 1 }
  ],
  // Fairy
  'fairy': [
    { level: 0, minCharLevel: 1, name: 'Saber druídico', school: 'Transmutación', casting_time: '1 Acción', range: '9 m', components: 'V, S', duration: 'Instantáneo', desc: 'Predice el tiempo meteorológico o manipula pequeños efectos florales y naturales.' },
    { level: 1, minCharLevel: 3, name: 'Fuego feérico', school: 'Evocación', casting_time: '1 Acción', range: '18 m', components: 'V', duration: 'Concentración, hasta 1 min', desc: 'Ilumina contornos de criaturas en un cubo de 6 m dando ventaja a los ataques.', free_casts_long_rest: 1 },
    { level: 2, minCharLevel: 5, name: 'Agrandar / Reducir', school: 'Transmutación', casting_time: '1 Acción', range: '9 m', components: 'V, S, M', duration: 'Concentración, hasta 1 min', desc: 'Haces que una criatura u objeto crezca o encoja de tamaño alterando su daño en 1d4.', free_casts_long_rest: 1 }
  ],
  // Firbolg
  'firbolg': [
    { level: 1, minCharLevel: 1, name: 'Detectar magia', school: 'Adivinación', casting_time: '1 Acción', range: 'Personal', components: 'V, S', duration: 'Concentración, hasta 10 min', desc: 'Sientes la presencia mágica a 9 metros.', free_casts_long_rest: 1 },
    { level: 1, minCharLevel: 1, name: 'Disfrazarse', school: 'Ilusión', casting_time: '1 Acción', range: 'Personal', components: 'V, S', duration: '1 hora', desc: 'Haces que tu aspecto físico cambie mágicamente incluyendo tu estatura.', free_casts_long_rest: 1 }
  ],
  // Githyanki
  'githyanki': [
    { level: 0, minCharLevel: 1, name: 'Mano de mago (Psiónica)', school: 'Conjuración', casting_time: '1 Acción', range: '9 m', components: 'S', duration: '1 min', desc: 'Mano invisible que puede manipular objetos a distancia.' },
    { level: 1, minCharLevel: 3, name: 'Salto psiónico', school: 'Transmutación', casting_time: '1 Acción', range: 'Personal', components: 'S', duration: '1 min', desc: 'Triplica tu distancia de salto.', free_casts_long_rest: 1 },
    { level: 2, minCharLevel: 5, name: 'Paso brumoso', school: 'Conjuración', casting_time: '1 Acción Adicional', range: 'Personal', components: 'S', duration: 'Instantáneo', desc: 'Teletransporte psiónico de hasta 9 metros.', free_casts_long_rest: 1 }
  ],
  // Githzerai
  'githzerai': [
    { level: 0, minCharLevel: 1, name: 'Mano de mago (Psiónica)', school: 'Conjuración', casting_time: '1 Acción', range: '9 m', components: 'S', duration: '1 min', desc: 'Mano invisible que puede manipular objetos a distancia.' },
    { level: 1, minCharLevel: 3, name: 'Escudo psiónico', school: 'Abjuración', casting_time: '1 Reacción', range: 'Personal', components: 'S', duration: '1 asalto', desc: '+5 a la CA como reacción frente a un ataque y anula Proyectil Mágico.', free_casts_long_rest: 1 },
    { level: 2, minCharLevel: 5, name: 'Detectar pensamientos', school: 'Adivinación', casting_time: '1 Acción', range: 'Personal', components: 'S', duration: 'Concentración, hasta 1 min', desc: 'Lees los pensamientos superficiales de una criatura cercana.', free_casts_long_rest: 1 }
  ],
  // Pallid Elf
  'pallid_elf': [
    { level: 0, minCharLevel: 1, name: 'Luz', school: 'Evocación', casting_time: '1 Acción', range: 'Toque', components: 'V, M', duration: '1 hora', desc: 'Un objeto toca luz brillante en 6 m y tenue en 6 m adicionales.' },
    { level: 1, minCharLevel: 3, name: 'Dormir', school: 'Encantamiento', casting_time: '1 Acción', range: '27 m', components: 'V, S, M', duration: '1 min', desc: 'Conjuro de sueño mágico.', free_casts_long_rest: 1 },
    { level: 2, minCharLevel: 5, name: 'Invisibilidad', school: 'Ilusión', casting_time: '1 Acción', range: 'Toque', components: 'V, S, M', duration: 'Concentración, hasta 1 hora', desc: 'La criatura tocada se vuelve invisible.', free_casts_long_rest: 1 }
  ],
  // Duergar
  'duergar': [
    { level: 2, minCharLevel: 3, name: 'Agrandar/Reducir', school: 'Transmutación', casting_time: '1 Acción', range: 'Personal', components: 'V, S, M', duration: 'Concentración, hasta 1 min', desc: 'Aumentas a tamaño Grande ganando +1d4 daño y ventaja en FUE.', free_casts_long_rest: 1 },
    { level: 2, minCharLevel: 5, name: 'Invisibilidad', school: 'Ilusión', casting_time: '1 Acción', range: 'Personal', components: 'V, S, M', duration: 'Concentración, hasta 1 hora', desc: 'Te vuelves invisible hasta atacar o lanzar un conjuro.', free_casts_long_rest: 1 }
  ],
  // Deep Gnome (Svirfneblin)
  'deep_gnome': [
    { level: 1, minCharLevel: 3, name: 'Disfrazarse', school: 'Ilusión', casting_time: '1 Acción', range: 'Personal', components: 'V, S', duration: '1 hora', desc: 'Alteras ilusoriamente tu apariencia física.', free_casts_long_rest: 1 },
    { level: 3, minCharLevel: 5, name: 'Indetectable', school: 'Abjuración', casting_time: '1 Acción', range: 'Personal', components: 'V, S, M', duration: '8 horas', desc: 'Oculta al objetivo de la magia de adivinación.', free_casts_long_rest: 1 }
  ],
  // Genasi
  'air_genasi': [
    { level: 0, minCharLevel: 1, name: 'Agarre electrizante', school: 'Evocación', casting_time: '1 Acción', range: 'Toque', components: 'V, S', duration: 'Instantáneo', desc: 'Relámpago cuerpo a cuerpo de 1d8 rayo que priva de reacciones.' },
    { level: 1, minCharLevel: 3, name: 'Caída de pluma', school: 'Transmutación', casting_time: '1 Reacción', range: '18 m', components: 'V, M', duration: '1 min', desc: 'Ralentiza la caída anulando el daño por caída.', free_casts_long_rest: 1 },
    { level: 2, minCharLevel: 5, name: 'Levitar', school: 'Transmutación', casting_time: '1 Acción', range: '18 m', components: 'V, S, M', duration: 'Concentración, hasta 10 min', desc: 'Hace flotar en el aire verticalmente hasta 6 m.', free_casts_long_rest: 1 }
  ],
  'earth_genasi': [
    { level: 0, minCharLevel: 1, name: 'Guarda contra hojas', school: 'Abjuración', casting_time: '1 Acción Adicional', range: 'Personal', components: 'V, S', duration: '1 asalto', desc: 'Obtienes resistencia a daño físico de armas hasta tu siguiente turno.' },
    { level: 2, minCharLevel: 5, name: 'Pasar sin rastro', school: 'Abjuración', casting_time: '1 Acción', range: 'Personal', components: 'V, S, M', duration: 'Concentración, hasta 1 hora', desc: '+10 a pruebas de Sigilo para ti y aliados cercanos.', free_casts_long_rest: 1 }
  ],
  'fire_genasi': [
    { level: 0, minCharLevel: 1, name: 'Producir llama', school: 'Conjuración', casting_time: '1 Acción Adicional', range: 'Personal / 9 m', components: 'V, S', duration: '10 min', desc: 'Creas luz de antorcha y lanzas llamas por 1d8 daño de fuego.' },
    { level: 1, minCharLevel: 3, name: 'Manos ardientes', school: 'Evocación', casting_time: '1 Acción', range: 'Cono 4,5 m', components: 'V, S', duration: 'Instantáneo', desc: 'Abanico de llamas de 3d6 de daño de fuego.', free_casts_long_rest: 1 },
    { level: 2, minCharLevel: 5, name: 'Espada flamígera', school: 'Evocación', casting_time: '1 Acción Adicional', range: 'Personal', components: 'V, S, M', duration: 'Concentración, hasta 10 min', desc: 'Emite luz brillante e inflige 3d6 de daño de fuego cuerpo a cuerpo.', free_casts_long_rest: 1 }
  ],
  'water_genasi': [
    { level: 0, minCharLevel: 1, name: 'Salpicadura ácida', school: 'Evocación', casting_time: '1 Acción', range: '18 m', components: 'V, S', duration: 'Instantáneo', desc: 'Esfera de ácido en área pequeña por 1d6 de daño de ácido.' },
    { level: 1, minCharLevel: 3, name: 'Crear o destruir agua', school: 'Transmutación', casting_time: '1 Acción', range: '9 m', components: 'V, S, M', duration: 'Instantáneo', desc: 'Crea hasta 40 litros de agua limpia o lluvia ligera.', free_casts_long_rest: 1 },
    { level: 3, minCharLevel: 5, name: 'Caminar sobre las aguas', school: 'Transmutación', casting_time: '1 Acción', range: '9 m', components: 'V, S, M', duration: '1 hora', desc: 'Permite caminar sobre líquidos como si fueran suelo sólido.', free_casts_long_rest: 1 }
  ]
};

// Known Natural Weapons by species ID
export const NATURAL_WEAPONS_BY_SPECIES = {
  tabaxi: { nombre: 'Garras Retráctiles', name: 'Garras Retráctiles', dano: '1d6+FL Cortante', damage: '1d6+FL Cortante', type: 'Natural', bono: '+5', bonus: '+5' },
  leonin: { nombre: 'Garras Leoninas', name: 'Garras Leoninas', dano: '1d6+FL Cortante', damage: '1d6+FL Cortante', type: 'Natural', bono: '+5', bonus: '+5' },
  minotaur: { nombre: 'Cornamenta Poderosa', name: 'Cornamenta Poderosa', dano: '1d6+FL Perforante', damage: '1d6+FL Perforante', type: 'Natural', bono: '+5', bonus: '+5' },
  centaur: { nombre: 'Pezuñas Equinas', name: 'Pezuñas Equinas', dano: '1d6+FL Contundente', damage: '1d6+FL Contundente', type: 'Natural', bono: '+5', bonus: '+5' },
  satyr: { nombre: 'Pezuñas y Cornamenta', name: 'Pezuñas y Cornamenta', dano: '1d6+FL Contundente', damage: '1d6+FL Contundente', type: 'Natural', bono: '+5', bonus: '+5' },
  lizardfolk: { nombre: 'Mordisco Natural', name: 'Mordisco Natural', dano: '1d6+FL Contundente', damage: '1d6+FL Contundente', type: 'Natural', bono: '+5', bonus: '+5' },
  dhampir: { nombre: 'Mordisco Vampírico', name: 'Mordisco Vampírico', dano: '1d4+CON Perforante', damage: '1d4+CON Perforante', type: 'Natural', bono: '+5', bonus: '+5' },
  aarakocra: { nombre: 'Garras Rapaces', name: 'Garras Rapaces', dano: '1d6+FL Cortante', damage: '1d6+FL Cortante', type: 'Natural', bono: '+5', bonus: '+5' },
  naga: { nombre: 'Mordisco Venenoso', name: 'Mordisco Venenoso', dano: '1d4+FL Perforante + 1d4 Veneno', damage: '1d4+FL Perforante + 1d4 Veneno', type: 'Natural', bono: '+5', bonus: '+5' },
  vampire_ps: { nombre: 'Mordisco de Sangre', name: 'Mordisco de Sangre', dano: '1d4+FL Perforante + 1d6 Necrótico', damage: '1d4+FL Perforante + 1d6 Necrótico', type: 'Natural', bono: '+5', bonus: '+5' },
  gnoll: { nombre: 'Fauces de Hiena', name: 'Fauces de Hiena', dano: '1d4+FL Perforante', damage: '1d4+FL Perforante', type: 'Natural', bono: '+5', bonus: '+5' },
  viashino: { nombre: 'Mordisco y Látigo de Cola', name: 'Mordisco y Látigo de Cola', dano: '1d4+FL Perforante', damage: '1d4+FL Perforante', type: 'Natural', bono: '+5', bonus: '+5' }
};

export function ensureMagicStructure(playerMagic) {
  const base = playerMagic ? JSON.parse(JSON.stringify(playerMagic)) : {};
  if (!base.spells) base.spells = {};
  if (!base.spells[0]) base.spells[0] = [];
  for (let i = 1; i <= 9; i++) {
    if (!base.spells[i]) {
      base.spells[i] = { slots_max: 0, slots_expended: 0, list: [] };
    } else if (!Array.isArray(base.spells[i].list)) {
      base.spells[i].list = [];
    }
  }
  return base;
}

/**
 * Injects innate spells into player.magic.spells without duplicating
 */
export function injectInnateSpells(playerMagic, spellsToAdd = [], options = {}) {
  const { isInnate = true } = options;
  const magic = ensureMagicStructure(playerMagic);
  for (const s of spellsToAdd) {
    const lvl = s.level || 0;
    const entry = {
      name: s.name,
      prepared: true,
      innate: isInnate && (s.innate !== undefined ? Boolean(s.innate) : true),
      desc: s.desc || '',
      casting_time: s.casting_time || '1 Acción',
      range: s.range || 'Toque',
      components: s.components || 'V, S',
      duration: s.duration || 'Instantáneo',
      concentration: Boolean(s.concentration || (s.duration && s.duration.includes('Concentración'))),
      ritual: Boolean(s.ritual),
      school: s.school || 'Evocación',
      free_casts_long_rest: isInnate
        ? (lvl > 0 ? (s.free_casts_long_rest ?? 1) : 0)
        : 0
    };

    if (lvl === 0) {
      const exists = magic.spells[0].some(existing => existing.name.toLowerCase() === s.name.toLowerCase());
      if (!exists) {
        magic.spells[0].push(entry);
      }
    } else {
      const exists = magic.spells[lvl].list.some(existing => existing.name.toLowerCase() === s.name.toLowerCase());
      if (!exists) {
        magic.spells[lvl].list.push(entry);
      }
    }
  }
  return magic;
}

/**
 * Resolves which innate spells a character gets based on species/lineage and level
 */
export function getEligibleInnateSpells(speciesId, lineageId, charLevel = 1) {
  const eligible = [];
  const level = Math.max(1, parseInt(charLevel) || 1);

  const keysToCheck = [speciesId, lineageId];
  for (const k of keysToCheck) {
    if (!k) continue;
    const catalogList = INNATE_SPELLS_CATALOG[k];
    if (Array.isArray(catalogList)) {
      for (const sp of catalogList) {
        if (sp.minCharLevel <= level) {
          eligible.push(sp);
        }
      }
    }
  }
  return eligible;
}

/**
 * Applies all passive mechanics when a species / race is chosen
 */
export function getClassSpeedBonus(classStr = '', level = 1) {
  const lvl = parseInt(level) || 1;
  const cls = String(classStr || '').toLowerCase();
  if (cls.includes('monje') || cls.includes('monk')) {
    if (lvl >= 18) return 30;
    if (lvl >= 14) return 25;
    if (lvl >= 10) return 20;
    if (lvl >= 6) return 15;
    if (lvl >= 2) return 10;
    return 0;
  }
  if (cls.includes('bárbaro') || cls.includes('barbaro') || cls.includes('barbarian')) {
    return lvl >= 5 ? 10 : 0;
  }
  return 0;
}

export function applySpeciesPassives(player, speciesItem, options = {}) {
  if (!speciesItem) return player;

  const lineage = options.lineage || null;
  const speciesName = lineage
    ? `${speciesItem.name?.es || speciesItem.name} (${lineage.name?.es || lineage.name})`
    : (speciesItem.name?.es || speciesItem.name);

  let updatedPlayer = { ...player };
  const sId = (speciesItem.id || '').toLowerCase();
  const lId = lineage ? (lineage.id || '').toLowerCase() : '';
  const charLevel = parseInt(updatedPlayer.nivel) || 1;

  // 1. Raza y Velocidad
  updatedPlayer.raza = speciesName;
  const speed = lineage?.speed_ft || speciesItem.speed_ft || 30;
  updatedPlayer.velocidad_base = speed;
  updatedPlayer.velocidad = speed + getClassSpeedBonus(player.clase, parseInt(player.nivel) || 1);

  // 2. Visión y Sentidos
  const darkvision = lineage?.darkvision_override_ft || speciesItem.darkvision_ft || 0;

  // 3. Modificaciones Mecánicas de Clase de Armadura (CA) (idempotente)
  const prevRasgosLow = String(updatedPlayer.rasgos || '').toLowerCase();
  let currentCA = parseInt(updatedPlayer.ca) || 10;
  const dexScore = parseInt(updatedPlayer.atributos?.destreza?.score || 10);
  const dexMod = Math.floor((dexScore - 10) / 2);
  if (sId === 'warforged') {
    const alreadyWarforged = /forjado|warforged/i.test(String(player.raza || '')) || prevRasgosLow.includes('protección integrada');
    if (!alreadyWarforged) {
      currentCA = currentCA + 1; // +1 CA permanente
    }
  } else if (sId === 'tortle') {
    if (currentCA < 17) currentCA = 17; // Caparazón natural base 17
  } else if (sId === 'glitchling') {
    if (14 + dexMod > currentCA) currentCA = 14 + dexMod;
  } else if (['autognome', 'lizardfolk', 'thri_kreen'].includes(sId)) {
    const naturalBase = 13 + dexMod;
    if (naturalBase > currentCA) currentCA = naturalBase;
  } else if (sId === 'locathah') {
    if (12 + dexMod > currentCA) currentCA = 12 + dexMod;
  }
  updatedPlayer.ca = currentCA;

  // 4. Modificaciones Mecánicas de Puntos de Golpe (HP Máximos) (idempotente y no revive 0 PG)
  const parsedHpMax = parseInt(updatedPlayer.hp_max, 10);
  let currentHpMax = Number.isFinite(parsedHpMax) ? parsedHpMax : 10;
  const parsedHpCur = parseInt(updatedPlayer.hp_current, 10);
  let currentHpCurrent = Number.isFinite(parsedHpCur) ? parsedHpCur : currentHpMax;
  if (sId === 'dwarf' || sId === 'hill_dwarf' || lId === 'hill_dwarf') {
    const isNonToughDwarf = /montaña|mountain|duergar/i.test(`${sId} ${lId} ${speciesName}`);
    const alreadyHasDwarfHp = /enano|dwarf/i.test(String(player.raza || '')) || prevRasgosLow.includes('dureza enana');
    if (!isNonToughDwarf && !alreadyHasDwarfHp) {
      // Dureza Enana: +1 PG por nivel
      currentHpMax += charLevel;
      if (currentHpCurrent > 0) currentHpCurrent += charLevel;
    }
  }
  updatedPlayer.hp_max = currentHpMax;
  updatedPlayer.hp_current = currentHpCurrent;

  // 5. Competencias en Habilidades Mecánicas
  const habilidades = { ...(updatedPlayer.habilidades || {}) };
  if (['elf', 'drow', 'high_elf', 'wood_elf', 'pallid_elf', 'sea_elf', 'shadar_kai', 'astral_elf', 'eladrin'].includes(sId)) {
    habilidades.percepcion = { ...(habilidades.percepcion || {}), prof: true };
  } else if (sId === 'orc') {
    habilidades.intimidacion = { ...(habilidades.intimidacion || {}), prof: true };
  } else if (sId === 'tabaxi') {
    habilidades.percepcion = { ...(habilidades.percepcion || {}), prof: true };
    habilidades.sigilo = { ...(habilidades.sigilo || {}), prof: true };
  } else if (sId === 'leonin') {
    habilidades.atletismo = { ...(habilidades.atletismo || {}), prof: true };
  } else if (sId === 'locathah') {
    habilidades.atletismo = { ...(habilidades.atletismo || {}), prof: true };
    habilidades.percepcion = { ...(habilidades.percepcion || {}), prof: true };
  } else if (sId === 'kor') {
    habilidades.atletismo = { ...(habilidades.atletismo || {}), prof: true };
    habilidades.acrobacias = { ...(habilidades.acrobacias || {}), prof: true };
  } else if (sId === 'aetherborn') {
    habilidades.intimidacion = { ...(habilidades.intimidacion || {}), prof: true };
  } else if (sId === 'gnoll') {
    habilidades.percepcion = { ...(habilidades.percepcion || {}), prof: true };
  }
  updatedPlayer.habilidades = habilidades;

  // 6. Armas Naturales (incluyendo modificador de FUE o CON para Dhampir)
  const naturalAtk = NATURAL_WEAPONS_BY_SPECIES[sId];
  if (naturalAtk) {
    const existingAtks = Array.isArray(updatedPlayer.ataques) ? [...updatedPlayer.ataques] : [];
    const alreadyHas = existingAtks.some(a => (a.nombre || a.name || '').toLowerCase() === naturalAtk.nombre.toLowerCase());
    if (!alreadyHas) {
      const profNum = parseInt(String(updatedPlayer.prof_bonus || '+2').replace(/[^0-9-]/g, ''), 10) || 2;
      const abKey = sId === 'dhampir' ? 'constitucion' : 'fuerza';
      const abScore = parseInt(updatedPlayer.atributos?.[abKey]?.score ?? 10, 10);
      const abMod = Math.floor(((Number.isFinite(abScore) ? abScore : 10) - 10) / 2);
      const totalAtk = profNum + abMod;
      const atkStr = totalAtk >= 0 ? `+${totalAtk}` : String(totalAtk);
      existingAtks.push({
        nombre: naturalAtk.nombre,
        name: naturalAtk.name,
        bono: atkStr,
        bonus: atkStr,
        dano: naturalAtk.dano,
        damage: naturalAtk.damage,
        type: naturalAtk.type
      });
      updatedPlayer.ataques = existingAtks;
    }
  }

  // 7. Conjuros Innatos / De Linaje
  const eligibleSpells = getEligibleInnateSpells(sId, lId, charLevel);
  if (eligibleSpells.length > 0) {
    updatedPlayer.magic = injectInnateSpells(updatedPlayer.magic, eligibleSpells);
  }

  // 8. Rasgos y Pasivas en Texto no invasivo
  let currentRasgos = updatedPlayer.rasgos || '';
  const additions = [];

  if (darkvision > 0) {
    additions.push(`• Visión en la Oscuridad: ${darkvision} pies.`);
  }

  if (Array.isArray(speciesItem.passive_traits)) {
    for (const t of speciesItem.passive_traits) {
      const tName = t.name?.es || t.name || '';
      const tDesc = t.desc?.es || t.desc || '';
      if (tName && !currentRasgos.includes(tName)) {
        additions.push(`• ${tName}: ${tDesc}`);
      }
    }
  }

  if (lineage) {
    const lDesc = typeof lineage.desc === 'string' ? lineage.desc : lineage.desc?.es;
    if (lDesc) {
      additions.push(`• Linaje ${lineage.name?.es || lineage.name}: ${lDesc}`);
    }
    if (Array.isArray(lineage.passive_traits)) {
      for (const t of lineage.passive_traits) {
        const tName = t.name?.es || t.name || '';
        const tDesc = t.desc?.es || t.desc || '';
        if (tName && !currentRasgos.includes(tName)) {
          additions.push(`• ${tName}: ${tDesc}`);
        }
      }
    }
  }

  if (additions.length > 0) {
    const block = `\n\n[Rasgos de ${speciesName}]:\n` + additions.join('\n');
    updatedPlayer.rasgos = (currentRasgos + block).trim();
  }

  return updatedPlayer;
}

/**
 * Applies passive mechanics when a background is chosen
 */
export function applyBackgroundPassives(player, backgroundItem) {
  if (!backgroundItem) return player;

  const bgName = backgroundItem.name?.es || backgroundItem.name || '';
  let updatedPlayer = { ...player, origen: bgName };

  // 1. Competencias en Habilidades del Trasfondo
  const habilidades = { ...(updatedPlayer.habilidades || {}) };
  if (Array.isArray(backgroundItem.skill_proficiencies)) {
    for (const skillId of backgroundItem.skill_proficiencies) {
      const mappedId = SKILL_KEY_MAP[skillId.toLowerCase()] || skillId.toLowerCase();
      habilidades[mappedId] = { ...(habilidades[mappedId] || {}), prof: true };
    }
  }
  updatedPlayer.habilidades = habilidades;

  // 2. Rasgos en texto (100% en español)
  const ABILITY_ES_NAMES = {
    STR: 'Fuerza', DEX: 'Destreza', CON: 'Constitución',
    INT: 'Inteligencia', WIS: 'Sabiduría', CHA: 'Carisma'
  };
  const FEAT_ES_NAMES = {
    magic_initiate_cleric: 'Iniciado en la Magia (Clérigo)',
    magic_initiate_druid: 'Iniciado en la Magia (Druida)',
    magic_initiate_wizard: 'Iniciado en la Magia (Mago)',
    tough: 'Duro', alert: 'Alerta', lucky: 'Afortunado', skilled: 'Habilidoso',
    savage_attacker: 'Atacante Salvaje', tavern_brawler: 'Peleador de Taberna',
    healer: 'Sanador', musician: 'Músico', crafter: 'Artesano'
  };
  const TOOL_ES_NAMES = {
    calligraphers_supplies: 'Suministros de calígrafo',
    thieves_tools: 'Herramientas de ladrón',
    artisans_tools: 'Herramientas de artesano',
    gaming_set: 'Juego de azar',
    musical_instrument: 'Instrumento musical',
    herbalism_kit: 'Kit de herboristería',
    navigators_tools: 'Herramientas de navegante',
    carpenters_tools: 'Herramientas de carpintero',
    disguise_kit: 'Kit de disfraz',
    forgery_kit: 'Kit de falsificación',
    poisoners_kit: 'Kit de envenenador',
    smiths_tools: 'Herramientas de herrero',
    tinkers_tools: 'Herramientas de chapucero',
    alchemists_supplies: 'Suministros de alquimista',
    vehicles_land: 'Vehículos terrestres',
    vehicles_water: 'Vehículos acuáticos'
  };

  let currentRasgos = updatedPlayer.rasgos || '';
  const additions = [];

  if (backgroundItem.allowed_ability_increases) {
    const abEs = backgroundItem.allowed_ability_increases.map(a => ABILITY_ES_NAMES[a] || a);
    additions.push(`• Aumentos de Característica sugeridos: ${abEs.join(', ')}`);
  }
  if (backgroundItem.granted_origin_feat_id) {
    const featEs = FEAT_ES_NAMES[backgroundItem.granted_origin_feat_id] || backgroundItem.granted_origin_feat_id.replace(/_/g, ' ');
    additions.push(`• Dote de Origen: ${featEs}`);
  }
  if (backgroundItem.skill_proficiencies) {
    const skillsSpanish = backgroundItem.skill_proficiencies.map(s => {
      const mapped = SKILL_KEY_MAP[s.toLowerCase()];
      return mapped ? mapped.charAt(0).toUpperCase() + mapped.slice(1).replace(/_/g, ' ') : s;
    });
    additions.push(`• Competencias ganadas: ${skillsSpanish.join(', ')}`);
  }
  if (backgroundItem.tool_proficiencies && backgroundItem.tool_proficiencies.length > 0) {
    const toolsEs = backgroundItem.tool_proficiencies.map(t => TOOL_ES_NAMES[t] || t.replace(/_/g, ' '));
    additions.push(`• Herramientas: ${toolsEs.join(', ')}`);
  }

  if (additions.length > 0) {
    const block = `\n\n[Trasfondo: ${bgName}]:\n` + additions.join('\n');
    updatedPlayer.rasgos = (currentRasgos + block).trim();
  }

  return updatedPlayer;
}

/**
 * Applies passive mechanics when a class is chosen
 */
export function applyClassPassives(player, classItem) {
  if (!classItem) return player;

  const className = classItem.name?.es || classItem.name || '';
  const charLevel = parseInt(player.nivel) || 1;
  const oldClassBonus = getClassSpeedBonus(player.clase, charLevel);
  const newClassBonus = getClassSpeedBonus(className, charLevel);
  const baseOrCurrSpeed = Number.isFinite(parseInt(player.velocidad))
    ? parseInt(player.velocidad)
    : (parseInt(player.velocidad_base) || 30);
  let updatedPlayer = {
    ...player,
    clase: className,
    hit_die: classItem.hit_die || player.hit_die || '1d8',
    velocidad: Math.max(0, baseOrCurrSpeed - oldClassBonus + newClassBonus)
  };

  // 1. Tiradas de Salvación de Clase
  const salvaciones = { ...(updatedPlayer.salvaciones || {}) };
  if (Array.isArray(classItem.saving_throws)) {
    for (const saveAbbr of classItem.saving_throws) {
      const attrKey = ABILITY_KEY_MAP[saveAbbr.toUpperCase()];
      if (attrKey) {
        salvaciones[attrKey] = { ...(salvaciones[attrKey] || {}), prof: true };
      }
    }
  }
  updatedPlayer.salvaciones = salvaciones;

  // 2. Si es lanzador de conjuros o brujo, aplicar espacios/pacto de niveles 1..charLevel
  if (classItem.progression_table) {
    const rowsUpToLevel = classItem.progression_table.filter(r => r.level >= 1 && r.level <= charLevel);
    const hasSlots = rowsUpToLevel.some(r => r.spell_slots || r.resources?.pact_slots_max);
    if (hasSlots) {
      const magic = ensureMagicStructure(updatedPlayer.magic);
      for (const row of rowsUpToLevel) {
        if (row.spell_slots) {
          for (const [slotLvl, maxSlots] of Object.entries(row.spell_slots)) {
            const sNum = parseInt(slotLvl);
            if (sNum >= 1 && sNum <= 9) {
              magic.spells[sNum].slots_max = Math.max(magic.spells[sNum].slots_max || 0, maxSlots);
            }
          }
        }
        if (row.resources?.pact_slots_max !== undefined) {
          magic.pact_slots_max = Math.max(magic.pact_slots_max || 0, Number(row.resources.pact_slots_max) || 0);
        }
        if (row.resources?.pact_slot_level !== undefined) {
          const pLvl = parseInt(row.resources.pact_slot_level, 10);
          if (Number.isFinite(pLvl) && pLvl >= 1 && pLvl <= 5) {
            magic.pact_slot_level = `${pLvl}º Nivel`;
          } else if (typeof row.resources.pact_slot_level === 'string' && row.resources.pact_slot_level) {
            magic.pact_slot_level = row.resources.pact_slot_level;
          }
        }
      }
      magic.spell_class = className;
      updatedPlayer.magic = magic;
    }
  }

  // 3. Rasgos de niveles 1..charLevel
  let currentRasgos = updatedPlayer.rasgos || '';
  const additions = [];
  if (classItem.progression_table) {
    const rowsUpToLevel = classItem.progression_table
      .filter(r => r.level >= 1 && r.level <= charLevel)
      .sort((a, b) => a.level - b.level);
    for (const row of rowsUpToLevel) {
      if (Array.isArray(row.features)) {
        for (const f of row.features) {
          const featName = typeof f === 'string' ? f : (f.es || f.name?.es || f.name || '');
          if (featName && !currentRasgos.toLowerCase().includes(featName.toLowerCase())) {
            additions.push(`• Nivel ${row.level}: ${featName}`);
          }
        }
      }
    }
  }

  if (additions.length > 0) {
    const block = `\n\n[Clase: ${className}]:\n` + additions.join('\n');
    updatedPlayer.rasgos = (currentRasgos + block).trim();
  }

  return updatedPlayer;
}

/**
 * Applies passive mechanics when a feat is chosen
 */
export function applyFeatPassives(player, featItem) {
  if (!featItem) return player;

  const featName = featItem.name?.es || featItem.name || '';
  const featId = (featItem.id || '').toLowerCase();
  const charLevel = parseInt(player.nivel) || 1;

  let updatedPlayer = { ...player };
  const prevRasgosLow = String(player.rasgos || '').toLowerCase();
  const alreadyHasFeat = featName && prevRasgosLow.includes(`[dote: ${featName.toLowerCase()}`);

  // Dote Resistente / Duro (Tough): +2 HP por nivel (idempotente y no revive 0 PG)
  if (featId === 'tough' || featName.toLowerCase().includes('duro') || featName.toLowerCase().includes('tough')) {
    if (!alreadyHasFeat) {
      const hpInc = 2 * charLevel;
      const parsedMax = parseInt(updatedPlayer.hp_max, 10);
      const parsedCur = parseInt(updatedPlayer.hp_current, 10);
      const baseMax = Number.isFinite(parsedMax) ? parsedMax : 10;
      const baseCur = Number.isFinite(parsedCur) ? parsedCur : baseMax;
      updatedPlayer.hp_max = baseMax + hpInc;
      updatedPlayer.hp_current = baseCur > 0 ? baseCur + hpInc : 0;
    }
  }

  // Dote Veloz / Móvil (Speedy / Mobile): +10 pies a la velocidad (idempotente)
  if (
    featId === 'speedy' ||
    featId === 'mobile' ||
    featName.toLowerCase().includes('veloz') ||
    featName.toLowerCase().includes('móvil') ||
    featName.toLowerCase().includes('movil')
  ) {
    if (!alreadyHasFeat) {
      const curSpd = Number.isFinite(parseInt(updatedPlayer.velocidad, 10)) ? parseInt(updatedPlayer.velocidad, 10) : 30;
      updatedPlayer.velocidad = curSpd + 10;
      if (updatedPlayer.velocidad_base !== undefined) {
        const baseSpd = Number.isFinite(parseInt(updatedPlayer.velocidad_base, 10)) ? parseInt(updatedPlayer.velocidad_base, 10) : 30;
        updatedPlayer.velocidad_base = baseSpd + 10;
      }
    }
  }

  // Rasgos en texto
  if (!alreadyHasFeat) {
    const featDesc = featItem.description?.es || featItem.description || '';
    const block = `\n\n[Dote: ${featName} (${featItem.category || 'General'})]:\n${featDesc}`;
    updatedPlayer.rasgos = (player.rasgos ? `${player.rasgos}${block}` : block).trim();
  }

  return updatedPlayer;
}

/**
 * Applies passive mechanics when a subclass is chosen
 */
export function applySubclassPassives(player, subclassItem, currentLevel = null) {
  if (!subclassItem) return player;

  const scName = subclassItem.name?.es || subclassItem.name || '';
  const level = currentLevel !== null ? currentLevel : (parseInt(player.nivel) || 1);

  let updatedPlayer = { ...player };

  // 1. Integrar nombre de la subclase en Clase reemplazando subclase previa entre paréntesis
  const currentClass = String(updatedPlayer.clase || '').trim();
  const baseClass = updatedPlayer.subclase
    ? currentClass.replace(new RegExp(`\\s*\\(${updatedPlayer.subclase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\)`, 'i'), '').trim()
    : currentClass;
  if (!baseClass.toLowerCase().includes(scName.toLowerCase())) {
    updatedPlayer.clase = baseClass ? `${baseClass} (${scName})` : scName;
  }
  updatedPlayer.subclase = scName;

  // 2. Aplicar rasgos y pasivas de la subclase desbloqueados hasta el nivel actual
  let currentRasgos = updatedPlayer.rasgos || '';
  const additions = [];

  if (Array.isArray(subclassItem.features)) {
    for (const f of subclassItem.features) {
      if ((f.level || 3) <= level) {
        const featName = f.name?.es || f.name || '';
        const featDesc = f.description?.es || f.description || '';
        if (featName && !currentRasgos.toLowerCase().includes(featName.toLowerCase())) {
          additions.push(`• Nivel ${f.level || 3} - ${featName}: ${featDesc}`);
        }
      }
    }
  }

  // 3. Conjuros de dominio o juramento específicos
  const SUBCLASS_SPELLS = {
    cleric_life: [
      { level: 1, name: 'Bendecir', minCharLevel: 1 },
      { level: 1, name: 'Curar heridas', minCharLevel: 1 },
      { level: 2, name: 'Restauración menor', minCharLevel: 3 },
      { level: 2, name: 'Arma espiritual', minCharLevel: 3 },
      { level: 3, name: 'Faro de esperanza', minCharLevel: 5 },
      { level: 3, name: 'Revivir', minCharLevel: 5 }
    ],
    cleric_light: [
      { level: 1, name: 'Manos ardientes', minCharLevel: 1 },
      { level: 1, name: 'Fuego feérico', minCharLevel: 1 },
      { level: 2, name: 'Esfera flamígera', minCharLevel: 3 },
      { level: 2, name: 'Rayo abrasador', minCharLevel: 3 },
      { level: 3, name: 'Luz del día', minCharLevel: 5 },
      { level: 3, name: 'Bola de fuego', minCharLevel: 5 }
    ],
    paladin_devotion: [
      { level: 1, name: 'Protección contra el mal y el bien', minCharLevel: 3 },
      { level: 1, name: 'Santuario', minCharLevel: 3 },
      { level: 2, name: 'Restauración menor', minCharLevel: 5 },
      { level: 2, name: 'Zona de la verdad', minCharLevel: 5 }
    ],
    paladin_vengeance: [
      { level: 1, name: 'Perdición', minCharLevel: 3 },
      { level: 1, name: 'Marca del cazador', minCharLevel: 3 },
      { level: 2, name: 'Inmovilizar persona', minCharLevel: 5 },
      { level: 2, name: 'Paso brumoso', minCharLevel: 5 }
    ]
  };

  const scId = (subclassItem.id || '').toLowerCase();
  for (const [key, spellList] of Object.entries(SUBCLASS_SPELLS)) {
    if (scId === key || scId.startsWith(`${key}_`)) {
      const eligible = spellList.filter(s => s.minCharLevel <= level);
      if (eligible.length > 0) {
        // Domain / Oath spells are always prepared but still consume spell slots
        updatedPlayer.magic = injectInnateSpells(updatedPlayer.magic, eligible, { isInnate: false });
      }
    }
  }

  // 4. Competencias con Armadura Pesada (solo dominios de clérigo específicos, evitando falsos positivos como warlock_*)
  const HEAVY_ARMOR_SUBCLASS_IDS = new Set([
    'cleric_life', 'cleric_war', 'cleric_tempest', 'cleric_nature',
    'cleric_forge', 'cleric_order', 'cleric_twilight'
  ]);
  const scNameLow = scName.toLowerCase();
  const grantsHeavyArmor =
    HEAVY_ARMOR_SUBCLASS_IDS.has(scId) ||
    /dominio de la (vida|guerra|tempestad|naturaleza|forja|orden|crepúsculo)/i.test(scNameLow);
  if (grantsHeavyArmor) {
    let comps = updatedPlayer.competencias_idiomas || '';
    if (!comps.toLowerCase().includes('armadura pesada')) {
      updatedPlayer.competencias_idiomas = (comps ? `${comps}\n` : '') + '• Competencia con Armadura Pesada (Subclase)';
    }
  }

  if (additions.length > 0) {
    const block = `\n\n[Subclase: ${scName}]:\n` + additions.join('\n');
    updatedPlayer.rasgos = (currentRasgos + block).trim();
  }

  return updatedPlayer;
}

export default {
  SKILL_KEY_MAP,
  ABILITY_KEY_MAP,
  INNATE_SPELLS_CATALOG,
  NATURAL_WEAPONS_BY_SPECIES,
  ensureMagicStructure,
  injectInnateSpells,
  getEligibleInnateSpells,
  applySpeciesPassives,
  applyBackgroundPassives,
  applyClassPassives,
  applySubclassPassives,
  getClassSpeedBonus,
  applyFeatPassives
};

