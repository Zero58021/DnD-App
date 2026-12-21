// dndDatabase.js
// Central database access layer for D&D 5e (2014) and 5.5e (2024)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataRoot = path.resolve(__dirname, '../data');

class DndDatabase {
  constructor() {
    this.cache = {};
    this.init();
  }

  loadJson(relPath) {
    try {
      const fullPath = path.join(dataRoot, relPath);
      if (fs.existsSync(fullPath)) {
        return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      }
    } catch (e) {
      console.error(`[DndDatabase] Error loading ${relPath}:`, e.message);
    }
    return null;
  }

  init() {
    this.cache = {
      2024: {
        species: this.loadJson('2024/species.json') || [],
        backgrounds: this.loadJson('2024/backgrounds.json') || [],
        classes: this.loadJson('2024/classes.json') || [],
        subclasses: this.loadJson('2024/subclasses.json') || [],
        feats: this.loadJson('2024/feats.json') || [],
        weaponMasteries: this.loadJson('2024/weapon_masteries.json') || [],
        spells: this.loadJson('2024/spells.json') || [],
        weapons: this.loadJson('2024/weapons.json') || [],
        conditions: this.loadJson('2024/conditions.json') || [],
        languages: this.loadJson('2024/languages.json') || {}
      },
      2014: {
        races: this.loadJson('2014/races.json') || [],
        backgrounds: this.loadJson('2014/backgrounds.json') || [],
        classes: this.loadJson('2014/classes.json') || [],
        subclasses: this.loadJson('2014/subclasses.json') || [],
        feats: this.loadJson('2014/feats.json') || [],
        weaponMasteries: [], // Weapon Masteries are exclusive to 2024
        weapons: this.loadJson('2024/weapons.json') || [],
        conditions: this.loadJson('2024/conditions.json') || [],
        spells: this.loadJson('2014/spells.json') || [],
        languages: {}
      },
      equipment5e: this.loadJson('equipment_dnd5e.json') || {
        source: 'Equipamiento DND 5e.xlsx',
        total: 0,
        categories: [],
        items: []
      }
    };
  }

  reload() {
    this.init();
  }

  cleanText(str) {
    if (typeof str !== 'string') return str;
    return str
      .replace(/([^<\n]+?)\s*<(?:b|strong)>\s*\1\.?\s*<\/(?:b|strong)>/gi, '$1:')
      .replace(/(?:Con un espacio de conjuro de nivel superior\.?:?\s*){2,}/gi, 'Con un espacio de conjuro de nivel superior: ')
      .replace(/(?:A niveles superiores\.?:?\s*){2,}/gi, 'A niveles superiores: ')
      .replace(/<\/?[a-zA-Z][^>]*>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .trim();
  }

  localizeString(obj, locale = 'es') {
    if (!obj) return '';
    if (typeof obj === 'string') return this.cleanText(obj);
    const val = obj[locale] || obj['en'] || obj['es'] || Object.values(obj)[0] || '';
    return this.cleanText(val);
  }

  localizeObject(item, locale = 'es') {
    if (!item || typeof item !== 'object') return item;
    if (Array.isArray(item)) return item.map(i => this.localizeObject(i, locale));
    if ('es' in item || 'en' in item) return this.localizeString(item, locale);

    const result = {};
    for (const [k, v] of Object.entries(item)) {
      if (v && typeof v === 'object' && ('es' in v || 'en' in v)) {
        result[k] = this.localizeString(v, locale);
      } else if (v && typeof v === 'object') {
        result[k] = this.localizeObject(v, locale);
      } else {
        result[k] = v;
      }
    }
    return result;
  }

  getRulesets() {
    return ['2014', '2024'];
  }

  getSpeciesRaces({ ruleset = '2024', locale = 'es', search = '' } = {}) {
    const list = ruleset === '2024' ? this.cache[2024].species : this.cache[2014].races;
    let filtered = list;
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(item => {
        const esName = item.name?.es?.toLowerCase() || '';
        const enName = item.name?.en?.toLowerCase() || '';
        return esName.includes(q) || enName.includes(q);
      });
    }
    return filtered.map(item => this.localizeObject(item, locale));
  }

  getSpeciesRaceById(id, { ruleset = '2024', locale = 'es' } = {}) {
    const list = ruleset === '2024' ? this.cache[2024].species : this.cache[2014].races;
    const item = list.find(r => r.id === id);
    return item ? this.localizeObject(item, locale) : null;
  }

  getBackgrounds({ ruleset = '2024', locale = 'es', search = '' } = {}) {
    const list = this.cache[ruleset]?.backgrounds || [];
    let filtered = list;
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(item => {
        const esName = item.name?.es?.toLowerCase() || '';
        const enName = item.name?.en?.toLowerCase() || '';
        return esName.includes(q) || enName.includes(q);
      });
    }
    return filtered.map(item => this.localizeObject(item, locale));
  }

  getBackgroundById(id, { ruleset = '2024', locale = 'es' } = {}) {
    const list = this.cache[ruleset]?.backgrounds || [];
    const item = list.find(b => b.id === id);
    return item ? this.localizeObject(item, locale) : null;
  }

  getClasses({ ruleset = '2024', locale = 'es', search = '' } = {}) {
    const list = this.cache[ruleset]?.classes || [];
    let filtered = list;
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(item => {
        const esName = item.name?.es?.toLowerCase() || '';
        const enName = item.name?.en?.toLowerCase() || '';
        return esName.includes(q) || enName.includes(q);
      });
    }
    return filtered.map(item => this.localizeObject(item, locale));
  }

  getClassById(id, { ruleset = '2024', locale = 'es' } = {}) {
    const list = this.cache[ruleset]?.classes || [];
    const item = list.find(c => c.id === id);
    return item ? this.localizeObject(item, locale) : null;
  }

  getClassProgression(id, level, { ruleset = '2024', locale = 'es' } = {}) {
    const cls = this.getClassById(id, { ruleset, locale });
    if (!cls || !cls.progression_table) return null;
    if (level) {
      const row = cls.progression_table.find(r => r.level === parseInt(level));
      return row || null;
    }
    return cls.progression_table;
  }

  getSubclasses({ classId, ruleset = '2024', locale = 'es' } = {}) {
    const list = this.cache[ruleset]?.subclasses || [];
    let filtered = list;
    if (classId) {
      filtered = filtered.filter(s => s.class_id === classId);
    }
    return filtered.map(item => this.localizeObject(item, locale));
  }

  getFeats({ ruleset = '2024', category, minLevel, locale = 'es', search = '' } = {}) {
    const list = this.cache[ruleset]?.feats || [];
    let filtered = list;
    if (category) {
      filtered = filtered.filter(f => f.category === category);
    }
    if (minLevel) {
      filtered = filtered.filter(f => (f.level_prerequisite || 1) <= parseInt(minLevel));
    }
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(item => {
        const esName = item.name?.es?.toLowerCase() || '';
        const enName = item.name?.en?.toLowerCase() || '';
        return esName.includes(q) || enName.includes(q);
      });
    }
    return filtered.map(item => this.localizeObject(item, locale));
  }

  getFeatById(id, { ruleset = '2024', locale = 'es' } = {}) {
    const list = this.cache[ruleset]?.feats || [];
    const item = list.find(f => f.id === id);
    return item ? this.localizeObject(item, locale) : null;
  }

  getWeaponMasteries({ locale = 'es', search = '' } = {}) {
    const list = this.cache[2024]?.weaponMasteries || [];
    let filtered = list;
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(item => {
        const esName = item.name?.es?.toLowerCase() || '';
        const enName = item.name?.en?.toLowerCase() || '';
        return esName.includes(q) || enName.includes(q);
      });
    }
    return filtered.map(item => this.localizeObject(item, locale));
  }

  getWeaponMasteryById(id, { locale = 'es' } = {}) {
    const list = this.cache[2024]?.weaponMasteries || [];
    const item = list.find(m => m.id === id);
    return item ? this.localizeObject(item, locale) : null;
  }

  getSpells({ ruleset = '2024', classId, level, school, locale = 'es', search = '' } = {}) {
    const list = this.cache[ruleset]?.spells || [];
    let filtered = list;
    if (classId) {
      filtered = filtered.filter(s => s.classes?.includes(classId));
    }
    if (level !== undefined && level !== null && level !== '') {
      filtered = filtered.filter(s => s.level === parseInt(level));
    }
    if (school) {
      filtered = filtered.filter(s => s.school?.toLowerCase() === school.toLowerCase());
    }
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(item => {
        const esName = item.name?.es?.toLowerCase() || '';
        const enName = item.name?.en?.toLowerCase() || '';
        return esName.includes(q) || enName.includes(q);
      });
    }
    return filtered.map(item => this.localizeObject(item, locale));
  }

  getSpellById(id, { ruleset = '2024', locale = 'es' } = {}) {
    const list = this.cache[ruleset]?.spells || [];
    const item = list.find(s => s.id === id);
    return item ? this.localizeObject(item, locale) : null;
  }

  getLanguages({ ruleset = '2024', locale = 'es' } = {}) {
    const data = this.cache[ruleset]?.languages || {};
    return this.localizeObject(data, locale);
  }

  getWeapons({ locale = 'es', search = '', category = '', mastery = '' } = {}) {
    const list = this.cache[2024]?.weapons || [];
    let filtered = list;
    if (category) {
      filtered = filtered.filter(w => w.category?.toLowerCase() === category.toLowerCase());
    }
    if (mastery) {
      filtered = filtered.filter(w => w.weapon_mastery?.toLowerCase() === mastery.toLowerCase());
    }
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(w => {
        const esName = w.name?.es?.toLowerCase() || '';
        const enName = w.name?.en?.toLowerCase() || '';
        return esName.includes(q) || enName.includes(q);
      });
    }
    return filtered.map(w => this.localizeObject(w, locale));
  }

  getWeaponById(id, { locale = 'es' } = {}) {
    const list = this.cache[2024]?.weapons || [];
    const item = list.find(w => w.id === id);
    return item ? this.localizeObject(item, locale) : null;
  }

  getConditions({ locale = 'es', search = '' } = {}) {
    const list = this.cache[2024]?.conditions || [];
    let filtered = list;
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(c => {
        const esName = c.name?.es?.toLowerCase() || '';
        const enName = c.name?.en?.toLowerCase() || '';
        return esName.includes(q) || enName.includes(q);
      });
    }
    return filtered.map(c => this.localizeObject(c, locale));
  }

  getConditionById(id, { locale = 'es' } = {}) {
    const list = this.cache[2024]?.conditions || [];
    const item = list.find(c => c.id === id);
    return item ? this.localizeObject(item, locale) : null;
  }

  getEquipment5eCatalog() {
    return this.cache.equipment5e || {
      source: 'Equipamiento DND 5e.xlsx',
      total: 0,
      categories: [],
      items: []
    };
  }

  getEquipment5e({ sheet = '', category = '', search = '' } = {}) {
    const catalog = this.getEquipment5eCatalog();
    let filtered = catalog.items || [];
    if (sheet && sheet !== 'all') {
      const sheetLow = String(sheet).toLowerCase();
      filtered = filtered.filter(
        item => item.sheetId === sheetLow || String(item.sheetName || '').toLowerCase() === sheetLow
      );
    }
    if (category && category !== 'all') {
      const catLow = String(category).toLowerCase();
      filtered = filtered.filter(item => String(item.category || '').toLowerCase() === catLow);
    }
    if (search && String(search).trim()) {
      const normalize = (s) =>
        String(s || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase();
      const q = normalize(search.trim());
      filtered = filtered.filter(item => {
        const haystack = normalize(
          `${item.name} ${item.rawName || ''} ${item.category} ${item.sheetName} ${item.cost} ${item.description} ${item.details?.properties || ''} ${item.details?.damage || ''} ${item.details?.packContent || ''}`
        );
        return haystack.includes(q);
      });
    }
    return {
      source: catalog.source,
      categories: catalog.categories || [],
      total: filtered.length,
      items: filtered
    };
  }

  searchAll(query, { ruleset = '2024', locale = 'es' } = {}) {
    if (!query || query.trim().length === 0) return {};
    return {
      species_races: this.getSpeciesRaces({ ruleset, locale, search: query }),
      backgrounds: this.getBackgrounds({ ruleset, locale, search: query }),
      classes: this.getClasses({ ruleset, locale, search: query }),
      feats: this.getFeats({ ruleset, locale, search: query }),
      weapon_masteries: ruleset === '2024' ? this.getWeaponMasteries({ locale, search: query }) : [],
      spells: this.getSpells({ ruleset, locale, search: query })
    };
  }
}

export const dndDb = new DndDatabase();
export default dndDb;

