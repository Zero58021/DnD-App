// ingestPipeline.js
// Pipeline for ingesting, parsing, normalizing, and cross-referencing D&D data
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const INGESTION_SOURCES = {
  fiveEtools2024: {
    repo: 'https://github.com/5etools-mirror-3/5etools-src.git',
    sparsePath: 'data/',
    ruleset: '2024'
  },
  fiveEtools2014: {
    repo: 'https://github.com/5etools-mirror-3/5etools-2014-src.git',
    sparsePath: 'data/',
    ruleset: '2014'
  },
  foundryVttDnd5e: {
    repo: 'https://github.com/foundryvtt/dnd5e.git',
    sparsePath: 'packs/_source/',
    ruleset: 'both'
  },
  translateEs: {
    repo: 'https://github.com/foundryvtt-sinregistrar/translate-dnd5e-sdr2-es.git',
    sparsePath: 'translation/',
    ruleset: '2024'
  },
  compendioSrd: {
    repo: 'https://github.com/Ismaelbase/compendio-srd.git',
    ruleset: '2024'
  },
  markdownSrd: {
    repo: 'https://github.com/downfallx/dnd-5e-srd-markdown.git',
    ruleset: '2024'
  }
};

/**
 * Normalizes 5etools tag formatting (e.g. {@spell fireball}, {@filter ...}, {@damage 1d6})
 * into clean, readable text.
 */
export function clean5eTags(text) {
  if (!text || typeof text !== 'string') return text;
  return text
    .replace(/\{@spell ([^}|]+)(?:\|[^}]+)?\}/g, '$1')
    .replace(/\{@item ([^}|]+)(?:\|[^}]+)?\}/g, '$1')
    .replace(/\{@creature ([^}|]+)(?:\|[^}]+)?\}/g, '$1')
    .replace(/\{@condition ([^}|]+)(?:\|[^}]+)?\}/g, '$1')
    .replace(/\{@skill ([^}|]+)(?:\|[^}]+)?\}/g, '$1')
    .replace(/\{@sense ([^}|]+)(?:\|[^}]+)?\}/g, '$1')
    .replace(/\{@action ([^}|]+)(?:\|[^}]+)?\}/g, '$1')
    .replace(/\{@classFeature ([^}|]+)(?:\|[^}]+)?\}/g, '$1')
    .replace(/\{@subclassFeature ([^}|]+)(?:\|[^}]+)?\}/g, '$1')
    .replace(/\{@damage ([^}]+)\}/g, '$1')
    .replace(/\{@dice ([^}]+)\}/g, '$1')
    .replace(/\{@d20 ([^}]+)\}/g, '$1')
    .replace(/\{@b ([^}]+)\}/g, '**$1**')
    .replace(/\{@i ([^}]+)\}/g, '*$1*')
    .replace(/\{@note ([^}]+)\}/g, '$1')
    .replace(/\{@[a-zA-Z]+ ([^}|]+)(?:\|[^}]+)?\}/g, '$1');
}

/**
 * Translates and normalizes Foundry / 5etools spell school codes to standard names
 */
export function normalizeSchool(code) {
  const map = {
    A: 'Abjuration',
    C: 'Conjuration',
    D: 'Divination',
    E: 'Enchantment',
    V: 'Evocation',
    I: 'Illusion',
    N: 'Necromancy',
    T: 'Transmutation',
    abj: 'Abjuration',
    con: 'Conjuration',
    div: 'Divination',
    enc: 'Enchantment',
    evo: 'Evocation',
    ill: 'Illusion',
    nec: 'Necromancy',
    trs: 'Transmutation'
  };
  return map[code] || code || 'Evocation';
}

/**
 * Cross-references English names with translation dictionaries (e.g. from translate-dnd5e-sdr2-es)
 */
export function crossReferenceSpanishName(englishName, dictionary = {}) {
  const norm = englishName.trim().toLowerCase();
  return dictionary[norm] || dictionary[englishName] || englishName;
}

export default {
  INGESTION_SOURCES,
  clean5eTags,
  normalizeSchool,
  crossReferenceSpanishName
};

