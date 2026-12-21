// dndRoutes.js
// Express API Router exposing the D&D 5e / 5.5e Compendium
import { Router } from 'express';
import { dndDb } from '../db/dndDatabase.js';

const router = Router();

function getOptions(req) {
  return {
    ruleset: req.query.ruleset === '2014' ? '2014' : '2024',
    locale: req.query.locale === 'en' ? 'en' : 'es',
    search: req.query.q || req.query.search || ''
  };
}

// Rulesets
router.get('/rulesets', (req, res) => {
  res.json({ rulesets: dndDb.getRulesets() });
});

// Species & Races
router.get('/species-races', (req, res) => {
  const options = getOptions(req);
  res.json(dndDb.getSpeciesRaces(options));
});

router.get('/species-races/:id', (req, res) => {
  const options = getOptions(req);
  const item = dndDb.getSpeciesRaceById(req.params.id, options);
  if (!item) return res.status(404).json({ error: 'Species/Race not found' });
  res.json(item);
});

// Backgrounds
router.get('/backgrounds', (req, res) => {
  const options = getOptions(req);
  res.json(dndDb.getBackgrounds(options));
});

router.get('/backgrounds/:id', (req, res) => {
  const options = getOptions(req);
  const item = dndDb.getBackgroundById(req.params.id, options);
  if (!item) return res.status(404).json({ error: 'Background not found' });
  res.json(item);
});

// Classes
router.get('/classes', (req, res) => {
  const options = getOptions(req);
  res.json(dndDb.getClasses(options));
});

router.get('/classes/:id', (req, res) => {
  const options = getOptions(req);
  const item = dndDb.getClassById(req.params.id, options);
  if (!item) return res.status(404).json({ error: 'Class not found' });
  res.json(item);
});

router.get('/classes/:id/progression', (req, res) => {
  const options = getOptions(req);
  const level = req.query.level;
  const progression = dndDb.getClassProgression(req.params.id, level, options);
  if (!progression) return res.status(404).json({ error: 'Progression not found' });
  res.json(progression);
});

// Subclasses
router.get('/subclasses', (req, res) => {
  const options = getOptions(req);
  const classId = req.query.classId || req.query.class;
  res.json(dndDb.getSubclasses({ ...options, classId }));
});

// Feats
router.get('/feats', (req, res) => {
  const options = getOptions(req);
  const category = req.query.category;
  const minLevel = req.query.minLevel;
  res.json(dndDb.getFeats({ ...options, category, minLevel }));
});

router.get('/feats/:id', (req, res) => {
  const options = getOptions(req);
  const item = dndDb.getFeatById(req.params.id, options);
  if (!item) return res.status(404).json({ error: 'Feat not found' });
  res.json(item);
});

// Weapon Masteries (2024 exclusive)
router.get('/weapon-masteries', (req, res) => {
  const options = getOptions(req);
  res.json(dndDb.getWeaponMasteries(options));
});

router.get('/weapon-masteries/:id', (req, res) => {
  const options = getOptions(req);
  const item = dndDb.getWeaponMasteryById(req.params.id, options);
  if (!item) return res.status(404).json({ error: 'Weapon Mastery not found' });
  res.json(item);
});

// Spells
router.get('/spells', (req, res) => {
  const options = getOptions(req);
  const classId = req.query.classId || req.query.class;
  const level = req.query.level;
  const school = req.query.school;
  res.json(dndDb.getSpells({ ...options, classId, level, school }));
});

router.get('/spells/:id', (req, res) => {
  const options = getOptions(req);
  const item = dndDb.getSpellById(req.params.id, options);
  if (!item) return res.status(404).json({ error: 'Spell not found' });
  res.json(item);
});

// Languages
router.get('/languages', (req, res) => {
  const options = getOptions(req);
  res.json(dndDb.getLanguages(options));
});

// Weapons Catalog (with 2024 Weapon Masteries)
router.get('/weapons', (req, res) => {
  const options = getOptions(req);
  const category = req.query.category || '';
  const mastery = req.query.mastery || '';
  res.json(dndDb.getWeapons({ ...options, category, mastery }));
});

router.get('/weapons/:id', (req, res) => {
  const options = getOptions(req);
  const item = dndDb.getWeaponById(req.params.id, options);
  if (!item) return res.status(404).json({ error: 'Weapon not found' });
  res.json(item);
});

// Conditions
router.get('/conditions', (req, res) => {
  const options = getOptions(req);
  res.json(dndDb.getConditions(options));
});

router.get('/conditions/:id', (req, res) => {
  const options = getOptions(req);
  const item = dndDb.getConditionById(req.params.id, options);
  if (!item) return res.status(404).json({ error: 'Condition not found' });
  res.json(item);
});

// D&D 5e Full Equipment Catalog (Equipamiento DND 5e.xlsx)
router.get('/equipment-5e', (req, res) => {
  const sheet = req.query.sheet || '';
  const category = req.query.category || '';
  const search = req.query.q || req.query.search || '';
  res.json(dndDb.getEquipment5e({ sheet, category, search }));
});

// Full Search
router.get('/search', (req, res) => {
  const options = getOptions(req);
  const query = req.query.q || req.query.query || '';
  res.json(dndDb.searchAll(query, options));
});

export default router;

