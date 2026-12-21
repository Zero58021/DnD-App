import { useState, lazy, Suspense } from 'react';
import { LocalInput, LocalTextarea } from './SharedInputs';
import { identifyClassId } from '../utils/levelUpHelper';
import { triggerQuickDiceRoll, extractSignedInt } from '../socketClient';
import { getTheme } from '../utils/themeConfig';
import { cleanHtmlText, cleanHigherLevelsText, rollInspirationExtra } from '../utils/textUtils';

const CompendiumModal = lazy(() => import('./CompendiumModal'));

const SCHOOL_ES_MAP = {
  abjuration: 'Abjuración',
  conjuration: 'Conjuración',
  divination: 'Adivinación',
  enchantment: 'Encantamiento',
  evocation: 'Evocación',
  illusion: 'Ilusión',
  necromancy: 'Nigromancia',
  transmutation: 'Transmutación'
};

const MAGIC_SCHOOLS = [
  'Abjuración',
  'Adivinación',
  'Conjuración',
  'Encantamiento',
  'Evocación',
  'Ilusión',
  'Nigromancia',
  'Transmutación'
];

const SPELL_ABILITY_MAP = {
  int: 'inteligencia', inteligencia: 'inteligencia',
  sab: 'sabiduria', wis: 'sabiduria', sabiduria: 'sabiduria', 'sabiduría': 'sabiduria',
  car: 'carisma', cha: 'carisma', carisma: 'carisma',
  bel: 'belleza', belleza: 'belleza',
  con: 'constitucion', constitucion: 'constitucion', 'constitución': 'constitucion',
  fue: 'fuerza', str: 'fuerza', fuerza: 'fuerza',
  des: 'destreza', dex: 'destreza', destreza: 'destreza'
};

export default function Spellbook({ player, updatePlayer, theme, inputBgClass, isForeignProfile, tBorder, tText, tBg, tBgHover }) {

  const ensureMagic = () => {
    if (!player.magic) {
      return {
        spell_class: '',
        spell_ability: '',
        spell_save_dc: 10,
        spell_attack_bonus: '+2',
        spells: {
          0: [],
          1: { slots_max: 0, slots_expended: 0, list: [] },
          2: { slots_max: 0, slots_expended: 0, list: [] },
          3: { slots_max: 0, slots_expended: 0, list: [] },
          4: { slots_max: 0, slots_expended: 0, list: [] },
          5: { slots_max: 0, slots_expended: 0, list: [] },
          6: { slots_max: 0, slots_expended: 0, list: [] },
          7: { slots_max: 0, slots_expended: 0, list: [] },
          8: { slots_max: 0, slots_expended: 0, list: [] },
          9: { slots_max: 0, slots_expended: 0, list: [] },
        }
      };
    }
    const magic = { ...player.magic };
    if (!magic.spells) magic.spells = {};
    if (!magic.spells[0]) magic.spells[0] = [];
    for (let i = 1; i <= 9; i++) {
      if (!magic.spells[i]) magic.spells[i] = { slots_max: 0, slots_expended: 0, list: [] };
    }
    return magic;
  };

  const magic = ensureMagic();
  const [newSpells, setNewSpells] = useState({});
  const [editingSpell, setEditingSpell] = useState(null); // { level, index, spell }
  const [compendiumOpen, setCompendiumOpen] = useState(false);

  const addCompendiumSpell = (spell) => {
    if (!spell) return;
    const lvl = spell.level !== undefined ? spell.level : 1;
    const updatedSpells = { ...magic.spells };
    const rawDesc = cleanHtmlText(spell.description?.es || spell.description || '');
    const rawHigher = cleanHigherLevelsText(spell.higher_levels?.es || spell.higher_levels || '');
    const combinedDesc = rawHigher && !rawDesc.includes(rawHigher)
      ? `${rawDesc}\n\nA niveles superiores: ${rawHigher}`.trim()
      : rawDesc;

    const spellName = cleanHtmlText(spell.name?.es || spell.name || 'Conjuro');
    const matDesc = cleanHtmlText(spell.components?.material_description || '');
    const baseComps = `${spell.components?.verbal ? 'V, ' : ''}${spell.components?.somatic ? 'S, ' : ''}${spell.components?.material ? 'M' : ''}`.replace(/,\s*$/, '') || 'V, S';
    const compsWithMat = spell.components?.material && matDesc ? `${baseComps} (${matDesc})` : baseComps;

    const newEntry = {
      name: spellName,
      prepared: true,
      desc: combinedDesc,
      casting_time: cleanHtmlText(spell.casting_time?.es || spell.casting_time || '1 Acción'),
      range: cleanHtmlText(spell.range?.es || spell.range || 'Toque'),
      components: compsWithMat,
      duration: cleanHtmlText(spell.duration?.es || spell.duration || 'Instantáneo'),
      concentration: Boolean(spell.concentration),
      ritual: Boolean(spell.ritual),
      school: SCHOOL_ES_MAP[(spell.school || '').toLowerCase()] || spell.school || 'Evocación'
    };

    if (lvl === 0) {
      const currentList = Array.isArray(updatedSpells[0]) ? updatedSpells[0] : [];
      if (currentList.some(sp => String(sp?.name || '').toLowerCase() === spellName.toLowerCase())) return;
      updatedSpells[0] = [...currentList, newEntry];
    } else {
      const currentLevelData = updatedSpells[lvl] || { slots_max: 0, slots_expended: 0, list: [] };
      const currentList = Array.isArray(currentLevelData.list) ? currentLevelData.list : [];
      if (currentList.some(sp => String(sp?.name || '').toLowerCase() === spellName.toLowerCase())) return;
      updatedSpells[lvl] = { ...currentLevelData, list: [...currentList, newEntry] };
    }

    handleMagicChange('spells', updatedSpells);
  };

  const effectiveReadOnly = Boolean(isForeignProfile);
  const effectiveReadOnlyClass = effectiveReadOnly ? "pointer-events-none opacity-70" : "";

  const isWarlock = Boolean(
    (player?.clase && /bruj|warlock/i.test(player.clase)) ||
    (magic?.spell_class && /bruj|warlock/i.test(magic.spell_class))
  );

  const isMonk = Boolean(
    (player?.clase && /monje|monk/i.test(player.clase)) ||
    (magic?.spell_class && /monje|monk/i.test(magic.spell_class))
  );

  const resolveSpellAttrId = (abilityStr) => {
    const clean = String(abilityStr || '').trim().toLowerCase();
    if (SPELL_ABILITY_MAP[clean]) return SPELL_ABILITY_MAP[clean];
    const classId = identifyClassId(player?.clase || magic.spell_class);
    if (['cleric', 'druid', 'ranger', 'monk'].includes(classId)) return 'sabiduria';
    if (['bard', 'paladin', 'sorcerer', 'warlock'].includes(classId)) return 'carisma';
    return 'inteligencia';
  };

  const getAttrMod = (attrId) => {
    if (attrId === 'belleza') {
      const raw = player?.atributos?.belleza?.score;
      const score = raw !== undefined && raw !== null && raw !== '' ? parseInt(raw) : 50;
      return Math.floor(((isNaN(score) ? 50 : score) - 50) / 10);
    }
    const score = parseInt(player?.atributos?.[attrId]?.score ?? 10);
    return Math.floor(((isNaN(score) ? 10 : score) - 10) / 2);
  };

  const spellAttrId = resolveSpellAttrId(magic.spell_ability);
  const spellAttrMod = getAttrMod(spellAttrId);
  const profBonusNum = parseInt(String(player?.prof_bonus || '+2').replace(/[^0-9-]/g, '')) || 0;
  const eqSpellDcDelta = Number(player?.equipment_passive_state?.spellDcDelta) || 0;
  const eqSpellAtkDelta = Number(player?.equipment_passive_state?.spellAttackDelta) || 0;
  const suggestedDC = 8 + profBonusNum + spellAttrMod + eqSpellDcDelta;
  const suggestedAtkNum = profBonusNum + spellAttrMod + eqSpellAtkDelta;
  const suggestedAtk = suggestedAtkNum >= 0 ? `+${suggestedAtkNum}` : String(suggestedAtkNum);

  const rollSpellAttack = () => {
    if (!player) return;
    const d20 = Math.floor(Math.random() * 20) + 1;
    const baseMod = extractSignedInt(magic.spell_attack_bonus || suggestedAtk, 0);
    const insp = rollInspirationExtra(player.inspiracion, true);
    const totalMod = baseMod + insp.flat;
    const total = d20 + totalMod + insp.rolledDice.reduce((s, d) => s + d.value, 0);
    const inspSuffix = insp.hasAny ? ` + Insp ${insp.label}` : '';
    triggerQuickDiceRoll({
      playerName: player.name,
      totalValue: total,
      dice: [{ sides: 20, value: d20 }, ...insp.rolledDice],
      mod: totalMod,
      label: `✨ Ataque de Conjuro (${totalMod >= 0 ? '+' + totalMod : totalMod}${inspSuffix})`,
      avatar: player.avatar,
      group: player.group || 'Grupo Principal'
    });
  };

  const handleMagicChange = (field, value) => {
    updatePlayer({ ...player, magic: { ...magic, [field]: value } });
  };

  const handleSpellLevelChange = (level, field, value) => {
    const currentLvl = magic.spells[level] || { slots_max: 0, slots_expended: 0, list: [] };
    const nextLvl = { ...currentLvl, [field]: value };
    if (field === 'slots_max') {
      const safeMax = Math.max(0, Number(value) || 0);
      nextLvl.slots_max = safeMax;
      nextLvl.slots_expended = Math.min(Math.max(0, nextLvl.slots_expended || 0), safeMax);
    } else if (field === 'slots_expended') {
      const safeMax = Math.max(0, nextLvl.slots_max || 0);
      nextLvl.slots_expended = Math.min(Math.max(0, Number(value) || 0), safeMax);
    }
    const updatedSpells = {
      ...magic.spells,
      [level]: nextLvl
    };
    handleMagicChange('spells', updatedSpells);
  };

  const addSpell = (level) => {
    const name = (newSpells[level] || '').trim();
    if (!name) return;

    const updatedSpells = { ...magic.spells };
    const newEntry = {
      name,
      prepared: false,
      desc: '',
      casting_time: '1 Acción',
      range: '30 pies',
      components: 'V, S',
      duration: 'Instantáneo',
      concentration: false,
      ritual: false,
      school: 'Evocación'
    };

    if (level === 0) {
      const currentList = Array.isArray(updatedSpells[0]) ? updatedSpells[0] : [];
      updatedSpells[0] = [...currentList, newEntry];
    } else {
      const currentLevelData = updatedSpells[level] || { slots_max: 0, slots_expended: 0, list: [] };
      const currentList = Array.isArray(currentLevelData.list) ? currentLevelData.list : [];
      updatedSpells[level] = { ...currentLevelData, list: [...currentList, newEntry] };
    }

    handleMagicChange('spells', updatedSpells);
    setNewSpells({ ...newSpells, [level]: '' });
  };

  const updateSpell = (level, index, field, value) => {
    const updatedSpells = { ...magic.spells };
    if (level === 0) {
      const listCopy = Array.isArray(magic.spells[0]) ? [...magic.spells[0]] : [];
      if (!listCopy[index]) return;
      listCopy[index] = { ...listCopy[index], [field]: value };
      updatedSpells[0] = listCopy;
    } else {
      const currentLvl = magic.spells[level] || { slots_max: 0, slots_expended: 0, list: [] };
      const listCopy = Array.isArray(currentLvl.list) ? [...currentLvl.list] : [];
      if (!listCopy[index]) return;
      listCopy[index] = { ...listCopy[index], [field]: value };
      updatedSpells[level] = { ...currentLvl, list: listCopy };
    }
    handleMagicChange('spells', updatedSpells);

    if (editingSpell && editingSpell.level === level && editingSpell.index === index) {
      setEditingSpell(prev => ({
        ...prev,
        spell: { ...prev.spell, [field]: value }
      }));
    }
  };

  const removeSpell = (level, index) => {
    const updatedSpells = { ...magic.spells };
    if (level === 0) {
      const listCopy = Array.isArray(magic.spells[0]) ? magic.spells[0].filter((_, i) => i !== index) : [];
      updatedSpells[0] = listCopy;
    } else {
      const currentLvl = magic.spells[level] || { slots_max: 0, slots_expended: 0, list: [] };
      const listCopy = Array.isArray(currentLvl.list) ? currentLvl.list.filter((_, i) => i !== index) : [];
      updatedSpells[level] = { ...currentLvl, list: listCopy };
    }
    handleMagicChange('spells', updatedSpells);
    if (editingSpell && editingSpell.level === level && editingSpell.index === index) {
      setEditingSpell(null);
    }
  };

  const tConf = getTheme(theme);
  const bgPanelClass = tConf.panelClass;
  const subPanelClass = tConf.subPanelClass;
  const tSoftBg = tConf.accentSoftBg;
  const modalClass = tConf.modalClass;
  const isLight = tConf.isLight;
  const optionStyle = isLight
    ? { backgroundColor: '#ffffff', color: '#1c1917' }
    : { backgroundColor: '#18181b', color: '#f4f4f5' };
  const optionClass = isLight
    ? 'bg-white text-stone-900 font-sans'
    : 'bg-neutral-900 text-neutral-100 font-sans';

  const renderSpellList = (level, title) => {
    const isCantrip = level === 0;
    const spellData = isCantrip ? magic.spells[0] : magic.spells[level];
    const list = isCantrip ? spellData : (spellData?.list || []);

    return (
      <div className={`p-4 rounded-xl border backdrop-blur-sm flex flex-col ${bgPanelClass}`}>

        {/* Header Nivel */}
        <div className={`flex justify-between items-center mb-4 border-b pb-2 ${tConf.accentBorderSubtle}`}>
          <h3 className={`text-sm font-bold uppercase tracking-wider ${tText}`}>{title}</h3>
          {!isCantrip && (
            <div className="flex gap-4 text-xs font-bold items-center">
              <div className="flex flex-col items-center">
                <span className="opacity-50 text-[10px] mb-1">TOTALES</span>
                <div className="flex items-center gap-1">
                  {!effectiveReadOnly && (
                    <button
                      onClick={() => handleSpellLevelChange(level, 'slots_max', Math.max(0, (spellData.slots_max || 0) - 1))}
                      className="w-5 h-5 flex items-center justify-center rounded bg-red-500/20 text-red-500 hover:bg-red-500/40 hover:text-white transition-colors font-bold text-xs"
                    >-</button>
                  )}
                  <LocalInput
                    type="number"
                    min="0"
                    value={spellData.slots_max}
                    onChange={e => handleSpellLevelChange(level, 'slots_max', Math.max(0, parseInt(e.target.value) || 0))}
                    className={`w-10 text-center rounded border focus:outline-none ${inputBgClass} ${effectiveReadOnly ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}`}
                    readOnly={effectiveReadOnly}
                  />
                  {!effectiveReadOnly && (
                    <button
                      onClick={() => handleSpellLevelChange(level, 'slots_max', (spellData.slots_max || 0) + 1)}
                      className="w-5 h-5 flex items-center justify-center rounded bg-green-500/20 text-green-500 hover:bg-green-500/40 hover:text-white transition-colors font-bold text-xs"
                    >+</button>
                  )}
                </div>
              </div>
              <div className="flex flex-col items-center">
                <span className="opacity-50 text-[10px] mb-1">GASTADOS</span>
                <div className="flex items-center gap-1">
                  {!effectiveReadOnly && (
                    <button
                      onClick={() => handleSpellLevelChange(level, 'slots_expended', Math.max(0, (spellData.slots_expended || 0) - 1))}
                      className="w-5 h-5 flex items-center justify-center rounded bg-red-500/20 text-red-500 hover:bg-red-500/40 hover:text-white transition-colors font-bold text-xs"
                    >-</button>
                  )}
                  <LocalInput
                    type="number"
                    min="0"
                    max={spellData.slots_max || 0}
                    value={spellData.slots_expended}
                    onChange={e => handleSpellLevelChange(level, 'slots_expended', Math.min(spellData.slots_max || 0, Math.max(0, parseInt(e.target.value) || 0)))}
                    className={`w-10 text-center rounded border focus:outline-none ${inputBgClass} ${effectiveReadOnly ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}`}
                    readOnly={effectiveReadOnly}
                  />
                  {!effectiveReadOnly && (
                    <button
                      onClick={() => handleSpellLevelChange(level, 'slots_expended', Math.min(spellData.slots_max || 0, (spellData.slots_expended || 0) + 1))}
                      className="w-5 h-5 flex items-center justify-center rounded bg-green-500/20 text-green-500 hover:bg-green-500/40 hover:text-white transition-colors font-bold text-xs"
                    >+</button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Lista de hechizos */}
        <div className="flex-1 space-y-1 mb-2">
          {list.map((spell, idx) => (
            <div key={idx} className="flex flex-col border-b border-current/10">
              <div className="flex items-center gap-1.5 py-1">
                <LocalInput
                  type="checkbox"
                  checked={spell.prepared || false}
                  onChange={e => updateSpell(level, idx, 'prepared', e.target.checked)}
                  className={`w-4 h-4 rounded-full appearance-none border-2 checked:bg-current cursor-pointer transition-colors ${tBorder} ${tText} ${effectiveReadOnly ? 'pointer-events-none opacity-70' : ''}`}
                  readOnly={effectiveReadOnly}
                  title={spell.prepared ? "Preparado" : "No preparado"}
                />

                <button
                  onClick={() => setEditingSpell({ level, index: idx, spell })}
                  className="text-sm opacity-60 hover:opacity-100 px-1 cursor-pointer transition-opacity"
                  title="Ver y editar detalles del conjuro"
                >
                  📖
                </button>

                <div className="flex-1 flex items-center gap-1.5 min-w-0">
                  <LocalInput
                    type="text"
                    value={spell.name}
                    onChange={e => updateSpell(level, idx, 'name', e.target.value)}
                    className={`flex-1 bg-transparent border-none focus:outline-none focus:ring-1 text-sm font-medium ${effectiveReadOnly ? 'pointer-events-none' : ''}`}
                    readOnly={effectiveReadOnly}
                  />

                  {spell.concentration && (
                    <span className={`text-[10px] px-1 py-0.2 rounded font-bold flex-shrink-0 ${tSoftBg}`} title="Concentración">
                      C
                    </span>
                  )}
                  {spell.ritual && (
                    <span className={`text-[10px] px-1 py-0.2 rounded font-bold flex-shrink-0 ${tSoftBg}`} title="Ritual">
                      R
                    </span>
                  )}
                  {!isCantrip && (spell.innate || (spell.free_casts_long_rest || 0) > 0) && (() => {
                    const maxFree = spell.free_casts_long_rest || 1;
                    const expendedFree = spell.free_casts_expended || 0;
                    const remainingFree = Math.max(0, maxFree - expendedFree);
                    return (
                      <button
                        type="button"
                        disabled={effectiveReadOnly}
                        onClick={() => updateSpell(level, idx, 'free_casts_expended', remainingFree > 0 ? maxFree : 0)}
                        className={`text-[10px] px-1.5 py-0.5 rounded font-bold border flex-shrink-0 transition-colors cursor-pointer ${
                          remainingFree > 0
                            ? tSoftBg
                            : `${subPanelClass} opacity-60 hover:opacity-90`
                        }`}
                        title={remainingFree > 0 ? 'Clic para gastar el uso diario gratuito (se recarga en Descanso Largo)' : 'Uso innato gastado (clic para restaurar)'}
                      >
                        {remainingFree > 0 ? `✨ ${remainingFree}/${maxFree} Gratis` : `💤 0/${maxFree} Innato`}
                      </button>
                    );
                  })()}
                  {spell.school && (
                    <span className="text-[10px] opacity-60 flex-shrink-0 truncate max-w-[70px]">
                      {spell.school}
                    </span>
                  )}
                </div>

                {!effectiveReadOnly && (
                  <button onClick={() => removeSpell(level, idx)} className="text-red-500 hover:text-red-400 opacity-50 hover:opacity-100 text-xs font-bold px-2 py-1">✖</button>
                )}
              </div>
            </div>
          ))}
          {list.length === 0 && (
            <div className="text-xs opacity-40 italic py-2 text-center">Sin conjuros aprendidos</div>
          )}
        </div>

        {/* Añadir Hechizo */}
        {!effectiveReadOnly && (
          <div className="flex gap-2 mt-auto">
            <input
              type="text"
              value={newSpells[level] || ''}
              onChange={e => setNewSpells({ ...newSpells, [level]: e.target.value })}
              onKeyDown={e => e.key === 'Enter' && addSpell(level)}
              placeholder="Añadir conjuro..."
              className={`flex-1 text-xs px-2 py-1 rounded border focus:outline-none ${inputBgClass}`}
            />
            <button onClick={() => addSpell(level)} className={`px-3 ${tBg} font-bold rounded ${tBgHover}`}>+</button>
          </div>
        )}

      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 md:space-y-8 mt-6">

      {/* Encabezado Mágico (Top Row) */}
      <div className={`p-4 rounded-xl border backdrop-blur-sm shadow-md grid grid-cols-1 md:grid-cols-4 gap-4 ${bgPanelClass} ${effectiveReadOnlyClass}`}>
        <div>
          <label className="block text-xs uppercase tracking-wider mb-1 opacity-70 font-bold">Clase Lanzadora</label>
          <LocalInput
            type="text"
            value={magic.spell_class}
            onChange={e => handleMagicChange('spell_class', e.target.value)}
            className={`w-full rounded p-2 text-sm focus:outline-none border ${inputBgClass}`}
            placeholder="Mago, Clérigo..."
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider mb-1 opacity-70 font-bold">Caract. de Lanzamiento</label>
          <LocalInput
            type="text"
            value={magic.spell_ability}
            onChange={e => {
              const val = e.target.value;
              const clean = String(val || '').trim().toLowerCase();
              if (SPELL_ABILITY_MAP[clean]) {
                const mod = getAttrMod(SPELL_ABILITY_MAP[clean]);
                const dc = 8 + profBonusNum + mod;
                const atkNum = profBonusNum + mod;
                const atk = atkNum >= 0 ? `+${atkNum}` : String(atkNum);
                updatePlayer({
                  ...player,
                  magic: { ...magic, spell_ability: val, spell_save_dc: dc, spell_attack_bonus: atk }
                });
              } else {
                handleMagicChange('spell_ability', val);
              }
            }}
            className={`w-full rounded p-2 text-sm focus:outline-none border ${inputBgClass}`}
            placeholder="INT, SAB, CAR, BEL..."
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1 gap-1">
            <label className="block text-xs uppercase tracking-wider opacity-70 font-bold truncate">CD Salvación Conjuros</label>
            {!effectiveReadOnly && (
              <button
                type="button"
                onClick={() => updatePlayer({ ...player, magic: { ...magic, spell_save_dc: suggestedDC, spell_attack_bonus: suggestedAtk } })}
                className={`text-[10px] px-1.5 py-0.5 rounded font-bold whitespace-nowrap transition-colors ${tSoftBg}`}
                title={`Calcular automáticamente según ${spellAttrId.toUpperCase()} y competencia`}
              >
                ⚡ Auto ({suggestedDC} / {suggestedAtk})
              </button>
            )}
          </div>
          <LocalInput
            type="number"
            value={magic.spell_save_dc}
            onChange={e => handleMagicChange('spell_save_dc', parseInt(e.target.value) || 0)}
            className={`w-full rounded p-2 text-sm font-bold focus:outline-none border ${inputBgClass}`}
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider mb-1 opacity-70 font-bold">Bonif. Ataque de Conjuro</label>
          <div className="flex items-center gap-1.5">
            <LocalInput
              type="text"
              value={magic.spell_attack_bonus}
              onChange={e => handleMagicChange('spell_attack_bonus', e.target.value)}
              className={`flex-1 min-w-0 rounded p-2 text-sm font-bold focus:outline-none border ${inputBgClass}`}
              placeholder="+5"
            />
            {!effectiveReadOnly && (
              <button
                type="button"
                onClick={rollSpellAttack}
                className={`px-2.5 py-2 rounded text-xs font-bold transition-colors active:scale-95 flex-shrink-0 cursor-pointer ${tSoftBg}`}
                title={`🎲 Tirar Ataque de Conjuro (1d20 ${magic.spell_attack_bonus || suggestedAtk})`}
              >
                🎲 Tirar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Botón Compendio de Conjuros Oficial */}
      {!effectiveReadOnly && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setCompendiumOpen(true)}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm flex items-center gap-2 transition-colors ${tBg} ${tBgHover}`}
          >
            <span>📖</span> Buscar en Compendio de Conjuros (339+ Oficiales)
          </button>
        </div>
      )}

      {/* Espacios de Conjuro de Brujo (Magia de Pacto) - Solo si la clase es Brujo */}
      {isWarlock && (
        <div className={`p-4 md:p-5 rounded-xl border-2 ${tBorder} backdrop-blur-sm shadow-sm ${bgPanelClass} ${effectiveReadOnlyClass}`}>
          <div className={`flex flex-col md:flex-row md:items-center justify-between gap-3 border-b ${tConf.accentBorderSubtle} pb-3 mb-4`}>
            <div>
              <h3 className={`text-base font-bold font-serif ${tText} flex items-center gap-2`}>
                <span>🔮</span> Espacios de Magia de Pacto (Brujo)
              </h3>
              <p className="text-xs opacity-70 mt-0.5">
                Todos tus espacios de brujo son del mismo nivel y se recargan por completo tras un Descanso Corto (1h).
              </p>
            </div>
            {!effectiveReadOnly && (
              <button
                type="button"
                onClick={() => handleMagicChange('pact_slots_expended', 0)}
                className={`self-start md:self-auto text-xs font-bold px-3 py-1.5 rounded-lg transition-colors shadow-sm ${tSoftBg}`}
                title="Recuperar todos los espacios de pacto"
              >
                ✨ Recuperar Espacios
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Espacios Totales */}
            <div className={`flex items-center justify-between p-3 rounded-lg border ${subPanelClass}`}>
              <div className="flex flex-col">
                <span className={`text-xs font-bold ${tText} uppercase tracking-wider`}>Espacios Totales</span>
                <span className="text-[10px] opacity-65">Capacidad máxima</span>
              </div>
              <div className="flex items-center gap-1.5">
                {!effectiveReadOnly && (
                  <button
                    type="button"
                    onClick={() => handleMagicChange('pact_slots_max', Math.max(0, (magic.pact_slots_max ?? 2) - 1))}
                    className="w-7 h-7 flex items-center justify-center rounded bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition-colors font-bold text-sm"
                  >-</button>
                )}
                <LocalInput
                  type="number"
                  value={magic.pact_slots_max ?? 2}
                  onChange={e => handleMagicChange('pact_slots_max', Math.max(0, parseInt(e.target.value) || 0))}
                  className={`w-12 text-center rounded p-1 font-bold text-base border ${inputBgClass}`}
                  readOnly={effectiveReadOnly}
                />
                {!effectiveReadOnly && (
                  <button
                    type="button"
                    onClick={() => handleMagicChange('pact_slots_max', (magic.pact_slots_max ?? 2) + 1)}
                    className="w-7 h-7 flex items-center justify-center rounded bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-white transition-colors font-bold text-sm"
                  >+</button>
                )}
              </div>
            </div>

            {/* Espacios Gastados */}
            <div className={`flex items-center justify-between p-3 rounded-lg border ${subPanelClass}`}>
              <div className="flex flex-col">
                <span className={`text-xs font-bold ${tText} uppercase tracking-wider`}>Espacios Gastados</span>
                <span className="text-[10px] opacity-65">
                  {Math.max(0, (magic.pact_slots_max ?? 2) - (magic.pact_slots_expended ?? 0))} disponibles
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {!effectiveReadOnly && (
                  <button
                    type="button"
                    onClick={() => handleMagicChange('pact_slots_expended', Math.max(0, (magic.pact_slots_expended ?? 0) - 1))}
                    className="w-7 h-7 flex items-center justify-center rounded bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition-colors font-bold text-sm"
                  >-</button>
                )}
                <LocalInput
                  type="number"
                  min="0"
                  max={magic.pact_slots_max ?? 2}
                  value={magic.pact_slots_expended ?? 0}
                  onChange={e => handleMagicChange('pact_slots_expended', Math.min(magic.pact_slots_max ?? 2, Math.max(0, parseInt(e.target.value) || 0)))}
                  className={`w-12 text-center rounded p-1 font-bold text-base border ${inputBgClass}`}
                  readOnly={effectiveReadOnly}
                />
                {!effectiveReadOnly && (
                  <button
                    type="button"
                    onClick={() => handleMagicChange('pact_slots_expended', Math.min(magic.pact_slots_max ?? 2, (magic.pact_slots_expended ?? 0) + 1))}
                    className="w-7 h-7 flex items-center justify-center rounded bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-white transition-colors font-bold text-sm"
                  >+</button>
                )}
              </div>
            </div>

            {/* Nivel de los Espacios */}
            <div className={`flex items-center justify-between p-3 rounded-lg border ${subPanelClass}`}>
              <div className="flex flex-col">
                <span className={`text-xs font-bold ${tText} uppercase tracking-wider`}>Nivel de Ranura</span>
                <span className="text-[10px] opacity-65">Poder de lanzamiento</span>
              </div>
              <select
                value={magic.pact_slot_level || '1º Nivel'}
                onChange={e => handleMagicChange('pact_slot_level', e.target.value)}
                disabled={effectiveReadOnly}
                className={`rounded p-1.5 text-xs font-bold border focus:outline-none ${inputBgClass} ${isLight ? '[color-scheme:light]' : '[color-scheme:dark]'} ${effectiveReadOnly ? 'opacity-70 pointer-events-none' : ''}`}
              >
                <option value="1º Nivel" style={optionStyle} className={optionClass}>1º Nivel</option>
                <option value="2º Nivel" style={optionStyle} className={optionClass}>2º Nivel</option>
                <option value="3º Nivel" style={optionStyle} className={optionClass}>3º Nivel</option>
                <option value="4º Nivel" style={optionStyle} className={optionClass}>4º Nivel</option>
                <option value="5º Nivel" style={optionStyle} className={optionClass}>5º Nivel</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Puntos de Ki (Monje) - Solo si la clase es Monje */}
      {isMonk && (
        <div className={`p-4 md:p-5 rounded-xl border-2 ${tBorder} backdrop-blur-sm shadow-sm ${bgPanelClass} ${effectiveReadOnlyClass}`}>
          <div className={`flex flex-col md:flex-row md:items-center justify-between gap-3 border-b ${tConf.accentBorderSubtle} pb-3 mb-4`}>
            <div>
              <h3 className={`text-base font-bold font-serif ${tText} flex items-center gap-2`}>
                <span>☯️</span> Puntos de Ki (Monje)
              </h3>
              <p className="text-xs opacity-70 mt-0.5">
                Flujo de energía marcial y espiritual. Se restablecen completamente tras un Descanso Corto (1h) o Descanso Largo.
              </p>
            </div>
            {!effectiveReadOnly && (
              <button
                type="button"
                onClick={() => {
                  const maxKi = Number(magic.ki_max) > 0 ? Number(magic.ki_max) : (parseInt(player.nivel, 10) || 1);
                  updatePlayer({ ...player, magic: { ...magic, ki_current: maxKi, ki_max: maxKi }, ki_current: maxKi, ki_max: maxKi });
                }}
                className={`self-start md:self-auto text-xs font-bold px-3 py-1.5 rounded-lg transition-colors shadow-sm ${tSoftBg}`}
                title="Restaurar todos los puntos de Ki"
              >
                🧘 Meditar / Restaurar Ki
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Ki Máximo */}
            <div className={`flex items-center justify-between p-3 rounded-lg border ${subPanelClass}`}>
              <div className="flex flex-col">
                <span className={`text-xs font-bold ${tText} uppercase tracking-wider`}>Ki Máximo</span>
                <span className="text-[10px] opacity-65">Igual a tu nivel de Monje</span>
              </div>
              <div className="flex items-center gap-1.5">
                {!effectiveReadOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      const curMax = Number(magic.ki_max) > 0 ? Number(magic.ki_max) : (parseInt(player.nivel, 10) || 1);
                      const newMax = Math.max(0, curMax - 1);
                      handleMagicChange('ki_max', newMax);
                    }}
                    className="w-7 h-7 flex items-center justify-center rounded bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition-colors font-bold text-sm"
                  >-</button>
                )}
                <LocalInput
                  type="number"
                  value={Number(magic.ki_max) > 0 ? magic.ki_max : (parseInt(player.nivel, 10) || 1)}
                  onChange={e => handleMagicChange('ki_max', Math.max(0, parseInt(e.target.value) || 0))}
                  className={`w-14 text-center rounded p-1 font-bold text-base border ${inputBgClass}`}
                  readOnly={effectiveReadOnly}
                />
                {!effectiveReadOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      const curMax = Number(magic.ki_max) > 0 ? Number(magic.ki_max) : (parseInt(player.nivel, 10) || 1);
                      handleMagicChange('ki_max', curMax + 1);
                    }}
                    className="w-7 h-7 flex items-center justify-center rounded bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-white transition-colors font-bold text-sm"
                  >+</button>
                )}
              </div>
            </div>

            {/* Ki Actual Disponible */}
            <div className={`flex items-center justify-between p-3 rounded-lg border ${subPanelClass}`}>
              <div className="flex flex-col">
                <span className={`text-xs font-bold ${tText} uppercase tracking-wider`}>Ki Disponible</span>
                <span className="text-[10px] opacity-65">
                  {magic.ki_current ?? 0} de {Number(magic.ki_max) > 0 ? magic.ki_max : (parseInt(player.nivel, 10) || 1)} puntos
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {!effectiveReadOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      const newCur = Math.max(0, (magic.ki_current ?? 0) - 1);
                      handleMagicChange('ki_current', newCur);
                    }}
                    className="w-7 h-7 flex items-center justify-center rounded bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition-colors font-bold text-sm"
                    title="Gastar 1 punto de Ki"
                  >-</button>
                )}
                <LocalInput
                  type="number"
                  min="0"
                  max={Number(magic.ki_max) > 0 ? Number(magic.ki_max) : (parseInt(player.nivel, 10) || 1)}
                  value={magic.ki_current ?? 0}
                  onChange={e => {
                    const maxKi = Number(magic.ki_max) > 0 ? Number(magic.ki_max) : (parseInt(player.nivel, 10) || 1);
                    handleMagicChange('ki_current', Math.min(maxKi, Math.max(0, parseInt(e.target.value) || 0)));
                  }}
                  className={`w-14 text-center rounded p-1 font-black text-lg ${tText} border ${inputBgClass}`}
                  readOnly={effectiveReadOnly}
                />
                {!effectiveReadOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      const maxKi = Number(magic.ki_max) > 0 ? Number(magic.ki_max) : (parseInt(player.nivel, 10) || 1);
                      const newCur = Math.min(maxKi, (magic.ki_current ?? 0) + 1);
                      handleMagicChange('ki_current', newCur);
                    }}
                    className="w-7 h-7 flex items-center justify-center rounded bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-white transition-colors font-bold text-sm"
                    title="Recuperar 1 punto de Ki"
                  >+</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Grid de Hechizos por Niveles */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {renderSpellList(0, 'Trucos (Nivel 0)')}
        {renderSpellList(1, 'Nivel 1')}
        {renderSpellList(2, 'Nivel 2')}
        {renderSpellList(3, 'Nivel 3')}
        {renderSpellList(4, 'Nivel 4')}
        {renderSpellList(5, 'Nivel 5')}
        {renderSpellList(6, 'Nivel 6')}
        {renderSpellList(7, 'Nivel 7')}
        {renderSpellList(8, 'Nivel 8')}
        {renderSpellList(9, 'Nivel 9')}
      </div>

      {/* Modal de Detalles del Conjuro */}
      {editingSpell && (
        <div className="fixed inset-0 z-[99999] bg-black/75 flex justify-center items-center backdrop-blur-sm p-4 animate-in fade-in duration-200" onClick={() => setEditingSpell(null)}>
          <div className={`${modalClass} border-2 ${tBorder} rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-xl overflow-hidden`} onClick={e => e.stopPropagation()}>
            <div className={`flex justify-between items-center p-4 border-b ${tConf.accentBorderSubtle} ${bgPanelClass}`}>
              <h2 className={`text-xl font-bold font-serif ${tText} flex items-center gap-2`}>
                📜 {editingSpell.spell.name || 'Detalles del Conjuro'}
              </h2>
              <button onClick={() => setEditingSpell(null)} className="opacity-65 hover:opacity-100 text-2xl leading-none">
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs uppercase tracking-wider mb-1 ${tText} font-bold`}>Nombre</label>
                  <LocalInput
                    type="text"
                    value={editingSpell.spell.name || ''}
                    onChange={(e) => updateSpell(editingSpell.level, editingSpell.index, 'name', e.target.value)}
                    className={`w-full p-2 rounded border focus:outline-none text-sm ${inputBgClass}`}
                    readOnly={effectiveReadOnly}
                  />
                </div>

                <div>
                  <label className={`block text-xs uppercase tracking-wider mb-1 ${tText} font-bold`}>Escuela de Magia</label>
                  <select
                    value={editingSpell.spell.school || 'Evocación'}
                    onChange={(e) => updateSpell(editingSpell.level, editingSpell.index, 'school', e.target.value)}
                    className={`w-full p-2 rounded border focus:outline-none text-sm ${inputBgClass} ${isLight ? '[color-scheme:light]' : '[color-scheme:dark]'}`}
                    disabled={effectiveReadOnly}
                  >
                    {MAGIC_SCHOOLS.map(sc => (
                      <option key={sc} value={sc} style={optionStyle} className={optionClass}>{sc}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-xs uppercase tracking-wider mb-1 ${tText} font-bold`}>Tiempo de Lanzamiento</label>
                  <LocalInput
                    type="text"
                    value={editingSpell.spell.casting_time || '1 Acción'}
                    onChange={(e) => updateSpell(editingSpell.level, editingSpell.index, 'casting_time', e.target.value)}
                    className={`w-full p-2 rounded border focus:outline-none text-sm ${inputBgClass}`}
                    placeholder="1 Acción, 1 Acción adicional, Reacción..."
                    readOnly={effectiveReadOnly}
                  />
                </div>

                <div>
                  <label className={`block text-xs uppercase tracking-wider mb-1 ${tText} font-bold`}>Alcance / Área</label>
                  <LocalInput
                    type="text"
                    value={editingSpell.spell.range || 'Toque'}
                    onChange={(e) => updateSpell(editingSpell.level, editingSpell.index, 'range', e.target.value)}
                    className={`w-full p-2 rounded border focus:outline-none text-sm ${inputBgClass}`}
                    placeholder="Toque, 30 pies, 60 pies..."
                    readOnly={effectiveReadOnly}
                  />
                </div>

                <div>
                  <label className={`block text-xs uppercase tracking-wider mb-1 ${tText} font-bold`}>Componentes</label>
                  <LocalInput
                    type="text"
                    value={editingSpell.spell.components || 'V, S'}
                    onChange={(e) => updateSpell(editingSpell.level, editingSpell.index, 'components', e.target.value)}
                    className={`w-full p-2 rounded border focus:outline-none text-sm ${inputBgClass}`}
                    placeholder="V, S, M (una pluma de cuervo)..."
                    readOnly={effectiveReadOnly}
                  />
                </div>

                <div>
                  <label className={`block text-xs uppercase tracking-wider mb-1 ${tText} font-bold`}>Duración</label>
                  <LocalInput
                    type="text"
                    value={editingSpell.spell.duration || 'Instantáneo'}
                    onChange={(e) => updateSpell(editingSpell.level, editingSpell.index, 'duration', e.target.value)}
                    className={`w-full p-2 rounded border focus:outline-none text-sm ${inputBgClass}`}
                    placeholder="Instantáneo, 1 minuto, 8 horas..."
                    readOnly={effectiveReadOnly}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-sm">
                  <LocalInput
                    type="checkbox"
                    checked={editingSpell.spell.concentration || false}
                    onChange={(e) => updateSpell(editingSpell.level, editingSpell.index, 'concentration', e.target.checked)}
                    className={`w-4 h-4 rounded ${tBorder}`}
                    disabled={effectiveReadOnly}
                  />
                  <span className={`font-semibold ${tText}`}>Requiere Concentración</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-sm">
                  <LocalInput
                    type="checkbox"
                    checked={editingSpell.spell.ritual || false}
                    onChange={(e) => updateSpell(editingSpell.level, editingSpell.index, 'ritual', e.target.checked)}
                    className={`w-4 h-4 rounded ${tBorder}`}
                    disabled={effectiveReadOnly}
                  />
                  <span className={`font-semibold ${tText}`}>Lanzamiento como Ritual</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-sm">
                  <LocalInput
                    type="checkbox"
                    checked={Boolean(editingSpell.spell.innate || (editingSpell.spell.free_casts_long_rest || 0) > 0)}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      const updatedSpells = { ...magic.spells };
                      const patch = checked
                        ? { innate: true, free_casts_long_rest: editingSpell.spell.free_casts_long_rest || 1, free_casts_expended: editingSpell.spell.free_casts_expended || 0 }
                        : { innate: false, free_casts_long_rest: 0, free_casts_expended: 0 };
                      if (editingSpell.level === 0) {
                        const listCopy = Array.isArray(magic.spells[0]) ? [...magic.spells[0]] : [];
                        if (listCopy[editingSpell.index]) {
                          listCopy[editingSpell.index] = { ...listCopy[editingSpell.index], ...patch };
                        }
                        updatedSpells[0] = listCopy;
                      } else {
                        const currentLvl = magic.spells[editingSpell.level] || { slots_max: 0, slots_expended: 0, list: [] };
                        const listCopy = Array.isArray(currentLvl.list) ? [...currentLvl.list] : [];
                        if (listCopy[editingSpell.index]) {
                          listCopy[editingSpell.index] = { ...listCopy[editingSpell.index], ...patch };
                        }
                        updatedSpells[editingSpell.level] = { ...currentLvl, list: listCopy };
                      }
                      handleMagicChange('spells', updatedSpells);
                      setEditingSpell(prev => ({ ...prev, spell: { ...prev.spell, ...patch } }));
                    }}
                    className={`w-4 h-4 rounded ${tBorder}`}
                    disabled={effectiveReadOnly}
                  />
                  <span className={`font-semibold ${tText}`}>Conjuro Innato (1 uso gratis / Descanso Largo)</span>
                </label>
              </div>

              <div>
                <label className={`block text-xs uppercase tracking-wider mb-1 ${tText} font-bold`}>Descripción y Efectos</label>
                <LocalTextarea
                  value={cleanHtmlText(editingSpell.spell.desc || '')}
                  onChange={(e) => updateSpell(editingSpell.level, editingSpell.index, 'desc', e.target.value)}
                  className={`w-full h-40 p-3 rounded border focus:outline-none text-sm leading-relaxed custom-scrollbar ${inputBgClass}`}
                  placeholder="Escribe la descripción del hechizo, tiradas de salvación, daño en niveles superiores, etc."
                  readOnly={effectiveReadOnly}
                />
              </div>
            </div>

            <div className={`p-4 border-t ${tConf.accentBorderSubtle} ${bgPanelClass} flex justify-end`}>
              <button
                type="button"
                onClick={() => setEditingSpell(null)}
                className={`px-5 py-2 font-bold rounded-lg transition-colors ${tBg} ${tBgHover}`}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal del Compendio de Conjuros */}
      {compendiumOpen && (
        <Suspense fallback={null}>
          <CompendiumModal
            isOpen={compendiumOpen}
            onClose={() => setCompendiumOpen(false)}
            mode="spell"
            defaultClassId={identifyClassId(player.clase || magic.spell_class)}
            theme={theme}
            onSelect={addCompendiumSpell}
          />
        </Suspense>
      )}

    </div>
  );
}
