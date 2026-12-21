import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getTheme } from '../utils/themeConfig';
import { cleanHtmlText, cleanHigherLevelsText } from '../utils/textUtils';

const ABILITY_ES = {
  STR: 'Fuerza',
  DEX: 'Destreza',
  CON: 'Constitución',
  INT: 'Inteligencia',
  WIS: 'Sabiduría',
  CHA: 'Carisma'
};

const SCHOOL_ES = {
  Abjuration: 'Abjuración',
  Conjuration: 'Conjuración',
  Divination: 'Adivinación',
  Enchantment: 'Encantamiento',
  Evocation: 'Evocación',
  Illusion: 'Ilusión',
  Necromancy: 'Nigromancia',
  Transmutation: 'Transmutación',
  abjuration: 'Abjuración',
  conjuration: 'Conjuración',
  divination: 'Adivinación',
  enchantment: 'Encantamiento',
  evocation: 'Evocación',
  illusion: 'Ilusión',
  necromancy: 'Nigromancia',
  transmutation: 'Transmutación'
};

const CREATURE_TYPE_ES = {
  Humanoid: 'Humanoide',
  Fey: 'Feérico',
  Construct: 'Constructo',
  Ooze: 'Cieno / Limo',
  Monstrosity: 'Monstruosidad',
  Undead: 'No-muerto',
  Dragon: 'Dragón',
  Giant: 'Gigante',
  Fiend: 'Infernal',
  Celestial: 'Celestial',
  Aberration: 'Aberración',
  Elemental: 'Elemental',
  'Humanoid or Fey': 'Humanoide o Feérico',
  'Humanoid / Monstrosity': 'Humanoide o Monstruosidad'
};

const SIZE_ES = {
  Tiny: 'Diminuto',
  Small: 'Pequeño',
  Medium: 'Mediano',
  Large: 'Grande'
};

const FEAT_CATEGORY_ES = {
  origin: 'Dote de Origen',
  general: 'Dote General',
  fighting_style: 'Estilo de Combate',
  epic_boon: 'Don Épico',
  racial: 'Dote Racial'
};

const MASTERY_ES = {
  cleave: 'Hender',
  graze: 'Rozar',
  nick: 'Mellar',
  push: 'Empujar',
  sap: 'Agotar',
  slow: 'Ralentizar',
  topple: 'Derribar',
  vex: 'Hostigar'
};

const CLASS_NAMES_ES = {
  all: 'Todas las clases',
  artificer: 'Artífice',
  barbarian: 'Bárbaro',
  bard: 'Bardo',
  blood_hunter: 'Cazador de Sangre',
  cleric: 'Clérigo',
  druid: 'Druida',
  fighter: 'Guerrero',
  monk: 'Monje',
  mystic: 'Místico',
  paladin: 'Paladín',
  ranger: 'Explorador',
  rogue: 'Pícaro',
  sorcerer: 'Hechicero',
  warlock: 'Brujo',
  wizard: 'Mago'
};

const SKILL_ES = {
  acrobatics: 'Acrobacias',
  athletics: 'Atletismo',
  arcana: 'C. Arcano',
  deception: 'Engaño',
  history: 'Historia',
  performance: 'Interpretación',
  intimidation: 'Intimidación',
  investigation: 'Investigación',
  sleight_of_hand: 'Juego de Manos',
  'sleight of hand': 'Juego de Manos',
  medicine: 'Medicina',
  nature: 'Naturaleza',
  perception: 'Percepción',
  insight: 'Perspicacia',
  persuasion: 'Persuasión',
  religion: 'Religión',
  stealth: 'Sigilo',
  survival: 'Supervivencia',
  animal_handling: 'T. con Animales',
  'animal handling': 'T. con Animales'
};

const TOOL_OR_TERM_ES = {
  // Herramientas y Trasfondos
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
  tinkers_tools: 'Herramientas de manitas / chapucero',
  alchemists_supplies: 'Suministros de alquimista',
  vehicles_land: 'Vehículos (terrestres)',
  vehicles_water: 'Vehículos (acuáticos)',
  // Armaduras y Armas
  'Light armor': 'Armaduras ligeras',
  'Medium armor': 'Armaduras medias',
  'Heavy armor': 'Armaduras pesadas',
  Shields: 'Escudos',
  'None (Unarmored Defense)': 'Ninguna (Defensa sin Armadura)',
  'Simple weapons': 'Armas sencillas',
  'Martial weapons': 'Armas marciales',
  'Firearms (optional)': 'Armas de fuego (opcional)',
  // Dotes de Origen de Trasfondos
  magic_initiate_cleric: 'Iniciado en la Magia (Clérigo)',
  magic_initiate_druid: 'Iniciado en la Magia (Druida)',
  magic_initiate_wizard: 'Iniciado en la Magia (Mago)',
  tough: 'Duro',
  alert: 'Alerta',
  lucky: 'Afortunado',
  skilled: 'Habilidoso',
  savage_attacker: 'Atacante Salvaje',
  tavern_brawler: 'Peleador de Taberna',
  healer: 'Sanador',
  musician: 'Músico',
  crafter: 'Artesano',
  // Conjuros de linaje
  dancing_lights: 'Luces danzantes',
  faerie_fire: 'Fuego feérico',
  darkness: 'Oscuridad',
  prestidigitation: 'Prestidigitación',
  detect_magic: 'Detectar magia',
  misty_step: 'Paso brumoso',
  druidcraft: 'Saber druídico',
  longstrider: 'Zancada prodigiosa',
  pass_without_trace: 'Pasar sin rastro',
  light: 'Luz',
  sacred_flame: 'Llama sagrada',
  starry_wisp: 'Fuego fatuo estelar',
  thaumaturgy: 'Taumaturgia',
  fire_bolt: 'Descarga de fuego',
  hellish_rebuke: 'Reprensión infernal',
  poison_spray: 'Rociada venenosa',
  ray_of_sickness: 'Rayo nauseabundo',
  hold_person: 'Inmovilizar persona',
  chill_touch: 'Toque helado',
  false_life: 'Vida falsa',
  ray_of_enfeeblement: 'Rayo debilitador',
  enlarge_reduce: 'Agrandar/Reducir',
  mage_hand: 'Mano de mago',
  jump: 'Salto',
  shield: 'Escudo',
  detect_thoughts: 'Detectar pensamientos',
  disguise_self: 'Disfrazarse',
  feather_fall: 'Caída de pluma',
  levitate: 'Levitar',
  burning_hands: 'Manos ardientes',
  create_or_destroy_water: 'Crear o destruir agua',
  minor_illusion: 'Ilusión menor'
};

function translateTerm(term) {
  if (!term) return '';
  const str = String(term);
  const lower = str.toLowerCase();
  return (
    ABILITY_ES[str.toUpperCase()] ||
    SCHOOL_ES[str] ||
    SKILL_ES[lower] ||
    TOOL_OR_TERM_ES[str] ||
    TOOL_OR_TERM_ES[lower] ||
    CLASS_NAMES_ES[lower] ||
    FEAT_CATEGORY_ES[lower] ||
    MASTERY_ES[lower] ||
    SIZE_ES[str] ||
    CREATURE_TYPE_ES[str] ||
    str
  );
}

function getText(val) {
  if (!val) return '';
  if (typeof val === 'string') return cleanHtmlText(val);
  return cleanHtmlText(val.es || val.en || '');
}

export default function CompendiumModal({
  isOpen,
  onClose,
  mode = 'class', // 'class' | 'subclass' | 'species' | 'background' | 'feat' | 'spell' | 'weapon'
  onModeChange,
  defaultClassId = null,
  theme = 'dark',
  onSelect
}) {
  const [ruleset, setRuleset] = useState('2024');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedLineage, setSelectedLineage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [filterLevel, setFilterLevel] = useState('all');
  const [filterSchool, setFilterSchool] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterClassId, setFilterClassId] = useState('all');
  const pendingClassFilterRef = useRef(null);
  const fetchAbortRef = useRef(null);

  const fetchData = useCallback(async () => {
    if (fetchAbortRef.current) {
      fetchAbortRef.current.abort();
    }
    const controller = new AbortController();
    fetchAbortRef.current = controller;
    setLoading(true);
    try {
      let endpoint = '';
      if (mode === 'class') endpoint = `/api/dnd/classes?ruleset=${ruleset}&locale=es`;
      else if (mode === 'subclass') endpoint = `/api/dnd/subclasses?ruleset=${ruleset}&locale=es`;
      else if (mode === 'species') endpoint = `/api/dnd/species-races?ruleset=${ruleset}&locale=es`;
      else if (mode === 'background') endpoint = `/api/dnd/backgrounds?ruleset=${ruleset}&locale=es`;
      else if (mode === 'feat') endpoint = `/api/dnd/feats?ruleset=${ruleset}&locale=es`;
      else if (mode === 'spell') endpoint = `/api/dnd/spells?ruleset=${ruleset}&locale=es`;
      else if (mode === 'weapon') endpoint = `/api/dnd/weapons?locale=es`;

      const res = await fetch(endpoint, { signal: controller.signal });
      if (res.ok && fetchAbortRef.current === controller) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        setItems(list);
        setSelectedItem(list[0] || null);
        if (list[0]?.lineages?.length) {
          setSelectedLineage(list[0].lineages[0]);
        } else {
          setSelectedLineage(null);
        }
      }
    } catch (e) {
      if (e?.name !== 'AbortError') {
        console.error('Error al cargar el compendio:', e);
      }
    } finally {
      if (fetchAbortRef.current === controller) {
        setLoading(false);
      }
    }
  }, [mode, ruleset]);

  useEffect(() => {
    if (!isOpen) {
      if (fetchAbortRef.current) fetchAbortRef.current.abort();
      setSelectedItem(null);
      setSelectedLineage(null);
      setSearch('');
      pendingClassFilterRef.current = null;
      return;
    }
    if (pendingClassFilterRef.current) {
      setFilterClassId(pendingClassFilterRef.current);
      pendingClassFilterRef.current = null;
    } else if (mode === 'subclass') {
      setFilterClassId(defaultClassId || 'all');
    } else if (mode === 'spell') {
      const CASTER_CLASSES = ['paladin', 'bard', 'cleric', 'druid', 'ranger', 'sorcerer', 'warlock', 'wizard', 'artificer'];
      if (defaultClassId && CASTER_CLASSES.includes(defaultClassId)) {
        setFilterClassId(defaultClassId);
      } else if (defaultClassId === 'fighter' || defaultClassId === 'rogue') {
        setFilterClassId('wizard');
      } else if (defaultClassId === 'blood_hunter') {
        setFilterClassId('warlock');
      } else {
        setFilterClassId('all');
      }
    } else {
      setFilterClassId('all');
    }
    fetchData();
    return () => {
      if (fetchAbortRef.current) fetchAbortRef.current.abort();
    };
  }, [isOpen, mode, ruleset, defaultClassId, fetchData]);

  if (!isOpen) return null;

  const modeTitles = {
    class: 'Compendio de Clases (Niveles 1-20)',
    subclass: 'Compendio de Subclases y Especializaciones',
    species: 'Compendio de Razas, Especies y Linajes',
    background: 'Compendio de Trasfondos',
    feat: 'Compendio de Dotes y Talentos',
    spell: 'Compendio de Hechizos y Conjuros',
    weapon: 'Catálogo de Armas y Maestrías (2024)'
  };

  // Filter items
  const filteredItems = items.filter(item => {
    const nameStr = getText(item.name).toLowerCase();
    const query = search.trim().toLowerCase();
    if (query) {
      const parentEs = (CLASS_NAMES_ES[item.class_id] || '').toLowerCase();
      const linMatch = Array.isArray(item.lineages) && item.lineages.some(l => getText(l.name).toLowerCase().includes(query));
      if (!nameStr.includes(query) && !parentEs.includes(query) && !linMatch) return false;
    }

    if (mode === 'spell') {
      if (filterLevel !== 'all' && item.level !== parseInt(filterLevel)) return false;
      if (filterSchool !== 'all' && item.school?.toLowerCase() !== filterSchool.toLowerCase()) return false;
      if (filterClassId !== 'all' && !(Array.isArray(item.classes) && item.classes.includes(filterClassId))) return false;
    }

    if (mode === 'feat') {
      if (filterCategory !== 'all' && item.category !== filterCategory) return false;
    }

    if (mode === 'subclass') {
      if (filterClassId !== 'all' && item.class_id !== filterClassId) return false;
    }

    return true;
  });

  // Update selectedItem if filtered out
  const displayedItem =
    selectedItem && filteredItems.some(i => i.id === selectedItem.id)
      ? selectedItem
      : filteredItems[0] || null;

  // Resolve lineage strictly against displayedItem so search never mixes lineages across species
  const effectiveLineage =
    displayedItem?.lineages?.length
      ? (selectedLineage && displayedItem.lineages.some(l => l.id === selectedLineage.id)
          ? selectedLineage
          : displayedItem.lineages[0])
      : null;

  const handleApply = () => {
    if (!displayedItem) return;
    onSelect(displayedItem, { lineage: effectiveLineage, ruleset, mode });
    onClose();
  };

  const switchMode = (newMode, classFilter = null) => {
    if (classFilter) {
      pendingClassFilterRef.current = classFilter;
      setFilterClassId(classFilter);
    }
    if (onModeChange) {
      onModeChange(newMode);
    }
  };

  const tConf = getTheme(theme);
  const {
    isLight,
    accentText: tText,
    accentBorder: tBorder,
    accentBg: tBg,
    accentBgHover: tBgHover,
    accentSoftBg,
    modalClass,
    inputBgClass,
    subPanelClass,
    panelClass
  } = tConf;
  const selectClass = `px-2.5 py-1.5 text-xs rounded-lg border focus:outline-none focus:ring-1 ${inputBgClass} ${isLight ? '[color-scheme:light]' : '[color-scheme:dark]'}`;
  const optionStyle = isLight
    ? { backgroundColor: '#ffffff', color: '#1c1917' }
    : { backgroundColor: '#18181b', color: '#f4f4f5' };
  const optionClass = isLight
    ? 'bg-white text-stone-900 font-sans'
    : 'bg-neutral-900 text-neutral-100 font-sans';

  const getBadgeSubtitle = (item) => {
    if (item.school) return SCHOOL_ES[item.school] || item.school;
    if (item.category) return FEAT_CATEGORY_ES[item.category] || item.category;
    if (item.creature_type) return `${CREATURE_TYPE_ES[item.creature_type] || item.creature_type}${item.speed_ft ? ` · ${item.speed_ft} pies` : ''}`;
    if (item.class_id) return `Subclase de ${CLASS_NAMES_ES[item.class_id] || item.class_id}`;
    if (item.hit_die) return `Dado de golpe: ${item.hit_die}`;
    return '';
  };

  return (
    <div className="fixed inset-0 z-[150] bg-black/75 flex items-center justify-center p-3 sm:p-6 backdrop-blur-sm animate-fade-in font-sans">
      <div className={`w-full max-w-5xl h-[88vh] rounded-2xl flex flex-col shadow-2xl border ${modalClass} ${tBorder}`}>
        
        {/* Header */}
        <div className={`p-4 border-b ${tConf.accentBorderSubtle} flex flex-wrap justify-between items-center gap-3`}>
          <div className="flex items-center gap-3">
            <span className="text-2xl">📜</span>
            <div>
              <h2 className={`text-lg sm:text-xl font-bold font-serif tracking-wide ${tText}`}>{modeTitles[mode] || 'Compendio D&D'}</h2>
              <p className="text-xs opacity-65">Selecciona para importar datos, rasgos y pasivas automáticamente en español</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Switch Tabs between Classes and Subclasses */}
            {(mode === 'class' || mode === 'subclass') && onModeChange && (
              <div className={`flex items-center text-xs rounded-lg p-1 border ${subPanelClass}`}>
                <button
                  type="button"
                  onClick={() => switchMode('class')}
                  className={`px-2.5 py-1 rounded font-bold transition-all ${mode === 'class' ? `${tBg} shadow-sm` : 'opacity-70 hover:opacity-100'}`}
                >
                  📚 Clases
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('subclass')}
                  className={`px-2.5 py-1 rounded font-bold transition-all ${mode === 'subclass' ? `${tBg} shadow-sm` : 'opacity-70 hover:opacity-100'}`}
                >
                  ⚔️ Subclases
                </button>
              </div>
            )}

            {/* Ruleset selector */}
            {mode !== 'weapon' && (
              <div className={`flex items-center text-xs rounded-lg p-1 border ${subPanelClass}`}>
                <button
                  type="button"
                  onClick={() => setRuleset('2024')}
                  className={`px-2.5 py-1 rounded font-bold transition-all ${ruleset === '2024' ? `${tBg} shadow-sm` : 'opacity-65 hover:opacity-100'}`}
                >
                  2024 (5.5e)
                </button>
                <button
                  type="button"
                  onClick={() => setRuleset('2014')}
                  className={`px-2.5 py-1 rounded font-bold transition-all ${ruleset === '2014' ? `${tBg} shadow-sm` : 'opacity-65 hover:opacity-100'}`}
                >
                  2014 (5e Clásico)
                </button>
              </div>
            )}

            <button
              onClick={onClose}
              className={`w-8 h-8 rounded-full flex items-center justify-center border font-bold transition-opacity opacity-75 hover:opacity-100 ${subPanelClass}`}
              title="Cerrar"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className={`p-3 border-b ${tConf.accentBorderSubtle} flex flex-wrap items-center gap-3 ${panelClass}`}>
          <input
            type="text"
            placeholder="🔍 Buscar en español..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`flex-1 min-w-[200px] px-3 py-1.5 text-sm rounded-lg border focus:outline-none focus:ring-1 ${inputBgClass}`}
          />

          <span className="text-xs opacity-60 font-medium">{filteredItems.length} resultados</span>

          {(mode === 'subclass' || mode === 'spell') && (
            <select
              value={filterClassId}
              onChange={(e) => setFilterClassId(e.target.value)}
              className={selectClass}
              title="Filtrar por clase"
            >
              {(mode === 'subclass'
                ? Object.entries(CLASS_NAMES_ES)
                : [
                    ['all', 'Todas las clases'],
                    ['artificer', 'Artífice'],
                    ['bard', 'Bardo'],
                    ['warlock', 'Brujo'],
                    ['cleric', 'Clérigo'],
                    ['druid', 'Druida'],
                    ['ranger', 'Explorador'],
                    ['sorcerer', 'Hechicero'],
                    ['wizard', 'Mago'],
                    ['paladin', 'Paladín']
                  ]
              ).map(([id, label]) => (
                <option key={id} value={id} style={optionStyle} className={optionClass}>{label}</option>
              ))}
            </select>
          )}

          {mode === 'spell' && (
            <>
              <select
                value={filterLevel}
                onChange={(e) => setFilterLevel(e.target.value)}
                className={selectClass}
              >
                <option value="all" style={optionStyle} className={optionClass}>Todos los niveles</option>
                <option value="0" style={optionStyle} className={optionClass}>Trucos (Nivel 0)</option>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(lvl => (
                  <option key={lvl} value={lvl} style={optionStyle} className={optionClass}>Nivel {lvl}</option>
                ))}
              </select>

              <select
                value={filterSchool}
                onChange={(e) => setFilterSchool(e.target.value)}
                className={selectClass}
              >
                <option value="all" style={optionStyle} className={optionClass}>Todas las escuelas</option>
                {[
                  ['Abjuration', 'Abjuración'],
                  ['Divination', 'Adivinación'],
                  ['Conjuration', 'Conjuración'],
                  ['Enchantment', 'Encantamiento'],
                  ['Evocation', 'Evocación'],
                  ['Illusion', 'Ilusión'],
                  ['Necromancy', 'Nigromancia'],
                  ['Transmutation', 'Transmutación']
                ].map(([enVal, esLabel]) => (
                  <option key={enVal} value={enVal} style={optionStyle} className={optionClass}>{esLabel}</option>
                ))}
              </select>
            </>
          )}

          {mode === 'feat' && (
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className={selectClass}
            >
              <option value="all" style={optionStyle} className={optionClass}>Todas las categorías</option>
              <option value="origin" style={optionStyle} className={optionClass}>Dotes de Origen (Nivel 1)</option>
              <option value="general" style={optionStyle} className={optionClass}>Dotes Generales (Nivel 4+)</option>
              <option value="fighting_style" style={optionStyle} className={optionClass}>Estilos de Combate</option>
              <option value="racial" style={optionStyle} className={optionClass}>Dotes Raciales</option>
              <option value="epic_boon" style={optionStyle} className={optionClass}>Dones Épicos (Nivel 19+)</option>
            </select>
          )}
        </div>

        {/* Content Body: Two columns (List left, Details right) */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          
          {/* List column */}
          <div className={`w-full md:w-1/3 border-r ${tConf.accentBorderSubtle} overflow-y-auto p-2 space-y-1 custom-scrollbar`}>
            {loading ? (
              <div className="p-8 text-center opacity-60 text-sm">Cargando compendio...</div>
            ) : filteredItems.length === 0 ? (
              <div className="p-8 text-center opacity-60 text-sm">No se encontraron resultados</div>
            ) : (
              filteredItems.map(item => {
                const isSelected = displayedItem?.id === item.id;
                const name = getText(item.name) || item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      setSelectedItem(item);
                      if (item.lineages?.length) setSelectedLineage(item.lineages[0]);
                      else setSelectedLineage(null);
                    }}
                    className={`p-2.5 rounded-lg cursor-pointer transition-all flex items-center justify-between gap-2 text-sm ${isSelected ? `${tBg} font-bold shadow-sm` : `${isLight ? 'hover:bg-black/10' : 'hover:bg-white/5'} opacity-85 hover:opacity-100`}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate">{name}</div>
                      {mode === 'subclass' && item.class_id && (
                        <div className={`text-[10px] truncate ${isSelected ? 'opacity-85' : 'opacity-60'}`}>
                          {CLASS_NAMES_ES[item.class_id] || item.class_id}
                        </div>
                      )}
                    </div>
                    {item.level !== undefined && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold flex-shrink-0 ${isSelected ? 'bg-black/20' : `${subPanelClass} opacity-80`}`}>
                        {item.level === 0 ? 'Truco' : `Nvl ${item.level}`}
                      </span>
                    )}
                    {item.weapon_mastery && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase flex-shrink-0 ${isSelected ? 'bg-black/20' : accentSoftBg}`}>
                        {MASTERY_ES[item.weapon_mastery] || item.weapon_mastery}
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Details column */}
          <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar flex flex-col justify-between">
            {displayedItem ? (
              <div className="space-y-4">
                <div className={`border-b ${tConf.accentBorderSubtle} pb-3 flex flex-wrap justify-between items-start gap-2`}>
                  <div>
                    <h3 className={`text-2xl font-bold font-serif ${tText}`}>
                      {getText(displayedItem.name) || displayedItem.id}
                    </h3>
                    <p className="text-xs opacity-70">
                      {getBadgeSubtitle(displayedItem)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {displayedItem.weapon_mastery && (
                      <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${accentSoftBg}`}>
                        Maestría: {MASTERY_ES[displayedItem.weapon_mastery] || displayedItem.weapon_mastery}
                      </div>
                    )}
                    {mode === 'class' && onModeChange && (
                      <button
                        type="button"
                        onClick={() => switchMode('subclass', displayedItem.id)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${accentSoftBg}`}
                      >
                        ⚔️ Ver subclases de {getText(displayedItem.name)}
                      </button>
                    )}
                  </div>
                </div>

                {/* Species / Race Stats Summary */}
                {mode === 'species' && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className={`p-2 rounded border ${subPanelClass}`}>
                      <span className="opacity-70 block">Velocidad</span>
                      <span className="font-bold">{effectiveLineage?.speed_ft || displayedItem.speed_ft || 30} pies</span>
                    </div>
                    <div className={`p-2 rounded border ${subPanelClass}`}>
                      <span className="opacity-70 block">Visión Oscuridad</span>
                      <span className="font-bold">
                        {(effectiveLineage?.darkvision_override_ft ?? displayedItem.darkvision_ft) > 0
                          ? `${effectiveLineage?.darkvision_override_ft ?? displayedItem.darkvision_ft} pies`
                          : 'Normal'}
                      </span>
                    </div>
                    <div className={`p-2 rounded border ${subPanelClass}`}>
                      <span className="opacity-70 block">Tamaño</span>
                      <span className="font-bold">
                        {Array.isArray(displayedItem.size_options)
                          ? displayedItem.size_options.map(s => SIZE_ES[s] || s).join(' o ')
                          : 'Mediano'}
                      </span>
                    </div>
                    <div className={`p-2 rounded border ${subPanelClass}`}>
                      <span className="opacity-70 block">Tipo</span>
                      <span className="font-bold">
                        {CREATURE_TYPE_ES[displayedItem.creature_type] || displayedItem.creature_type || 'Humanoide'}
                      </span>
                    </div>
                  </div>
                )}

                {/* Lineage selector for Species */}
                {displayedItem.lineages && displayedItem.lineages.length > 0 && (
                  <div className={`p-3 rounded-lg border ${subPanelClass}`}>
                    <label className={`block text-xs uppercase font-bold tracking-wider mb-2 ${tText}`}>Linaje / Subraza:</label>
                    <div className="flex flex-wrap gap-2">
                      {displayedItem.lineages.map(lin => (
                        <button
                          key={lin.id}
                          type="button"
                          onClick={() => setSelectedLineage(lin)}
                          className={`text-xs px-3 py-1 rounded-md font-medium transition-all ${effectiveLineage?.id === lin.id ? `${tBg} font-bold` : `${panelClass} border opacity-85 hover:opacity-100`}`}
                        >
                          {getText(lin.name) || lin.id}
                        </button>
                      ))}
                    </div>
                    {effectiveLineage?.desc && (
                      <p className="mt-2 text-xs opacity-85 leading-relaxed">{getText(effectiveLineage.desc)}</p>
                    )}
                    {effectiveLineage?.spells_by_level && (
                      <div className="mt-2 text-xs opacity-85">
                        <span className={`font-bold ${tText}`}>Conjuros de linaje: </span>
                        {Object.entries(effectiveLineage.spells_by_level)
                          .map(([lvl, s]) => `Nivel ${lvl}: ${translateTerm(s.spell_id)}`)
                          .join(', ')}
                      </div>
                    )}
                  </div>
                )}

                {/* Passive traits list for Species */}
                {Array.isArray(displayedItem.passive_traits) && displayedItem.passive_traits.length > 0 && (
                  <div className="space-y-2">
                    <h4 className={`text-xs font-bold uppercase tracking-wider ${tText}`}>Rasgos y Pasivas Raciales</h4>
                    <div className="space-y-2">
                      {displayedItem.passive_traits.map((t, idx) => (
                        <div key={t.id || idx} className={`p-3 rounded-lg border ${subPanelClass} text-xs`}>
                          <strong className={`${tText} block mb-0.5`}>{getText(t.name)}</strong>
                          <p className="opacity-85 leading-relaxed">{getText(t.desc)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 2014 ASIs for Races */}
                {displayedItem.ability_score_increases && (
                  <div className={`p-3 rounded-lg border ${subPanelClass} text-xs`}>
                    <span className={`font-bold ${tText}`}>Mejoras de Característica (5e 2014): </span>
                    {Object.entries(displayedItem.ability_score_increases)
                      .map(([k, v]) => {
                        if (k === 'choice_plus_two') return `+${v} a una característica a elegir`;
                        if (k === 'choice_plus_one') return `+${v} a otra característica a elegir`;
                        return `${ABILITY_ES[k] || k} +${v}`;
                      })
                      .join(', ')}
                  </div>
                )}

                {/* Background details */}
                {mode === 'background' && (
                  <div className={`p-3 rounded-lg border ${subPanelClass} text-xs space-y-1.5`}>
                    {displayedItem.allowed_ability_increases && (
                      <div>
                        <span className={`font-bold ${tText}`}>Características Elegibles (+2/+1 o +1/+1/+1): </span>
                        {displayedItem.allowed_ability_increases.map(a => ABILITY_ES[a] || a).join(', ')}
                      </div>
                    )}
                    {displayedItem.granted_origin_feat_id && (
                      <div>
                        <span className={`font-bold ${tText}`}>Dote de Origen Gratuita: </span>
                        <span>{translateTerm(displayedItem.granted_origin_feat_id)}</span>
                      </div>
                    )}
                    {Array.isArray(displayedItem.skill_proficiencies) && (
                      <div>
                        <span className={`font-bold ${tText}`}>Competencias en Habilidades: </span>
                        {displayedItem.skill_proficiencies.map(s => translateTerm(s)).join(', ')}
                      </div>
                    )}
                    {Array.isArray(displayedItem.tool_proficiencies) && displayedItem.tool_proficiencies.length > 0 && (
                      <div>
                        <span className={`font-bold ${tText}`}>Herramientas: </span>
                        {displayedItem.tool_proficiencies.map(t => translateTerm(t)).join(', ')}
                      </div>
                    )}
                  </div>
                )}

                {/* Class details */}
                {displayedItem.primary_abilities && (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className={`p-2 rounded border ${subPanelClass}`}>
                        <span className="opacity-70 block">Característica Principal</span>
                        <span className="font-bold">{displayedItem.primary_abilities.map(a => ABILITY_ES[a] || a).join(', ')}</span>
                      </div>
                      <div className={`p-2 rounded border ${subPanelClass}`}>
                        <span className="opacity-70 block">Tiradas de Salvación</span>
                        <span className="font-bold">{displayedItem.saving_throws.map(a => ABILITY_ES[a] || a).join(', ')}</span>
                      </div>
                      <div className={`p-2 rounded border ${subPanelClass}`}>
                        <span className="opacity-70 block">Dado de Golpe</span>
                        <span className="font-bold">{displayedItem.hit_die}</span>
                      </div>
                      <div className={`p-2 rounded border ${subPanelClass}`}>
                        <span className="opacity-70 block">Desbloqueo Subclase</span>
                        <span className="font-bold">Nivel {displayedItem.subclass_unlock_level}</span>
                      </div>
                    </div>

                    {displayedItem.proficiencies && (
                      <div className={`p-3 rounded-lg border ${subPanelClass} text-xs space-y-1`}>
                        {Array.isArray(displayedItem.proficiencies.armor) && (
                          <div>
                            <strong className={tText}>Armaduras: </strong>
                            {displayedItem.proficiencies.armor.map(a => translateTerm(a)).join(', ')}
                          </div>
                        )}
                        {Array.isArray(displayedItem.proficiencies.weapons) && (
                          <div>
                            <strong className={tText}>Armas: </strong>
                            {displayedItem.proficiencies.weapons.map(w => translateTerm(w)).join(', ')}
                          </div>
                        )}
                        {displayedItem.proficiencies.skills && (
                          <div>
                            <strong className={tText}>Habilidades ({displayedItem.proficiencies.skills.choose || 2} a elegir): </strong>
                            {(displayedItem.proficiencies.skills.from || []).map(s => translateTerm(s)).join(', ')}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {/* Feat details */}
                {mode === 'feat' && displayedItem.prerequisite_desc && (
                  <div className={`p-2.5 rounded-lg border ${subPanelClass} text-xs`}>
                    <strong className={tText}>Prerrequisito: </strong>
                    <span>{getText(displayedItem.prerequisite_desc)}</span>
                  </div>
                )}

                {/* Weapon details */}
                {mode === 'weapon' && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    <div className={`p-2 rounded border ${subPanelClass}`}>
                      <span className="opacity-70 block">Daño</span>
                      <span className="font-bold">{displayedItem.damage}</span>
                    </div>
                    <div className={`p-2 rounded border ${subPanelClass}`}>
                      <span className="opacity-70 block">Categoría</span>
                      <span className="font-bold">{displayedItem.category}</span>
                    </div>
                    <div className={`p-2 rounded border ${subPanelClass}`}>
                      <span className="opacity-70 block">Propiedades</span>
                      <span className="font-bold">{Array.isArray(displayedItem.properties) ? displayedItem.properties.join(', ') : 'Estándar'}</span>
                    </div>
                  </div>
                )}

                {/* Spell details */}
                {displayedItem.casting_time && (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className={`p-2 rounded border ${subPanelClass}`}>
                        <span className="opacity-70 block">Tiempo</span>
                        <span className="font-bold">{getText(displayedItem.casting_time)}</span>
                      </div>
                      <div className={`p-2 rounded border ${subPanelClass}`}>
                        <span className="opacity-70 block">Alcance</span>
                        <span className="font-bold">{getText(displayedItem.range)}</span>
                      </div>
                      <div className={`p-2 rounded border ${subPanelClass}`}>
                        <span className="opacity-70 block">Duración</span>
                        <span className="font-bold">{getText(displayedItem.duration)}</span>
                      </div>
                      <div className={`p-2 rounded border ${subPanelClass}`}>
                        <span className="opacity-70 block">Concentración</span>
                        <span className="font-bold">{displayedItem.concentration ? 'Sí' : 'No'}</span>
                      </div>
                    </div>
                    {Array.isArray(displayedItem.classes) && displayedItem.classes.length > 0 && (
                      <div className={`p-2 rounded border ${subPanelClass} text-xs`}>
                        <strong className={tText}>Clases: </strong>
                        <span>{displayedItem.classes.map(c => CLASS_NAMES_ES[c] || c).join(', ')}</span>
                      </div>
                    )}
                  </>
                )}

                {/* Main Description (show when present or when non-trait items exist) */}
                {(getText(displayedItem.description) || getText(displayedItem.mechanical_summary) || (!displayedItem.passive_traits && !displayedItem.progression_table && !displayedItem.features)) && (
                  <div className={`text-sm leading-relaxed whitespace-pre-wrap opacity-90 p-3 rounded-lg border ${panelClass}`}>
                    {getText(displayedItem.description) || getText(displayedItem.mechanical_summary) || 'Selecciona para aplicar a tu ficha.'}
                  </div>
                )}

                {/* Modular class choices */}
                {Array.isArray(displayedItem.class_choices) && displayedItem.class_choices.length > 0 && (
                  <div className="space-y-2">
                    <h4 className={`text-xs font-bold uppercase tracking-wider ${tText}`}>Opciones Modulares de Clase</h4>
                    {displayedItem.class_choices.map((ch, idx) => (
                      <div key={ch.id || idx} className={`p-3 rounded-lg border ${subPanelClass} text-xs space-y-1`}>
                        <strong className={tText}>{getText(ch.name)}</strong>
                        <ul className="list-disc list-inside space-y-0.5 opacity-85">
                          {(ch.options || []).map((opt, oi) => (
                            <li key={opt.id || oi}>
                              <strong>{getText(opt.name)}:</strong> {getText(opt.desc)}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}

                {/* Class progression table (1-20) */}
                {Array.isArray(displayedItem.progression_table) && displayedItem.progression_table.length > 0 && (
                  <div className="space-y-2">
                    <h4 className={`text-xs font-bold uppercase tracking-wider ${tText}`}>Tabla de Progresión (Niveles 1-20)</h4>
                    <div className={`max-h-60 overflow-y-auto custom-scrollbar rounded-lg border ${tConf.accentBorderSubtle}`}>
                      <table className="w-full text-left text-xs">
                        <thead className={`${subPanelClass} sticky top-0 text-[11px] uppercase`}>
                          <tr>
                            <th className="p-2 w-12 text-center">Nvl</th>
                            <th className="p-2 w-14 text-center">Comp.</th>
                            <th className="p-2">Rasgos Desbloqueados</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-current/10">
                          {displayedItem.progression_table.map(row => (
                            <tr key={row.level} className={isLight ? 'hover:bg-black/5' : 'hover:bg-white/5'}>
                              <td className="p-1.5 text-center font-bold">{row.level}</td>
                              <td className="p-1.5 text-center font-mono">+{row.proficiency_bonus}</td>
                              <td className="p-1.5 opacity-90">{(row.features || []).join(', ')}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Subclass features */}
                {Array.isArray(displayedItem.features) && displayedItem.features.length > 0 && (
                  <div className="space-y-2 mt-2">
                    <h4 className={`text-xs font-bold uppercase tracking-wider ${tText}`}>Rasgos de la Subclase</h4>
                    <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-1">
                      {displayedItem.features.map((f, i) => (
                        <div key={i} className={`p-3 rounded-lg border ${subPanelClass} text-xs`}>
                          <div className="flex justify-between items-center mb-1">
                            <strong className={`${tText} font-bold`}>{getText(f.name)}</strong>
                            <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${accentSoftBg}`}>Nivel {f.level}</span>
                          </div>
                          <p className="opacity-85 leading-relaxed whitespace-pre-wrap">{getText(f.description)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Higher levels for spells */}
                {(() => {
                  const higherText = cleanHigherLevelsText(displayedItem.higher_levels);
                  if (!higherText) return null;
                  return (
                    <div className={`text-xs p-3 rounded-lg leading-relaxed ${accentSoftBg}`}>
                      <span className="font-bold">A niveles superiores: </span>
                      {higherText}
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center opacity-40">
                Selecciona un elemento de la lista para ver sus detalles
              </div>
            )}

            {/* Footer action button */}
            {displayedItem && (
              <div className={`mt-6 pt-3 border-t ${tConf.accentBorderSubtle} flex justify-end gap-3`}>
                <button
                  type="button"
                  onClick={onClose}
                  className={`px-4 py-2 text-xs font-bold uppercase rounded-lg border transition-colors opacity-80 hover:opacity-100 ${subPanelClass}`}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  className={`px-5 py-2 text-xs font-bold uppercase rounded-lg shadow-sm transition-colors ${tBg} ${tBgHover}`}
                >
                  ✨ Aplicar a la Ficha
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
