// shopVariantsHelper.js
// Pure helpers for normalizing Spanish rarities and resolving per-rarity shop item variants.

export function stripAccents(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Maps any Spanish rarity string to one of the canonical filter tiers:
 * 'común' | 'inusual' | 'raro' | 'muy raro' | 'legendario' | 'único' | ''
 */
export function normalizeRarityKey(rarityStr) {
  const norm = stripAccents(rarityStr);
  if (!norm) return '';
  if (norm.includes('artefacto') || norm.includes('unico')) return 'único';
  if (norm.includes('legendari')) return 'legendario';
  if (norm.includes('muy rar')) return 'muy raro';
  if (norm.includes('poco comun') || norm.includes('inusual') || norm.includes('infrecuente')) return 'inusual';
  if (norm.includes('raro') || norm.includes('rara')) return 'raro';
  if (norm.includes('comun')) return 'común';
  return norm;
}

export function getRarityDisplayName(rarityKey) {
  switch (normalizeRarityKey(rarityKey)) {
    case 'común': return 'Común';
    case 'inusual': return 'Inusual';
    case 'raro': return 'Raro';
    case 'muy raro': return 'Muy raro';
    case 'legendario': return 'Legendario';
    case 'único': return 'Único';
    default: return rarityKey || 'Común';
  }
}

export function getRarityCssClass(rarityStr) {
  const key = normalizeRarityKey(rarityStr);
  switch (key) {
    case 'común': return 'rarity-comun';
    case 'inusual': return 'rarity-inusual';
    case 'raro': return 'rarity-raro';
    case 'muy raro': return 'rarity-muy-raro';
    case 'legendario': return 'rarity-legendario';
    case 'único': return 'rarity-unico';
    default: return 'rarity-comun';
  }
}

function roundToCleanPrice(val) {
  const num = Number(val) || 0;
  if (num <= 0) return 0;
  if (num < 10) return Math.round(num);
  if (num < 100) return Math.max(5, Math.round(num / 5) * 5);
  return Math.max(10, Math.round(num / 10) * 10);
}

function slugifyKey(str) {
  return stripAccents(str)
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '') || 'var';
}

function normalizeVariantEntry(v, idx, baseItem) {
  const rarity = String(v?.rarity || baseItem?.rarity || 'Común').trim();
  const label = String(v?.label || (v?.bonus ? `${rarity} (${v.bonus > 0 ? `+${v.bonus}` : v.bonus})` : rarity)).trim();
  const itemName = String(v?.itemName || v?.name || baseItem?.name || '').trim();
  const bonus = (v?.bonus !== null && v?.bonus !== undefined && v?.bonus !== '' && Number.isFinite(Number(v.bonus))) ? Number(v.bonus) : null;
  const priceNum = (v?.priceNum !== null && v?.priceNum !== undefined && v?.priceNum !== '' && Number.isFinite(Number(v.priceNum))) ? Number(v.priceNum) : (Number(baseItem?.priceNum) || 0);
  const priceCoin = String(v?.priceCoin || baseItem?.priceCoin || 'po').toLowerCase();
  const desc = v?.desc !== undefined && v?.desc !== null ? String(v.desc) : String(baseItem?.desc || '');
  const key = String(v?.key || slugifyKey(`${label}_${idx}`)).trim();
  return {
    key,
    label,
    itemName,
    rarity,
    ...(bonus !== null ? { bonus } : {}),
    priceNum,
    priceCoin,
    desc
  };
}

/**
 * Returns explicit normalized variants if present, or auto-generates variants
 * when item.rarity lists multiple comma/"o"-separated tiers with (+N) bonuses.
 * Does NOT split single progressive items like "Raro escalando a Legendario".
 */
export function parseAutoVariantsFromItem(item) {
  if (!item || typeof item !== 'object') return [];

  if (Array.isArray(item.variants) && item.variants.length > 1) {
    return item.variants.map((v, idx) => normalizeVariantEntry(v, idx, item));
  }

  const rarityStr = String(item.rarity || '').trim();
  if (!rarityStr) return [];

  // Never split progressive scaling items like "Raro escalando a Legendario"
  if (/escalando\s+a/i.test(rarityStr)) return [];

  // Must contain multiple tiers with explicit (+N) bonuses
  const tierRegex = /(poco\s+com[uú]n|inusual|infrecuente|muy\s+rar[oa]|rar[oa]|legendari[oa]|com[uú]n|[uú]nic[oa])\s*\(\s*(\+\d+)\s*\)/gi;
  const matches = Array.from(rarityStr.matchAll(tierRegex));
  if (matches.length < 2) return [];

  const basePrice = Number(item.priceNum) || 0;
  const baseCoin = String(item.priceCoin || 'po').toLowerCase();
  const multipliers = [1, 2.2, 4.5, 8];
  const cleanBaseName = String(item.name || '').replace(/\s*\+\d+(?:,\s*\+\d+)*\s+o\s+\+\d+\s*$/i, '').trim();

  return matches.map((m, idx) => {
    const rawTier = m[1].trim();
    const rarityLabel = rawTier.charAt(0).toUpperCase() + rawTier.slice(1).toLowerCase();
    const bonusNum = parseInt(m[2], 10);
    const mult = multipliers[idx] ?? Math.pow(2, idx);
    const scaledPrice = idx === 0 ? basePrice : roundToCleanPrice(basePrice * mult);
    const suffix = `+${bonusNum}`;
    const variantItemName = cleanBaseName.includes(suffix)
      ? cleanBaseName
      : `${cleanBaseName} (${suffix})`;

    let desc = String(item.desc || '');
    desc = desc
      .replace(/El bono es determinado por su rareza\.?/gi, `Bono por rareza: ${suffix}.`)
      .replace(/El bonificador depende de la rareza(?: de la \w+)?\.?/gi, `Bonificador: ${suffix}.`)
      .replace(/Este bonificador viene determinado por la rareza(?: del \w+)?\.?/gi, `Bonificador: ${suffix}.`)
      .replace(/\bBR\b/g, suffix);

    return {
      key: slugifyKey(`${rarityLabel}_${bonusNum}`),
      label: `${rarityLabel} (${suffix})`,
      itemName: variantItemName,
      rarity: rarityLabel,
      bonus: bonusNum,
      priceNum: scaledPrice,
      priceCoin: baseCoin,
      desc
    };
  });
}

/**
 * Resolves a concrete deliverable item payload from a shop item and optional variant selector.
 */
export function resolveShopItemVariant(item, variantKeyOrIndex = null) {
  if (!item || typeof item !== 'object') return null;
  const variants = parseAutoVariantsFromItem(item);
  if (variants.length <= 1) {
    return {
      name: String(item.name || ''),
      rarity: String(item.rarity || 'Común'),
      priceNum: Number(item.priceNum) || 0,
      priceCoin: String(item.priceCoin || 'po').toLowerCase(),
      desc: String(item.desc || ''),
      category: String(item.category || ''),
      image: item.image || null,
      variantKey: null,
      variantLabel: null,
      bonus: null
    };
  }

  let chosen = null;
  if (variantKeyOrIndex !== null && variantKeyOrIndex !== undefined && variantKeyOrIndex !== '') {
    if (typeof variantKeyOrIndex === 'number' && Number.isInteger(variantKeyOrIndex)) {
      chosen = variants[variantKeyOrIndex] || null;
    } else if (/^\d+$/.test(String(variantKeyOrIndex))) {
      chosen = variants[parseInt(String(variantKeyOrIndex), 10)] || null;
    }
    if (!chosen) {
      const targetKey = stripAccents(variantKeyOrIndex);
      chosen = variants.find(
        (v) => stripAccents(v.key) === targetKey || stripAccents(v.label) === targetKey || stripAccents(v.rarity) === targetKey
      ) || null;
    }
  }
  if (!chosen) chosen = variants[0];

  return {
    name: chosen.itemName || String(item.name || ''),
    rarity: chosen.rarity || String(item.rarity || 'Común'),
    priceNum: Number(chosen.priceNum) || 0,
    priceCoin: String(chosen.priceCoin || item.priceCoin || 'po').toLowerCase(),
    desc: chosen.desc !== undefined ? chosen.desc : String(item.desc || ''),
    category: String(item.category || ''),
    image: item.image || null,
    variantKey: chosen.key,
    variantLabel: chosen.label,
    bonus: chosen.bonus ?? null
  };
}

export default {
  stripAccents,
  normalizeRarityKey,
  getRarityDisplayName,
  getRarityCssClass,
  parseAutoVariantsFromItem,
  resolveShopItemVariant
};
