// sheetTemplatePresets.js
// Catálogo de widgets modulares y plantillas calibradas para las hojas ilustradas de "Fondos fichas".

export const WIDGET_CATALOG = [
  // Identidad
  { id: 'name', label: 'Nombre del Personaje', shortLabel: 'Nombre', category: 'Identidad', minW: 10, minH: 2.5 },
  { id: 'clase', label: 'Clase / Subclase', shortLabel: 'Clase', category: 'Identidad', minW: 8, minH: 2.4 },
  { id: 'nivel', label: 'Nivel', shortLabel: 'Nivel', category: 'Identidad', minW: 4.5, minH: 2.2 },
  { id: 'raza', label: 'Raza / Especie', shortLabel: 'Raza', category: 'Identidad', minW: 8, minH: 2.4 },
  { id: 'origen', label: 'Origen / Trasfondo', shortLabel: 'Origen', category: 'Identidad', minW: 8, minH: 2.4 },
  { id: 'xp', label: 'Experiencia (XP)', shortLabel: 'XP', category: 'Identidad', minW: 6, minH: 2.2 },
  { id: 'alineamiento', label: 'Alineamiento', shortLabel: 'Alineamiento', category: 'Identidad', minW: 8, minH: 2.2 },
  { id: 'jugador', label: 'Jugador / Dueño', shortLabel: 'Jugador', category: 'Identidad', minW: 8, minH: 2.2 },

  // Atributos individuales
  { id: 'attr_fuerza', label: 'Fuerza (FUE)', shortLabel: 'FUE', category: 'Atributos', minW: 6, minH: 5 },
  { id: 'attr_destreza', label: 'Destreza (DES)', shortLabel: 'DES', category: 'Atributos', minW: 6, minH: 5 },
  { id: 'attr_constitucion', label: 'Constitución (CON)', shortLabel: 'CON', category: 'Atributos', minW: 6, minH: 5 },
  { id: 'attr_inteligencia', label: 'Inteligencia (INT)', shortLabel: 'INT', category: 'Atributos', minW: 6, minH: 5 },
  { id: 'attr_sabiduria', label: 'Sabiduría (SAB)', shortLabel: 'SAB', category: 'Atributos', minW: 6, minH: 5 },
  { id: 'attr_carisma', label: 'Carisma (CAR)', shortLabel: 'CAR', category: 'Atributos', minW: 6, minH: 5 },
  { id: 'attr_belleza', label: 'Belleza (BEL - Propio)', shortLabel: 'Belleza', category: 'Campos Propios', minW: 6, minH: 5 },

  // Bonos y pasivas
  { id: 'prof_bonus', label: 'Bonif. Competencia', shortLabel: 'Compet.', category: 'Bonos', minW: 4.5, minH: 2.4 },
  { id: 'inspiracion', label: 'Inspiración', shortLabel: 'Inspir.', category: 'Bonos', minW: 4.5, minH: 2.4 },
  { id: 'percepcion_pasiva', label: 'Percepción Pasiva', shortLabel: 'Perc. Pasiva', category: 'Bonos', minW: 5, minH: 2.4 },
  { id: 'reputacion', label: 'Reputación (Propio)', shortLabel: 'Reputación', category: 'Campos Propios', minW: 6, minH: 3.5 },

  // Listas de tiradas
  { id: 'salvaciones', label: 'Tiradas de Salvación', shortLabel: 'Salvaciones', category: 'Tiradas', minW: 12, minH: 8 },
  { id: 'habilidades', label: 'Habilidades (18)', shortLabel: 'Habilidades', category: 'Tiradas', minW: 13, minH: 16 },

  // Combate y Salud
  { id: 'ca', label: 'Clase de Armadura (CA)', shortLabel: 'CA', category: 'Combate', minW: 5.5, minH: 4 },
  { id: 'iniciativa', label: 'Iniciativa', shortLabel: 'Iniciativa', category: 'Combate', minW: 5.5, minH: 3 },
  { id: 'velocidad', label: 'Velocidad', shortLabel: 'Velocidad', category: 'Combate', minW: 5.5, minH: 3 },
  { id: 'hp_main', label: 'Puntos de Golpe', shortLabel: 'Vida', category: 'Combate', minW: 10, minH: 4.2 },
  { id: 'hp_temp', label: 'Vida Temporal', shortLabel: 'Vida Temp', category: 'Combate', minW: 8, minH: 3.5 },
  { id: 'hit_dice', label: 'Dados de Golpe', shortLabel: 'Dados Golpe', category: 'Combate', minW: 8, minH: 3.5 },
  { id: 'death_saves', label: 'Salvaciones de Muerte', shortLabel: 'Muerte', category: 'Combate', minW: 10, minH: 4 },
  { id: 'condiciones', label: 'Condiciones / Estados', shortLabel: 'Condiciones', category: 'Combate', minW: 11, minH: 4.5 },

  // Acción, Equipo y Rasgos
  { id: 'ataques', label: 'Ataques y Armas', shortLabel: 'Ataques', category: 'Acción y Equipo', minW: 15, minH: 10 },
  { id: 'spell_stats', label: 'Conjuros y Espacios', shortLabel: 'Conjuros', category: 'Acción y Equipo', minW: 14, minH: 5 },
  { id: 'monedas', label: 'Monedas (PPT..PC)', shortLabel: 'Monedas', category: 'Acción y Equipo', minW: 5.5, minH: 4 },
  { id: 'inventario', label: 'Mochila / Inventario', shortLabel: 'Inventario', category: 'Acción y Equipo', minW: 13, minH: 10 },
  { id: 'rasgos', label: 'Rasgos y Atributos', shortLabel: 'Rasgos', category: 'Rasgos y Notas', minW: 14, minH: 10 },
  { id: 'competencias_idiomas', label: 'Competencias e Idiomas', shortLabel: 'Competencias', category: 'Rasgos y Notas', minW: 12, minH: 5 },
  { id: 'idiomas', label: 'Idiomas', shortLabel: 'Idiomas', category: 'Rasgos y Notas', minW: 10, minH: 4.5 },
  { id: 'relaciones', label: 'Relaciones y Contactos', shortLabel: 'Relaciones', category: 'Campos Propios', minW: 12, minH: 6 }
];

export const WIDGET_MAP = Object.fromEntries(WIDGET_CATALOG.map(w => [w.id, w]));

const baseWidgetDefaults = {
  bgMode: 'transparent',
  hidden: false,
  fontScale: 1
};

function w(x, y, width, height, extra = {}) {
  return {
    ...baseWidgetDefaults,
    x,
    y,
    w: width,
    h: height,
    ...extra
  };
}

function hiddenWidget(x = 4, y = 4, width = 14, height = 6, extra = {}) {
  return w(x, y, width, height, { hidden: true, bgMode: 'paper', ...extra });
}

export const DEFAULT_GENERIC_PRESET = {
  title: 'Hoja Ilustrada (Personalizable)',
  ratio: 0.72,
  suggestedTheme: 'light',
  inkColor: '#291e16',
  accentColor: '#9a5828',
  paperColor: '#f7f0e2',
  paperOpacity: 0.88,
  widgets: {
    name: w(30, 5, 40, 5, { bgMode: 'paper' }),
    clase: w(10, 12, 18, 4, { bgMode: 'paper' }),
    nivel: w(30, 12, 8, 4, { bgMode: 'paper' }),
    raza: w(40, 12, 18, 4, { bgMode: 'paper' }),
    origen: w(60, 12, 18, 4, { bgMode: 'paper' }),
    xp: w(80, 12, 12, 4, { bgMode: 'paper' }),
    alineamiento: w(10, 17, 18, 3.2, { bgMode: 'paper' }),
    jugador: w(72, 17, 18, 3.2, { bgMode: 'paper' }),

    attr_fuerza: w(5, 23, 9, 7, { bgMode: 'paper' }),
    attr_destreza: w(5, 31, 9, 7, { bgMode: 'paper' }),
    attr_constitucion: w(5, 39, 9, 7, { bgMode: 'paper' }),
    attr_inteligencia: w(5, 47, 9, 7, { bgMode: 'paper' }),
    attr_sabiduria: w(5, 55, 9, 7, { bgMode: 'paper' }),
    attr_carisma: w(5, 63, 9, 7, { bgMode: 'paper' }),
    attr_belleza: w(5, 71, 9, 7, { bgMode: 'paper' }),

    prof_bonus: w(16, 23, 8, 4.5, { bgMode: 'paper' }),
    inspiracion: w(25, 23, 8, 4.5, { bgMode: 'paper' }),
    percepcion_pasiva: w(16, 28.5, 8, 4, { bgMode: 'paper' }),
    reputacion: w(25, 28.5, 8, 4, { bgMode: 'paper' }),

    salvaciones: w(16, 34, 17, 15, { bgMode: 'paper' }),
    habilidades: w(16, 50, 17, 30, { bgMode: 'paper' }),

    ca: w(36, 23, 8.5, 6.5, { bgMode: 'paper' }),
    iniciativa: w(46, 23, 8.5, 6.5, { bgMode: 'paper' }),
    velocidad: w(56, 23, 8.5, 6.5, { bgMode: 'paper' }),

    hp_main: w(36, 31, 18, 7, { bgMode: 'paper' }),
    hp_temp: w(55, 31, 10, 7, { bgMode: 'paper' }),
    hit_dice: w(36, 39, 13, 5.5, { bgMode: 'paper' }),
    death_saves: w(50, 39, 15, 5.5, { bgMode: 'paper' }),
    condiciones: w(36, 45.5, 29, 5.5, { bgMode: 'paper' }),

    ataques: w(36, 52, 29, 20, { bgMode: 'paper' }),
    spell_stats: w(36, 73, 29, 8, { bgMode: 'paper' }),

    rasgos: w(67, 23, 28, 28, { bgMode: 'paper' }),
    monedas: w(67, 52, 28, 6.5, { bgMode: 'paper' }),
    inventario: w(67, 60, 28, 21, { bgMode: 'paper' }),

    competencias_idiomas: w(5, 82, 28, 13, { bgMode: 'paper' }),
    idiomas: hiddenWidget(35, 82, 16, 13),
    relaciones: w(67, 82, 28, 13, { bgMode: 'paper' })
  }
};

export const BUILTIN_SHEET_PRESETS = {
  'Character sheet mushrooms.jpe': {
    title: 'Bosque de Setas',
    ratio: 0.707,
    suggestedTheme: 'druid',
    inkColor: '#1d2d22',
    accentColor: '#2f6b47',
    paperColor: '#e2ebda',
    paperOpacity: 0.9,
    widgets: {
      name: w(38.5, 2.2, 23, 4.6),
      nivel: w(31.5, 11.6, 10.5, 3.8),
      xp: w(56.5, 10.6, 10.5, 3.8),
      origen: w(75, 14.3, 15, 2.8),
      alineamiento: w(75, 17.3, 15, 2.8),
      raza: w(6, 24.4, 27, 3.2),
      jugador: w(36, 23.8, 28, 3.2),
      clase: w(66, 24.4, 28, 3.2),

      death_saves: w(3.5, 31, 26, 6.4, { bgMode: 'paper' }),
      competencias_idiomas: w(3.2, 41.4, 28.8, 7.2),
      idiomas: w(3.5, 51.8, 33, 7.2),
      rasgos: w(3.8, 63.2, 32, 33.4),

      hp_main: w(37.6, 31.8, 12, 8.2),
      hp_temp: w(50.2, 31.8, 10.8, 4.0),
      hit_dice: w(50.2, 36.0, 10.8, 4.0),
      condiciones: w(41.2, 44.8, 20.2, 6.0),
      ca: w(43.2, 55.2, 8.6, 5.5),
      iniciativa: w(52.8, 56.2, 8.4, 3.1),
      velocidad: w(52.8, 59.5, 8.4, 3.1),
      ataques: w(41.6, 67.5, 20.4, 14.2),
      spell_stats: w(41.6, 83.6, 20.4, 13.2),

      attr_carisma: w(64.5, 32.0, 7.2, 5.6),
      attr_sabiduria: w(64.5, 38.6, 7.2, 5.6),
      attr_inteligencia: w(64.5, 45.2, 7.2, 5.6),
      attr_destreza: w(64.5, 52.0, 7.2, 5.6),
      attr_constitucion: w(64.5, 58.6, 7.2, 5.6),
      attr_fuerza: w(64.5, 65.2, 7.2, 5.6),

      prof_bonus: w(89.5, 31.2, 6.2, 2.7, { bgMode: 'paper' }),
      salvaciones: w(74.4, 34.0, 21.4, 13.0, { bgMode: 'paper' }),
      inspiracion: w(89.5, 47.5, 6.2, 2.7, { bgMode: 'paper' }),
      habilidades: w(74.4, 50.4, 21.4, 20.4, { bgMode: 'paper' }),
      percepcion_pasiva: w(64, 71.6, 8, 2.5),
      monedas: w(63.2, 75.6, 12.6, 16.4),
      inventario: w(77, 75.6, 19, 21),

      attr_belleza: w(15.5, 12.5, 8.8, 6.5, { bgMode: 'paper' }),
      reputacion: w(5.5, 13.8, 8.8, 4.6, { bgMode: 'paper' }),
      relaciones: hiddenWidget(63, 92, 13, 6)
    }
  },

  'DnD Character Sheets, Bia Morassutti.jpe': {
    title: 'Cerezo y Katanas',
    ratio: 0.7273,
    suggestedTheme: 'fey',
    inkColor: '#2d2424',
    accentColor: '#b83b4a',
    paperColor: '#f3ece2',
    paperOpacity: 0.9,
    widgets: {
      origen: w(15, 8.2, 20, 2.8),
      alineamiento: w(64, 8.2, 20, 2.8),
      xp: w(67, 11.4, 17, 2.6),
      nivel: w(45, 12.0, 10, 2.4),
      clase: w(43, 14.4, 14, 2.6),
      raza: w(17, 16.2, 16, 3.2),
      name: w(35, 16.5, 29, 3.8),
      jugador: w(66, 16.2, 18, 3.2),

      attr_fuerza: w(10.5, 29.8, 7.8, 6.0),
      attr_destreza: w(10.5, 37.8, 7.8, 6.0),
      attr_constitucion: w(10.5, 45.8, 7.8, 6.0),
      attr_inteligencia: w(10.5, 53.8, 7.8, 6.0),
      attr_sabiduria: w(10.5, 61.8, 7.8, 6.0),
      attr_carisma: w(10.5, 69.8, 7.8, 6.0),

      inspiracion: w(29.8, 29.2, 6.6, 2.7),
      prof_bonus: w(29.8, 32.8, 6.6, 2.8),
      salvaciones: w(21, 36.8, 15, 10.2, { bgMode: 'paper' }),
      habilidades: w(20.5, 49.2, 15.8, 26.8, { bgMode: 'paper' }),
      percepcion_pasiva: w(29, 78.2, 7, 2.8),

      ca: w(39.2, 29.8, 7.2, 5.2),
      iniciativa: w(49.8, 29.8, 6.2, 4.5),
      velocidad: w(56.2, 30.8, 6.5, 4.2),
      hp_main: w(39.5, 36.2, 23, 6.0),
      hp_temp: w(39.5, 42.8, 23, 4.6),
      hit_dice: w(39.5, 48.8, 10.5, 4.6),
      death_saves: w(51, 48.8, 11.8, 4.6, { bgMode: 'paper' }),
      ataques: w(38.8, 58.8, 24.5, 17.2, { bgMode: 'paper' }),

      attr_belleza: w(41.2, 77, 7.5, 6.5),
      reputacion: w(53.2, 77, 7.5, 6.5),

      condiciones: w(67, 30.8, 22, 9.8),
      rasgos: w(67, 42.5, 22, 10.2),
      spell_stats: w(66.5, 55.5, 23.5, 5.2),
      monedas: w(64.8, 62.2, 6.5, 14.5),
      inventario: w(71.8, 61.8, 18.2, 16.5),

      competencias_idiomas: hiddenWidget(67, 80, 22, 8),
      idiomas: hiddenWidget(40, 86, 20, 8),
      relaciones: hiddenWidget(18, 82, 20, 10)
    }
  },

  'credit to @positivitypetal!!.jpe': {
    title: 'Corazones y Pociones',
    ratio: 0.7294,
    suggestedTheme: 'fey',
    inkColor: '#5e1738',
    accentColor: '#c23873',
    paperColor: '#fff7fa',
    paperOpacity: 0.9,
    widgets: {
      name: w(33, 2.4, 34, 4.5),
      clase: w(9.2, 4.2, 11.5, 3.2),
      nivel: w(11.5, 7.2, 7, 2.8),
      raza: w(16.5, 13.5, 11, 4.5),
      origen: w(35.5, 12.5, 11, 4.5),
      alineamiento: w(52.5, 12.5, 11, 4.5),
      jugador: w(71.5, 13.5, 11, 4.5),
      xp: w(79.5, 4.5, 11, 4.8),

      attr_fuerza: w(4.5, 16.8, 8, 7.2),
      attr_destreza: w(4.5, 28.8, 8, 7.2),
      attr_constitucion: w(4.5, 40.5, 8, 7.2),
      attr_inteligencia: w(4.5, 52.2, 8, 7.2),
      attr_sabiduria: w(4.5, 64.0, 8, 7.2),
      attr_carisma: w(4.5, 75.8, 8, 7.2),

      prof_bonus: w(27, 23, 7, 3.8),
      salvaciones: w(16.5, 30, 17, 12.8, { bgMode: 'paper' }),
      habilidades: w(16.5, 51.5, 17, 27.5, { bgMode: 'paper' }),
      inspiracion: w(24, 86, 9, 3.8),
      percepcion_pasiva: w(25, 93, 8, 3.8),

      ca: w(38.2, 22.5, 7.8, 5.5),
      iniciativa: w(47.5, 23.2, 7.5, 3.8),
      velocidad: w(55.8, 23.2, 7.5, 3.8),
      hp_main: w(39.5, 31.2, 21, 5.5),
      hp_temp: w(45.8, 36.8, 8.5, 4.5),
      hit_dice: w(38.5, 43.8, 7.5, 5.2, { bgMode: 'paper' }),
      death_saves: w(52.5, 42, 13.5, 7.8, { bgMode: 'paper' }),
      ataques: w(38.5, 52.5, 23, 14.5, { bgMode: 'paper' }),
      monedas: w(39.2, 71.2, 5.5, 13.5, { bgMode: 'paper' }),
      inventario: w(45, 71, 16.5, 14),
      competencias_idiomas: w(38, 88.5, 24, 8.2),

      condiciones: w(68.5, 21.5, 27.5, 6.8),
      spell_stats: w(68.5, 30.5, 27.5, 6.8),
      relaciones: w(68.5, 39.5, 27.5, 16),
      rasgos: w(71.5, 66.5, 21.5, 26),

      attr_belleza: w(25, 4, 7.5, 5.5, { bgMode: 'paper' }),
      reputacion: w(68, 4, 7.5, 5.5, { bgMode: 'paper' }),
      idiomas: hiddenWidget(16.5, 81, 17, 5)
    }
  },

  'descarga (12).jpe': {
    title: 'Tarot del Ojo Arcano',
    ratio: 0.7097,
    suggestedTheme: 'arcane',
    inkColor: '#1f1638',
    accentColor: '#5b3ea8',
    paperColor: '#f3eee3',
    paperOpacity: 0.9,
    widgets: {
      raza: w(8, 15.5, 12, 2.8),
      alineamiento: w(21, 15.8, 13, 2.8),
      xp: w(8, 18.8, 12, 2.6),
      origen: w(22, 18.8, 13, 2.6),
      name: w(34, 14.5, 33, 5.2),
      clase: w(69, 16.2, 15, 3.5),
      nivel: w(84.5, 15.8, 7.5, 3.5),

      prof_bonus: w(6.8, 23.6, 5.2, 3.2),
      inspiracion: w(7, 27.2, 4.8, 2.8),
      percepcion_pasiva: w(29.5, 23.6, 4.5, 3.0),
      reputacion: w(29.2, 27.0, 4.8, 3.0),

      attr_fuerza: w(7.2, 32.2, 8.8, 6.5),
      attr_destreza: w(7.2, 39.6, 8.8, 6.5),
      attr_constitucion: w(7.2, 47.0, 8.8, 6.5),
      attr_inteligencia: w(7.2, 54.5, 8.8, 6.5),
      attr_sabiduria: w(7.2, 62.0, 8.8, 6.5),
      attr_carisma: w(7.2, 69.5, 8.8, 6.5),

      salvaciones: w(16.8, 31.8, 15.8, 13.5, { bgMode: 'paper' }),
      habilidades: w(16.8, 45.8, 15.8, 30.2, { bgMode: 'paper' }),
      condiciones: w(5.8, 79, 27.5, 7.5),
      idiomas: w(6.2, 89.2, 9.5, 6.2),
      competencias_idiomas: w(17.5, 89.2, 16, 6.2),

      ca: w(37.5, 24.5, 7.2, 5.0),
      iniciativa: w(46.2, 24.5, 8, 5.0),
      velocidad: w(55.5, 24.5, 8, 5.0),
      hp_main: w(37.2, 30.5, 19, 6.2),
      hp_temp: w(57.5, 30.5, 6.2, 6.2),
      hit_dice: w(37.5, 38.8, 12, 4.5),
      death_saves: w(51, 38.8, 12.8, 4.5, { bgMode: 'paper' }),
      ataques: w(36.8, 44.2, 27.2, 8.5, { bgMode: 'paper' }),
      spell_stats: w(36.5, 54.5, 27.5, 21.8, { bgMode: 'paper' }),
      monedas: w(35.5, 85.8, 11, 9, { bgMode: 'paper' }),
      inventario: w(47, 78.8, 18, 16),

      relaciones: w(68.5, 24.5, 26, 14.8),
      rasgos: w(68.2, 42.2, 26.5, 52),

      attr_belleza: hiddenWidget(4, 10, 8, 6),
      jugador: hiddenWidget(70, 12, 15, 3)
    }
  },

  'descarga (13).jpe': {
    title: 'Ojo del Contemplador',
    ratio: 0.707,
    suggestedTheme: 'oceanic',
    inkColor: '#1a2340',
    accentColor: '#4a5fc1',
    paperColor: '#edf1fa',
    paperOpacity: 0.9,
    widgets: {
      name: w(14, 10.5, 19, 4.2),
      clase: w(23, 15.2, 12, 2.8),
      origen: w(52, 9.2, 12, 2.8),
      raza: w(65, 9.2, 11, 2.8),
      jugador: w(77, 9.2, 13, 2.8),
      alineamiento: w(60, 12.6, 13, 2.6),
      xp: w(75, 12.6, 14, 2.6),

      hp_temp: w(8, 21, 10, 5.2),
      hp_main: w(8.5, 28.2, 10.5, 6.5),
      hit_dice: w(24, 21.5, 8.5, 4.5),
      nivel: w(34.5, 20.5, 6.5, 3.5),
      death_saves: w(21, 27, 13, 7.2, { bgMode: 'paper' }),
      iniciativa: w(35.5, 28.2, 8, 4.5),
      ca: w(46.2, 22.2, 7.5, 5.5),
      velocidad: w(54.5, 16.2, 7.5, 4.8),
      prof_bonus: w(67.5, 18, 13, 4.2),

      ataques: w(20.5, 38.5, 30, 14.5, { bgMode: 'paper' }),
      salvaciones: w(58.5, 25.8, 18, 9.5, { bgMode: 'paper' }),
      habilidades: w(57.5, 37, 21, 26.5, { bgMode: 'paper' }),
      inspiracion: w(51, 55.5, 6, 5),

      attr_fuerza: w(83.5, 21.2, 8.8, 6.0),
      attr_destreza: w(83.5, 29.2, 8.8, 6.0),
      attr_constitucion: w(83.5, 37.2, 8.8, 6.0),
      attr_inteligencia: w(83.5, 45.8, 8.8, 6.0),
      attr_sabiduria: w(83.5, 54.0, 8.8, 6.0),
      attr_carisma: w(83.5, 61.5, 8.8, 6.0),

      competencias_idiomas: w(9.5, 53.8, 22.5, 13.5),
      percepcion_pasiva: w(41.5, 55.2, 6.5, 3.2),
      idiomas: w(35.5, 59.8, 13.5, 7.5),
      monedas: w(10.5, 69.2, 23.5, 4.8, { bgMode: 'paper' }),
      inventario: w(5.5, 74.5, 23, 16),
      rasgos: w(35, 69.8, 46, 20),

      attr_belleza: hiddenWidget(83.5, 70, 8.8, 6),
      reputacion: hiddenWidget(68, 14, 10, 3.5),
      condiciones: hiddenWidget(35, 51, 15, 5),
      spell_stats: hiddenWidget(35, 88, 25, 6),
      relaciones: hiddenWidget(58, 70, 22, 10)
    }
  },

  'descarga (14).jpe': {
    title: 'Marco Élfico Dorado',
    ratio: 0.707,
    suggestedTheme: 'celestial',
    inkColor: '#2c1e12',
    accentColor: '#8c6239',
    paperColor: '#f8f2e7',
    paperOpacity: 0.9,
    widgets: {
      name: w(16, 7.8, 25, 4.5),
      clase: w(57, 8.2, 18, 4.2),
      nivel: w(75.5, 8.2, 8, 4.2),
      raza: w(18.5, 18.2, 16, 2.8),
      jugador: w(18.5, 22.2, 16, 2.8),
      xp: w(27, 25.8, 9, 2.8),
      alineamiento: w(18.5, 29.8, 17, 2.8),

      hp_main: w(39, 19, 11.5, 11),
      hp_temp: w(51, 19, 10.5, 5.5),
      hit_dice: w(51, 25, 10.5, 5.5),
      origen: w(66, 19.2, 24, 3.5),
      attr_belleza: w(66, 24, 11, 5.5),
      reputacion: w(79, 24, 12, 5.5),

      attr_fuerza: w(6.2, 19.5, 10.5, 7.2),
      attr_destreza: w(6.2, 29.2, 10.5, 7.2),
      attr_constitucion: w(6.2, 38.8, 10.5, 7.2),
      attr_inteligencia: w(6.2, 48.2, 10.5, 7.2),
      attr_sabiduria: w(6.2, 57.8, 10.5, 7.2),
      attr_carisma: w(6.2, 67.5, 10.5, 7.2),

      inspiracion: w(17.5, 35.2, 6, 4),
      prof_bonus: w(37, 35.2, 6, 4),
      percepcion_pasiva: w(56, 35.2, 6, 4),
      habilidades: w(18.8, 40.5, 20, 36.5, { bgMode: 'paper' }),
      competencias_idiomas: w(11.5, 83.5, 25.5, 13.5),

      death_saves: w(42.5, 39.2, 24, 6.8, { bgMode: 'paper' }),
      ca: w(42.2, 48.2, 7.8, 5.2),
      iniciativa: w(50.8, 48.2, 7.8, 5.2),
      velocidad: w(59.5, 48.2, 8.2, 5.2),
      ataques: w(41.8, 55.2, 26.2, 19.5),
      inventario: w(41, 79.5, 19, 17),
      monedas: w(60.5, 80.2, 10.5, 16, { bgMode: 'paper' }),

      salvaciones: w(70.5, 36.5, 24.5, 10.5, { bgMode: 'paper' }),
      relaciones: w(70.5, 47.8, 24.5, 13.5),
      rasgos: w(71.8, 65, 23, 31),

      condiciones: hiddenWidget(42, 74, 24, 5),
      spell_stats: hiddenWidget(71, 60, 23, 6),
      idiomas: hiddenWidget(11.5, 80, 14, 5)
    }
  },

  'descarga (15).jpe': {
    title: 'Galaxia Art Nouveau',
    ratio: 0.7733,
    suggestedTheme: 'arcane',
    inkColor: '#231942',
    accentColor: '#6c4ab6',
    paperColor: '#e3e6f7',
    paperOpacity: 0.9,
    widgets: {
      raza: w(10, 23.5, 15, 3.2),
      name: w(29, 21.5, 42, 5.5),
      clase: w(40, 17.2, 20, 3.2),
      nivel: w(45, 13.2, 10, 3.2),
      jugador: w(70, 11.8, 18, 3.0),
      alineamiento: w(70, 15.2, 18, 3.0),
      xp: w(70, 18.8, 18, 2.8),
      origen: w(75, 23.5, 16, 3.2),

      death_saves: w(6.5, 30.2, 21.5, 5.5, { bgMode: 'paper' }),
      idiomas: w(6.5, 37.5, 25.5, 5.5),
      competencias_idiomas: w(6.5, 45.2, 27.5, 5.8),
      rasgos: w(5.8, 54.2, 27.2, 41),

      hp_main: w(35.2, 31.2, 10.2, 9.2),
      hp_temp: w(46.2, 31.2, 9.2, 4.6),
      hit_dice: w(46.2, 36.2, 9.2, 4.4),
      condiciones: w(36.2, 43.5, 19, 6.8),
      ca: w(35.5, 54, 9.5, 7.5),
      iniciativa: w(47, 54, 8.5, 3.8),
      velocidad: w(47, 58, 8.5, 3.8),
      ataques: w(35.5, 68.5, 20.2, 21.5),
      spell_stats: w(35.5, 90.5, 20.2, 5.5),

      attr_constitucion: w(58.2, 29.5, 8.8, 7.2),
      attr_carisma: w(58.2, 37.6, 8.8, 7.2),
      attr_inteligencia: w(58.2, 45.8, 8.8, 7.2),
      attr_sabiduria: w(58.2, 54.0, 8.8, 7.2),
      attr_destreza: w(58.2, 62.2, 8.8, 7.2),
      attr_fuerza: w(58.2, 70.4, 8.8, 7.2),

      prof_bonus: w(88.5, 28.8, 6, 2.8, { bgMode: 'paper' }),
      salvaciones: w(69.5, 31.8, 21.5, 13, { bgMode: 'paper' }),
      inspiracion: w(88.5, 45.2, 6, 2.8, { bgMode: 'paper' }),
      habilidades: w(69.5, 48.5, 21.5, 27.5, { bgMode: 'paper' }),
      percepcion_pasiva: w(72, 79, 9, 2.8),
      monedas: w(58.5, 85.5, 11, 10),
      inventario: w(70.5, 84.5, 23.5, 11.5),

      attr_belleza: w(12, 12, 10, 6.5, { bgMode: 'paper' }),
      reputacion: w(23, 12, 10, 6.5, { bgMode: 'paper' }),
      relaciones: hiddenWidget(68, 78, 22, 8)
    }
  },

  'descarga (16).jpe': {
    title: 'Dragón de las Mareas',
    ratio: 0.7721,
    suggestedTheme: 'oceanic',
    inkColor: '#10374a',
    accentColor: '#1b6ca8',
    paperColor: '#f7fcfe',
    paperOpacity: 0.9,
    widgets: {
      raza: w(9, 17, 16, 3.5),
      name: w(29, 16.8, 42, 5.5),
      origen: w(74, 17, 17, 3.5),
      nivel: w(43, 11.5, 14, 2.8),
      clase: w(42, 14.2, 16, 2.8),
      jugador: w(69, 10.5, 18, 2.6),
      alineamiento: w(69, 13.2, 18, 2.6),
      xp: w(69, 15.8, 18, 2.6),

      death_saves: w(5.5, 29.5, 19, 5.5, { bgMode: 'paper' }),
      idiomas: w(5.5, 36.5, 25.5, 5.2),
      competencias_idiomas: w(5.5, 43.5, 26.5, 5.5),
      rasgos: w(5.5, 52.2, 26.5, 44),

      hp_main: w(34.2, 29.8, 11, 9.2),
      hp_temp: w(46, 29.8, 9.5, 4.6),
      hit_dice: w(46, 34.8, 9.5, 4.4),
      condiciones: w(35.2, 41.5, 19.5, 7.5),
      ca: w(35.2, 52.8, 9.2, 7.5),
      iniciativa: w(46.8, 53.2, 9, 3.8),
      velocidad: w(46.8, 57.2, 9, 3.8),
      ataques: w(34.8, 66.8, 21, 21),
      spell_stats: w(34.8, 88.5, 21, 7.5),

      attr_carisma: w(57.8, 27.5, 9.5, 7.2),
      attr_sabiduria: w(57.8, 35.5, 9.5, 7.2),
      attr_inteligencia: w(57.8, 43.5, 9.5, 7.2),
      attr_destreza: w(57.8, 51.5, 9.5, 7.2),
      attr_fuerza: w(57.8, 59.5, 9.5, 7.2),
      attr_constitucion: w(57.8, 67.8, 9.5, 7.2),

      prof_bonus: w(88.5, 27.2, 6, 2.8, { bgMode: 'paper' }),
      salvaciones: w(69.5, 30.2, 22, 13, { bgMode: 'paper' }),
      inspiracion: w(88.5, 44.2, 6, 2.8, { bgMode: 'paper' }),
      habilidades: w(69.5, 47.5, 22, 27.5, { bgMode: 'paper' }),
      percepcion_pasiva: w(72, 78.5, 11, 2.8),
      monedas: w(59.5, 84.5, 10.5, 11),
      inventario: w(71.2, 82.5, 23.5, 13.5),

      attr_belleza: w(12, 10.5, 9, 5.5, { bgMode: 'paper' }),
      reputacion: w(23, 10.5, 9, 5.5, { bgMode: 'paper' }),
      relaciones: hiddenWidget(68, 78, 22, 8)
    }
  },

  'descarga (17).jpe': {
    title: 'Dragón Esmeralda',
    ratio: 0.7721,
    suggestedTheme: 'light',
    inkColor: '#2b1e10',
    accentColor: '#2e6f40',
    paperColor: '#f6ebd7',
    paperOpacity: 0.9,
    widgets: {
      name: w(44, 4.8, 38, 4.2),
      origen: w(81, 9.2, 13, 2.6),
      jugador: w(45, 9.8, 18, 2.6),
      alineamiento: w(68, 9.8, 15, 2.6),
      clase: w(58, 13.8, 18, 2.6),
      raza: w(79, 13.8, 13, 2.6),
      nivel: w(46, 16.5, 11, 2.6),
      xp: w(61, 16.5, 18, 2.6),

      hp_main: w(10.5, 20.2, 19.5, 8.5),
      hp_temp: w(31.5, 21.5, 9, 6.2),
      hit_dice: w(41.5, 19.5, 9, 6.2),

      competencias_idiomas: w(3.5, 31.5, 22, 16.5),
      idiomas: w(3.5, 51, 22, 6.8),
      monedas: w(4.5, 66.5, 26.5, 4.2, { bgMode: 'paper' }),
      inventario: w(5.5, 73, 26, 22),

      velocidad: w(34.5, 30.2, 8.5, 5.2),
      ca: w(44.5, 29.5, 9.5, 6.2),
      iniciativa: w(55.5, 30.2, 8.5, 5.2),
      death_saves: w(47, 20.2, 16, 8.2, { bgMode: 'paper' }),
      percepcion_pasiva: w(64, 21.5, 8, 5.5),
      ataques: w(33.5, 39.5, 29, 17.5),
      prof_bonus: w(38, 60.5, 7.5, 5.2),
      inspiracion: w(51, 64.5, 7.5, 5.2),
      rasgos: w(34, 71.5, 38, 23.5),

      salvaciones: w(66, 30.8, 15, 11.5, { bgMode: 'paper' }),
      habilidades: w(64, 44.5, 18.5, 25.5, { bgMode: 'paper' }),

      attr_fuerza: w(84, 22.5, 9.2, 7.2),
      attr_destreza: w(84, 31.8, 9.2, 7.2),
      attr_constitucion: w(84, 41.0, 9.2, 7.2),
      attr_inteligencia: w(84, 50.2, 9.2, 7.2),
      attr_sabiduria: w(84, 59.5, 9.2, 7.2),
      attr_carisma: w(84, 68.8, 9.2, 7.2),

      attr_belleza: hiddenWidget(84, 78, 9, 6),
      reputacion: hiddenWidget(73, 78, 10, 4),
      condiciones: hiddenWidget(34, 66, 15, 5),
      spell_stats: hiddenWidget(45, 58, 18, 6),
      relaciones: hiddenWidget(52, 72, 20, 10)
    }
  },

  'descarga (18).jpe': {
    title: 'Cartel Wanted (Oeste)',
    ratio: 0.7756,
    suggestedTheme: 'earth',
    inkColor: '#231b12',
    accentColor: '#6e4720',
    paperColor: '#e6d3b3',
    paperOpacity: 0.9,
    widgets: {
      ataques: w(4.5, 15.5, 33.5, 11.5, { bgMode: 'paper' }),
      iniciativa: w(40.8, 16.2, 7.2, 5.2),
      velocidad: w(40.8, 22.2, 7.2, 5.2),
      name: w(59.5, 16.2, 35.5, 3.5),
      clase: w(59.5, 20.2, 17, 3.0),
      origen: w(77.5, 20.2, 17.5, 3.0),
      raza: w(59.5, 27.2, 17, 3.0),
      nivel: w(78.5, 31.2, 16, 3.0),
      hit_dice: w(79.5, 41.5, 15, 3.2),
      ca: w(80, 53.5, 14, 8.5),

      inventario: w(4.5, 29.5, 28, 10.5),
      monedas: w(4.5, 42, 21, 6.8, { bgMode: 'paper' }),
      hp_main: w(4.5, 51.5, 19, 4.8),
      hp_temp: w(4.5, 57.5, 19, 4.8),

      prof_bonus: w(45.5, 47.5, 9, 5.8),
      attr_fuerza: w(44, 32.5, 12, 9.2),
      attr_destreza: w(58.5, 39.2, 12, 9.2),
      attr_carisma: w(58.5, 52.5, 12, 9.2),
      attr_inteligencia: w(44, 59.2, 12, 9.2),
      attr_sabiduria: w(29.8, 52.5, 12, 9.2),
      attr_constitucion: w(29.8, 39.2, 12, 9.2),

      habilidades: w(4.8, 65.2, 19.5, 31.5, { bgMode: 'paper' }),
      death_saves: w(25.5, 73.5, 24, 8.5, { bgMode: 'paper' }),
      salvaciones: w(25.5, 83.5, 24, 13.5, { bgMode: 'paper' }),
      rasgos: w(51, 69.5, 44, 14.5),
      competencias_idiomas: w(51, 86, 44, 11.5),

      attr_belleza: hiddenWidget(72, 35, 10, 6),
      reputacion: hiddenWidget(82, 35, 12, 5),
      xp: hiddenWidget(78, 24, 15, 3),
      alineamiento: hiddenWidget(59.5, 24, 17, 3),
      jugador: hiddenWidget(59.5, 31, 17, 3),
      inspiracion: hiddenWidget(26, 66, 9, 4),
      percepcion_pasiva: hiddenWidget(37, 66, 10, 4),
      condiciones: hiddenWidget(51, 63, 20, 5),
      spell_stats: hiddenWidget(72, 63, 22, 5),
      idiomas: hiddenWidget(51, 80, 18, 5),
      relaciones: hiddenWidget(71, 69, 24, 12)
    }
  },

  'Elegant Floral D&D Character Sheet for Creativity & Organization.jpe': {
    title: 'Fresas y Conejitos',
    ratio: 0.707,
    suggestedTheme: 'fey',
    inkColor: '#4a2c2a',
    accentColor: '#d15a6c',
    paperColor: '#f9f1eb',
    paperOpacity: 0.9,
    widgets: {
      name: w(39, 8.8, 22, 4.2),
      attr_fuerza: w(7.2, 9.2, 10.5, 7.2),
      attr_destreza: w(20.8, 14.2, 10.5, 7.2),
      attr_constitucion: w(35.5, 15.2, 10.5, 7.2),
      attr_inteligencia: w(54, 15.2, 10.5, 7.2),
      attr_sabiduria: w(68.5, 14.2, 10.5, 7.2),
      attr_carisma: w(82, 9.2, 10.5, 7.2),
      nivel: w(46.8, 23.2, 6.4, 4.5),

      habilidades: w(6.5, 25.5, 23.5, 28.5, { bgMode: 'paper' }),
      prof_bonus: w(23.5, 56.8, 6.5, 3.8),
      idiomas: w(6.5, 61.5, 24.5, 6.8),
      competencias_idiomas: w(6.5, 72.5, 24.5, 21.5),

      raza: w(35.5, 25.5, 12, 3.2),
      clase: w(52, 25.5, 12, 3.2),
      origen: w(35.5, 29.5, 12, 3.2),
      alineamiento: w(52, 29.5, 12, 3.2),
      xp: w(43, 34, 14, 2.8),
      hp_main: w(35.5, 38, 29, 4.5),
      hit_dice: w(36, 43.5, 12.5, 4.5),
      hp_temp: w(51.5, 43.5, 12.5, 4.5),
      death_saves: w(36, 49.5, 28, 4.2, { bgMode: 'paper' }),
      velocidad: w(34.2, 58.5, 8.5, 5.5),
      ca: w(45.8, 59, 8.4, 5.5),
      iniciativa: w(57.5, 58.5, 8.5, 5.5),
      percepcion_pasiva: w(46, 65.5, 8, 3.2),
      monedas: w(36.5, 70.2, 27, 4.8, { bgMode: 'paper' }),
      inventario: w(36.5, 75.8, 27, 18),

      rasgos: w(70.2, 25.8, 23.5, 31.5),
      spell_stats: w(70.2, 61.2, 23.5, 7.5),
      ataques: w(70.2, 72.8, 23.5, 21.2),

      attr_belleza: hiddenWidget(24, 3, 9, 6),
      reputacion: hiddenWidget(67, 3, 9, 5),
      jugador: hiddenWidget(38, 2, 22, 3),
      inspiracion: hiddenWidget(10, 56.8, 9, 3.8),
      salvaciones: hiddenWidget(6.5, 26, 20, 12),
      condiciones: hiddenWidget(36, 54, 26, 4.5),
      relaciones: hiddenWidget(70, 45, 23, 12)
    }
  },

  'Potion Dnd Character Sheets D&D 5e Ttrpg Printable Dnd - Etsy in 2022 _ Dnd character sheet, Character sheet, Dnd characters.jpe': {
    title: 'Serpiente Alquímica',
    ratio: 0.707,
    suggestedTheme: 'druid',
    inkColor: '#1e281d',
    accentColor: '#4a6b48',
    paperColor: '#e3e8db',
    paperOpacity: 0.9,
    widgets: {
      origen: w(24, 8.2, 13, 2.8),
      nivel: w(39.5, 8.5, 8, 2.8),
      clase: w(49, 12, 13, 3.2),
      name: w(39, 19.5, 22, 4.2),
      jugador: w(65, 7.8, 18, 2.6),
      alineamiento: w(65, 11.2, 18, 2.6),
      xp: w(65, 14.5, 18, 2.6),
      raza: w(10, 21, 18, 3.2),

      death_saves: w(6.5, 28.5, 20, 6.2, { bgMode: 'paper' }),
      idiomas: w(4.5, 37.2, 22.5, 5.5),
      competencias_idiomas: w(4.5, 44.5, 25.5, 6.2),
      rasgos: w(4.5, 54.5, 27.5, 41.5),

      hp_main: w(36.5, 30, 10, 8.5),
      hp_temp: w(47.5, 30, 8.5, 4.5),
      hit_dice: w(47.5, 35, 8.5, 4.2),
      condiciones: w(37.5, 42, 17.5, 6.5),
      ca: w(37.5, 53, 8.5, 6.2),
      iniciativa: w(47.5, 53.5, 8.5, 3.2),
      velocidad: w(47.5, 57, 8.5, 3.2),
      ataques: w(35.5, 65.5, 22, 22),
      spell_stats: w(35.5, 88.5, 22, 7.5),

      attr_carisma: w(56.8, 29.8, 8.5, 6.5),
      attr_sabiduria: w(56.8, 37.8, 8.5, 6.5),
      attr_inteligencia: w(56.8, 45.8, 8.5, 6.5),
      attr_destreza: w(56.8, 53.8, 8.5, 6.5),
      attr_fuerza: w(56.8, 61.8, 8.5, 6.5),
      attr_constitucion: w(56.8, 69.8, 8.5, 6.5),

      prof_bonus: w(88.5, 28.2, 6, 2.8, { bgMode: 'paper' }),
      salvaciones: w(69.5, 31.2, 22, 13, { bgMode: 'paper' }),
      inspiracion: w(88.5, 45.2, 6, 2.8, { bgMode: 'paper' }),
      habilidades: w(69.5, 48.5, 22, 25.5, { bgMode: 'paper' }),
      percepcion_pasiva: w(72, 76.8, 12, 2.8),
      monedas: w(59.5, 81.5, 11, 13),
      inventario: w(71.5, 80.5, 22.5, 15),

      attr_belleza: hiddenWidget(12, 12, 9, 6),
      reputacion: hiddenWidget(23, 12, 9, 5),
      relaciones: hiddenWidget(68, 78, 22, 8)
    }
  },

  'Stunning Paper Dragon Printable Featuring a Unique Table with Skulls and Flowers Artwork.jpe': {
    title: 'Té, Flores y Calaveras',
    ratio: 0.7698,
    suggestedTheme: 'blood',
    inkColor: '#2d1c24',
    accentColor: '#a83b56',
    paperColor: '#fdf9fa',
    paperOpacity: 0.9,
    widgets: {
      prof_bonus: w(17, 21, 11, 3.2),
      alineamiento: w(16, 24.2, 13, 3.2),
      nivel: w(44, 22.2, 7.5, 2.8),
      xp: w(52, 22.2, 10, 2.8),
      name: w(33, 25.2, 35, 4.8),
      clase: w(69, 21.8, 14, 3.0),
      raza: w(69, 25.0, 14, 3.0),

      attr_fuerza: w(2.8, 26.2, 8.8, 6.8),
      attr_destreza: w(2.8, 35.8, 8.8, 6.8),
      attr_constitucion: w(2.8, 45.4, 8.8, 6.8),
      attr_inteligencia: w(2.8, 55.0, 8.8, 6.8),
      attr_sabiduria: w(2.8, 64.5, 8.8, 6.8),
      attr_carisma: w(2.8, 74.2, 8.8, 6.8),

      salvaciones: w(13.8, 27.5, 14.2, 11.8, { bgMode: 'paper' }),
      habilidades: w(13.8, 41.5, 14.2, 32.5, { bgMode: 'paper' }),
      competencias_idiomas: w(4.5, 80.2, 24.5, 16.5),

      ca: w(32.5, 34.2, 10.5, 7.5),
      hp_main: w(45.5, 32.2, 19, 4.8),
      hp_temp: w(45.5, 37.5, 19, 3.8),
      death_saves: w(33.5, 44.5, 19.5, 4.8, { bgMode: 'paper' }),
      hit_dice: w(32.5, 51.5, 16, 2.8),
      percepcion_pasiva: w(32.5, 54.5, 25, 2.8),
      ataques: w(32.5, 61.5, 31.5, 33),

      velocidad: w(72, 28.5, 21, 3.8),
      iniciativa: w(71, 33.8, 22, 3.8),
      inspiracion: w(74, 38.5, 19, 3.5),
      monedas: w(65.5, 54.5, 6.2, 22.5, { bgMode: 'paper' }),
      rasgos: w(72.5, 44.5, 24, 30.5),
      inventario: w(71.5, 79, 25.5, 18),

      attr_belleza: hiddenWidget(85, 21, 9, 6),
      reputacion: hiddenWidget(68, 17, 12, 4),
      origen: hiddenWidget(84, 21, 12, 4),
      jugador: hiddenWidget(33, 21, 11, 3),
      condiciones: hiddenWidget(33, 58, 24, 4),
      spell_stats: hiddenWidget(33, 86, 30, 7),
      idiomas: hiddenWidget(4.5, 76, 15, 4),
      relaciones: hiddenWidget(72, 65, 24, 10)
    }
  }
};

export function formatFriendlySheetName(filename) {
  if (!filename) return 'Hoja Ilustrada';
  if (BUILTIN_SHEET_PRESETS[filename]?.title) {
    return BUILTIN_SHEET_PRESETS[filename].title;
  }
  const clean = String(filename)
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  return clean.length > 40 ? `${clean.slice(0, 38)}…` : clean;
}

export function getBaseSheetPreset(filename) {
  if (filename && BUILTIN_SHEET_PRESETS[filename]) {
    return BUILTIN_SHEET_PRESETS[filename];
  }
  return {
    ...DEFAULT_GENERIC_PRESET,
    title: formatFriendlySheetName(filename)
  };
}

export function resolveSheetLayout(filename, serverPresets = {}, playerLayouts = {}) {
  const base = getBaseSheetPreset(filename);
  const serverOverride = (filename && serverPresets && serverPresets[filename]) || {};
  const playerOverride = (filename && playerLayouts && playerLayouts[filename]) || {};

  const mergedWidgets = {};
  const allWidgetIds = new Set([
    ...WIDGET_CATALOG.map(item => item.id),
    ...Object.keys(base.widgets || {}),
    ...Object.keys(serverOverride.widgets || {}),
    ...Object.keys(playerOverride.widgets || {})
  ]);

  for (const id of allWidgetIds) {
    const def = DEFAULT_GENERIC_PRESET.widgets[id] || w(10, 10, 14, 6, { hidden: true, bgMode: 'paper' });
    mergedWidgets[id] = {
      ...def,
      ...(base.widgets?.[id] || {}),
      ...(serverOverride.widgets?.[id] || {}),
      ...(playerOverride.widgets?.[id] || {})
    };
  }

  return {
    title: playerOverride.title || serverOverride.title || base.title || formatFriendlySheetName(filename),
    ratio: Number(playerOverride.ratio || serverOverride.ratio || base.ratio) || 0.72,
    suggestedTheme: serverOverride.suggestedTheme || base.suggestedTheme || 'light',
    inkColor: playerOverride.inkColor || serverOverride.inkColor || base.inkColor || '#291e16',
    accentColor: playerOverride.accentColor || serverOverride.accentColor || base.accentColor || '#9a5828',
    paperColor: playerOverride.paperColor || serverOverride.paperColor || base.paperColor || '#f7f0e2',
    paperOpacity:
      playerOverride.paperOpacity !== undefined
        ? Number(playerOverride.paperOpacity)
        : (serverOverride.paperOpacity !== undefined ? Number(serverOverride.paperOpacity) : (base.paperOpacity ?? 0.88)),
    widgets: mergedWidgets
  };
}
