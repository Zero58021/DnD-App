import { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import ThemeBackground from './ThemeBackground';
import StickerLayer from './StickerLayer';
import NotesModal from './NotesModal';
import { LocalInput, LocalTextarea } from './SharedInputs';
import DescriptionModal from './DescriptionModal';
import SheetBackgroundGalleryModal from './SheetBackgroundGalleryModal';
import { socket, triggerQuickDiceRoll, extractSignedInt } from '../socketClient';
import { compressAndUploadImage } from '../utils/imageUtils';
import { applyLevelUp, identifyClassId } from '../utils/levelUpHelper';
import { normalizeCharacter } from '../utils/characterSchema';
import { formatFriendlySheetName } from '../utils/sheetTemplatePresets';
import { parseInspiration, rollInspirationExtra } from '../utils/textUtils';

const IllustratedSheetView = lazy(() => import('./IllustratedSheetView'));
const Spellbook = lazy(() => import('./Spellbook'));
const DiceTab = lazy(() => import('./DiceTab'));
const StoryTab = lazy(() => import('./StoryTab'));
const EquipmentTab = lazy(() => import('./EquipmentTab'));
const MapTab = lazy(() => import('./MapTab'));
const WorldMapViewer = lazy(() => import('./WorldMapViewer'));
const CompendiumModal = lazy(() => import('./CompendiumModal'));
import {
  applySpeciesPassives,
  applyBackgroundPassives,
  applyClassPassives,
  applySubclassPassives,
  applyFeatPassives
} from '../utils/passivesHelper';
import {
  buildEquipmentCatalogContext,
  reconcileEquipmentPassives
} from '../utils/equipmentPassivesHelper';
import { THEMES, getTheme } from '../utils/themeConfig';

export default function CharacterSheet({ player, updatePlayer, deletePlayer, isReadOnly, loginUser, groups, mapData, setMapData, allPlayers, mapPlayers, isForeignProfile, onPlayersRefresh, onOpenGames, onOpenNotifications, onOpenShop, onOpenAssignEquipment, dmRollsPublic = false, onToggleDmRollsPublic, unreadNotificationsCount = 0, activeGamesCount = 0 }) {
  const [activeTab, setActiveTab] = useState(isForeignProfile ? 'historia' : 'principal');
  const [expandedItem, setExpandedItem] = useState(null);
  const [worldMapOpen, setWorldMapOpen] = useState(false);
  const [groupNotesOpen, setGroupNotesOpen] = useState(false);
  const [personalNotesOpen, setPersonalNotesOpen] = useState(false);
  const [inventoryModalOpen, setInventoryModalOpen] = useState(false);
  const [rasgosModalOpen, setRasgosModalOpen] = useState(false);
  const [activeSkillInfo, setActiveSkillInfo] = useState(null);
  const [newItemName, setNewItemName] = useState('');
  const [compendiumModal, setCompendiumModal] = useState({ isOpen: false, mode: 'class' });
  const [sheetGalleryOpen, setSheetGalleryOpen] = useState(false);
  const [isEditingSheetLayout, setIsEditingSheetLayout] = useState(false);
  const [showCustomFieldsDrawer, setShowCustomFieldsDrawer] = useState(false);
  const [availableBackgrounds, setAvailableBackgrounds] = useState([]);
  const [serverSheetPresets, setServerSheetPresets] = useState({});
  const [isRefreshingBackgrounds, setIsRefreshingBackgrounds] = useState(false);
  const latestPlayerRef = useRef(player);

  useEffect(() => {
    latestPlayerRef.current = player;
  }, [player]);

  const fetchSheetBackgrounds = useCallback(async (withSpinner = false) => {
    if (withSpinner) setIsRefreshingBackgrounds(true);
    try {
      const res = await fetch('/api/sheet-backgrounds', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.backgrounds)) {
          setAvailableBackgrounds(data.backgrounds);
        }
        if (data.customPresets && typeof data.customPresets === 'object') {
          setServerSheetPresets(data.customPresets);
        }
      }
    } catch (err) {
      console.error('Error loading sheet backgrounds:', err);
    } finally {
      if (withSpinner) setIsRefreshingBackgrounds(false);
    }
  }, []);

  useEffect(() => {
    fetchSheetBackgrounds(false);
    const handlePresetsUpdated = (presets) => {
      if (presets && typeof presets === 'object') {
        setServerSheetPresets(presets);
      }
    };
    socket.on('sheet_presets_updated', handlePresetsUpdated);
    return () => {
      socket.off('sheet_presets_updated', handlePresetsUpdated);
    };
  }, [fetchSheetBackgrounds]);

  const handleCompendiumSelect = (item, options = {}) => {
    if (!item) return;

    const activeMode = options.mode || compendiumModal.mode;

    if (activeMode === 'class') {
      let updated = applyClassPassives(player, item);
      updated = applyLevelUp(updated, updated.nivel || 1, item);
      updatePlayer(updated);
    } else if (activeMode === 'subclass') {
      const updated = applySubclassPassives(player, item, player.nivel || 1);
      updatePlayer(updated);
    } else if (activeMode === 'species') {
      const updated = applySpeciesPassives(player, item, options);
      updatePlayer(updated);
    } else if (activeMode === 'background') {
      const updated = applyBackgroundPassives(player, item);
      updatePlayer(updated);
    } else if (activeMode === 'feat') {
      const updated = applyFeatPassives(player, item);
      updatePlayer(updated);
    } else if (activeMode === 'weapon') {
      const MASTERY_NAMES = {
        cleave: 'HENDER', graze: 'ROZAR', nick: 'MELLAR', push: 'EMPUJAR',
        sap: 'AGOTAR', slow: 'RALENTIZAR', topple: 'DERRIBAR', vex: 'HOSTIGAR'
      };
      const wName = item.name?.es || item.name || '';
      const rawDamage = String(item.damage || '1d6').trim();
      const categoryLow = String(item.category || '').toLowerCase();
      const propsLow = String(Array.isArray(item.properties) ? item.properties.join(' ') : (item.properties || '')).toLowerCase();
      const strMod = getAttrModNum('fuerza');
      const dexMod = getAttrModNum('destreza');
      const abilityMod = propsLow.includes('sutil') || propsLow.includes('finesse')
        ? Math.max(strMod, dexMod)
        : (categoryLow.includes('distancia') || categoryLow.includes('ranged') ? dexMod : strMod);
      const profNum = parseInt(String(player.prof_bonus || '+2').replace(/[^0-9-]/g, ''), 10) || 2;
      const atkBonusStr = formatMod(profNum + abilityMod);
      const diceMatch = rawDamage.match(/^(\d+d\d+)(.*)$/i);
      const modPart = abilityMod > 0 ? `+${abilityMod}` : abilityMod < 0 ? `${abilityMod}` : '';
      const wDamage = diceMatch ? `${diceMatch[1]}${modPart}${diceMatch[2] ? ` ${diceMatch[2].trim()}` : ''}` : rawDamage;
      const masteryEs = item.weapon_mastery ? (MASTERY_NAMES[item.weapon_mastery.toLowerCase()] || item.weapon_mastery.toUpperCase()) : '';
      const wMastery = masteryEs ? ` (Maestría: ${masteryEs})` : '';
      const currentAtks = Array.isArray(player.ataques) ? [...player.ataques] : [];
      const newAtk = {
        nombre: `${wName}${wMastery}`,
        name: `${wName}${wMastery}`,
        bono: atkBonusStr,
        bonus: atkBonusStr,
        dano: wDamage,
        damage: wDamage,
        type: item.category || 'Marcial'
      };
      updatePlayer({
        ...player,
        ataques: [...currentAtks, newAtk]
      });
    }
  };

  if (!player) return null;

  const rollCheck = (label, mod, { addInspiration = false } = {}) => {
    if (!player) return;
    const d20 = Math.floor(Math.random() * 20) + 1;
    const baseModVal = extractSignedInt(mod, 0);
    // Include flat inspiration only when caller has not already added it to `mod`
    const insp = rollInspirationExtra(player.inspiracion, addInspiration);
    const modVal = baseModVal + insp.flat;
    const diceExtra = insp.rolledDice.reduce((s, d) => s + d.value, 0);
    const total = d20 + modVal + diceExtra;
    const inspNote = insp.hasAny ? ` + Insp ${insp.label}` : '';

    triggerQuickDiceRoll({
      playerName: player.name,
      totalValue: total,
      dice: [{ sides: 20, value: d20 }, ...insp.rolledDice],
      mod: modVal,
      label: `${label} (${modVal >= 0 ? '+' + modVal : modVal}${inspNote})`,
      avatar: player.avatar,
      group: player.group || 'Grupo Principal'
    });
  };

  const rollWeaponDamage = (atk) => {
    if (!player || !atk) return;
    const formulaStr = (atk.dano || atk.damage || '').trim();

    if (!formulaStr) {
      alert(`Escribe primero la fórmula de daño en "${atk.nombre || atk.name || 'arma'}" (ejemplo: 1d8+3 Cortante o 1d8+FL).`);
      return;
    }

    // Detectar referencias a atributos (+ FL, + FUE, + DES, etc.)
    const attrRegex = /([+-])\s*(FL|FUE|FUERZA|STR|DES|DESTREZA|DEX|CON|INT|SAB|WIS|CAR|CHA|BEL|BELLEZA)\b/gi;
    const cleanFormula = formulaStr.replace(attrRegex, (_, sign, rawTag) => {
      const attrTag = rawTag.toUpperCase();
      let attrId = 'fuerza';
      if (['FL', 'FUE', 'FUERZA', 'STR'].includes(attrTag)) attrId = 'fuerza';
      else if (['DES', 'DESTREZA', 'DEX'].includes(attrTag)) attrId = 'destreza';
      else if (['CON'].includes(attrTag)) attrId = 'constitucion';
      else if (['INT'].includes(attrTag)) attrId = 'inteligencia';
      else if (['SAB', 'WIS'].includes(attrTag)) attrId = 'sabiduria';
      else if (['CAR', 'CHA'].includes(attrTag)) attrId = 'carisma';
      else if (['BEL', 'BELLEZA'].includes(attrTag)) attrId = 'belleza';

      const mod = getAttrModNum(attrId);
      const effective = sign === '-' ? -mod : mod;
      return effective >= 0 ? `+ ${effective}` : `- ${Math.abs(effective)}`;
    });

    const diceMatches = Array.from(cleanFormula.matchAll(/(\d*)d(\d+)/gi));
    const dice = [];
    let modVal = 0;
    let total = 0;
    let descType;

    if (diceMatches.length > 0) {
      let remaining = cleanFormula;
      for (const m of diceMatches) {
        const numDice = m[1] ? Math.max(1, parseInt(m[1], 10)) : 1;
        const sides = Math.max(1, parseInt(m[2], 10));
        for (let i = 0; i < numDice; i++) {
          const val = Math.floor(Math.random() * sides) + 1;
          dice.push({ sides, value: val });
          total += val;
        }
        remaining = remaining.replace(m[0], ' ');
      }
      const modRegex = /([+-])\s*(\d+)/g;
      for (const mm of remaining.matchAll(modRegex)) {
        const num = parseInt(mm[2], 10) || 0;
        modVal += mm[1] === '-' ? -num : num;
      }
      remaining = remaining.replace(modRegex, ' ');
      descType = remaining.replace(/[+]/g, ' ').replace(/\s+/g, ' ').trim();
      total += modVal;
    } else {
      // Si es un daño plano (ej: "4 Contundente" o "1+ 3 Contundente" o "10")
      const flatMatch = cleanFormula.match(/^(\d+(?:\s*[+-]\s*\d+)*)(.*)$/);
      if (flatMatch) {
        const expr = flatMatch[1];
        const parts = Array.from(expr.matchAll(/([+-]?)\s*(\d+)/g));
        total = parts.reduce((acc, p) => acc + (p[1] === '-' ? -1 : 1) * (parseInt(p[2], 10) || 0), 0);
        descType = flatMatch[2].trim();
        dice.push({ sides: 0, value: total });
      } else {
        alert(`Formato de daño no reconocido en "${formulaStr}". Usa el formato estándar como 1d8+3 Cortante o 1d8+FL.`);
        return;
      }
    }

    // Sumar Inspiración también al daño
    const insp = rollInspirationExtra(player.inspiracion, true);
    const inspDiceTotal = insp.rolledDice.reduce((s, d) => s + d.value, 0);
    modVal += insp.flat;
    total += insp.flat + inspDiceTotal;
    const allDice = [...dice.filter(d => d.sides > 0), ...insp.rolledDice];
    const inspNote = insp.hasAny ? ` + Insp ${insp.label}` : '';
    const typeSuffix = descType ? ` ${descType}` : '';

    triggerQuickDiceRoll({
      playerName: player.name,
      totalValue: total,
      dice: allDice,
      mod: modVal,
      label: `💥 Daño con ${atk.nombre || atk.name || 'Arma'}${typeSuffix ? ` (${typeSuffix.trim()})` : ''}${inspNote}`,
      avatar: player.avatar,
      group: player.group || 'Grupo Principal'
    });
  };

  const currentStickersKey =
    activeTab === 'principal' ? 'principal_stickers' :
      activeTab === 'hechizos' ? 'spellbook_stickers' :
        activeTab === 'equipamiento' ? 'equipamiento_stickers' :
          activeTab === 'historia' ? 'story_stickers' : null;
  const theme = player.theme || 'dark';
  const tConf = getTheme(theme);
  const isLight = tConf.isLight;
  const themeClasses = tConf.class;
  const tBorder = tConf.accentBorder;
  const tHoverBorder = tConf.accentHoverBorder;
  const tText = tConf.accentText;
  const tBg = tConf.accentBg;
  const tBgHover = tConf.accentBgHover;
  const tSoftBg = tConf.accentSoftBg;
  const panelClass = tConf.panelClass;
  const subPanelClass = tConf.subPanelClass;

  const handleChange = (field, value) => {
    updatePlayer({ ...player, [field]: value });
  };

  const handleToggleEquipmentSituational = async (toggleId) => {
    const curMap = (player.equipped_situational_active && typeof player.equipped_situational_active === 'object')
      ? { ...player.equipped_situational_active }
      : {};
    if (curMap[toggleId]) {
      delete curMap[toggleId];
    } else {
      curMap[toggleId] = true;
    }
    try {
      const [shopData, eqData] = await Promise.all([
        fetch('/api/shop', { credentials: 'include' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/dnd/equipment-5e', { credentials: 'include' }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      ]);
      const ctx = buildEquipmentCatalogContext({ shopData: shopData || {}, equipment5eItems: eqData?.items || [] });
      const latest = latestPlayerRef.current || player;
      updatePlayer(reconcileEquipmentPassives({ ...latest, equipped_situational_active: curMap }, ctx));
    } catch {
      updatePlayer({ ...player, equipped_situational_active: curMap });
    }
  };

  const handleSaveGroupNotes = (text) => {
    const newMapData = JSON.parse(JSON.stringify(mapData || {}));
    if (!newMapData.groupNotes) newMapData.groupNotes = {};
    const groupName = player.group || 'Grupo Principal';
    newMapData.groupNotes[groupName] = text;
    if (typeof setMapData === 'function') setMapData(newMapData);
    fetch('/api/map', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ groupNotes: { [groupName]: text } })
    }).catch(console.error);
  };

  const handleSaveGroupNotesStickers = (newStickers) => {
    const newMapData = JSON.parse(JSON.stringify(mapData || {}));
    if (!newMapData.groupNotesStickers) newMapData.groupNotesStickers = {};
    const groupName = player.group || 'Grupo Principal';
    newMapData.groupNotesStickers[groupName] = newStickers;
    if (typeof setMapData === 'function') setMapData(newMapData);
    fetch('/api/map', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ groupNotesStickers: { [groupName]: newStickers } })
    }).catch(console.error);
  };

  const handleSavePersonalNotes = (text) => {
    handleChange('personal_notes', text);
  };

  const profBonusNum = parseInt(String(player.prof_bonus || '+2').replace(/[^0-9-]/g, '')) || 0;
  const parsedInspiration = parseInspiration(player.inspiracion);
  const inspiracionNum = parsedInspiration.flat;

  const getAttrModNum = (attrId) => {
    if (attrId === 'belleza') {
      const raw = player.atributos?.[attrId]?.score;
      const score = raw !== undefined && raw !== null && raw !== '' ? parseInt(raw) : 50;
      const validScore = isNaN(score) ? 50 : score;
      return Math.floor((validScore - 50) / 10);
    }
    const score = parseInt(player.atributos?.[attrId]?.score || 10);
    return Math.floor((score - 10) / 2);
  };

  const formatMod = (num) => (num >= 0 ? '+' + num : String(num));

  const XP_LEVELS = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];

  const handleLevelUpWithCompendium = async (newLevel, customXp = null) => {
    const oldLevel = parseInt(player.nivel) || 1;
    const lvl = Math.min(20, Math.max(1, parseInt(newLevel) || 1));
    const targetXp = customXp !== null ? customXp : (XP_LEVELS[lvl - 1] || 0);
    let classData = null;
    let subclassData = null;
    const cId = identifyClassId(player.clase);
    if (cId && lvl > oldLevel) {
      try {
        const [clsRes, subRes] = await Promise.all([
          fetch(`/api/dnd/classes/${cId}?ruleset=2024&locale=es`),
          fetch(`/api/dnd/subclasses?classId=${cId}&ruleset=2024&locale=es`)
        ]);
        if (clsRes.ok) classData = await clsRes.json();
        if (subRes.ok) {
          const subList = await subRes.json();
          if (Array.isArray(subList)) {
            const subStr = `${player.subclase || ''} ${player.clase || ''}`.toLowerCase();
            subclassData = subList.find(sc => {
              const scName = (sc.name?.es || sc.name || '').toLowerCase();
              return scName && subStr.includes(scName);
            }) || null;
          }
        }
      } catch {
        // Ignore compendium fetch failures on offline/custom classes
      }
    }
    const latestBase = latestPlayerRef.current || player;
    const updated = applyLevelUp({ ...latestBase, xp: targetXp }, lvl, classData, subclassData);
    updatePlayer(updated);
  };

  const spendHitDie = () => {
    if (!player || isForeignProfile) return;
    const totalDice = parseInt(player.nivel) || 1;
    const hitDiceLeft = player.hit_dice_current !== undefined ? (parseInt(player.hit_dice_current) || 0) : totalDice;
    if (hitDiceLeft <= 0) return;

    const dieStr = String(player.hit_die || '1d8');
    const dieMatch = dieStr.match(/d(\d+)/i);
    const sides = dieMatch ? Math.max(4, parseInt(dieMatch[1])) : 8;
    const roll = Math.floor(Math.random() * sides) + 1;
    const conMod = getAttrModNum('constitucion');
    const healed = Math.max(1, roll + conMod);
    const maxHp = parseInt(player.hp_max) || 10;
    const curHp = parseInt(player.hp_current) || 0;
    const newHp = Math.min(maxHp, curHp + healed);

    updatePlayer({
      ...player,
      hp_current: newHp,
      hit_dice_current: hitDiceLeft - 1
    });

    triggerQuickDiceRoll({
      playerName: player.name,
      totalValue: healed,
      dice: [{ sides, value: roll }],
      mod: conMod,
      label: `❤️ Dado de Golpe (Descanso Corto) (${conMod >= 0 ? '+' + conMod : conMod})`,
      avatar: player.avatar,
      group: player.group || 'Grupo Principal'
    });
  };

  const handleMoneyChange = (coin, value) => {
    updatePlayer({
      ...player,
      money: { ...player.money, [coin]: parseInt(value) || 0 }
    });
  };

  const handleStatChange = (field, subfield, value) => {
    if (subfield) {
      updatePlayer({
        ...player,
        [field]: { ...player[field], [subfield]: value }
      });
    } else {
      updatePlayer({ ...player, [field]: value });
    }
  };

  // Asegurar formato de inventario antiguo a nuevo formato de objetos
  const ensureObjectList = (list) => {
    if (!list) return [];
    return list.map(item => typeof item === 'string' ? { name: item, qty: 1, desc: '' } : item);
  };

  // Drag and Drop Lógica
  const handleDragStart = (e, listName, index) => {
    e.dataTransfer.setData('application/json', JSON.stringify({ listName, index }));
  };

  const handleDrop = (e, targetList) => {
    e.preventDefault();
    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'));
      if (data.listName !== targetList) {
        const sourceArray = [...ensureObjectList(player[data.listName])];
        const targetArray = [...ensureObjectList(player[targetList])];
        const item = sourceArray.splice(data.index, 1)[0];

        const existingIndex = targetArray.findIndex(i => i.name === item.name);
        if (existingIndex !== -1) {
          targetArray[existingIndex] = { ...targetArray[existingIndex], qty: targetArray[existingIndex].qty + item.qty };
        } else {
          targetArray.push(item);
        }

        updatePlayer({
          ...player,
          [data.listName]: sourceArray,
          [targetList]: targetArray
        });
      }
    } catch {
      // Ignore Invalid drag data
    }
  };

  const handleDragOver = (e) => e.preventDefault();

  const changeItemQty = (listName, index, delta) => {
    const arr = [...ensureObjectList(player[listName])];
    arr[index] = { ...arr[index], qty: arr[index].qty + delta };
    if (arr[index].qty <= 0) {
      arr.splice(index, 1);
    }
    updatePlayer({ ...player, [listName]: arr });
  };

  const updateItemDesc = (listName, index, desc) => {
    const arr = [...ensureObjectList(player[listName])];
    arr[index] = { ...arr[index], desc };
    updatePlayer({ ...player, [listName]: arr });
  };

  const addNewItem = (listName) => {
    if (!newItemName.trim()) return;
    const arr = [...ensureObjectList(player[listName])];
    const existingIndex = arr.findIndex(i => i.name === newItemName.trim());
    if (existingIndex !== -1) {
      arr[existingIndex] = { ...arr[existingIndex], qty: arr[existingIndex].qty + 1 };
    } else {
      arr.push({ name: newItemName.trim(), qty: 1 });
    }

    updatePlayer({ ...player, [listName]: arr });
    setNewItemName('');
  };

  const renderIcons = (current, max, type) => {
    if (!max || max <= 0) return null;
    const icons = [];
    const safeMax = Math.min(max, 300); // Límite por rendimiento
    for (let i = 0; i < safeMax; i++) {
      icons.push(i < current ? 'full' : 'empty');
    }

    const colorClass = type === 'heart' ? 'text-red-500' : 'text-blue-400';

    return (
      <div className="flex gap-1 justify-center mt-2 flex-wrap max-h-32 overflow-y-auto custom-scrollbar">
        {icons.map((state, i) => (
          <div key={i} className={`w-4 h-4 flex-shrink-0 transition-opacity duration-300 ${state === 'empty' ? 'opacity-20' : 'opacity-100'}`}>
            {type === 'heart' && (
              <svg viewBox="0 0 24 24" fill="currentColor" className={`${colorClass} w-full h-full drop-shadow-md`}>
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            )}
            {type === 'shield' && (
              <svg viewBox="0 0 24 24" fill="currentColor" className={`${colorClass} w-full h-full drop-shadow-md`}>
                <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" />
              </svg>
            )}
          </div>
        ))}
      </div>
    );
  };

  const inputBgClass = tConf.inputBgClass;
  const selectOptionStyle = isLight
    ? { backgroundColor: '#ffffff', color: '#1c1917' }
    : { backgroundColor: '#18181b', color: '#f4f4f5' };
  const selectOptionClass = isLight
    ? 'bg-white text-stone-900 font-sans'
    : 'bg-neutral-900 text-neutral-100 font-sans';
  const blockClass = `${subPanelClass} ${tHoverBorder}`;

  const atributos = [
    { id: 'fuerza', name: 'Fuerza' },
    { id: 'destreza', name: 'Destreza' },
    { id: 'constitucion', name: 'Constitución' },
    { id: 'inteligencia', name: 'Inteligencia' },
    { id: 'sabiduria', name: 'Sabiduría' },
    { id: 'carisma', name: 'Carisma' },
    { id: 'belleza', name: 'Belleza' }
  ];

  const habilidades = [
    { id: 'acrobacias', name: 'Acrobacias', attr: 'Des', attrId: 'destreza', desc: 'Sirve para mantener el equilibrio sobre superficies precarias (hielo, una cuerda floja), caer de pie tras un salto, hacer piruetas para atravesar un espacio estrecho o escapar de un agarre usando la agilidad.' },
    { id: 'atletismo', name: 'Atletismo', attr: 'Fue', attrId: 'fuerza', desc: 'Es la única habilidad de Fuerza. Sirve para cualquier esfuerzo físico bruto. Se usa para trepar muros resbaladizos, nadar contra la corriente, saltar grandes distancias, o en combate para forcejear (Grapple) o empujar a un enemigo.' },
    { id: 'arcano', name: 'C. Arcano', attr: 'Int', attrId: 'inteligencia', desc: 'Recordar información sobre magia, objetos mágicos, símbolos místicos, tradiciones ocultas, los planos de existencia y las criaturas que los habitan.' },
    { id: 'engano', name: 'Engaño', attr: 'Car', attrId: 'carisma', desc: 'Mentir de forma convincente. Se usa para engañar a un guardia de Luscindo, usar un disfraz con naturalidad, falsificar documentos o hacerte pasar por alguien que no eres.' },
    { id: 'historia', name: 'Historia', attr: 'Int', attrId: 'inteligencia', desc: 'Memoria sobre el pasado. Recordar reyes antiguos, guerras pasadas, el origen de una ruina, la historia de una familia noble o leyendas locales.' },
    { id: 'interpretacion', name: 'Interpretación', attr: 'Car', attrId: 'carisma', desc: 'Tu capacidad de dar un espectáculo. Actuar, tocar un instrumento, cantar, bailar o contar historias para entretener a un público (o distraerlo).' },
    { id: 'intimidacion', name: 'Intimidación', attr: 'Car', attrId: 'carisma', desc: 'Asustar a alguien para que haga lo que quieres. Puede ser mediante amenazas verbales, violencia física implícita o mostrando un arma de forma hostil.' },
    { id: 'investigacion', name: 'Investigación', attr: 'Int', attrId: 'inteligencia', desc: 'A diferencia de Percepción (que es solo "mirar"), Investigación es "deducir". Sirve para buscar un compartimento secreto, entender cómo funciona un mecanismo, o sacar conclusiones lógicas de las pistas en una escena del crimen.' },
    { id: 'juego_manos', name: 'Juego de Manos', attr: 'Des', attrId: 'destreza', desc: 'Todo lo que requiera dedos ágiles y discretos. Robar la llave a un guardia, esconder una daga en la bota, hacer trucos de magia o desarmar trampas meticulosas sin que te vean.' },
    { id: 'medicina', name: 'Medicina', attr: 'Sab', attrId: 'sabiduria', desc: 'Se usa para dar primeros auxilios. Su función principal es estabilizar a un compañero que se está muriendo (a 0 Puntos de Golpe) para que no tire salvaciones de muerte, o para diagnosticar enfermedades y venenos.' },
    { id: 'naturaleza', name: 'Naturaleza', attr: 'Int', attrId: 'inteligencia', desc: 'Conocimiento académico sobre el terreno, ciclos naturales, plantas, animales y el clima. (Útil para saber si una planta es venenosa).' },
    { id: 'percepcion', name: 'Percepción', attr: 'Sab', attrId: 'sabiduria', desc: 'Tu capacidad de notar cosas a tu alrededor usando tus sentidos (vista, oído, olfato). Es la habilidad pasiva/activa más usada: sirve para ver a un enemigo escondido, escuchar pasos al otro lado de una puerta o notar el olor a ceniza de un Apóstol.' },
    { id: 'perspicacia', name: 'Perspicacia', attr: 'Sab', attrId: 'sabiduria', desc: '"Leer" a las personas. Es tu radar de mentiras. Sirve para adivinar las verdaderas intenciones de alguien, notar si está nervioso o predecir su próximo movimiento en una conversación.' },
    { id: 'persuasion', name: 'Persuasión', attr: 'Car', attrId: 'carisma', desc: 'Convencer a alguien de buena fe y con tacto. Se usa para negociar mejores precios, inspirar a los aliados, calmar una situación tensa o hacer peticiones diplomáticas a la nobleza.' },
    { id: 'religion', name: 'Religión', attr: 'Int', attrId: 'inteligencia', desc: 'Conocimiento sobre dioses, cultos oscuros (como la Mano de Dios), símbolos sagrados, rituales, jerarquías eclesiásticas y prácticas religiosas.' },
    { id: 'sigilo', name: 'Sigilo', attr: 'Des', attrId: 'destreza', desc: 'La habilidad de moverse sin ser detectado. Esconderse en las sombras, caminar sin hacer ruido sobre hojas secas o seguir a alguien por Oakhaven sin que se dé cuenta.' },
    { id: 'supervivencia', name: 'Supervivencia', attr: 'Sab', attrId: 'sabiduria', desc: 'Instinto salvaje. Se usa para rastrear huellas en el barro, cazar, orientarte en el bosque, encontrar agua limpia o evitar peligros naturales y trampas en la naturaleza.' },
    { id: 'trato_animales', name: 'T. con Animales', attr: 'Sab', attrId: 'sabiduria', desc: 'Sirve para calmar a una bestia salvaje, domesticar a un animal, entender las intenciones de un perro guardián o controlar a tu montura asustada en medio del combate.' }
  ];

  const inventoryList = ensureObjectList(player.inventory);

  const renderSpellSlotsWidget = () => {
    if (!player.magic || !player.magic.spells) return null;
    const slots = [];
    for (let i = 1; i <= 9; i++) {
      const spellLvl = player.magic.spells[i];
      if (spellLvl && spellLvl.slots_max > 0) {
        slots.push({
          level: i,
          unspent: Math.max(0, spellLvl.slots_max - (spellLvl.slots_expended || 0)),
          max: spellLvl.slots_max
        });
      }
    }
    if (slots.length === 0) return null;

    return (
      <div className={`p-4 rounded-xl border backdrop-blur-sm ${panelClass}`}>
        <h3 className={`text-sm font-bold uppercase tracking-wider mb-3 border-b ${tConf.accentBorderSubtle} pb-2 ${tText}`}>Espacios Restantes</h3>
        <div className="flex gap-4 flex-wrap">
          {slots.map(s => (
            <div key={s.level} className={`flex flex-col items-center rounded-lg border p-2 min-w-[4rem] ${subPanelClass}`}>
              <span className="text-[10px] uppercase font-bold opacity-70">Nvl {s.level}</span>
              <div className="flex items-center gap-2 mt-1">
                <button
                  onClick={() => {
                    const newMagic = { ...player.magic };
                    const spellLvl = newMagic.spells[s.level];
                    let expended = (spellLvl.slots_expended || 0) + 1;
                    if (expended > spellLvl.slots_max) expended = spellLvl.slots_max;
                    newMagic.spells = { ...newMagic.spells, [s.level]: { ...spellLvl, slots_expended: expended } };
                    handleChange('magic', newMagic);
                  }}
                  className="w-5 h-5 flex items-center justify-center rounded bg-red-500/20 text-red-500 hover:bg-red-500/40 hover:text-white transition-colors text-xs font-bold"
                  title="Gastar espacio"
                >-</button>
                <span className={`text-lg font-mono font-bold ${s.unspent === 0 ? 'text-red-500' : ''}`}>{s.unspent}</span>
                <button
                  onClick={() => {
                    const newMagic = { ...player.magic };
                    const spellLvl = newMagic.spells[s.level];
                    let expended = (spellLvl.slots_expended || 0) - 1;
                    if (expended < 0) expended = 0;
                    newMagic.spells = { ...newMagic.spells, [s.level]: { ...spellLvl, slots_expended: expended } };
                    handleChange('magic', newMagic);
                  }}
                  className="w-5 h-5 flex items-center justify-center rounded bg-green-500/20 text-green-500 hover:bg-green-500/40 hover:text-white transition-colors text-xs font-bold"
                  title="Recuperar espacio"
                >+</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const canEditCore = !isReadOnly || Boolean(player?.inBench && !isForeignProfile);
  const readOnlyClass = canEditCore ? "" : "pointer-events-none opacity-70";
  const dmOnlyClass = isReadOnly ? "pointer-events-none opacity-70" : "";

  const handleToggleBench = async (targetBench) => {
    try {
      const res = await fetch(`/api/players/${player.id}/bench`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inBench: targetBench,
          benchStatus: targetBench ? 'reserve' : 'approved'
        })
      });
      if (res.ok && onPlayersRefresh) {
        onPlayersRefresh();
      }
    } catch (err) {
      console.error('Error toggling bench:', err);
    }
  };

  const handleDownloadCharacterJson = () => {
    const triggerDownload = () => {
      const latest = latestPlayerRef.current || player;
      const exportData = normalizeCharacter(latest, { keepId: false });
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safeName = (latest.name || 'personaje').toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
      a.href = url;
      a.download = `ficha_${safeName}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    };

    const activeEl = document.activeElement;
    const isEditableFocused = Boolean(
      activeEl &&
      activeEl !== document.body &&
      (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable) &&
      typeof activeEl.blur === 'function'
    );

    if (isEditableFocused) {
      activeEl.blur();
      setTimeout(triggerDownload, 0);
    } else {
      triggerDownload();
    }
  };

  const activeSheetBg = player.sheet_background || null;
  const isIllustratedPrincipal = !isForeignProfile && activeTab === 'principal' && Boolean(activeSheetBg);

  const handleSelectSheetBackground = (filenameOrNull, suggestedTheme = null) => {
    setIsEditingSheetLayout(false);
    const updates = {
      ...player,
      sheet_background: filenameOrNull
    };
    if (suggestedTheme && THEMES[suggestedTheme]) {
      updates.theme = suggestedTheme;
    }
    updatePlayer(updates);
  };

  const renderAvatarBox = (sizeClass = 'w-20 h-20 md:w-24 md:h-24') => (
    <div className={`relative ${sizeClass} rounded-2xl overflow-hidden border-2 flex-shrink-0 group pointer-events-auto shadow-md transition-all duration-300 ${tConf.accentBorderSubtle} hover:${tBorder}`}>
      {player.avatar ? (
        <img src={player.avatar} alt="Avatar" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-black/20 text-3xl font-bold opacity-40">
          ?
        </div>
      )}
      <LocalInput
        type="file"
        accept="image/*"
        onChange={async (e) => {
          const file = e.target.files[0];
          if (file) {
            try {
              const url = await compressAndUploadImage(file, { maxWidth: 512, maxHeight: 512, prefix: `${player.id}_avatar` });
              handleChange('avatar', url);
            } catch (err) {
              console.error("Error subiendo avatar:", err);
            }
          }
        }}
        className="absolute inset-0 opacity-0 cursor-pointer z-20"
        title="Subir Avatar"
      />
      <div className="absolute inset-0 bg-black/65 backdrop-blur-[2px] hidden group-hover:flex flex-col items-center justify-center pointer-events-none transition-all z-10 p-1">
        <span className="text-white text-[10px] font-bold text-center leading-tight">Cambiar foto</span>
        {player.avatar && (
          <button
            onPointerDown={(e) => {
              e.stopPropagation();
              handleChange('avatar', null);
            }}
            className="mt-1.5 text-[9px] text-white bg-red-600/90 hover:bg-red-500 uppercase tracking-wider font-bold pointer-events-auto z-30 px-2 py-0.5 rounded shadow-sm transition-colors cursor-pointer"
          >
            Quitar
          </button>
        )}
      </div>
    </div>
  );

  const renderQuickActionsBar = () => (
    <div className={`flex items-center gap-1.5 sm:gap-2 self-start lg:self-center p-1.5 rounded-xl border backdrop-blur-sm shadow-xs ${subPanelClass} ${tConf.accentBorderSubtle}`}>
      {onOpenNotifications && (
        <button
          type="button"
          onClick={() => onOpenNotifications('inbox')}
          className={`relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg border transition-all duration-200 hover:scale-105 active:scale-95 shadow-xs cursor-pointer ${unreadNotificationsCount > 0
            ? 'bg-amber-500/25 border-amber-400 text-amber-300 animate-pulse'
            : `${panelClass} ${tHoverBorder} ${tText}`
            }`}
          title="Campanita de Notificaciones y Mensajes"
        >
          <span className="text-lg">🔔</span>
          {unreadNotificationsCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-black flex items-center justify-center shadow">
              {unreadNotificationsCount}
            </span>
          )}
        </button>
      )}

      {onOpenGames && (
        <button
          type="button"
          onClick={() => onOpenGames()}
          className={`relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg border transition-all duration-200 hover:scale-105 active:scale-95 shadow-xs cursor-pointer ${panelClass} ${tHoverBorder} ${tText}`}
          title="Juegos de Taberna y Ruleta"
        >
          <span className="text-lg">🎮</span>
          {activeGamesCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 text-black text-[10px] font-black flex items-center justify-center shadow">
              {activeGamesCount}
            </span>
          )}
        </button>
      )}

      {onOpenShop ? (
        <button
          type="button"
          onClick={onOpenShop}
          className={`flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg border transition-all duration-200 hover:scale-105 active:scale-95 shadow-xs cursor-pointer ${panelClass} ${tHoverBorder} ${tText}`}
          title="Abrir El Bazar (Tienda) sin interrumpir la música"
        >
          <span className="text-lg">🛒</span>
        </button>
      ) : (
        <a
          href="/tienda/"
          target="_blank"
          rel="noopener noreferrer"
          className={`flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg border transition-all duration-200 hover:scale-105 active:scale-95 shadow-xs ${panelClass} ${tHoverBorder} ${tText}`}
          title="Ir a la Tienda"
        >
          <span className="text-lg">🛒</span>
        </a>
      )}

      <button
        onClick={() => setWorldMapOpen(true)}
        className={`flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg border transition-all duration-200 hover:scale-105 active:scale-95 shadow-xs cursor-pointer ${panelClass} ${tHoverBorder} ${tText}`}
        title="Abrir Mapa del Mundo"
      >
        <span className="text-lg">🌍</span>
      </button>

      <button
        onClick={() => setGroupNotesOpen(true)}
        className={`flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg border transition-all duration-200 hover:scale-105 active:scale-95 shadow-xs cursor-pointer ${panelClass} ${tHoverBorder} ${tText}`}
        title="Libro del Grupo (Historia Compartida)"
      >
        <span className="text-lg">📖</span>
      </button>

      <button
        onClick={() => setPersonalNotesOpen(true)}
        className={`flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg border transition-all duration-200 hover:scale-105 active:scale-95 shadow-xs cursor-pointer ${panelClass} ${tHoverBorder} ${tText}`}
        title="Notas Personales"
      >
        <span className="text-lg">📄</span>
      </button>
    </div>
  );

  return (
    <div data-theme={theme} className={`flex-1 min-h-full p-4 md:p-8 transition-colors duration-500 relative ${themeClasses}`}>
      <ThemeBackground theme={theme} />
      <div className="max-w-6xl mx-auto space-y-6 md:space-y-8 relative z-10">

        {player.inBench && (
          <div className={`p-4 rounded-xl border-2 ${tBorder} ${panelClass} flex flex-wrap items-center justify-between gap-3 shadow-sm`}>
            <div className="flex items-center gap-3">
              <span className="text-2xl">🪑</span>
              <div>
                <div className={`font-bold text-sm uppercase tracking-wider ${tText}`}>
                  {player.benchStatus === 'pending'
                    ? 'Personaje en el Banquillo (Pendiente de aprobación del DM)'
                    : 'Personaje en el Banquillo (En Reserva)'}
                </div>
                <p className="text-xs opacity-80">
                  {isReadOnly
                    ? 'Puedes editar libremente todos los datos de tu ficha y usar el compendio mientras el Dungeon Master aprueba tu entrada al grupo.'
                    : `Creado por ${player.owner || 'Jugador'}. Puedes revisar su ficha y activarlo en el grupo cuando quieras.`}
                </p>
              </div>
            </div>
            {!isReadOnly && (
              <button
                type="button"
                onClick={() => handleToggleBench(false)}
                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider shadow-sm transition-colors cursor-pointer ${tBg} ${tBgHover}`}
              >
                ✅ Aprobar y Meter al Grupo Activo
              </button>
            )}
          </div>
        )}

        {/* Pestañas de Navegación */}
        <div className="flex justify-center mb-4 w-full">
          <div className={`flex rounded-lg border overflow-x-auto max-w-full custom-scrollbar ${tConf.accentBorderSubtle}`}>
            {!isForeignProfile && (
              <button
                onClick={() => setActiveTab('principal')}
                className={`px-6 md:px-8 py-2 font-bold uppercase tracking-wider text-xs md:text-sm whitespace-nowrap transition-colors ${activeTab === 'principal' ? `${tBg}` : `${subPanelClass} opacity-75 hover:opacity-100`}`}
              >
                Ficha Principal
              </button>
            )}
            <button
              onClick={() => setActiveTab('hechizos')}
              className={`px-6 md:px-8 py-2 font-bold uppercase tracking-wider text-xs md:text-sm whitespace-nowrap transition-colors ${activeTab === 'hechizos' ? `${tBg}` : `${subPanelClass} opacity-75 hover:opacity-100`}`}
            >
              Libro de Hechizos
            </button>
            {!isForeignProfile && (
              <button
                onClick={() => setActiveTab('equipamiento')}
                className={`px-6 md:px-8 py-2 font-bold uppercase tracking-wider text-xs md:text-sm whitespace-nowrap transition-colors ${activeTab === 'equipamiento' ? `${tBg}` : `${subPanelClass} opacity-75 hover:opacity-100`}`}
              >
                Equipamiento
              </button>
            )}
            <button
              onClick={() => setActiveTab('historia')}
              className={`px-6 md:px-8 py-2 font-bold uppercase tracking-wider text-xs md:text-sm whitespace-nowrap transition-colors ${activeTab === 'historia' ? `${tBg}` : `${subPanelClass} opacity-75 hover:opacity-100`}`}
            >
              Historia
            </button>
            {!isForeignProfile && (
              <>
                <button
                  onClick={() => setActiveTab('dados')}
                  className={`px-6 md:px-8 py-2 font-bold uppercase tracking-wider text-xs md:text-sm whitespace-nowrap transition-colors ${activeTab === 'dados' ? `${tBg}` : `${subPanelClass} opacity-75 hover:opacity-100`}`}
                >
                  Tirada de Dados
                </button>
                <button
                  onClick={() => setActiveTab('mapa')}
                  className={`px-6 md:px-8 py-2 font-bold uppercase tracking-wider text-xs md:text-sm whitespace-nowrap transition-colors ${activeTab === 'mapa' ? `${tBg}` : `${subPanelClass} opacity-75 hover:opacity-100`}`}
                >
                  Mapa
                </button>
              </>
            )}
          </div>
        </div>

        {/* Encabezado */}
        {!isForeignProfile ? (
          isIllustratedPrincipal ? (
            /* Encabezado compacto cuando hay hoja ilustrada activa en Ficha Principal */
            <div className={`p-3 md:p-4 rounded-2xl border backdrop-blur-md shadow-lg flex flex-wrap items-center justify-between gap-3 ${panelClass} ${tConf.accentBorderSubtle}`}>
              <div className="flex items-center gap-3 min-w-0">
                {renderAvatarBox('w-12 h-12 sm:w-14 sm:h-14')}
                <div className="min-w-0">
                  <div className={`font-serif font-black text-base sm:text-lg truncate ${tText}`}>
                    {player.name || 'Sin nombre'}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] opacity-80">
                    {player.owner && <span>👤 {player.owner}</span>}
                    <span>•</span>
                    {!isReadOnly ? (
                      <select
                        value={player.group || 'Grupo Principal'}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === 'Nuevo...') {
                            const newG = window.prompt("Nombre del nuevo grupo:");
                            if (newG) handleChange('group', newG);
                          } else {
                            handleChange('group', val);
                          }
                        }}
                        className={`font-semibold bg-transparent focus:outline-none cursor-pointer ${isLight ? '[color-scheme:light]' : '[color-scheme:dark]'}`}
                        title="Cambiar grupo"
                      >
                        {groups && groups.map(g => (
                          <option key={g} value={g} style={selectOptionStyle} className={selectOptionClass}>{g}</option>
                        ))}
                        {(!groups || !groups.includes(player.group || 'Grupo Principal')) && (
                          <option value={player.group || 'Grupo Principal'} style={selectOptionStyle} className={selectOptionClass}>{player.group || 'Grupo Principal'}</option>
                        )}
                        <option value="Nuevo..." style={selectOptionStyle} className={selectOptionClass}>→ Mover a Nuevo Grupo...</option>
                      </select>
                    ) : (
                      <span>{player.group || 'Grupo Principal'}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSheetGalleryOpen(true)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs ${tConf.accentBg} ${tConf.accentBgHover}`}
                  title="Cambiar fondo ilustrado o volver al diseño clásico"
                >
                  <span>🖼️</span>
                  <span>Fondo</span>
                </button>

                <select
                  value={theme}
                  onChange={(e) => handleChange('theme', e.target.value)}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer focus:outline-none ${subPanelClass} ${tConf.accentBorderSubtle} ${isLight ? '[color-scheme:light]' : '[color-scheme:dark]'}`}
                  title="Color de interfaz (resto de pestañas)"
                >
                  {Object.entries(THEMES).map(([k, v]) => (
                    <option key={k} value={k} style={selectOptionStyle} className={selectOptionClass}>🎨 {v.name}</option>
                  ))}
                </select>

                {renderQuickActionsBar()}
              </div>
            </div>
          ) : (
          <div className={`p-4 md:p-6 rounded-2xl border backdrop-blur-md shadow-lg flex flex-col gap-4 md:gap-5 ${panelClass} ${tConf.accentBorderSubtle}`}>
            {/* Fila Superior: Avatar + Nombre + Badges + Dock de Acciones Rápidas */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-4 md:gap-5 min-w-0 flex-1">
                {renderAvatarBox('w-20 h-20 md:w-24 md:h-24')}

                {/* Nombre y Dueño */}
                <div className={`flex-1 min-w-0 ${readOnlyClass}`}>
                  <label className="block text-[11px] uppercase tracking-widest font-bold opacity-60 mb-0.5">
                    Nombre del Personaje
                  </label>
                  <LocalInput
                    type="text"
                    value={player.name}
                    placeholder="Nombre del Personaje"
                    onChange={(e) => handleChange('name', e.target.value)}
                    className={`w-full text-2xl sm:text-3xl lg:text-4xl font-serif font-black bg-transparent border-b border-transparent hover:border-amber-500/30 focus:border-amber-500 focus:outline-none transition-all px-0 py-0.5 ${tText} truncate placeholder:opacity-30`}
                  />
                  {!isReadOnly && (() => {
                    const dmTargetName = loginUser || 'DM';
                    const isMine = Boolean(player.owner && player.owner.toLowerCase() === dmTargetName.toLowerCase());
                    return (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                        {isMine ? (
                          <>
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold shadow-xs ${tConf.accentSoftBg} ${tConf.accentBorderSubtle}`}>
                              👑 Asociado a tu perfil DM <strong>({player.owner})</strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleChange('owner', null)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-400 font-semibold text-xs transition-colors cursor-pointer"
                              title="Desvincular este personaje de tu perfil de DM"
                            >
                              ✕ Desvincular
                            </button>
                          </>
                        ) : !player.owner ? (
                          <>
                            <span className="opacity-60 italic text-xs">Sin usuario asociado</span>
                            <button
                              type="button"
                              onClick={() => handleChange('owner', dmTargetName)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${subPanelClass} ${tHoverBorder} ${tText}`}
                              title="Asociar opcionalmente este personaje a tu perfil de DM"
                            >
                              🔗 Asociar a mi perfil DM
                            </button>
                          </>
                        ) : (
                          <>
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs opacity-90 ${subPanelClass} ${tConf.accentBorderSubtle}`}>
                              👤 Asociado a: <strong className={tText}>{player.owner}</strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleChange('owner', dmTargetName)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${subPanelClass} ${tHoverBorder} ${tText}`}
                              title="Asociar este personaje a tu perfil de DM"
                            >
                              👑 Asociarme a mí
                            </button>
                            <button
                              type="button"
                              onClick={() => handleChange('owner', null)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-400 font-semibold text-xs transition-colors cursor-pointer"
                              title="Quitar usuario asociado"
                            >
                              ✕ Desvincular
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Barra de Acciones Rápidas */}
              {renderQuickActionsBar()}
            </div>

            {/* Fila Inferior: Mosaico de Atributos del Personaje */}
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5 md:gap-3 items-stretch w-full pt-1">
              {/* Clase */}
              <div className={`p-2 sm:p-2.5 rounded-xl border flex flex-col justify-between transition-all duration-200 shadow-xs ${subPanelClass} ${tConf.accentBorderSubtle} hover:border-amber-500/40 focus-within:border-amber-500/60 ${readOnlyClass}`}>
                <div className="flex items-center justify-between min-h-[18px] mb-1">
                  <label className={`block text-[10px] sm:text-[11px] uppercase tracking-wider font-bold ${tText}`}>Clase</label>
                  <button
                    type="button"
                    onClick={() => setCompendiumModal({ isOpen: true, mode: 'class' })}
                    className="opacity-75 hover:opacity-100 hover:scale-110 text-xs px-1 py-0.5 rounded transition-transform cursor-pointer"
                    title="Elegir Clase o Subclase del compendio"
                  >
                    📖
                  </button>
                </div>
                <LocalInput
                  type="text"
                  placeholder="Ej: Bardo / Hechicero"
                  value={player.clase || ''}
                  onChange={(e) => handleChange('clase', e.target.value)}
                  className="w-full font-semibold text-xs sm:text-sm bg-transparent focus:outline-none truncate"
                  title={player.clase || ''}
                />
              </div>

              {/* Nivel */}
              <div className={`p-2 sm:p-2.5 rounded-xl border flex flex-col justify-between transition-all duration-200 shadow-xs text-center ${subPanelClass} ${tConf.accentBorderSubtle} hover:border-amber-500/40 focus-within:border-amber-500/60 ${readOnlyClass}`}>
                <div className="flex items-center justify-center min-h-[18px] mb-1">
                  <label className={`block text-[10px] sm:text-[11px] uppercase tracking-wider font-bold ${tText}`}>Nivel</label>
                </div>
                <LocalInput
                  type="number"
                  min="1"
                  max="20"
                  value={player.nivel || 1}
                  onChange={(e) => handleLevelUpWithCompendium(e.target.value)}
                  className={`w-full font-black text-sm sm:text-base text-center bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${tText}`}
                />
              </div>

              {/* Raza */}
              <div className={`p-2 sm:p-2.5 rounded-xl border flex flex-col justify-between transition-all duration-200 shadow-xs ${subPanelClass} ${tConf.accentBorderSubtle} hover:border-amber-500/40 focus-within:border-amber-500/60 ${readOnlyClass}`}>
                <div className="flex items-center justify-between min-h-[18px] mb-1">
                  <label className={`block text-[10px] sm:text-[11px] uppercase tracking-wider font-bold ${tText}`}>Raza</label>
                  <button
                    type="button"
                    onClick={() => setCompendiumModal({ isOpen: true, mode: 'species' })}
                    className="opacity-75 hover:opacity-100 hover:scale-110 text-xs px-1 py-0.5 rounded transition-transform cursor-pointer"
                    title="Elegir Raza del compendio"
                  >
                    📖
                  </button>
                </div>
                <LocalInput
                  type="text"
                  placeholder="Ej: Pez, Elfo..."
                  value={player.raza || ''}
                  onChange={(e) => handleChange('raza', e.target.value)}
                  className="w-full font-semibold text-xs sm:text-sm bg-transparent focus:outline-none truncate"
                  title={player.raza || ''}
                />
              </div>

              {/* Origen */}
              <div className={`p-2 sm:p-2.5 rounded-xl border flex flex-col justify-between transition-all duration-200 shadow-xs ${subPanelClass} ${tConf.accentBorderSubtle} hover:border-amber-500/40 focus-within:border-amber-500/60 ${readOnlyClass}`}>
                <div className="flex items-center justify-between min-h-[18px] mb-1">
                  <label className={`block text-[10px] sm:text-[11px] uppercase tracking-wider font-bold ${tText}`}>Origen</label>
                  <button
                    type="button"
                    onClick={() => setCompendiumModal({ isOpen: true, mode: 'background' })}
                    className="opacity-75 hover:opacity-100 hover:scale-110 text-xs px-1 py-0.5 rounded transition-transform cursor-pointer"
                    title="Elegir Trasfondo/Origen del compendio"
                  >
                    📖
                  </button>
                </div>
                <LocalInput
                  type="text"
                  placeholder="Ej: Noble, Erudito..."
                  value={player.origen || ''}
                  onChange={(e) => handleChange('origen', e.target.value)}
                  className="w-full font-semibold text-xs sm:text-sm bg-transparent focus:outline-none truncate"
                  title={player.origen || ''}
                />
              </div>

              {/* Grupo */}
              <div className={`p-2 sm:p-2.5 rounded-xl border flex flex-col justify-between transition-all duration-200 shadow-xs ${subPanelClass} ${tConf.accentBorderSubtle} hover:border-amber-500/40 focus-within:border-amber-500/60 ${dmOnlyClass}`}>
                <div className="flex items-center justify-between min-h-[18px] mb-1">
                  <label className={`block text-[10px] sm:text-[11px] uppercase tracking-wider font-bold ${tText}`}>Grupo</label>
                </div>
                <select
                  value={player.group || 'Grupo Principal'}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'Nuevo...') {
                      const newG = window.prompt("Nombre del nuevo grupo:");
                      if (newG) handleChange('group', newG);
                    } else {
                      handleChange('group', val);
                    }
                  }}
                  className={`w-full font-semibold text-xs sm:text-sm bg-transparent focus:outline-none truncate cursor-pointer ${isLight ? '[color-scheme:light]' : '[color-scheme:dark]'}`}
                  title={player.group || 'Grupo Principal'}
                >
                  {groups && groups.map(g => (
                    <option key={g} value={g} style={selectOptionStyle} className={selectOptionClass}>{g}</option>
                  ))}
                  {(!groups || !groups.includes(player.group || 'Grupo Principal')) && (
                    <option value={player.group || 'Grupo Principal'} style={selectOptionStyle} className={selectOptionClass}>{player.group || 'Grupo Principal'}</option>
                  )}
                  <option value="Nuevo..." style={selectOptionStyle} className={selectOptionClass}>→ Mover a Nuevo Grupo...</option>
                </select>
              </div>

              {/* Diseño y Fondo de Ficha */}
              <div className={`p-2 sm:p-2.5 rounded-xl border flex flex-col justify-between transition-all duration-200 shadow-xs ${subPanelClass} ${tConf.accentBorderSubtle} hover:border-amber-500/40 focus-within:border-amber-500/60`}>
                <div className="flex items-center justify-between min-h-[18px] mb-1 gap-1">
                  <label className={`block text-[10px] sm:text-[11px] uppercase tracking-wider font-bold ${tText}`}>Diseño</label>
                  <button
                    type="button"
                    onClick={() => setSheetGalleryOpen(true)}
                    className={`text-[10px] px-1.5 py-0.5 rounded font-bold transition-colors cursor-pointer truncate max-w-[110px] ${activeSheetBg ? tBg : tSoftBg}`}
                    title={activeSheetBg ? `Fondo activo: ${formatFriendlySheetName(activeSheetBg)}` : 'Elegir fondo ilustrado de Fondos fichas'}
                  >
                    🖼️ {activeSheetBg ? 'Hoja' : 'Fondos'}
                  </button>
                </div>
                <select
                  value={theme}
                  onChange={(e) => handleChange('theme', e.target.value)}
                  className={`w-full font-semibold text-xs sm:text-sm bg-transparent focus:outline-none truncate cursor-pointer ${isLight ? '[color-scheme:light]' : '[color-scheme:dark]'}`}
                  title={THEMES[theme]?.name || ''}
                >
                  {Object.entries(THEMES).map(([k, v]) => (
                    <option key={k} value={k} style={selectOptionStyle} className={selectOptionClass}>{v.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          )
        ) : (
          <div className={`p-4 md:p-6 rounded-2xl border backdrop-blur-md shadow-lg flex items-center justify-center gap-6 ${panelClass} ${tConf.accentBorderSubtle}`}>
            <div className={`w-24 h-24 rounded-2xl overflow-hidden border-2 flex-shrink-0 shadow-md ${tConf.accentBorderSubtle}`}>
              {player.avatar ? (
                <img src={player.avatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-black/20 text-3xl font-bold opacity-50">?</div>
              )}
            </div>
            <div>
              <h2 className={`text-4xl font-serif font-bold ${tText}`}>{player.name}</h2>
              <p className="text-lg opacity-80 mt-1 uppercase tracking-widest">
                {activeTab === 'historia' ? 'Historia del Personaje' : 'Libro de Hechizos'}
              </p>
            </div>
          </div>
        )}

        {activeTab === 'principal' && (
          isIllustratedPrincipal ? (
            <Suspense fallback={<div className="p-8 text-center opacity-60">Cargando hoja ilustrada...</div>}>
              <IllustratedSheetView
                player={player}
                updatePlayer={updatePlayer}
                isReadOnly={isReadOnly}
                canEditCore={canEditCore}
                isForeignProfile={isForeignProfile}
                theme={theme}
                serverPresets={serverSheetPresets}
                onServerPresetsChange={setServerSheetPresets}
                isEditingLayout={isEditingSheetLayout}
                onToggleEditLayout={setIsEditingSheetLayout}
                showCustomFieldsDrawer={showCustomFieldsDrawer}
                onToggleCustomFieldsDrawer={() => setShowCustomFieldsDrawer(v => !v)}
                onOpenGallery={() => setSheetGalleryOpen(true)}
                rollCheck={rollCheck}
                rollWeaponDamage={rollWeaponDamage}
                spendHitDie={spendHitDie}
                getAttrModNum={getAttrModNum}
                formatMod={formatMod}
                habilidades={habilidades}
                atributos={atributos}
                profBonusNum={profBonusNum}
                inspiracionNum={inspiracionNum}
                XP_LEVELS={XP_LEVELS}
                handleLevelUpWithCompendium={handleLevelUpWithCompendium}
                onOpenCompendium={(mode) => setCompendiumModal({ isOpen: true, mode })}
                onOpenInventoryModal={() => setInventoryModalOpen(true)}
                onOpenRasgosModal={() => setRasgosModalOpen(true)}
                onOpenAssignEquipment={onOpenAssignEquipment}
                ensureObjectList={ensureObjectList}
                handleDragStart={handleDragStart}
                handleDrop={handleDrop}
                handleDragOver={handleDragOver}
                changeItemQty={changeItemQty}
                updateItemDesc={updateItemDesc}
                addNewItem={addNewItem}
                newItemName={newItemName}
                setNewItemName={setNewItemName}
                expandedItem={expandedItem}
                setExpandedItem={setExpandedItem}
              />
            </Suspense>
          ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8 items-start">

            {/* Columna 1: Atributos y Salvaciones (3/12) */}
            <div className="lg:col-span-3 space-y-5 flex flex-col relative" style={{ zIndex: 20 }}>
              {/* Tarjeta Compacta 3-en-1: Competencia, Inspiración y Reputación */}
              <div className={`p-3 rounded-xl border backdrop-blur-sm shadow-xs ${panelClass} ${readOnlyClass}`}>
                <div className="grid grid-cols-3 gap-1.5 text-center items-center">
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider opacity-75 truncate w-full" title="Bonificación de Competencia">Compet.</span>
                    <LocalInput
                      type="text"
                      value={player.prof_bonus || '+2'}
                      onChange={(e) => handleChange('prof_bonus', e.target.value)}
                      className={`w-9 h-9 sm:w-10 sm:h-10 mt-1 text-sm font-bold text-center rounded-full border-2 focus:outline-none shadow-inner transition-all ${inputBgClass}`}
                    />
                  </div>
                  <div className="flex flex-col items-center border-x border-current/15 px-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider opacity-75 truncate w-full" title="Inspiración">Inspir.</span>
                    <LocalInput
                      type="text"
                      value={player.inspiracion || ''}
                      placeholder="—"
                      onChange={(e) => handleChange('inspiracion', e.target.value)}
                      className={`w-9 h-9 sm:w-10 sm:h-10 mt-1 text-sm font-bold text-center rounded-lg border-2 focus:outline-none shadow-inner transition-all ${inputBgClass}`}
                    />
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider opacity-75 truncate w-full" title="Reputación">Reput.</span>
                    <LocalInput
                      type="text"
                      value={player.reputacion || ''}
                      placeholder="—"
                      onChange={(e) => handleChange('reputacion', e.target.value)}
                      className={`w-9 h-9 sm:w-10 sm:h-10 mt-1 text-sm font-bold text-center rounded-lg border-2 focus:outline-none shadow-inner transition-all ${inputBgClass}`}
                    />
                  </div>
                </div>
              </div>

              <div className={`p-6 rounded-xl border backdrop-blur-sm space-y-6 flex flex-col items-center ${panelClass}`}>
                {atributos.map(attr => {
                  const isBelleza = attr.id === 'belleza';
                  const modNum = getAttrModNum(attr.id);
                  const modStr = formatMod(modNum);
                  const defaultScore = isBelleza ? '50' : '10';
                  const currentScore = player.atributos?.[attr.id]?.score !== undefined && player.atributos?.[attr.id]?.score !== null && player.atributos?.[attr.id]?.score !== ''
                    ? player.atributos[attr.id].score
                    : defaultScore;

                  return (
                    <div key={attr.id} className="relative flex flex-col items-center">
                      <div className={`w-20 h-24 rounded-lg border-2 flex flex-col items-center justify-start pt-2 relative z-10 ${subPanelClass} ${tBorder}`}>
                        <span className="text-[10px] uppercase tracking-tighter font-bold opacity-70 mb-1 text-center leading-tight px-1">{attr.name}</span>
                        <div
                          onClick={() => rollCheck(`Prueba de ${attr.name}`, modNum, { addInspiration: true })}
                          className="w-12 text-2xl font-bold text-center bg-transparent focus:outline-none flex items-center justify-center pt-1 cursor-pointer hover:scale-110 active:scale-95 transition-transform"
                          title={`🎲 Clic para tirar 1d20 ${modStr}${parsedInspiration.label ? ` + Insp ${parsedInspiration.label}` : ''} (${attr.name})`}
                        >
                          {modStr}
                        </div>
                      </div>
                      <div className={`absolute -bottom-3 w-12 h-8 rounded-full border-2 flex items-center justify-center z-20 ${tConf.modalClass} ${tBorder} ${readOnlyClass}`}>
                        <LocalInput
                          type="number"
                          value={currentScore}
                          onChange={(e) => {
                            const val = e.target.value;
                            const fallback = isBelleza ? 50 : 10;
                            const parsed = parseInt(val, 10);
                            const num = Number.isFinite(parsed) ? parsed : fallback;
                            const newMod = formatMod(isBelleza ? Math.floor((num - 50) / 10) : Math.floor((num - 10) / 2));
                            handleStatChange('atributos', attr.id, { score: val, mod: newMod });
                          }}
                          className="w-10 text-xs md:text-sm text-center bg-transparent focus:outline-none font-bold [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none px-0"
                          title={`Puntuación de ${attr.name}${isBelleza ? ' (1-100, media: 50, 100 = +5)' : ' (1-20, media: 10, 20 = +5)'}`}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Tiradas de Salvación */}
              <div className={`p-4 sm:p-5 rounded-xl border backdrop-blur-sm space-y-2 shadow-xs ${panelClass}`}>
                <h3 className="text-center font-bold text-xs uppercase tracking-widest border-b border-current pb-2 mb-3 opacity-70">Tiradas de Salvación</h3>
                {atributos.map(attr => {
                  const isProf = player.salvaciones?.[attr.id]?.prof || false;
                  const baseNum = getAttrModNum(attr.id) + (isProf ? profBonusNum : 0) + inspiracionNum;
                  const customOffset = player.salvaciones?.[attr.id]?.customOffset || 0;
                  const totalMod = formatMod(baseNum + customOffset);
                  return (
                    <div key={`sav_${attr.id}`} className="flex items-center gap-2">
                      <LocalInput
                        type="checkbox"
                        checked={isProf}
                        onChange={(e) => handleStatChange('salvaciones', attr.id, { ...player.salvaciones?.[attr.id], prof: e.target.checked })}
                        className={`w-4 h-4 rounded-full appearance-none border-2 checked:bg-current cursor-pointer ${tBorder} ${tText} ${readOnlyClass}`}
                      />
                      <LocalInput
                        type="text"
                        value={totalMod}
                        onChange={(e) => {
                          const valStr = e.target.value;
                          if (!valStr) {
                            handleStatChange('salvaciones', attr.id, { ...player.salvaciones?.[attr.id], customOffset: 0 });
                          } else {
                            const parsed = parseInt(valStr.replace(/[^0-9-]/g, ''));
                            if (!isNaN(parsed)) {
                              handleStatChange('salvaciones', attr.id, { ...player.salvaciones?.[attr.id], customOffset: parsed - baseNum });
                            }
                          }
                        }}
                        className={`w-8 text-center border-b font-mono font-bold bg-transparent focus:outline-none ${tBorder} ${tText} ${readOnlyClass}`}
                        title="Edita para añadir un bonificador extra"
                      />
                      <span
                        onClick={() => rollCheck(`Salvación de ${attr.name}`, baseNum + customOffset)}
                        className="text-xs sm:text-sm font-medium cursor-pointer hover:underline hover:opacity-80 transition-opacity truncate"
                        title={`🎲 Clic para tirar Salvación de ${attr.name} (${totalMod})`}
                      >
                        {attr.name}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* ============================================================== */}
            {/* COLUMNA 2: COMBATE, VIDA Y ATAQUES (5/12)                       */}
            {/* ============================================================== */}
            <div className="lg:col-span-5 space-y-5 flex flex-col relative" style={{ zIndex: 30 }}>

              {/* Resumen compacto de pasivas de equipo y toggles situacionales */}
              {(() => {
                const eqBadges = Array.isArray(player.equipment_passive_state?.activeSummaryBadges)
                  ? player.equipment_passive_state.activeSummaryBadges
                  : [];
                const eqToggles = Array.isArray(player.equipment_passive_state?.situationalToggles)
                  ? player.equipment_passive_state.situationalToggles
                  : [];
                if (eqBadges.length === 0 && eqToggles.length === 0) return null;
                return (
                  <div className={`p-3 rounded-xl border backdrop-blur-sm shadow-xs space-y-2 ${panelClass}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${tText}`}>
                        ✨ Equipo Activo
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('equipamiento')}
                        className="text-[10px] opacity-70 hover:opacity-100 hover:underline cursor-pointer"
                      >
                        Gestionar →
                      </button>
                    </div>
                    {eqBadges.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {eqBadges.map((b, i) => (
                          <span
                            key={i}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400"
                          >
                            {b}
                          </span>
                        ))}
                      </div>
                    )}
                    {eqToggles.length > 0 && !isForeignProfile && (
                      <div className="flex flex-wrap gap-1 pt-1 border-t border-current/10">
                        {eqToggles.map((tog) => (
                          <button
                            key={tog.id}
                            type="button"
                            onClick={() => handleToggleEquipmentSituational(tog.id)}
                            className={`text-[10px] px-2 py-0.5 rounded-md border font-semibold transition-colors cursor-pointer ${
                              tog.active
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                : `${subPanelClass} opacity-75 hover:opacity-100`
                            }`}
                            title={`${tog.itemName}: ${tog.label}`}
                          >
                            {tog.active ? '✅' : '⬜'} {tog.itemName}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Combate y Vida */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Clase de Armadura y Velocidad */}
                <div className={`p-4 rounded-xl border backdrop-blur-sm flex flex-col items-center justify-center space-y-2 shadow-xs ${panelClass}`}>
                  <span className={`text-xs uppercase tracking-widest opacity-80 text-center leading-tight mb-1 ${readOnlyClass}`}>Clase de<br />Armadura</span>
                  <div className={`relative flex items-center justify-center w-20 h-24 ${readOnlyClass}`}>
                    <svg viewBox="0 0 24 24" fill="currentColor" className={`absolute inset-0 w-full h-full opacity-10 ${tText}`}>
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" className={`absolute inset-0 w-full h-full ${tText}`}>
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                    <LocalInput
                      type="number"
                      value={player.ca ?? 10}
                      onChange={(e) => {
                        const parsed = parseInt(e.target.value, 10);
                        handleChange('ca', Number.isFinite(parsed) ? parsed : 10);
                      }}
                      className={`relative z-10 text-3xl font-bold text-center w-14 h-14 bg-transparent focus:outline-none transition-all ${tText}`}
                    />
                  </div>
                  <div className={`w-full pt-2 mt-1 border-t ${tBorder} flex flex-col items-center gap-0.5 ${isForeignProfile ? 'pointer-events-none opacity-70' : ''}`}>
                    <span className="text-[10px] uppercase tracking-widest opacity-75">Velocidad</span>
                    <div className="flex items-center justify-center gap-1">
                      <LocalInput
                        type="number"
                        min="0"
                        step="5"
                        readOnly={Boolean(isForeignProfile)}
                        value={player.velocidad ?? 30}
                        onChange={(e) => handleChange('velocidad', Math.max(0, parseInt(e.target.value, 10) || 0))}
                        className={`w-14 text-center font-bold text-base bg-transparent border-b focus:outline-none ${tBorder} ${tText}`}
                        title="Velocidad en pies (editable manualmente; Monjes y Bárbaros suman bono automático al subir de nivel)"
                      />
                      <span className="text-[11px] opacity-75">pies</span>
                    </div>
                    <span className="text-[10px] opacity-65">
                      🏃 {Math.floor((Number.isFinite(Number(player.velocidad)) ? Number(player.velocidad) : 30) / 5)} casillas
                    </span>
                  </div>
                </div>

                {/* Puntos de Golpe + Vida Temp + Dados de Golpe */}
                <div className={`p-4 sm:col-span-2 rounded-xl border backdrop-blur-sm flex flex-col justify-center space-y-3.5 shadow-xs ${panelClass}`}>
                  {/* Vida Normal */}
                  <div>
                    <div className="flex justify-between items-end mb-1.5">
                      <span className="text-xs font-bold uppercase tracking-widest text-red-500">Puntos de Golpe</span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleChange('hp_current', Math.max(0, (player.hp_current || 0) - 1))}
                          className="w-6 h-6 flex items-center justify-center rounded bg-red-500/20 border border-red-500/30 text-red-500 hover:bg-red-500/40 hover:text-white transition-colors font-bold text-sm cursor-pointer"
                          title="Restar 1 de Vida"
                        >-</button>
                        <LocalInput
                          type="number"
                          value={player.hp_current || 0}
                          onChange={(e) => {
                            let val = parseInt(e.target.value) || 0;
                            const max = player.hp_max || 0;
                            handleChange('hp_current', Math.max(0, Math.min(max, val)));
                          }}
                          className={`w-12 text-center bg-transparent border-b text-lg font-bold focus:outline-none ${tBorder}`}
                        />
                        <button
                          onClick={() => {
                            const max = player.hp_max || 0;
                            handleChange('hp_current', Math.min(max, (player.hp_current || 0) + 1));
                          }}
                          className="w-6 h-6 flex items-center justify-center rounded bg-green-500/20 border border-green-500/30 text-green-500 hover:bg-green-500/40 hover:text-white transition-colors font-bold text-sm cursor-pointer"
                          title="Sumar 1 de Vida"
                        >+</button>
                        <span className="text-lg font-bold opacity-50 ml-0.5">/</span>
                        <LocalInput
                          type="number"
                          value={player.hp_max || 10}
                          onChange={(e) => {
                            const newMax = parseInt(e.target.value) || 0;
                            const newCurrent = Math.min(player.hp_current || 0, newMax);
                            updatePlayer({ ...player, hp_max: newMax, hp_current: newCurrent });
                          }}
                          className={`w-12 text-center bg-transparent border-b text-lg font-bold focus:outline-none opacity-50 ${tBorder} ${readOnlyClass}`}
                        />
                      </div>
                    </div>
                    {renderIcons(player.hp_current || 0, player.hp_max || 10, 'heart')}
                  </div>

                  {/* Vida Temporal */}
                  <div>
                    <div className="flex justify-between items-end mb-1.5 border-t border-current/15 pt-2.5">
                      <span className="text-xs font-bold uppercase tracking-widest text-blue-400">Vida Temporal</span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleChange('hp_temp', Math.max(0, (player.hp_temp || 0) - 1))}
                          className="w-6 h-6 flex items-center justify-center rounded bg-red-500/20 border border-red-500/30 text-red-500 hover:bg-red-500/40 hover:text-white transition-colors font-bold text-sm cursor-pointer"
                          title="Restar 1 de Vida Temporal"
                        >-</button>
                        <LocalInput
                          type="number"
                          min="0"
                          value={player.hp_temp || 0}
                          onChange={(e) => {
                            const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                            const nextMax = Math.max(player.hp_temp_max || 0, val);
                            updatePlayer({ ...player, hp_temp: val, hp_temp_max: nextMax });
                          }}
                          className={`w-12 text-center bg-transparent border-b text-lg font-bold focus:outline-none ${tBorder}`}
                        />
                        <button
                          onClick={() => {
                            const nextVal = (player.hp_temp || 0) + 1;
                            const nextMax = Math.max(player.hp_temp_max || 0, nextVal);
                            updatePlayer({ ...player, hp_temp: nextVal, hp_temp_max: nextMax });
                          }}
                          className="w-6 h-6 flex items-center justify-center rounded bg-green-500/20 border border-green-500/30 text-green-500 hover:bg-green-500/40 hover:text-white transition-colors font-bold text-sm cursor-pointer"
                          title="Sumar 1 de Vida Temporal"
                        >+</button>
                        <span className="text-lg font-bold opacity-50 ml-0.5">/</span>
                        <LocalInput
                          type="number"
                          value={player.hp_temp_max || 0}
                          onChange={(e) => {
                            const newMax = parseInt(e.target.value) || 0;
                            const newCurrent = Math.min(player.hp_temp || 0, newMax);
                            updatePlayer({ ...player, hp_temp_max: newMax, hp_temp: newCurrent });
                          }}
                          className={`w-12 bg-transparent border-b text-center text-lg font-bold focus:outline-none opacity-50 ${tBorder}`}
                        />
                      </div>
                    </div>
                    {renderIcons(player.hp_temp || 0, Math.max(player.hp_temp || 0, player.hp_temp_max || 0), 'shield')}
                  </div>

                  {/* Dados de Golpe */}
                  <div className="flex flex-wrap justify-between items-center gap-2 border-t border-current/15 pt-2.5">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold uppercase tracking-widest ${tText}`}>Dados de Golpe</span>
                      <span className={`text-xs font-mono opacity-85 px-2 py-0.5 rounded border ${subPanelClass}`}>
                        {player.hit_dice_current !== undefined ? player.hit_dice_current : (player.nivel || 1)} / {player.nivel || 1} ({player.hit_die || '1d8'})
                      </span>
                    </div>
                    {!isForeignProfile && (
                      <button
                        type="button"
                        disabled={(player.hit_dice_current !== undefined ? player.hit_dice_current : (player.nivel || 1)) <= 0}
                        onClick={spendHitDie}
                        className={`px-2.5 py-1 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer ${tSoftBg}`}
                        title="Gastar 1 Dado de Golpe para curarte en un Descanso Corto"
                      >
                        🎲 Curar
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Nivel / Experiencia */}
              <div className={`p-4 rounded-xl border backdrop-blur-sm shadow-xs ${panelClass} ${readOnlyClass}`}>
                {(() => {
                  const xpLevels = XP_LEVELS;
                  const currentXP = player.xp !== undefined ? player.xp : (xpLevels[(player.nivel || 1) - 1] || 0);
                  let calcLevel = player.nivel || 1;
                  if (player.xp !== undefined) {
                    calcLevel = 1;
                    for (let i = xpLevels.length - 1; i >= 0; i--) {
                      if (currentXP >= xpLevels[i]) {
                        calcLevel = i + 1;
                        break;
                      }
                    }
                  }
                  const currentLevelXP = xpLevels[calcLevel - 1] || 0;
                  const nextLevelXP = calcLevel < 20 ? xpLevels[calcLevel] : currentLevelXP;
                  const progressPercent = calcLevel < 20
                    ? ((currentXP - currentLevelXP) / (nextLevelXP - currentLevelXP)) * 100
                    : 100;

                  return (
                    <div className="flex flex-col w-full">
                      <div className="flex items-end justify-between mb-2">
                        <label className={`text-xs uppercase tracking-widest font-bold ${tText}`}>Nivel / Experiencia</label>
                        <span className="text-xs opacity-80 font-mono tracking-tighter">{currentXP} / {calcLevel < 20 ? nextLevelXP : 'Max'} XP</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="flex flex-col items-center justify-center">
                          <LocalInput
                            type="number"
                            value={calcLevel}
                            onChange={(e) => handleLevelUpWithCompendium(e.target.value)}
                            className={`w-12 h-12 text-2xl font-bold border-2 focus:outline-none text-center rounded-lg transition-colors bg-transparent ${tText} ${tBorder}`}
                            title="Nivel"
                          />
                        </div>
                        <div className="flex-1 flex flex-col justify-center gap-2">
                          <LocalInput
                            type="number"
                            value={currentXP}
                            onChange={(e) => {
                              const newXp = parseInt(e.target.value) || 0;
                              let newLevel = 1;
                              for (let i = xpLevels.length - 1; i >= 0; i--) {
                                if (newXp >= xpLevels[i]) {
                                  newLevel = i + 1;
                                  break;
                                }
                              }
                              handleLevelUpWithCompendium(newLevel, newXp);
                            }}
                            className={`w-full font-medium border-b focus:outline-none px-2 py-0.5 text-base transition-colors bg-transparent ${isLight ? 'border-black/20 text-[#3d2b1f]' : 'border-white/20 text-inherit'}`}
                            placeholder="Puntos de Experiencia"
                            title="Puntos de Experiencia (XP)"
                          />
                          <div className={`w-full h-2.5 rounded-full overflow-hidden shadow-inner ${isLight ? 'bg-black/10' : 'bg-black/40'}`}>
                            <div
                              className={`h-full ${tBg.split(' ')[0]} transition-all duration-500`}
                              style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Espacios de Conjuro */}
              {renderSpellSlotsWidget()}

              {/* Ataques y Conjuros */}
              <div className={`p-4 md:p-5 rounded-xl border backdrop-blur-sm flex flex-col shadow-xs ${panelClass}`}>
                <div className={`flex justify-between items-center mb-3 border-b ${tConf.accentBorderSubtle} pb-2`}>
                  <h3 className={`text-sm font-bold uppercase tracking-wider flex items-center gap-2 ${tText}`}>
                    ⚔️ Ataques y Conjuros
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCompendiumModal({ isOpen: true, mode: 'weapon' })}
                      className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider shadow-sm transition-colors cursor-pointer ${tBg} ${tBgHover}`}
                      title="Añadir arma del compendio con maestrías 2024"
                    >
                      + Arma 2024
                    </button>
                    <span className="text-[11px] opacity-60 hidden sm:inline">Tiradas automáticas</span>
                  </div>
                </div>

                {/* Lista de Armas / Ataques */}
                <div className="flex flex-col gap-3 mb-4">
                  {(() => {
                    const displayedAttacks = (Array.isArray(player.ataques) && player.ataques.length > 0)
                      ? player.ataques.map(a => (a && typeof a === 'object' ? a : {}))
                      : [{}, {}, {}];
                    return displayedAttacks.map((atk, idx) => {
                      const cloneAttacks = () => displayedAttacks.map(a => ({ ...a }));
                      return (
                        <div
                          key={`atk-${idx}`}
                          className={`p-3 rounded-xl border flex flex-col gap-2 transition-colors shadow-xs overflow-hidden ${subPanelClass} ${tHoverBorder}`}
                        >
                          {/* Fila 1: Nombre del Arma completo + Botón Eliminar */}
                          <div className="flex items-center gap-2 w-full">
                            <span className="text-base select-none">⚔️</span>
                            <LocalInput
                              type="text"
                              value={atk.nombre !== undefined ? atk.nombre : (atk.name || '')}
                              placeholder="Nombre del arma (ej: Espada Larga)..."
                              onChange={(e) => {
                                const newAtk = cloneAttacks();
                                newAtk[idx] = { ...newAtk[idx], nombre: e.target.value, name: e.target.value };
                                handleChange('ataques', newAtk);
                              }}
                              className={`flex-1 min-w-0 font-bold text-sm px-2.5 py-1.5 rounded-lg border focus:outline-none focus:ring-1 ${inputBgClass}`}
                            />
                            {canEditCore && displayedAttacks.length > 1 && (
                              <button
                                type="button"
                                title="Eliminar arma"
                                onClick={() => {
                                  const newAtk = displayedAttacks.filter((_, i) => i !== idx);
                                  handleChange('ataques', newAtk);
                                }}
                                className="opacity-40 hover:opacity-100 hover:text-red-400 p-1 text-xs transition-opacity rounded flex-shrink-0 cursor-pointer"
                              >
                                ✕
                              </button>
                            )}
                          </div>

                          {/* Fila 2: Inputs de Bonif. Ataque y Daño/Tipo */}
                          <div className="grid grid-cols-2 gap-2.5 w-full">
                            <div className="flex flex-col gap-1 min-w-0">
                              <span className="text-[10px] uppercase font-bold tracking-wider opacity-60 text-center truncate">
                                Bonif. Ataque
                              </span>
                              <LocalInput
                                type="text"
                                value={atk.bono !== undefined ? atk.bono : (atk.bonus !== undefined ? atk.bonus : '')}
                                placeholder={player.prof_bonus ? (String(player.prof_bonus).startsWith('+') || String(player.prof_bonus).startsWith('-') ? String(player.prof_bonus) : '+' + player.prof_bonus) : '+5'}
                                onChange={(e) => {
                                  const newAtk = cloneAttacks();
                                  newAtk[idx] = { ...newAtk[idx], bono: e.target.value, bonus: e.target.value };
                                  handleChange('ataques', newAtk);
                                }}
                                className={`w-full min-w-0 px-2 py-1 text-center rounded-lg border font-bold font-mono text-sm focus:outline-none focus:ring-1 ${inputBgClass}`}
                              />
                            </div>

                            <div className="flex flex-col gap-1 min-w-0">
                              <span className="text-[10px] uppercase font-bold tracking-wider opacity-60 text-center truncate">
                                Daño / Tipo
                              </span>
                              <LocalInput
                                type="text"
                                value={atk.dano !== undefined ? atk.dano : (atk.damage || '')}
                                placeholder="1d8+FL Cortante"
                                onChange={(e) => {
                                  const newAtk = cloneAttacks();
                                  newAtk[idx] = { ...newAtk[idx], dano: e.target.value, damage: e.target.value };
                                  handleChange('ataques', newAtk);
                                }}
                                className={`w-full min-w-0 px-2 py-1 text-center rounded-lg border font-bold text-sm focus:outline-none focus:ring-1 ${inputBgClass}`}
                              />
                            </div>
                          </div>

                          {/* Fila 3: Botones de Acción (Impacto y Daño) */}
                          <div className="grid grid-cols-2 gap-2 w-full pt-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                const weaponName = (atk.nombre || atk.name || '').trim() || 'Arma';
                                const bonusNum = extractSignedInt(atk.bono !== undefined ? atk.bono : (atk.bonus !== undefined ? atk.bonus : '0'), 0);
                                rollCheck(`Ataque con ${weaponName}`, bonusNum, { addInspiration: true });
                              }}
                              className={`w-full py-1.5 px-2 rounded-lg text-xs font-bold transition-colors active:scale-95 flex items-center justify-center gap-1.5 shadow-xs truncate cursor-pointer ${tSoftBg}`}
                              title={`🎯 Tirar Impacto (1d20 ${atk.bono || atk.bonus ? (String(atk.bono || atk.bonus).startsWith('+') || String(atk.bono || atk.bonus).startsWith('-') ? (atk.bono || atk.bonus) : '+' + (atk.bono || atk.bonus)) : '+0'}${parsedInspiration.label ? ` + Insp ${parsedInspiration.label}` : ''})`}
                            >
                              <span>🎯</span>
                              <span className="font-sans font-bold">Impacto</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                rollWeaponDamage(atk);
                              }}
                              className={`w-full py-1.5 px-2 rounded-lg text-xs font-bold transition-colors active:scale-95 flex items-center justify-center gap-1.5 shadow-xs truncate cursor-pointer ${tSoftBg}`}
                              title={`💥 Tirar Daño (${atk.dano || atk.damage || 'Ej: 1d8+FL Cortante'}${parsedInspiration.label ? ` + Insp ${parsedInspiration.label}` : ''})`}
                            >
                              <span>💥</span>
                              <span className="font-sans font-bold">Daño</span>
                            </button>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>

                <div className="flex justify-between items-center mt-auto pt-2 border-t border-current/10 mb-1">
                  <span className="text-xs uppercase font-bold tracking-wider opacity-70">
                    Notas de Ataque y Rasgos
                  </span>
                  {canEditCore && (
                    <button
                      type="button"
                      onClick={() => {
                        const base = (Array.isArray(player.ataques) && player.ataques.length > 0)
                          ? player.ataques.map(a => (a && typeof a === 'object' ? { ...a } : {}))
                          : [{}, {}, {}];
                        handleChange('ataques', [...base, { nombre: '', bono: '', dano: '' }]);
                      }}
                      className={`text-[11px] px-2 py-0.5 rounded font-bold transition-colors cursor-pointer ${tSoftBg}`}
                    >
                      + Añadir Arma
                    </button>
                  )}
                </div>

                <LocalTextarea
                  value={player.ataques_notas || ''}
                  onChange={(e) => handleChange('ataques_notas', e.target.value)}
                  placeholder="Rasgos adicionales, alcance de armas arrojadizas, munición, etc."
                  className={`w-full h-24 p-3 rounded-lg border text-sm resize-none focus:outline-none focus:ring-1 leading-[28px] ${inputBgClass} custom-scrollbar`}
                  style={{
                    backgroundImage: isLight
                      ? 'repeating-linear-gradient(transparent, transparent 27px, rgba(0,0,0,0.05) 28px)'
                      : 'repeating-linear-gradient(transparent, transparent 27px, rgba(255,255,255,0.05) 28px)',
                    backgroundAttachment: 'local'
                  }}
                />
              </div>

            </div>

            {/* ============================================================== */}
            {/* COLUMNA 3: HABILIDADES Y EQUIPO (4/12)                          */}
            {/* ============================================================== */}
            <div className="lg:col-span-4 space-y-5 flex flex-col relative" style={{ zIndex: 40 }}>

              {/* Habilidades (18 Habilidades) */}
              <div className={`p-4 md:p-5 rounded-xl border backdrop-blur-sm space-y-1.5 relative shadow-xs ${panelClass}`}>
                <h3 className="text-center font-bold text-xs uppercase tracking-widest border-b border-current pb-2 mb-3 opacity-70">Habilidades</h3>
                {habilidades.map(hab => {
                  const isProf = player.habilidades?.[hab.id]?.prof || false;
                  const baseNum = getAttrModNum(hab.attrId) + (isProf ? profBonusNum : 0) + inspiracionNum;
                  const customOffset = player.habilidades?.[hab.id]?.customOffset || 0;
                  const totalMod = formatMod(baseNum + customOffset);
                  return (
                    <div key={hab.id} className="group relative flex items-center gap-1.5 sm:gap-2">
                      <LocalInput
                        type="checkbox"
                        checked={isProf}
                        onChange={(e) => handleStatChange('habilidades', hab.id, { ...player.habilidades?.[hab.id], prof: e.target.checked })}
                        className={`w-4 h-4 rounded-full appearance-none border-2 checked:bg-current cursor-pointer flex-shrink-0 ${tBorder} ${tText} ${readOnlyClass}`}
                      />
                      <LocalInput
                        type="text"
                        value={totalMod}
                        onChange={(e) => {
                          const valStr = e.target.value;
                          if (!valStr) {
                            handleStatChange('habilidades', hab.id, { ...player.habilidades?.[hab.id], customOffset: 0 });
                          } else {
                            const parsed = parseInt(valStr.replace(/[^0-9-]/g, ''));
                            if (!isNaN(parsed)) {
                              handleStatChange('habilidades', hab.id, { ...player.habilidades?.[hab.id], customOffset: parsed - baseNum });
                            }
                          }
                        }}
                        className={`w-7 sm:w-8 text-center border-b font-mono font-bold bg-transparent flex-shrink-0 focus:outline-none ${tBorder} ${tText} ${readOnlyClass}`}
                        title="Edita para añadir un bonificador extra"
                      />
                      <span
                        onClick={() => rollCheck(`Habilidad: ${hab.name}`, baseNum + customOffset)}
                        className="text-xs sm:text-sm font-medium flex-1 truncate cursor-pointer hover:underline hover:opacity-80 transition-opacity"
                        title={`🎲 Clic para tirar ${hab.name} (${totalMod})`}
                      >
                        {hab.name}
                      </span>
                      <span className="text-[10px] opacity-50 uppercase w-6 text-right flex-shrink-0">({hab.attr})</span>
                      <button
                        type="button"
                        onClick={() => setActiveSkillInfo(activeSkillInfo === hab.id ? null : hab.id)}
                        className={`text-xs transition-opacity flex-shrink-0 cursor-pointer outline-none focus:opacity-100 pointer-events-auto ${activeSkillInfo === hab.id ? 'opacity-100' : 'opacity-40 hover:opacity-100'}`}
                      >
                        ℹ️
                      </button>

                      {activeSkillInfo === hab.id && (
                        <div className={`absolute right-0 top-full mt-1 w-64 p-3 rounded-xl text-xs shadow-xl z-[100] border ${tConf.modalClass} ${tBorder} whitespace-normal leading-relaxed pointer-events-auto`}>
                          <div className="flex justify-between items-start mb-1">
                            <strong className={tText}>{hab.name}</strong>
                            <button
                              type="button"
                              onClick={() => setActiveSkillInfo(null)}
                              className="opacity-60 hover:opacity-100 leading-none px-1 cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                          {hab.desc}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Monedas */}
              <div className={`p-4 md:p-5 rounded-xl border backdrop-blur-sm shadow-xs ${panelClass} ${isForeignProfile ? "pointer-events-none opacity-70" : ""}`}>
                <h3 className={`text-sm font-bold uppercase tracking-wider mb-3 border-b ${tConf.accentBorderSubtle} pb-2 ${tText}`}>Monedas</h3>
                <div className="grid grid-cols-5 gap-1.5 sm:gap-2 text-center">
                  {['ppt', 'po', 'pe', 'pp', 'pc'].map(coin => (
                    <div key={coin} className="flex flex-col items-center">
                      <label className="text-[11px] font-bold uppercase mb-1 opacity-70">{coin}</label>
                      <LocalInput
                        type="number"
                        value={player.money?.[coin] || 0}
                        onChange={(e) => handleMoneyChange(coin, e.target.value)}
                        className={`w-full text-center py-1.5 rounded font-mono text-xs sm:text-sm border focus:outline-none focus:ring-1 transition-all ${inputBgClass}`}
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-3 pt-2.5 border-t border-current/15 text-[0.65rem] sm:text-[0.7rem] opacity-70 leading-relaxed text-center font-medium">
                  1 PPT = 10 PO &nbsp;|&nbsp; 1 PO = 2 PE &nbsp;|&nbsp; 1 PE = 5 PP &nbsp;|&nbsp; 1 PP = 10 PC
                </div>
              </div>

              {/* Mochila / Inventario */}
              <div
                className={`p-4 md:p-5 rounded-xl border backdrop-blur-sm flex flex-col min-h-[360px] max-h-[520px] shadow-xs ${panelClass}`}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, 'inventory')}
              >
                <div className={`flex justify-between items-center mb-2.5 border-b ${tConf.accentBorderSubtle} pb-2 gap-1.5 flex-wrap`}>
                  <h3 className={`text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 ${tText}`}>
                    <span>🎒</span>
                    <span>Mochila / Inventario</span>
                  </h3>
                  <div className="flex items-center gap-1.5">
                    {!isReadOnly && onOpenAssignEquipment && (
                      <button
                        type="button"
                        onClick={() => onOpenAssignEquipment(player.id)}
                        className={`text-xs px-2 py-1 rounded font-bold transition-colors uppercase tracking-wider shadow-xs cursor-pointer ${tSoftBg}`}
                        title="Asignar equipamiento del catálogo D&D 5e (Solo DM)"
                      >
                        + Equipo 5e
                      </button>
                    )}
                    <button
                      onClick={() => setInventoryModalOpen(true)}
                      className={`text-xs px-2.5 py-1 rounded font-bold ${tBg} ${tBgHover} transition-colors uppercase tracking-wider shadow-xs cursor-pointer`}
                    >
                      Ver Todo
                    </button>
                  </div>
                </div>
                {!isForeignProfile && (
                  <div className="flex gap-2 mb-3">
                    <input
                      type="text"
                      value={newItemName}
                      onChange={e => setNewItemName(e.target.value)}
                      placeholder="Nuevo objeto..."
                      onKeyDown={e => e.key === 'Enter' && addNewItem('inventory')}
                      className={`flex-1 text-sm px-3 py-1.5 rounded-lg border focus:outline-none ${inputBgClass}`}
                    />
                    <button onClick={() => addNewItem('inventory')} className={`px-3 py-1.5 ${tBg} font-bold rounded-lg cursor-pointer ${tBgHover}`}>+</button>
                  </div>
                )}
                <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 pr-1">
                  {inventoryList.map((item, idx) => {
                    const isExpanded = expandedItem === `inventory-${idx}`;
                    return (
                      <div key={`inv-${idx}`} className={`flex flex-col rounded-lg border shadow-xs transition-transform hover:scale-[1.01] ${blockClass}`}>
                        <div
                          draggable
                          onDragStart={(e) => handleDragStart(e, 'inventory', idx)}
                          className="flex items-center justify-between p-2.5 cursor-grab active:cursor-grabbing"
                        >
                          <div className="flex items-center gap-1.5 flex-1 min-w-0">
                            <button
                              onClick={() => setExpandedItem(isExpanded ? null : `inventory-${idx}`)}
                              className="text-xs opacity-60 hover:opacity-100 cursor-pointer"
                              title="Ver descripción"
                            >
                              📝
                            </button>
                            <span className="font-semibold text-xs sm:text-sm flex-1 leading-tight mr-1 truncate">{item.name}</span>
                          </div>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            {!isForeignProfile && (
                              <button onClick={() => changeItemQty('inventory', idx, -1)} className="w-5 h-5 rounded bg-black/20 hover:bg-black/40 flex items-center justify-center font-bold text-xs cursor-pointer">-</button>
                            )}
                            <span className="font-mono text-xs w-6 text-center">x{item.qty}</span>
                            {!isForeignProfile && (
                              <button onClick={() => changeItemQty('inventory', idx, 1)} className="w-5 h-5 rounded bg-black/20 hover:bg-black/40 flex items-center justify-center font-bold text-xs cursor-pointer">+</button>
                            )}
                          </div>
                        </div>

                        <DescriptionModal
                          isOpen={isExpanded}
                          onClose={() => setExpandedItem(null)}
                          title={item.name}
                          description={item.desc || ''}
                          image={item.image || null}
                          onChange={(val) => updateItemDesc('inventory', idx, val)}
                          isReadOnly={Boolean(isForeignProfile)}
                          theme={theme}
                          inputBgClass={inputBgClass}
                        />
                      </div>
                    )
                  })}
                  {inventoryList.length === 0 && <div className="h-28 flex items-center justify-center text-xs opacity-30 italic border-2 border-dashed border-current rounded-lg">Mochila vacía</div>}
                </div>
              </div>

            </div>

            {/* Fila 3: Listas de Texto Varias (Fila inferior completa) */}
            <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-3 gap-6 mt-2 relative" style={{ zIndex: 10 }}>
              <div className={`p-6 rounded-xl border backdrop-blur-sm flex flex-col h-64 ${panelClass}`}>
                <div className={`flex justify-between items-center mb-4 border-b ${tConf.accentBorderSubtle} pb-2 gap-2 flex-wrap`}>
                  <h3 className={`text-sm font-bold uppercase tracking-wider ${tText}`}>Rasgos y Atributos</h3>
                  <div className="flex gap-1.5 flex-wrap">
                    {canEditCore && (
                      <>
                        <button
                          type="button"
                          onClick={() => setCompendiumModal({ isOpen: true, mode: 'subclass' })}
                          className={`text-xs px-2.5 py-1 rounded font-bold transition-colors uppercase tracking-wider shadow-sm ${tSoftBg}`}
                          title="Añadir subclase del compendio"
                        >
                          + Subclase
                        </button>
                        <button
                          type="button"
                          onClick={() => setCompendiumModal({ isOpen: true, mode: 'feat' })}
                          className={`text-xs px-2.5 py-1 rounded font-bold transition-colors uppercase tracking-wider shadow-sm ${tSoftBg}`}
                          title="Añadir dote o talento del compendio"
                        >
                          + Dote
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => setRasgosModalOpen(true)}
                      className={`text-xs px-3 py-1 rounded font-bold ${tBg} ${tBgHover} transition-colors uppercase tracking-wider shadow-sm`}
                    >
                      Ver Todo
                    </button>
                  </div>
                </div>
                <LocalTextarea
                  value={player.rasgos || ''}
                  onChange={(e) => handleChange('rasgos', e.target.value)}
                  className={`flex-1 w-full p-3 rounded border resize-none focus:outline-none focus:ring-2 custom-scrollbar transition-colors ${inputBgClass}`}
                  placeholder="Describe tus rasgos raciales, de clase, talentos..."
                />
              </div>
              <div className={`p-6 rounded-xl border backdrop-blur-sm flex flex-col h-64 ${panelClass}`}>
                <h3 className={`text-sm font-bold uppercase tracking-wider mb-4 border-b ${tConf.accentBorderSubtle} pb-2 ${tText}`}>Competencias e Idiomas</h3>
                <LocalTextarea
                  value={player.competencias_idiomas || ''}
                  onChange={(e) => handleChange('competencias_idiomas', e.target.value)}
                  className={`flex-1 w-full p-3 rounded border resize-none focus:outline-none focus:ring-2 custom-scrollbar transition-colors ${inputBgClass}`}
                  placeholder="Idiomas, herramientas, vehículos..."
                />
              </div>
              <div className={`p-6 rounded-xl border backdrop-blur-sm flex flex-col h-64 ${panelClass}`}>
                <h3 className={`text-sm font-bold uppercase tracking-wider mb-4 border-b ${tConf.accentBorderSubtle} pb-2 ${tText}`}>Relaciones y Contactos</h3>
                <LocalTextarea
                  value={player.relaciones || ''}
                  onChange={(e) => handleChange('relaciones', e.target.value)}
                  className={`flex-1 w-full p-3 rounded border resize-none focus:outline-none focus:ring-2 custom-scrollbar transition-colors ${inputBgClass}`}
                  placeholder="Alianzas, gremios, amigos, rivales..."
                />
              </div>
            </div>

          </div>
          )
        )}

        {activeTab === 'hechizos' && (
          <Suspense fallback={<div className="p-8 text-center opacity-60">Cargando...</div>}>
            <Spellbook
              player={player}
              updatePlayer={updatePlayer}
              theme={theme}
              themeClasses={themeClasses}
              inputBgClass={inputBgClass}
              readOnlyClass={readOnlyClass}
              isReadOnly={isReadOnly}
              isForeignProfile={isForeignProfile}
              tBorder={tBorder}
              tText={tText}
              tBg={tBg}
              tBgHover={tBgHover}
            />
          </Suspense>
        )}

        {activeTab === 'equipamiento' && (
          <Suspense fallback={<div className="p-8 text-center opacity-60">Cargando...</div>}>
            <EquipmentTab
              player={player}
              updatePlayer={updatePlayer}
              theme={theme}
              inputBgClass={inputBgClass}
              tBorder={tBorder}
              tText={tText}
              isReadOnly={isReadOnly}
              onOpenAssignEquipment={onOpenAssignEquipment}
            />
          </Suspense>
        )}

        {activeTab === 'historia' && (
          <Suspense fallback={<div className="p-8 text-center opacity-60">Cargando...</div>}>
            <StoryTab
              player={player}
              updatePlayer={updatePlayer}
              theme={theme}
              inputBgClass={inputBgClass}
              readOnlyClass={readOnlyClass}
              isReadOnly={isReadOnly}
              tBorder={tBorder}
              tText={tText}
              isForeignProfile={isForeignProfile}
            />
          </Suspense>
        )}

        {activeTab === 'dados' && (
          <div className={`p-6 rounded-xl border backdrop-blur-sm mt-6 ${panelClass}`}>
            <Suspense fallback={<div className="p-8 text-center opacity-60">Cargando...</div>}>
              <DiceTab
                player={player}
                isReadOnly={isReadOnly}
                dmRollsPublic={dmRollsPublic}
                onToggleDmRollsPublic={onToggleDmRollsPublic}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'mapa' && (
          <Suspense fallback={<div className="p-8 text-center opacity-60">Cargando...</div>}>
            <MapTab
              player={player}
              isReadOnly={isReadOnly}
              mapData={mapData}
              setMapData={setMapData}
              allPlayers={mapPlayers || allPlayers}
              themeClasses={themeClasses}
              inputBgClass={inputBgClass}
              tBg={tBg}
              tBorder={tBorder}
            />
          </Suspense>
        )}

        {!isReadOnly && (
          <div className="flex flex-wrap justify-end gap-3 mt-8">
            <button
              type="button"
              onClick={handleDownloadCharacterJson}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-bold tracking-wider uppercase transition-colors rounded-xl cursor-pointer ${tSoftBg}`}
            >
              📤 Descargar Ficha JSON
            </button>
            <button
              type="button"
              onClick={() => handleToggleBench(!player.inBench)}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-bold tracking-wider uppercase transition-colors rounded-xl cursor-pointer ${tSoftBg}`}
            >
              {player.inBench ? '✅ Activar en el Grupo' : '🪑 Enviar al Banquillo'}
            </button>
            {deletePlayer && (
              <button
                type="button"
                onClick={() => deletePlayer(player.id)}
                className="flex items-center gap-2 px-4 py-2 text-sm font-bold tracking-wider text-red-500 uppercase transition-colors border border-red-500/30 rounded-xl hover:bg-red-500/10 hover:border-red-500/60 cursor-pointer"
              >
                🗑️ Eliminar Personaje
              </button>
            )}
          </div>
        )}
        {/* Sticker Layer */}
        {currentStickersKey && !isIllustratedPrincipal && (
          <StickerLayer
            stickers={player[currentStickersKey]}
            onUpdate={(newStickers) => updatePlayer({ ...player, [currentStickersKey]: newStickers })}
            isReadOnly={isForeignProfile}
          />
        )}

      </div>
      {
        worldMapOpen && (
          <Suspense fallback={null}>
            <WorldMapViewer onClose={() => setWorldMapOpen(false)} isReadOnly={isReadOnly} mapData={mapData} />
          </Suspense>
        )
      }
      <NotesModal
        isOpen={groupNotesOpen}
        onClose={() => setGroupNotesOpen(false)}
        title={`Libro del Grupo: ${player.group || 'Grupo Principal'}`}
        content={mapData?.groupNotes?.[player.group || 'Grupo Principal'] || ''}
        onSave={handleSaveGroupNotes}
        theme={theme}
        isReadOnly={false}
        tBorder={tBorder}
        tText={tText}
        stickers={mapData?.groupNotesStickers?.[player.group || 'Grupo Principal'] || []}
        onUpdateStickers={handleSaveGroupNotesStickers}
      />
      <NotesModal
        isOpen={personalNotesOpen}
        onClose={() => setPersonalNotesOpen(false)}
        title={`Notas Personales de ${player.name}`}
        content={player.personal_notes || ''}
        onSave={handleSavePersonalNotes}
        theme={theme}
        isReadOnly={false}
        tBorder={tBorder}
        tText={tText}
        stickers={player.personal_notes_stickers || []}
        onUpdateStickers={(newStickers) => handleChange('personal_notes_stickers', newStickers)}
      />

      <NotesModal
        isOpen={rasgosModalOpen}
        onClose={() => setRasgosModalOpen(false)}
        title={`Rasgos y Atributos de ${player.name}`}
        content={player.rasgos || ''}
        onSave={(text) => handleChange('rasgos', text)}
        theme={theme}
        isReadOnly={!canEditCore}
        tBorder={tBorder}
        tText={tText}
        stickers={player.rasgos_stickers || []}
        onUpdateStickers={(newStickers) => handleChange('rasgos_stickers', newStickers)}
      />

      {/* Inventory Modal */}
      {
        inventoryModalOpen && (
          <div className="fixed inset-0 z-[100] bg-black/75 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className={`relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-xl border-2 ${tBorder} shadow-xl ${tConf.modalClass} overflow-hidden`}>
              {/* Header */}
              <div className={`flex justify-between items-center p-4 border-b ${tConf.accentBorderSubtle} ${panelClass} gap-2`}>
                <h2 className={`text-xl font-bold font-serif uppercase tracking-widest ${tText}`}>Mochila / Inventario Completo</h2>
                <div className="flex items-center gap-2">
                  {!isReadOnly && onOpenAssignEquipment && (
                    <button
                      type="button"
                      onClick={() => {
                        setInventoryModalOpen(false);
                        onOpenAssignEquipment(player.id);
                      }}
                      className={`text-xs px-3 py-1.5 rounded-lg font-bold uppercase tracking-wider cursor-pointer ${tBg} ${tBgHover}`}
                      title="Asignar equipamiento del catálogo D&D 5e (Solo DM)"
                    >
                      🎒 + Catálogo 5e
                    </button>
                  )}
                  <button
                    onClick={() => setInventoryModalOpen(false)}
                    className={`w-8 h-8 flex items-center justify-center rounded-full border transition-opacity opacity-75 hover:opacity-100 ${subPanelClass}`}
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar space-y-3 relative">
                {!isForeignProfile && (
                  <div className="flex gap-2 mb-6">
                    <input
                      type="text"
                      value={newItemName}
                      onChange={e => setNewItemName(e.target.value)}
                      placeholder="Nuevo objeto..."
                      onKeyDown={e => e.key === 'Enter' && addNewItem('inventory')}
                      className={`flex-1 text-base px-4 py-3 rounded border focus:outline-none ${inputBgClass}`}
                    />
                    <button onClick={() => addNewItem('inventory')} className={`px-6 py-3 ${tBg} font-bold rounded ${tBgHover} text-lg shadow-md`}>+</button>
                  </div>
                )}

                <div className="space-y-3">
                  {inventoryList.map((item, idx) => {
                    const isExpanded = expandedItem === `modal-inventory-${idx}`;
                    return (
                      <div key={`modal-inv-${idx}`} className={`flex flex-col rounded border shadow-sm transition-transform hover:scale-[1.01] ${blockClass}`}>
                        <div className="flex items-center justify-between p-4">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <button
                              onClick={() => setExpandedItem(isExpanded ? null : `modal-inventory-${idx}`)}
                              className="text-lg opacity-60 hover:opacity-100"
                              title="Ver descripción"
                            >
                              📝
                            </button>
                            <span className="font-semibold text-base md:text-lg flex-1 leading-tight mr-2 break-words">{item.name}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            {!isForeignProfile && (
                              <button onClick={() => changeItemQty('inventory', idx, -1)} className="w-8 h-8 rounded bg-black/20 hover:bg-black/40 flex items-center justify-center font-bold text-lg">-</button>
                            )}
                            <span className="font-mono text-lg w-8 text-center">x{item.qty}</span>
                            {!isForeignProfile && (
                              <button onClick={() => changeItemQty('inventory', idx, 1)} className="w-8 h-8 rounded bg-black/20 hover:bg-black/40 flex items-center justify-center font-bold text-lg">+</button>
                            )}
                          </div>
                        </div>

                        <DescriptionModal
                          isOpen={isExpanded}
                          onClose={() => setExpandedItem(null)}
                          title={item.name}
                          description={item.desc || ''}
                          image={item.image || null}
                          onChange={(val) => updateItemDesc('inventory', idx, val)}
                          isReadOnly={Boolean(isForeignProfile)}
                          theme={theme}
                          inputBgClass={inputBgClass}
                        />
                      </div>
                    )
                  })}
                  {inventoryList.length === 0 && <div className="p-10 flex items-center justify-center text-lg opacity-30 italic border-2 border-dashed border-current rounded">Vacío</div>}
                </div>
              </div>
            </div>
          </div>
        )
      }

      {/* Modal del Compendio Oficial D&D */}
      {
        compendiumModal.isOpen && (
          <Suspense fallback={null}>
            <CompendiumModal
              isOpen={compendiumModal.isOpen}
              onClose={() => setCompendiumModal({ ...compendiumModal, isOpen: false })}
              mode={compendiumModal.mode}
              onModeChange={(newMode) => setCompendiumModal(prev => ({ ...prev, mode: newMode }))}
              defaultClassId={identifyClassId(player.clase)}
              theme={theme}
              onSelect={handleCompendiumSelect}
            />
          </Suspense>
        )
      }

      {/* Galería de Fondos Ilustrados */}
      <SheetBackgroundGalleryModal
        isOpen={sheetGalleryOpen}
        onClose={() => setSheetGalleryOpen(false)}
        backgrounds={availableBackgrounds}
        customPresets={serverSheetPresets}
        currentBackground={activeSheetBg}
        currentTheme={theme}
        onSelectBackground={handleSelectSheetBackground}
        onRefresh={() => fetchSheetBackgrounds(true)}
        isRefreshing={isRefreshingBackgrounds}
      />

    </div >
  );
}
