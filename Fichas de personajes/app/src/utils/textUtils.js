// textUtils.js
// Utilidades de limpieza de texto, eliminación de HTML y formato de descripciones

export function cleanHtmlText(str) {
  if (str === null || str === undefined) return '';
  if (typeof str !== 'string') {
    if (typeof str === 'object') {
      return cleanHtmlText(str.es || str.en || '');
    }
    return String(str);
  }

  return str
    // Limpiar patrones de títulos duplicados generados por scraping:
    // ej: "Con un espacio de conjuro de nivel superior <b>Con un espacio de conjuro de nivel superior.</b>"
    .replace(/([^<\n]+?)\s*<(?:b|strong)>\s*\1\.?\s*<\/(?:b|strong)>/gi, '$1:')
    .replace(/(?:Con un espacio de conjuro de nivel superior\.?:?\s*){2,}/gi, 'Con un espacio de conjuro de nivel superior: ')
    .replace(/(?:A niveles superiores\.?:?\s*){2,}/gi, 'A niveles superiores: ')
    // Eliminar todas las etiquetas HTML (font, b, strong, i, p, div, span, etc.)
    .replace(/<\/?[a-zA-Z][^>]*>/g, '')
    // Decodificar entidades HTML comunes
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    // Normalizar espacios múltiples
    .replace(/[ \t]+/g, ' ')
    .trim();
}

export function cleanHigherLevelsText(str) {
  if (!str) return '';
  let cleaned = cleanHtmlText(str);
  // Eliminar prefijos redundantes ("A niveles superiores:", "Con un espacio de conjuro de nivel superior:", etc.)
  // ya que la interfaz ya incluye el encabezado "A niveles superiores:"
  cleaned = cleaned
    .replace(/^(?:a niveles superiores|con un espacio de conjuro de nivel superior)\.?:?\s*/i, '')
    .replace(/^(?:a niveles superiores|con un espacio de conjuro de nivel superior)\.?:?\s*/i, '')
    .trim();
  return cleaned;
}

/**
 * Parses Inspiration field cleanly:
 * - Pure integer (e.g. "2", "+2", "-1") -> { flat: 2, dice: null }
 * - Dice notation (e.g. "1d6", "2d4+1", "+1d8") -> { flat: 1, dice: [{ count: 2, sides: 4, sign: 1 }] }
 * - Non-matching text -> { flat: 0, dice: null }
 */
export function parseInspiration(raw) {
  const str = String(raw ?? '').trim();
  if (!str) return { flat: 0, dice: null, label: '' };

  if (/^[+-]?\d+$/.test(str)) {
    const val = parseInt(str, 10);
    return { flat: Number.isFinite(val) ? val : 0, dice: null, label: str };
  }

  const diceRegex = /([+-]?)\s*(\d*)d(\d+)/gi;
  const dice = [];
  let remaining = str;
  for (const m of str.matchAll(diceRegex)) {
    const sign = m[1] === '-' ? -1 : 1;
    const count = m[2] ? Math.max(1, Math.min(20, parseInt(m[2], 10))) : 1;
    const sides = Math.max(1, Math.min(1000, parseInt(m[3], 10)));
    dice.push({ count, sides, sign });
    remaining = remaining.replace(m[0], ' ');
  }

  if (dice.length > 0) {
    let flat = 0;
    for (const mm of remaining.matchAll(/([+-]?)\s*(\d+)/g)) {
      const sign = mm[1] === '-' ? -1 : 1;
      flat += sign * (parseInt(mm[2], 10) || 0);
    }
    return { flat, dice, label: str };
  }

  return { flat: 0, dice: null, label: '' };
}

/**
 * Rolls any dice portion in Inspiration and returns flat bonus + rolled dice.
 */
export function rollInspirationExtra(raw, includeFlat = true) {
  const parsed = parseInspiration(raw);
  const rolledDice = [];
  let diceTotal = 0;
  if (parsed.dice) {
    for (const group of parsed.dice) {
      for (let i = 0; i < group.count; i++) {
        const val = Math.floor(Math.random() * group.sides) + 1;
        const signed = val * group.sign;
        rolledDice.push({ sides: group.sides, value: signed });
        diceTotal += signed;
      }
    }
  }
  const flat = includeFlat ? parsed.flat : 0;
  const totalExtra = flat + diceTotal;
  const hasAny = rolledDice.length > 0 || flat !== 0;
  return {
    flat,
    rolledDice,
    totalExtra,
    hasAny,
    label: parsed.label
  };
}
