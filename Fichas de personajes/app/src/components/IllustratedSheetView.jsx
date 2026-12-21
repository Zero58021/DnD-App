import { useState, useRef, useEffect, useMemo } from 'react';
import { LocalInput, LocalTextarea } from './SharedInputs';
import StickerLayer from './StickerLayer';
import DescriptionModal from './DescriptionModal';
import { getTheme } from '../utils/themeConfig';
import { triggerQuickDiceRoll, extractSignedInt } from '../socketClient';
import {
  WIDGET_CATALOG,
  WIDGET_MAP,
  resolveSheetLayout
} from '../utils/sheetTemplatePresets';

const BASE_WIDTH = 1000;

const DND_CONDITIONS = [
  'Agarrado',
  'Apresado',
  'Asustado',
  'Aturdido',
  'Cegado',
  'Derribado',
  'Ensordecido',
  'Envenenado',
  'Hechizado',
  'Incapacitado',
  'Inconsciente',
  'Invisible',
  'Paralizado',
  'Petrificado',
  'Agotamiento'
];

function hexToRgba(hex, alpha = 0.88) {
  const clean = String(hex || '#f7f0e2').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(247, 240, 226, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function IllustratedSheetView({
  player,
  updatePlayer,
  isReadOnly,
  canEditCore,
  isForeignProfile,
  theme,
  serverPresets = {},
  onServerPresetsChange,
  isEditingLayout = false,
  onToggleEditLayout,
  showCustomFieldsDrawer = false,
  onToggleCustomFieldsDrawer,
  onOpenGallery,
  rollCheck,
  rollWeaponDamage,
  spendHitDie,
  getAttrModNum,
  formatMod,
  habilidades = [],
  atributos = [],
  profBonusNum = 2,
  inspiracionNum = 0,
  XP_LEVELS = [],
  handleLevelUpWithCompendium,
  onOpenCompendium,
  onOpenInventoryModal,
  onOpenRasgosModal,
  onOpenAssignEquipment,
  ensureObjectList,
  handleDragStart,
  handleDrop,
  handleDragOver,
  changeItemQty,
  updateItemDesc,
  addNewItem,
  newItemName,
  setNewItemName,
  expandedItem,
  setExpandedItem
}) {
  const bgFilename = player?.sheet_background;
  const tConf = getTheme(theme);

  const outerRef = useRef(null);
  const canvasRef = useRef(null);

  const [containerWidth, setContainerWidth] = useState(1000);
  const [zoom, setZoom] = useState(1);
  const [naturalSize, setNaturalSize] = useState(null);
  const [imgErrorFile, setImgErrorFile] = useState(null);
  const [selectedWidgetId, setSelectedWidgetId] = useState(null);
  const [dragState, setDragState] = useState(null);
  const [localWidgetsDraft, setLocalWidgetsDraft] = useState(null);
  const [savingGlobalPreset, setSavingGlobalPreset] = useState(false);
  const [globalSaveFeedback, setGlobalSaveFeedback] = useState('');
  const [conditionMenuOpen, setConditionMenuOpen] = useState(false);

  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      if (w > 0) setContainerWidth(w);
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const obs = new ResizeObserver(measure);
      obs.observe(el);
      return () => obs.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const resolvedLayout = useMemo(
    () => resolveSheetLayout(bgFilename, serverPresets, player?.sheet_layouts),
    [bgFilename, serverPresets, player?.sheet_layouts]
  );

  const effectiveWidgets = useMemo(() => {
    if (localWidgetsDraft && localWidgetsDraft.filename === bgFilename) {
      return localWidgetsDraft.widgets;
    }
    return resolvedLayout.widgets;
  }, [localWidgetsDraft, bgFilename, resolvedLayout.widgets]);

  const aspectRatio = (naturalSize?.filename === bgFilename ? naturalSize.ratio : null) || resolvedLayout.ratio || 0.72;
  const baseHeight = Math.round(BASE_WIDTH / aspectRatio);
  const fitScale = Math.min(1.08, Math.max(0.28, (containerWidth - 12) / BASE_WIDTH));
  const effectiveScale = fitScale * zoom;
  const scaledWidth = Math.round(BASE_WIDTH * effectiveScale);
  const scaledHeight = Math.round(baseHeight * effectiveScale);

  const bgImageUrl = bgFilename ? `/api/sheet-backgrounds/image/${encodeURIComponent(bgFilename)}` : '';
  const hasImageError = Boolean(bgFilename && imgErrorFile === bgFilename);

  const handleFieldChange = (field, value) => {
    updatePlayer({ ...player, [field]: value });
  };

  const handleStoryDetailChange = (key, value) => {
    updatePlayer({
      ...player,
      story_details: {
        ...(player.story_details || {}),
        [key]: value
      }
    });
  };

  const updatePlayerLayoutOverride = (updater) => {
    const currentLayouts = player?.sheet_layouts || {};
    const currentForBg = currentLayouts[bgFilename] || {};
    const nextForBg = updater(currentForBg, resolvedLayout);
    updatePlayer({
      ...player,
      sheet_layouts: {
        ...currentLayouts,
        [bgFilename]: nextForBg
      }
    });
  };

  const updateSingleWidget = (widgetId, patch) => {
    updatePlayerLayoutOverride((prevBg, currentResolved) => ({
      ...prevBg,
      widgets: {
        ...(prevBg.widgets || {}),
        [widgetId]: {
          ...(currentResolved.widgets[widgetId] || {}),
          ...(prevBg.widgets?.[widgetId] || {}),
          ...patch
        }
      }
    }));
  };

  const handleResetPlayerLayout = () => {
    if (!bgFilename) return;
    const nextLayouts = { ...(player?.sheet_layouts || {}) };
    delete nextLayouts[bgFilename];
    setLocalWidgetsDraft(null);
    setSelectedWidgetId(null);
    updatePlayer({
      ...player,
      sheet_layouts: nextLayouts
    });
  };

  const handleSaveGlobalPreset = async () => {
    if (!bgFilename) return;
    setSavingGlobalPreset(true);
    setGlobalSaveFeedback('');
    try {
      const payloadPreset = {
        title: resolvedLayout.title,
        ratio: aspectRatio,
        suggestedTheme: resolvedLayout.suggestedTheme,
        inkColor: resolvedLayout.inkColor,
        accentColor: resolvedLayout.accentColor,
        paperColor: resolvedLayout.paperColor,
        paperOpacity: resolvedLayout.paperOpacity,
        widgets: effectiveWidgets
      };
      const res = await fetch('/api/sheet-backgrounds/presets', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: bgFilename,
          preset: payloadPreset
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (onServerPresetsChange && data.customPresets) {
          onServerPresetsChange(data.customPresets);
        }
        setGlobalSaveFeedback('✅ Plantilla guardada para todo el grupo');
        setTimeout(() => setGlobalSaveFeedback(''), 3000);
      } else {
        setGlobalSaveFeedback('❌ No se pudo guardar la plantilla');
      }
    } catch {
      setGlobalSaveFeedback('❌ Error de conexión');
    } finally {
      setSavingGlobalPreset(false);
    }
  };

  // Drag / Resize handlers in Edit Mode
  const startWidgetDrag = (e, widgetId, mode) => {
    if (!isEditingLayout || !canvasRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const wConf = effectiveWidgets[widgetId];
    if (!wConf) return;
    const rect = canvasRef.current.getBoundingClientRect();
    setSelectedWidgetId(widgetId);
    setLocalWidgetsDraft({
      filename: bgFilename,
      widgets: { ...effectiveWidgets }
    });
    setDragState({
      widgetId,
      mode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      canvasW: rect.width || 1,
      canvasH: rect.height || 1,
      origX: wConf.x,
      origY: wConf.y,
      origW: wConf.w,
      origH: wConf.h
    });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
  };

  const handleWidgetPointerMove = (e) => {
    if (!dragState) return;
    const dxPct = ((e.clientX - dragState.startClientX) / dragState.canvasW) * 100;
    const dyPct = ((e.clientY - dragState.startClientY) / dragState.canvasH) * 100;
    const meta = WIDGET_MAP[dragState.widgetId] || { minW: 4, minH: 2.2 };

    setLocalWidgetsDraft((prev) => {
      if (!prev || prev.filename !== bgFilename) return prev;
      const cur = prev.widgets[dragState.widgetId];
      if (!cur) return prev;
      let next = { ...cur };
      if (dragState.mode === 'move') {
        next.x = Number(Math.max(0, Math.min(100 - cur.w, dragState.origX + dxPct)).toFixed(2));
        next.y = Number(Math.max(0, Math.min(100 - cur.h, dragState.origY + dyPct)).toFixed(2));
      } else if (dragState.mode === 'resize') {
        next.w = Number(Math.max(meta.minW, Math.min(100 - cur.x, dragState.origW + dxPct)).toFixed(2));
        next.h = Number(Math.max(meta.minH, Math.min(100 - cur.y, dragState.origH + dyPct)).toFixed(2));
      }
      return {
        ...prev,
        widgets: {
          ...prev.widgets,
          [dragState.widgetId]: next
        }
      };
    });
  };

  const endWidgetDrag = (e) => {
    if (!dragState) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    const finalWidget = localWidgetsDraft?.filename === bgFilename
      ? localWidgetsDraft.widgets[dragState.widgetId]
      : null;
    setDragState(null);
    setLocalWidgetsDraft(null);
    if (finalWidget) {
      updateSingleWidget(dragState.widgetId, {
        x: finalWidget.x,
        y: finalWidget.y,
        w: finalWidget.w,
        h: finalWidget.h
      });
    }
  };

  const rollDeathSave = () => {
    if (!player || isForeignProfile) return;
    const d20 = Math.floor(Math.random() * 20) + 1;
    const curSucc = Math.min(3, Math.max(0, parseInt(player.death_saves?.successes, 10) || 0));
    const curFail = Math.min(3, Math.max(0, parseInt(player.death_saves?.failures, 10) || 0));

    let nextSucc = curSucc;
    let nextFail = curFail;
    let nextHp = player.hp_current;
    let outcomeLabel;

    if (d20 === 20) {
      nextSucc = 0;
      nextFail = 0;
      if ((parseInt(player.hp_current, 10) || 0) <= 0) {
        nextHp = 1;
      }
      outcomeLabel = 'Salvación de Muerte: ¡20 NATURAL (+1 PG)!';
    } else if (d20 === 1) {
      nextFail = Math.min(3, curFail + 2);
      outcomeLabel = 'Salvación de Muerte: PIFIA (2 fallos)';
    } else if (d20 >= 10) {
      nextSucc = Math.min(3, curSucc + 1);
      outcomeLabel = 'Salvación de Muerte: Éxito';
    } else {
      nextFail = Math.min(3, curFail + 1);
      outcomeLabel = 'Salvación de Muerte: Fallo';
    }

    updatePlayer({
      ...player,
      hp_current: nextHp,
      death_saves: {
        successes: nextSucc,
        failures: nextFail
      }
    });

    triggerQuickDiceRoll({
      playerName: player.name,
      totalValue: d20,
      dice: [{ sides: 20, value: d20 }],
      mod: 0,
      label: outcomeLabel,
      avatar: player.avatar,
      group: player.group || 'Grupo Principal'
    });
  };

  const toggleConditionTag = (condName) => {
    const current = String(player.condiciones || '').trim();
    const parts = current ? current.split(',').map(s => s.trim()).filter(Boolean) : [];
    const existsIdx = parts.findIndex(p => p.toLowerCase() === condName.toLowerCase());
    if (existsIdx !== -1) {
      parts.splice(existsIdx, 1);
    } else {
      parts.push(condName);
    }
    handleFieldChange('condiciones', parts.join(', '));
  };

  const readOnlyOverlay = canEditCore ? '' : 'pointer-events-none opacity-80';
  const inventoryList = ensureObjectList(player.inventory);

  const percMod =
    getAttrModNum('sabiduria') +
    (player.habilidades?.percepcion?.prof ? profBonusNum : 0) +
    inspiracionNum +
    (player.habilidades?.percepcion?.customOffset || 0);
  const passivePerception = 10 + percMod + (Number(player.passive_perception_offset) || 0);

  const dexMod = getAttrModNum('destreza');
  const initiativeTotal = dexMod + (Number(player.iniciativa_offset) || 0);

  const currentXP = player.xp !== undefined ? player.xp : (XP_LEVELS[(player.nivel || 1) - 1] || 0);
  const totalHitDice = parseInt(player.nivel, 10) || 1;
  const hitDiceLeft = player.hit_dice_current !== undefined ? (parseInt(player.hit_dice_current, 10) || 0) : totalHitDice;

  const spellSlotsList = [];
  if (player.magic?.spells) {
    for (let i = 1; i <= 9; i++) {
      const sl = player.magic.spells[i];
      if (sl && sl.slots_max > 0) {
        spellSlotsList.push({
          level: i,
          unspent: Math.max(0, sl.slots_max - (sl.slots_expended || 0)),
          max: sl.slots_max
        });
      }
    }
  }

  const layoutColor = (bgMode) => (bgMode === 'dark' ? '#f4f4f5' : resolvedLayout.inkColor);

  const getWidgetStyle = (wConf) => {
    const fontScale = Number(wConf.fontScale) || 1;
    const style = {
      left: `${wConf.x}%`,
      top: `${wConf.y}%`,
      width: `${wConf.w}%`,
      height: `${wConf.h}%`,
      fontSize: `${Math.round(12 * fontScale)}px`,
      color: layoutColor(wConf.bgMode)
    };
    if (wConf.bgMode === 'paper') {
      style.backgroundColor = hexToRgba(resolvedLayout.paperColor, resolvedLayout.paperOpacity);
      style.border = `1px solid ${hexToRgba(resolvedLayout.accentColor, 0.35)}`;
      style.borderRadius = '6px';
      style.boxShadow = '0 1px 4px rgba(0,0,0,0.08)';
    } else if (wConf.bgMode === 'dark') {
      style.backgroundColor = 'rgba(18, 18, 22, 0.85)';
      style.border = '1px solid rgba(255,255,255,0.22)';
      style.borderRadius = '6px';
      style.boxShadow = '0 2px 6px rgba(0,0,0,0.35)';
    }
    return style;
  };

  const renderWidgetContent = (widgetId, wConf) => {
    const isPaperOrDark = wConf.bgMode === 'paper' || wConf.bgMode === 'dark';
    const subtleHint = isPaperOrDark ? 'opacity-65' : 'opacity-70';
    const attrMeta = {
      attr_fuerza: { id: 'fuerza', name: 'Fuerza', short: 'FUE' },
      attr_destreza: { id: 'destreza', name: 'Destreza', short: 'DES' },
      attr_constitucion: { id: 'constitucion', name: 'Constitución', short: 'CON' },
      attr_inteligencia: { id: 'inteligencia', name: 'Inteligencia', short: 'INT' },
      attr_sabiduria: { id: 'sabiduria', name: 'Sabiduría', short: 'SAB' },
      attr_carisma: { id: 'carisma', name: 'Carisma', short: 'CAR' },
      attr_belleza: { id: 'belleza', name: 'Belleza', short: 'BEL' }
    };

    if (attrMeta[widgetId]) {
      const a = attrMeta[widgetId];
      const isBelleza = a.id === 'belleza';
      const modNum = getAttrModNum(a.id);
      const modStr = formatMod(modNum);
      const defaultScore = isBelleza ? '50' : '10';
      const currentScore =
        player.atributos?.[a.id]?.score !== undefined &&
        player.atributos?.[a.id]?.score !== null &&
        player.atributos?.[a.id]?.score !== ''
          ? player.atributos[a.id].score
          : defaultScore;

      return (
        <div className="w-full h-full flex flex-col items-center justify-between py-0.5 px-0.5 group/attr select-none">
          {(isPaperOrDark || isBelleza) && (
            <span className="text-[8px] font-bold uppercase tracking-wider leading-none opacity-70">
              {a.short}
            </span>
          )}
          <button
            type="button"
            onClick={() => rollCheck(`Prueba de ${a.name}`, modNum, { addInspiration: true })}
            className="flex-1 flex items-center justify-center font-black leading-none hover:scale-110 active:scale-95 transition-transform cursor-pointer"
            style={{ fontSize: '1.55em' }}
            title={`🎲 Clic para tirar 1d20 ${modStr} (${a.name})`}
          >
            {modStr}
          </button>
          <div className={`w-full flex justify-center ${readOnlyOverlay}`}>
            <LocalInput
              type="number"
              value={currentScore}
              onChange={(e) => {
                const val = e.target.value;
                const fallback = isBelleza ? 50 : 10;
                const parsed = parseInt(val, 10);
                const num = Number.isFinite(parsed) ? parsed : fallback;
                const newMod = formatMod(isBelleza ? Math.floor((num - 50) / 10) : Math.floor((num - 10) / 2));
                updatePlayer({
                  ...player,
                  atributos: {
                    ...(player.atributos || {}),
                    [a.id]: { score: val, mod: newMod }
                  }
                });
              }}
              className="w-10 text-center font-bold bg-transparent border-b border-current/25 focus:border-current focus:outline-none leading-none py-0.5"
              style={{ fontSize: '0.88em' }}
              title={`Puntuación de ${a.name}`}
            />
          </div>
        </div>
      );
    }

    switch (widgetId) {
      case 'name':
        return (
          <div className={`w-full h-full flex items-center justify-center px-1 ${readOnlyOverlay}`}>
            <LocalInput
              type="text"
              value={player.name || ''}
              placeholder="Nombre"
              onChange={(e) => handleFieldChange('name', e.target.value)}
              className="w-full text-center font-serif font-black bg-transparent focus:outline-none truncate"
              style={{ fontSize: '1.45em' }}
              title={player.name || 'Nombre del Personaje'}
            />
          </div>
        );

      case 'clase':
        return (
          <div className={`w-full h-full flex items-center gap-0.5 px-1 group/field ${readOnlyOverlay}`}>
            <LocalInput
              type="text"
              value={player.clase || ''}
              placeholder="Clase"
              onChange={(e) => handleFieldChange('clase', e.target.value)}
              className="flex-1 min-w-0 font-bold text-center bg-transparent focus:outline-none truncate"
              style={{ fontSize: '0.95em' }}
              title={player.clase || 'Clase'}
            />
            {canEditCore && (
              <button
                type="button"
                onClick={() => onOpenCompendium('class')}
                className="opacity-0 group-hover/field:opacity-90 hover:scale-110 text-[11px] leading-none px-0.5 cursor-pointer transition-opacity"
                title="Elegir Clase o Subclase del compendio"
              >
                📖
              </button>
            )}
          </div>
        );

      case 'nivel':
        return (
          <div className={`w-full h-full flex items-center justify-center px-1 ${readOnlyOverlay}`}>
            <LocalInput
              type="number"
              min="1"
              max="20"
              value={player.nivel || 1}
              onChange={(e) => handleLevelUpWithCompendium(e.target.value)}
              className="w-full text-center font-black bg-transparent focus:outline-none"
              style={{ fontSize: '1.15em' }}
              title="Nivel del Personaje"
            />
          </div>
        );

      case 'raza':
        return (
          <div className={`w-full h-full flex items-center gap-0.5 px-1 group/field ${readOnlyOverlay}`}>
            <LocalInput
              type="text"
              value={player.raza || ''}
              placeholder="Raza"
              onChange={(e) => handleFieldChange('raza', e.target.value)}
              className="flex-1 min-w-0 font-semibold text-center bg-transparent focus:outline-none truncate"
              style={{ fontSize: '0.95em' }}
              title={player.raza || 'Raza'}
            />
            {canEditCore && (
              <button
                type="button"
                onClick={() => onOpenCompendium('species')}
                className="opacity-0 group-hover/field:opacity-90 hover:scale-110 text-[11px] leading-none px-0.5 cursor-pointer transition-opacity"
                title="Elegir Raza del compendio"
              >
                📖
              </button>
            )}
          </div>
        );

      case 'origen':
        return (
          <div className={`w-full h-full flex items-center gap-0.5 px-1 group/field ${readOnlyOverlay}`}>
            <LocalInput
              type="text"
              value={player.origen || ''}
              placeholder="Origen"
              onChange={(e) => handleFieldChange('origen', e.target.value)}
              className="flex-1 min-w-0 font-semibold text-center bg-transparent focus:outline-none truncate"
              style={{ fontSize: '0.95em' }}
              title={player.origen || 'Origen / Trasfondo'}
            />
            {canEditCore && (
              <button
                type="button"
                onClick={() => onOpenCompendium('background')}
                className="opacity-0 group-hover/field:opacity-90 hover:scale-110 text-[11px] leading-none px-0.5 cursor-pointer transition-opacity"
                title="Elegir Trasfondo del compendio"
              >
                📖
              </button>
            )}
          </div>
        );

      case 'xp':
        return (
          <div className={`w-full h-full flex items-center justify-center px-1 ${readOnlyOverlay}`}>
            <LocalInput
              type="number"
              value={currentXP}
              onChange={(e) => {
                const newXp = parseInt(e.target.value, 10) || 0;
                let newLevel = 1;
                for (let i = XP_LEVELS.length - 1; i >= 0; i--) {
                  if (newXp >= XP_LEVELS[i]) {
                    newLevel = i + 1;
                    break;
                  }
                }
                handleLevelUpWithCompendium(newLevel, newXp);
              }}
              className="w-full text-center font-mono font-bold bg-transparent focus:outline-none"
              style={{ fontSize: '0.9em' }}
              title="Puntos de Experiencia (XP)"
            />
          </div>
        );

      case 'alineamiento':
        return (
          <div className="w-full h-full flex items-center justify-center px-1">
            <LocalInput
              type="text"
              value={player.story_details?.alineamiento || ''}
              placeholder="Alineamiento"
              onChange={(e) => handleStoryDetailChange('alineamiento', e.target.value)}
              className="w-full text-center font-semibold bg-transparent focus:outline-none truncate"
              style={{ fontSize: '0.9em' }}
              title="Alineamiento"
            />
          </div>
        );

      case 'jugador':
        return (
          <div className="w-full h-full flex items-center justify-center px-1">
            {!isReadOnly ? (
              <LocalInput
                type="text"
                value={player.owner || ''}
                placeholder="Jugador"
                onChange={(e) => handleFieldChange('owner', e.target.value || null)}
                className="w-full text-center font-semibold bg-transparent focus:outline-none truncate"
                style={{ fontSize: '0.9em' }}
                title="Jugador / Dueño"
              />
            ) : (
              <span className="font-semibold truncate text-center w-full" style={{ fontSize: '0.9em' }}>
                {player.owner || '—'}
              </span>
            )}
          </div>
        );

      case 'prof_bonus':
        return (
          <div className={`w-full h-full flex flex-col items-center justify-center px-0.5 ${readOnlyOverlay}`}>
            {isPaperOrDark && <span className="text-[8px] font-bold uppercase opacity-65 leading-none">Compet.</span>}
            <LocalInput
              type="text"
              value={player.prof_bonus || '+2'}
              onChange={(e) => handleFieldChange('prof_bonus', e.target.value)}
              className="w-full text-center font-black bg-transparent focus:outline-none"
              style={{ fontSize: '1.15em' }}
              title="Bonificación de Competencia"
            />
          </div>
        );

      case 'inspiracion':
        return (
          <div className={`w-full h-full flex flex-col items-center justify-center px-0.5 ${readOnlyOverlay}`}>
            {isPaperOrDark && <span className="text-[8px] font-bold uppercase opacity-65 leading-none">Inspir.</span>}
            <LocalInput
              type="text"
              value={player.inspiracion || ''}
              placeholder="0"
              onChange={(e) => handleFieldChange('inspiracion', e.target.value)}
              className="w-full text-center font-black bg-transparent focus:outline-none"
              style={{ fontSize: '1.1em' }}
              title="Inspiración"
            />
          </div>
        );

      case 'percepcion_pasiva':
        return (
          <button
            type="button"
            onClick={() => rollCheck('Percepción', percMod)}
            className="w-full h-full flex flex-col items-center justify-center px-0.5 hover:scale-105 transition-transform cursor-pointer"
            title={`Percepción Pasiva: ${passivePerception} (clic para tirar Percepción ${formatMod(percMod)})`}
          >
            {isPaperOrDark && <span className="text-[8px] font-bold uppercase opacity-65 leading-none">Perc. Pas.</span>}
            <span className="font-black leading-none" style={{ fontSize: '1.2em' }}>{passivePerception}</span>
          </button>
        );

      case 'reputacion':
        return (
          <div className={`w-full h-full flex flex-col items-center justify-center px-1 ${readOnlyOverlay}`}>
            <span className={`text-[8px] font-bold uppercase leading-none ${subtleHint}`}>Reputación</span>
            <LocalInput
              type="text"
              value={player.reputacion || ''}
              placeholder="0"
              onChange={(e) => handleFieldChange('reputacion', e.target.value)}
              className="w-full text-center font-black bg-transparent focus:outline-none"
              style={{ fontSize: '1.05em' }}
              title="Reputación"
            />
          </div>
        );

      case 'ca':
        return (
          <div className={`w-full h-full flex flex-col items-center justify-center px-0.5 ${readOnlyOverlay}`}>
            <LocalInput
              type="number"
              value={player.ca || 10}
              onChange={(e) => handleFieldChange('ca', parseInt(e.target.value, 10) || 10)}
              className="w-full text-center font-black bg-transparent focus:outline-none"
              style={{ fontSize: '1.5em' }}
              title="Clase de Armadura (CA)"
            />
          </div>
        );

      case 'iniciativa':
        return (
          <div className="w-full h-full flex items-center justify-center gap-0.5 px-1">
            <button
              type="button"
              onClick={() => rollCheck('Iniciativa', initiativeTotal, { addInspiration: true })}
              className="font-black hover:scale-110 active:scale-95 transition-transform cursor-pointer leading-none"
              style={{ fontSize: '1.15em' }}
              title={`🎲 Clic para tirar Iniciativa (1d20 ${formatMod(initiativeTotal)})`}
            >
              {formatMod(initiativeTotal)}
            </button>
            {canEditCore && (
              <LocalInput
                type="text"
                value={player.iniciativa_offset ? formatMod(Number(player.iniciativa_offset) || 0) : ''}
                placeholder="+0"
                onChange={(e) => {
                  const parsed = parseInt(String(e.target.value || '').replace(/[^0-9-]/g, ''), 10);
                  handleFieldChange('iniciativa_offset', Number.isFinite(parsed) ? parsed : 0);
                }}
                className="w-7 text-center text-[10px] font-mono bg-transparent border-b border-current/25 focus:border-current focus:outline-none opacity-65 focus:opacity-100"
                title="Bonificador extra de iniciativa (se suma al mod de Destreza)"
              />
            )}
          </div>
        );

      case 'velocidad':
        return (
          <div className={`w-full h-full flex items-center justify-center gap-0.5 px-1 ${isForeignProfile ? 'pointer-events-none opacity-75' : ''}`}>
            <LocalInput
              type="number"
              min="0"
              step="5"
              value={player.velocidad ?? 30}
              onChange={(e) => handleFieldChange('velocidad', Math.max(0, parseInt(e.target.value, 10) || 0))}
              className="w-11 text-center font-black bg-transparent focus:outline-none"
              style={{ fontSize: '1.1em' }}
              title={`Velocidad: ${player.velocidad ?? 30} pies (${Math.floor((Number.isFinite(Number(player.velocidad)) ? Number(player.velocidad) : 30) / 5)} casillas)`}
            />
            <span className="text-[9px] opacity-65 font-semibold">ft</span>
          </div>
        );

      case 'hp_main':
        return (
          <div className="w-full h-full flex flex-col items-center justify-center px-1 gap-0.5">
            <div className="flex items-center justify-center gap-0.5 w-full">
              <button
                type="button"
                onClick={() => handleFieldChange('hp_current', Math.max(0, (player.hp_current || 0) - 1))}
                className="w-4 h-4 rounded bg-red-600/20 text-red-700 hover:bg-red-600 hover:text-white font-bold text-[10px] flex items-center justify-center cursor-pointer flex-shrink-0"
                title="-1 Vida"
              >-</button>
              <LocalInput
                type="number"
                value={player.hp_current || 0}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10) || 0;
                  const max = player.hp_max || 0;
                  handleFieldChange('hp_current', Math.max(0, Math.min(max, val)));
                }}
                className="w-11 text-center font-black bg-transparent border-b border-current/25 focus:outline-none"
                style={{ fontSize: '1.25em' }}
                title="Vida Actual"
              />
              <button
                type="button"
                onClick={() => handleFieldChange('hp_current', Math.min(player.hp_max || 0, (player.hp_current || 0) + 1))}
                className="w-4 h-4 rounded bg-emerald-600/20 text-emerald-700 hover:bg-emerald-600 hover:text-white font-bold text-[10px] flex items-center justify-center cursor-pointer flex-shrink-0"
                title="+1 Vida"
              >+</button>
            </div>
            <div className="flex items-center justify-center gap-1 opacity-75 text-[10px] font-bold">
              <span>Máx:</span>
              <LocalInput
                type="number"
                value={player.hp_max || 10}
                onChange={(e) => {
                  const newMax = parseInt(e.target.value, 10) || 0;
                  const newCurrent = Math.min(player.hp_current || 0, newMax);
                  updatePlayer({ ...player, hp_max: newMax, hp_current: newCurrent });
                }}
                className={`w-10 text-center bg-transparent border-b border-current/20 focus:outline-none font-bold ${readOnlyOverlay}`}
                title="Vida Máxima"
              />
            </div>
          </div>
        );

      case 'hp_temp':
        return (
          <div className="w-full h-full flex flex-col items-center justify-center px-1 gap-0.5">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => handleFieldChange('hp_temp', Math.max(0, (player.hp_temp || 0) - 1))}
                className="w-4 h-4 rounded bg-red-600/20 text-red-700 hover:bg-red-600 hover:text-white font-bold text-[10px] flex items-center justify-center cursor-pointer"
                title="-1 Vida Temporal"
              >-</button>
              <LocalInput
                type="number"
                value={player.hp_temp || 0}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10) || 0;
                  const max = Math.max(player.hp_temp_max || 0, val);
                  updatePlayer({ ...player, hp_temp: Math.max(0, val), hp_temp_max: max });
                }}
                className="w-9 text-center font-black bg-transparent border-b border-current/25 focus:outline-none"
                style={{ fontSize: '1.1em' }}
                title="Vida Temporal Actual"
              />
              <button
                type="button"
                onClick={() => {
                  const cur = player.hp_temp || 0;
                  const next = cur + 1;
                  const max = Math.max(player.hp_temp_max || 0, next);
                  updatePlayer({ ...player, hp_temp: next, hp_temp_max: max });
                }}
                className="w-4 h-4 rounded bg-blue-600/20 text-blue-700 hover:bg-blue-600 hover:text-white font-bold text-[10px] flex items-center justify-center cursor-pointer"
                title="+1 Vida Temporal"
              >+</button>
            </div>
            {(player.hp_temp_max > 0 || isPaperOrDark) && (
              <div className="flex items-center gap-0.5 text-[9px] opacity-70">
                <span>Máx:</span>
                <LocalInput
                  type="number"
                  value={player.hp_temp_max || 0}
                  onChange={(e) => {
                    const newMax = parseInt(e.target.value, 10) || 0;
                    const newCur = Math.min(player.hp_temp || 0, newMax);
                    updatePlayer({ ...player, hp_temp_max: newMax, hp_temp: newCur });
                  }}
                  className="w-7 text-center bg-transparent border-b border-current/20 focus:outline-none font-bold"
                />
              </div>
            )}
          </div>
        );

      case 'hit_dice':
        return (
          <div className="w-full h-full flex items-center justify-center gap-1 px-1">
            <span className="font-mono font-bold text-[11px] leading-tight text-center">
              {hitDiceLeft}/{totalHitDice} ({player.hit_die || '1d8'})
            </span>
            {!isForeignProfile && (
              <button
                type="button"
                disabled={hitDiceLeft <= 0}
                onClick={spendHitDie}
                className="px-1 py-0.5 rounded bg-black/10 hover:bg-black/25 disabled:opacity-35 text-[11px] font-bold cursor-pointer"
                title="Gastar 1 Dado de Golpe (Descanso Corto)"
              >
                🎲
              </button>
            )}
          </div>
        );

      case 'death_saves': {
        const succ = Math.min(3, Math.max(0, parseInt(player.death_saves?.successes, 10) || 0));
        const fail = Math.min(3, Math.max(0, parseInt(player.death_saves?.failures, 10) || 0));
        return (
          <div className="w-full h-full flex items-center justify-between gap-1 px-1.5 py-0.5 select-none">
            <div className="flex flex-col justify-center gap-0.5 flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[9px] font-bold uppercase opacity-80 truncate">Éxitos</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3].map(n => (
                    <button
                      key={`ds-s-${n}`}
                      type="button"
                      onClick={() => handleFieldChange('death_saves', { successes: succ === n ? n - 1 : n, failures: fail })}
                      className={`w-3.5 h-3.5 rounded-full border border-emerald-700 cursor-pointer transition-colors ${
                        n <= succ ? 'bg-emerald-600' : 'bg-transparent hover:bg-emerald-600/30'
                      }`}
                      title={`Éxito ${n}/3`}
                    />
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between gap-1">
                <span className="text-[9px] font-bold uppercase opacity-80 truncate">Fallos</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3].map(n => (
                    <button
                      key={`ds-f-${n}`}
                      type="button"
                      onClick={() => handleFieldChange('death_saves', { successes: succ, failures: fail === n ? n - 1 : n })}
                      className={`w-3.5 h-3.5 rounded-full border border-red-700 cursor-pointer transition-colors ${
                        n <= fail ? 'bg-red-600' : 'bg-transparent hover:bg-red-600/30'
                      }`}
                      title={`Fallo ${n}/3`}
                    />
                  ))}
                </div>
              </div>
            </div>
            {!isForeignProfile && (
              <button
                type="button"
                onClick={rollDeathSave}
                className="px-1.5 py-1 rounded bg-black/10 hover:bg-black/25 text-xs font-bold cursor-pointer flex-shrink-0"
                title="Tirar Salvación de Muerte (1d20)"
              >
                🎲
              </button>
            )}
          </div>
        );
      }

      case 'condiciones':
        return (
          <div className="w-full h-full flex flex-col justify-center px-1.5 py-0.5 relative">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[8px] font-bold uppercase opacity-65 leading-none">Condiciones</span>
              {canEditCore && (
                <button
                  type="button"
                  onClick={() => setConditionMenuOpen(v => !v)}
                  className="text-[10px] font-bold px-1 rounded bg-black/10 hover:bg-black/20 cursor-pointer leading-tight"
                  title="Añadir o quitar condición D&D"
                >
                  + Estado
                </button>
              )}
            </div>
            <LocalInput
              type="text"
              value={player.condiciones || ''}
              placeholder="Sin estados activos..."
              onChange={(e) => handleFieldChange('condiciones', e.target.value)}
              className="w-full font-semibold bg-transparent focus:outline-none truncate mt-0.5"
              style={{ fontSize: '0.9em' }}
            />
            {conditionMenuOpen && (
              <div className={`absolute left-0 top-full mt-1 z-[120] w-52 p-2 rounded-lg border shadow-xl ${tConf.modalClass} ${tConf.accentBorder}`}>
                <div className="flex justify-between items-center mb-1.5 text-[10px] font-bold uppercase">
                  <span>Estados D&D 5e</span>
                  <button type="button" onClick={() => setConditionMenuOpen(false)} className="cursor-pointer opacity-70 hover:opacity-100">✕</button>
                </div>
                <div className="flex flex-wrap gap-1 max-h-40 overflow-y-auto custom-scrollbar">
                  {DND_CONDITIONS.map(cond => {
                    const active = String(player.condiciones || '').toLowerCase().includes(cond.toLowerCase());
                    return (
                      <button
                        key={cond}
                        type="button"
                        onClick={() => toggleConditionTag(cond)}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer border ${
                          active ? tConf.accentBg : `${tConf.subPanelClass} opacity-80 hover:opacity-100`
                        }`}
                      >
                        {cond}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );

      case 'salvaciones':
        return (
          <div className="w-full h-full flex flex-col justify-between px-2 py-1 overflow-y-auto custom-scrollbar">
            <div className="text-[9px] font-bold uppercase tracking-wider text-center border-b border-current/20 pb-0.5 mb-0.5 opacity-75">
              Tiradas de Salvación
            </div>
            <div className="flex-1 flex flex-col justify-evenly gap-0.5">
              {atributos.slice(0, 6).map(attr => {
                const isProf = player.salvaciones?.[attr.id]?.prof || false;
                const baseNum = getAttrModNum(attr.id) + (isProf ? profBonusNum : 0) + inspiracionNum;
                const customOffset = player.salvaciones?.[attr.id]?.customOffset || 0;
                const totalMod = formatMod(baseNum + customOffset);
                return (
                  <div key={`il-sav-${attr.id}`} className="flex items-center gap-1 leading-tight">
                    <LocalInput
                      type="checkbox"
                      checked={isProf}
                      onChange={(e) => updatePlayer({
                        ...player,
                        salvaciones: {
                          ...(player.salvaciones || {}),
                          [attr.id]: { ...(player.salvaciones?.[attr.id] || {}), prof: e.target.checked }
                        }
                      })}
                      className={`w-3 h-3 rounded-full appearance-none border border-current checked:bg-current cursor-pointer flex-shrink-0 ${readOnlyOverlay}`}
                    />
                    <LocalInput
                      type="text"
                      value={totalMod}
                      onChange={(e) => {
                        const valStr = e.target.value;
                        if (!valStr) {
                          updatePlayer({
                            ...player,
                            salvaciones: {
                              ...(player.salvaciones || {}),
                              [attr.id]: { ...(player.salvaciones?.[attr.id] || {}), customOffset: 0 }
                            }
                          });
                        } else {
                          const parsed = parseInt(valStr.replace(/[^0-9-]/g, ''), 10);
                          if (!Number.isNaN(parsed)) {
                            updatePlayer({
                              ...player,
                              salvaciones: {
                                ...(player.salvaciones || {}),
                                [attr.id]: { ...(player.salvaciones?.[attr.id] || {}), customOffset: parsed - baseNum }
                              }
                            });
                          }
                        }
                      }}
                      className={`w-6 text-center font-mono font-bold text-[10px] bg-transparent border-b border-current/30 focus:outline-none flex-shrink-0 ${readOnlyOverlay}`}
                      title="Edita para añadir bonificador extra"
                    />
                    <button
                      type="button"
                      onClick={() => rollCheck(`Salvación de ${attr.name}`, baseNum + customOffset)}
                      className="text-[11px] font-semibold truncate text-left hover:underline cursor-pointer flex-1"
                      title={`🎲 Tirar Salvación de ${attr.name} (${totalMod})`}
                    >
                      {attr.name}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );

      case 'habilidades':
        return (
          <div className="w-full h-full flex flex-col px-2 py-1 overflow-y-auto custom-scrollbar">
            <div className="text-[9px] font-bold uppercase tracking-wider text-center border-b border-current/20 pb-0.5 mb-0.5 opacity-75 flex-shrink-0">
              Habilidades
            </div>
            <div className="flex-1 flex flex-col justify-between gap-[1px]">
              {habilidades.map(hab => {
                const isProf = player.habilidades?.[hab.id]?.prof || false;
                const baseNum = getAttrModNum(hab.attrId) + (isProf ? profBonusNum : 0) + inspiracionNum;
                const customOffset = player.habilidades?.[hab.id]?.customOffset || 0;
                const totalMod = formatMod(baseNum + customOffset);
                return (
                  <div key={`il-hab-${hab.id}`} className="flex items-center gap-1 leading-none py-[1px]">
                    <LocalInput
                      type="checkbox"
                      checked={isProf}
                      onChange={(e) => updatePlayer({
                        ...player,
                        habilidades: {
                          ...(player.habilidades || {}),
                          [hab.id]: { ...(player.habilidades?.[hab.id] || {}), prof: e.target.checked }
                        }
                      })}
                      className={`w-2.5 h-2.5 rounded-full appearance-none border border-current checked:bg-current cursor-pointer flex-shrink-0 ${readOnlyOverlay}`}
                    />
                    <LocalInput
                      type="text"
                      value={totalMod}
                      onChange={(e) => {
                        const valStr = e.target.value;
                        if (!valStr) {
                          updatePlayer({
                            ...player,
                            habilidades: {
                              ...(player.habilidades || {}),
                              [hab.id]: { ...(player.habilidades?.[hab.id] || {}), customOffset: 0 }
                            }
                          });
                        } else {
                          const parsed = parseInt(valStr.replace(/[^0-9-]/g, ''), 10);
                          if (!Number.isNaN(parsed)) {
                            updatePlayer({
                              ...player,
                              habilidades: {
                                ...(player.habilidades || {}),
                                [hab.id]: { ...(player.habilidades?.[hab.id] || {}), customOffset: parsed - baseNum }
                              }
                            });
                          }
                        }
                      }}
                      className={`w-6 text-center font-mono font-bold text-[10px] bg-transparent border-b border-current/25 focus:outline-none flex-shrink-0 ${readOnlyOverlay}`}
                      title="Edita para añadir bonificador extra"
                    />
                    <button
                      type="button"
                      onClick={() => rollCheck(hab.name, baseNum + customOffset)}
                      className="text-[10px] font-medium truncate text-left hover:underline cursor-pointer flex-1"
                      title={`🎲 ${hab.name} (${hab.attr}) ${totalMod} — ${hab.desc}`}
                    >
                      {hab.name} <span className="opacity-55 text-[8px]">({hab.attr})</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );

      case 'ataques': {
        const atkList = player.ataques && player.ataques.length > 0 ? player.ataques : [{ nombre: '', bono: '', dano: '' }];
        return (
          <div className="w-full h-full flex flex-col px-1.5 py-1 overflow-hidden">
            <div className="flex items-center justify-between gap-1 border-b border-current/20 pb-0.5 mb-1 flex-shrink-0">
              <span className="text-[9px] font-bold uppercase tracking-wider opacity-80 truncate">⚔️ Ataques</span>
              <div className="flex items-center gap-1">
                {canEditCore && (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenCompendium('weapon')}
                      className="px-1.5 py-0.5 rounded bg-black/10 hover:bg-black/20 text-[9px] font-bold cursor-pointer"
                      title="Añadir arma 2024 del compendio"
                    >
                      +2024
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFieldChange('ataques', [...atkList, { nombre: '', bono: '', dano: '' }])}
                      className="px-1.5 py-0.5 rounded bg-black/10 hover:bg-black/20 text-[9px] font-bold cursor-pointer"
                      title="Añadir fila de ataque"
                    >
                      +Arma
                    </button>
                  </>
                )}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-1 pr-0.5">
              {atkList.map((atk, idx) => (
                <div key={`il-atk-${idx}`} className="flex items-center gap-1 border-b border-current/15 pb-1">
                  <LocalInput
                    type="text"
                    value={atk.nombre !== undefined ? atk.nombre : (atk.name || '')}
                    placeholder="Arma..."
                    onChange={(e) => {
                      const next = [...atkList];
                      next[idx] = { ...next[idx], nombre: e.target.value, name: e.target.value };
                      handleFieldChange('ataques', next);
                    }}
                    className="flex-1 min-w-0 text-[11px] font-bold bg-transparent focus:outline-none truncate"
                  />
                  <LocalInput
                    type="text"
                    value={atk.bono !== undefined ? atk.bono : (atk.bonus !== undefined ? atk.bonus : '')}
                    placeholder="+5"
                    onChange={(e) => {
                      const next = [...atkList];
                      next[idx] = { ...next[idx], bono: e.target.value, bonus: e.target.value };
                      handleFieldChange('ataques', next);
                    }}
                    className="w-8 text-center text-[10px] font-mono font-bold bg-transparent border-b border-current/25 focus:outline-none flex-shrink-0"
                  />
                  <LocalInput
                    type="text"
                    value={atk.dano !== undefined ? atk.dano : (atk.damage || '')}
                    placeholder="1d8+FL"
                    onChange={(e) => {
                      const next = [...atkList];
                      next[idx] = { ...next[idx], dano: e.target.value, damage: e.target.value };
                      handleFieldChange('ataques', next);
                    }}
                    className="w-16 text-center text-[10px] font-bold bg-transparent border-b border-current/25 focus:outline-none flex-shrink-0"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const weaponName = (atk.nombre || atk.name || '').trim() || 'Arma';
                      const bonusNum = extractSignedInt(atk.bono !== undefined ? atk.bono : (atk.bonus !== undefined ? atk.bonus : '0'), 0);
                      rollCheck(`Ataque con ${weaponName}`, bonusNum, { addInspiration: true });
                    }}
                    className="px-1 py-0.5 rounded bg-black/10 hover:bg-black/25 text-[10px] cursor-pointer flex-shrink-0"
                    title="Tirar Impacto"
                  >🎯</button>
                  <button
                    type="button"
                    onClick={() => rollWeaponDamage(atk)}
                    className="px-1 py-0.5 rounded bg-black/10 hover:bg-black/25 text-[10px] cursor-pointer flex-shrink-0"
                    title="Tirar Daño"
                  >💥</button>
                  {canEditCore && atkList.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleFieldChange('ataques', atkList.filter((_, i) => i !== idx))}
                      className="text-[9px] opacity-50 hover:opacity-100 hover:text-red-600 cursor-pointer flex-shrink-0"
                      title="Quitar arma"
                    >✕</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'spell_stats': {
        const atkBonus = player.magic?.spell_attack_bonus || '+2';
        const saveDc = player.magic?.spell_save_dc ?? 10;
        return (
          <div className="w-full h-full flex flex-col justify-between px-1.5 py-1 overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-around gap-2">
              <div className="flex items-center gap-1">
                <span className="text-[9px] font-bold uppercase opacity-70">Atq:</span>
                <LocalInput
                  type="text"
                  value={atkBonus}
                  onChange={(e) => handleFieldChange('magic', { ...(player.magic || {}), spell_attack_bonus: e.target.value })}
                  className="w-9 text-center font-mono font-black text-xs bg-transparent border-b border-current/25 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => rollCheck('Ataque de Conjuro', extractSignedInt(atkBonus, 0), { addInspiration: true })}
                  className="text-[10px] px-1 rounded bg-black/10 hover:bg-black/20 cursor-pointer"
                  title="Tirar Ataque de Conjuro"
                >🎯</button>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-[9px] font-bold uppercase opacity-70">CD:</span>
                <LocalInput
                  type="number"
                  value={saveDc}
                  onChange={(e) => handleFieldChange('magic', { ...(player.magic || {}), spell_save_dc: parseInt(e.target.value, 10) || 10 })}
                  className="w-9 text-center font-mono font-black text-xs bg-transparent border-b border-current/25 focus:outline-none"
                />
              </div>
            </div>
            {spellSlotsList.length > 0 && (
              <div className="flex flex-wrap gap-1 justify-center mt-1">
                {spellSlotsList.map(s => (
                  <div key={`il-slot-${s.level}`} className="flex items-center gap-0.5 px-1 py-0.5 rounded bg-black/10 text-[10px] font-bold">
                    <span className="opacity-70">N{s.level}:</span>
                    <button
                      type="button"
                      onClick={() => {
                        const newMagic = { ...player.magic };
                        const spellLvl = newMagic.spells[s.level];
                        const expended = Math.min(spellLvl.slots_max, (spellLvl.slots_expended || 0) + 1);
                        newMagic.spells = { ...newMagic.spells, [s.level]: { ...spellLvl, slots_expended: expended } };
                        handleFieldChange('magic', newMagic);
                      }}
                      className="px-1 hover:text-red-600 cursor-pointer"
                    >-</button>
                    <span className={`font-mono ${s.unspent === 0 ? 'text-red-600' : ''}`}>{s.unspent}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const newMagic = { ...player.magic };
                        const spellLvl = newMagic.spells[s.level];
                        const expended = Math.max(0, (spellLvl.slots_expended || 0) - 1);
                        newMagic.spells = { ...newMagic.spells, [s.level]: { ...spellLvl, slots_expended: expended } };
                        handleFieldChange('magic', newMagic);
                      }}
                      className="px-1 hover:text-emerald-700 cursor-pointer"
                    >+</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      }

      case 'monedas': {
        const isVertical = wConf.h > wConf.w * 1.15;
        const coins = ['ppt', 'po', 'pe', 'pp', 'pc'];
        return (
          <div className={`w-full h-full p-1 ${isForeignProfile ? 'pointer-events-none opacity-75' : ''}`}>
            <div className={`w-full h-full ${isVertical ? 'flex flex-col justify-between gap-0.5' : 'grid grid-cols-5 gap-1 items-center'}`}>
              {coins.map(coin => (
                <div
                  key={`il-coin-${coin}`}
                  className={isVertical ? 'flex items-center justify-between gap-1 px-0.5' : 'flex flex-col items-center'}
                >
                  <span className="text-[8px] font-black uppercase opacity-70">{coin}</span>
                  <LocalInput
                    type="number"
                    value={player.money?.[coin] || 0}
                    onChange={(e) => handleFieldChange('money', { ...(player.money || {}), [coin]: parseInt(e.target.value, 10) || 0 })}
                    className={`${isVertical ? 'w-11 text-right' : 'w-full text-center'} font-mono font-bold text-[11px] bg-transparent border-b border-current/25 focus:outline-none`}
                  />
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'inventario':
        return (
          <div
            className="w-full h-full flex flex-col px-1.5 py-1 overflow-hidden"
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, 'inventory')}
          >
            <div className="flex items-center justify-between gap-1 border-b border-current/20 pb-0.5 mb-1 flex-shrink-0">
              <span className="text-[9px] font-bold uppercase tracking-wider opacity-80 truncate">🎒 Mochila ({inventoryList.length})</span>
              <div className="flex items-center gap-1">
                {!isReadOnly && onOpenAssignEquipment && (
                  <button
                    type="button"
                    onClick={() => onOpenAssignEquipment(player.id)}
                    className="px-1 py-0.5 rounded bg-black/10 hover:bg-black/20 text-[9px] font-bold cursor-pointer"
                    title="Asignar equipo 5e (Solo DM)"
                  >
                    +5e
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenInventoryModal}
                  className="px-1 py-0.5 rounded bg-black/10 hover:bg-black/20 text-[9px] font-bold cursor-pointer"
                  title="Ver mochila completa"
                >
                  🔍
                </button>
              </div>
            </div>
            {!isForeignProfile && (
              <div className="flex gap-1 mb-1 flex-shrink-0">
                <input
                  type="text"
                  value={newItemName}
                  onChange={e => setNewItemName(e.target.value)}
                  placeholder="Añadir objeto..."
                  onKeyDown={e => e.key === 'Enter' && addNewItem('inventory')}
                  className="flex-1 min-w-0 text-[10px] px-1.5 py-0.5 rounded border border-current/25 bg-black/5 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => addNewItem('inventory')}
                  className="px-1.5 py-0.5 rounded bg-black/15 hover:bg-black/25 text-[10px] font-bold cursor-pointer"
                >+</button>
              </div>
            )}
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-0.5 pr-0.5">
              {inventoryList.map((item, idx) => {
                const isExpanded = expandedItem === `il-inv-${idx}`;
                return (
                  <div
                    key={`il-inv-item-${idx}`}
                    draggable
                    onDragStart={(e) => handleDragStart(e, 'inventory', idx)}
                    className="flex items-center justify-between gap-1 text-[11px] border-b border-current/10 py-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedItem(isExpanded ? null : `il-inv-${idx}`)}
                      className="text-[10px] opacity-65 hover:opacity-100 cursor-pointer flex-shrink-0"
                      title="Ver descripción"
                    >📝</button>
                    <span className="truncate flex-1 font-medium">{item.name}</span>
                    <div className="flex items-center gap-0.5 flex-shrink-0">
                      {!isForeignProfile && (
                        <button
                          type="button"
                          onClick={() => changeItemQty('inventory', idx, -1)}
                          className="w-4 h-4 rounded bg-black/10 hover:bg-black/25 font-bold text-[10px] cursor-pointer"
                        >-</button>
                      )}
                      <span className="font-mono text-[10px] w-5 text-center">x{item.qty}</span>
                      {!isForeignProfile && (
                        <button
                          type="button"
                          onClick={() => changeItemQty('inventory', idx, 1)}
                          className="w-4 h-4 rounded bg-black/10 hover:bg-black/25 font-bold text-[10px] cursor-pointer"
                        >+</button>
                      )}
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
                    />
                  </div>
                );
              })}
              {inventoryList.length === 0 && (
                <div className="text-[10px] opacity-45 italic text-center py-2">Mochila vacía</div>
              )}
            </div>
          </div>
        );

      case 'rasgos':
        return (
          <div className="w-full h-full flex flex-col px-1.5 py-1 overflow-hidden">
            <div className="flex items-center justify-between gap-1 border-b border-current/20 pb-0.5 mb-1 flex-shrink-0">
              <span className="text-[9px] font-bold uppercase tracking-wider opacity-80 truncate">Rasgos</span>
              <div className="flex items-center gap-1">
                {canEditCore && (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenCompendium('subclass')}
                      className="px-1 py-0.5 rounded bg-black/10 hover:bg-black/20 text-[9px] font-bold cursor-pointer"
                      title="Añadir Subclase"
                    >+Sub</button>
                    <button
                      type="button"
                      onClick={() => onOpenCompendium('feat')}
                      className="px-1 py-0.5 rounded bg-black/10 hover:bg-black/20 text-[9px] font-bold cursor-pointer"
                      title="Añadir Dote"
                    >+Dote</button>
                  </>
                )}
                <button
                  type="button"
                  onClick={onOpenRasgosModal}
                  className="px-1 py-0.5 rounded bg-black/10 hover:bg-black/20 text-[9px] font-bold cursor-pointer"
                  title="Ver en grande"
                >⛶</button>
              </div>
            </div>
            <LocalTextarea
              value={player.rasgos || ''}
              onChange={(e) => handleFieldChange('rasgos', e.target.value)}
              placeholder="Rasgos de clase, especie, dotes..."
              className="flex-1 w-full bg-transparent resize-none focus:outline-none custom-scrollbar leading-snug text-[11px]"
            />
          </div>
        );

      case 'competencias_idiomas':
        return (
          <div className="w-full h-full flex flex-col px-1.5 py-1">
            {isPaperOrDark && (
              <span className="text-[8px] font-bold uppercase opacity-65 mb-0.5 leading-none">Competencias</span>
            )}
            <LocalTextarea
              value={player.competencias_idiomas || ''}
              onChange={(e) => handleFieldChange('competencias_idiomas', e.target.value)}
              placeholder="Armaduras, armas, herramientas, idiomas..."
              className="flex-1 w-full bg-transparent resize-none focus:outline-none custom-scrollbar leading-snug text-[11px]"
            />
          </div>
        );

      case 'idiomas':
        return (
          <div className="w-full h-full flex flex-col px-1.5 py-1">
            {isPaperOrDark && (
              <span className="text-[8px] font-bold uppercase opacity-65 mb-0.5 leading-none">Idiomas</span>
            )}
            <LocalTextarea
              value={player.idiomas || ''}
              onChange={(e) => handleFieldChange('idiomas', e.target.value)}
              placeholder="Común, Élfico, Enano..."
              className="flex-1 w-full bg-transparent resize-none focus:outline-none custom-scrollbar leading-snug text-[11px]"
            />
          </div>
        );

      case 'relaciones':
        return (
          <div className="w-full h-full flex flex-col px-1.5 py-1">
            <span className={`text-[8px] font-bold uppercase mb-0.5 leading-none ${subtleHint}`}>Relaciones y Contactos</span>
            <LocalTextarea
              value={player.relaciones || ''}
              onChange={(e) => handleFieldChange('relaciones', e.target.value)}
              placeholder="Alianzas, gremios, amigos, rivales..."
              className="flex-1 w-full bg-transparent resize-none focus:outline-none custom-scrollbar leading-snug text-[11px]"
            />
          </div>
        );

      default:
        return null;
    }
  };

  const hiddenWidgets = WIDGET_CATALOG.filter(w => effectiveWidgets[w.id]?.hidden);
  const selectedWidgetConf = selectedWidgetId ? effectiveWidgets[selectedWidgetId] : null;
  const selectedWidgetMeta = selectedWidgetId ? WIDGET_MAP[selectedWidgetId] : null;

  return (
    <div className="flex flex-col gap-3 w-full" ref={outerRef}>
      {/* Barra de controles de zoom + modo editor */}
      <div className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border backdrop-blur-sm ${tConf.panelClass} ${tConf.accentBorderSubtle}`}>
        <div className="flex items-center gap-2 min-w-0">
          <span className={`text-xs font-bold uppercase tracking-wider truncate ${tConf.accentText}`}>
            📜 {resolvedLayout.title}
          </span>
          {player.sheet_layouts?.[bgFilename] && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
              Personalizada
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className={`flex items-center rounded-lg border overflow-hidden text-xs ${tConf.subPanelClass}`}>
            <button
              type="button"
              onClick={() => setZoom(z => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
              className="px-2 py-1 hover:bg-white/10 font-bold cursor-pointer"
              title="Reducir zoom"
            >−</button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="px-2 py-1 hover:bg-white/10 font-mono text-[11px] cursor-pointer"
              title="Ajustar al ancho de pantalla"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom(z => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
              className="px-2 py-1 hover:bg-white/10 font-bold cursor-pointer"
              title="Aumentar zoom"
            >+</button>
          </div>

          {onToggleCustomFieldsDrawer && (
            <button
              type="button"
              onClick={onToggleCustomFieldsDrawer}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                showCustomFieldsDrawer ? tConf.accentBg : tConf.accentSoftBg
              }`}
              title="Ver o acoplar Belleza, Reputación, Condiciones, Conjuros y Relaciones"
            >
              ✨ Campos Propios
            </button>
          )}

          {onToggleEditLayout && (
            <button
              type="button"
              onClick={() => {
                setSelectedWidgetId(null);
                onToggleEditLayout(!isEditingLayout);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                isEditingLayout ? 'bg-emerald-600 text-white hover:bg-emerald-500' : tConf.accentSoftBg
              }`}
              title="Arrastrar, redimensionar, mostrar u ocultar huecos sobre la imagen"
            >
              {isEditingLayout ? '✅ Terminar Ajuste' : '✏️ Ajustar Huecos'}
            </button>
          )}
        </div>
      </div>

      {/* Panel auxiliar desplegable de Campos Propios */}
      {showCustomFieldsDrawer && (
        <div className={`p-4 rounded-xl border backdrop-blur-md shadow-md grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 ${tConf.panelClass} ${tConf.accentBorderSubtle}`}>
          {/* Belleza */}
          <div className={`p-3 rounded-lg border flex flex-col justify-between gap-2 ${tConf.subPanelClass}`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold uppercase ${tConf.accentText}`}>💎 Belleza (1-100)</span>
              <button
                type="button"
                onClick={() => updateSingleWidget('attr_belleza', { hidden: !effectiveWidgets.attr_belleza?.hidden })}
                className="text-[10px] px-1.5 py-0.5 rounded bg-black/20 hover:bg-black/35 cursor-pointer"
              >
                {effectiveWidgets.attr_belleza?.hidden ? '📌 Mostrar en hoja' : '👁️ Ocultar de hoja'}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => rollCheck('Prueba de Belleza', getAttrModNum('belleza'), { addInspiration: true })}
                className={`px-3 py-1 rounded-lg text-sm font-black cursor-pointer ${tConf.accentSoftBg}`}
                title="Tirar Belleza"
              >
                🎲 {formatMod(getAttrModNum('belleza'))}
              </button>
              <LocalInput
                type="number"
                value={player.atributos?.belleza?.score ?? '50'}
                onChange={(e) => {
                  const val = e.target.value;
                  const parsed = parseInt(val, 10);
                  const num = Number.isFinite(parsed) ? parsed : 50;
                  updatePlayer({
                    ...player,
                    atributos: {
                      ...(player.atributos || {}),
                      belleza: { score: val, mod: formatMod(Math.floor((num - 50) / 10)) }
                    }
                  });
                }}
                className={`w-16 text-center py-1 rounded border font-bold text-sm ${tConf.inputBgClass} ${readOnlyOverlay}`}
              />
            </div>
          </div>

          {/* Reputación y Condiciones */}
          <div className={`p-3 rounded-lg border flex flex-col justify-between gap-2 ${tConf.subPanelClass}`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold uppercase ${tConf.accentText}`}>🏛️ Reputación</span>
              <button
                type="button"
                onClick={() => updateSingleWidget('reputacion', { hidden: !effectiveWidgets.reputacion?.hidden })}
                className="text-[10px] px-1.5 py-0.5 rounded bg-black/20 hover:bg-black/35 cursor-pointer"
              >
                {effectiveWidgets.reputacion?.hidden ? '📌 Mostrar' : '👁️ Ocultar'}
              </button>
            </div>
            <LocalInput
              type="text"
              value={player.reputacion || ''}
              placeholder="Ej: +2 / Respetado"
              onChange={(e) => handleFieldChange('reputacion', e.target.value)}
              className={`w-full px-2 py-1 rounded border text-xs font-semibold ${tConf.inputBgClass} ${readOnlyOverlay}`}
            />
            <div className="flex items-center justify-between mt-1">
              <span className="text-[10px] font-bold uppercase opacity-75">🩹 Condiciones</span>
              <button
                type="button"
                onClick={() => updateSingleWidget('condiciones', { hidden: !effectiveWidgets.condiciones?.hidden })}
                className="text-[10px] px-1.5 py-0.5 rounded bg-black/20 hover:bg-black/35 cursor-pointer"
              >
                {effectiveWidgets.condiciones?.hidden ? '📌 Mostrar' : '👁️ Ocultar'}
              </button>
            </div>
            <LocalInput
              type="text"
              value={player.condiciones || ''}
              placeholder="Sin estados..."
              onChange={(e) => handleFieldChange('condiciones', e.target.value)}
              className={`w-full px-2 py-1 rounded border text-xs ${tConf.inputBgClass}`}
            />
          </div>

          {/* Espacios de Conjuro */}
          <div className={`p-3 rounded-lg border flex flex-col gap-2 ${tConf.subPanelClass}`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold uppercase ${tConf.accentText}`}>✨ Espacios de Conjuro</span>
              <button
                type="button"
                onClick={() => updateSingleWidget('spell_stats', { hidden: !effectiveWidgets.spell_stats?.hidden })}
                className="text-[10px] px-1.5 py-0.5 rounded bg-black/20 hover:bg-black/35 cursor-pointer"
              >
                {effectiveWidgets.spell_stats?.hidden ? '📌 Mostrar' : '👁️ Ocultar'}
              </button>
            </div>
            {spellSlotsList.length === 0 ? (
              <p className="text-xs opacity-60 italic my-auto">Sin espacios configurados en Libro de Hechizos.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {spellSlotsList.map(s => (
                  <div key={`drawer-slot-${s.level}`} className={`flex items-center gap-1 px-2 py-1 rounded border text-xs font-bold ${tConf.panelClass}`}>
                    <span className="opacity-70">Nvl {s.level}:</span>
                    <button
                      type="button"
                      onClick={() => {
                        const newMagic = { ...player.magic };
                        const spellLvl = newMagic.spells[s.level];
                        const expended = Math.min(spellLvl.slots_max, (spellLvl.slots_expended || 0) + 1);
                        newMagic.spells = { ...newMagic.spells, [s.level]: { ...spellLvl, slots_expended: expended } };
                        handleFieldChange('magic', newMagic);
                      }}
                      className="px-1 rounded bg-red-500/20 text-red-400 cursor-pointer"
                    >-</button>
                    <span className="font-mono">{s.unspent}/{s.max}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const newMagic = { ...player.magic };
                        const spellLvl = newMagic.spells[s.level];
                        const expended = Math.max(0, (spellLvl.slots_expended || 0) - 1);
                        newMagic.spells = { ...newMagic.spells, [s.level]: { ...spellLvl, slots_expended: expended } };
                        handleFieldChange('magic', newMagic);
                      }}
                      className="px-1 rounded bg-emerald-500/20 text-emerald-400 cursor-pointer"
                    >+</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Relaciones y Contactos */}
          <div className={`p-3 rounded-lg border flex flex-col gap-1.5 ${tConf.subPanelClass}`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold uppercase ${tConf.accentText}`}>🤝 Relaciones y Contactos</span>
              <button
                type="button"
                onClick={() => updateSingleWidget('relaciones', { hidden: !effectiveWidgets.relaciones?.hidden })}
                className="text-[10px] px-1.5 py-0.5 rounded bg-black/20 hover:bg-black/35 cursor-pointer"
              >
                {effectiveWidgets.relaciones?.hidden ? '📌 Mostrar' : '👁️ Ocultar'}
              </button>
            </div>
            <LocalTextarea
              value={player.relaciones || ''}
              onChange={(e) => handleFieldChange('relaciones', e.target.value)}
              placeholder="Alianzas, gremios, amigos, rivales..."
              className={`w-full h-24 p-2 rounded border text-xs resize-none custom-scrollbar ${tConf.inputBgClass}`}
            />
          </div>
        </div>
      )}

      {/* Barra de Herramientas del Editor de Posiciones */}
      {isEditingLayout && (
        <div className={`p-3 rounded-xl border-2 border-emerald-500/50 backdrop-blur-md shadow-lg space-y-2.5 ${tConf.panelClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-medium">
              <strong className="text-emerald-400">Modo Ajuste de Huecos:</strong> Arrastra cualquier recuadro para moverlo, tira de la esquina inferior derecha para redimensionar y haz clic para cambiar fondo o tamaño de letra.
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {globalSaveFeedback && <span className="text-xs font-bold">{globalSaveFeedback}</span>}
              {!isReadOnly && (
                <button
                  type="button"
                  disabled={savingGlobalPreset}
                  onClick={handleSaveGlobalPreset}
                  className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  title="Guarda este ajuste como plantilla compartida para todo el grupo cuando usen esta imagen"
                >
                  {savingGlobalPreset ? '⏳ Guardando...' : '🌐 Guardar como Plantilla del Fondo'}
                </button>
              )}
              <button
                type="button"
                onClick={handleResetPlayerLayout}
                className="px-2.5 py-1 rounded-lg bg-red-600/20 border border-red-500/40 text-red-300 hover:bg-red-600/40 text-xs font-bold cursor-pointer"
                title="Deshacer ajustes personales de este personaje para esta imagen"
              >
                ↺ Restaurar Base
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs pt-1 border-t border-white/10">
            <label className="flex items-center gap-1.5">
              <span>Tinta:</span>
              <input
                type="color"
                value={resolvedLayout.inkColor}
                onChange={(e) => updatePlayerLayoutOverride((prev) => ({ ...prev, inkColor: e.target.value }))}
                className="w-6 h-6 rounded cursor-pointer bg-transparent"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span>Papel:</span>
              <input
                type="color"
                value={resolvedLayout.paperColor}
                onChange={(e) => updatePlayerLayoutOverride((prev) => ({ ...prev, paperColor: e.target.value }))}
                className="w-6 h-6 rounded cursor-pointer bg-transparent"
              />
            </label>
            <label className="flex items-center gap-2">
              <span>Opacidad papel ({Math.round(resolvedLayout.paperOpacity * 100)}%):</span>
              <input
                type="range"
                min="0.2"
                max="1"
                step="0.05"
                value={resolvedLayout.paperOpacity}
                onChange={(e) => updatePlayerLayoutOverride((prev) => ({ ...prev, paperOpacity: Number(e.target.value) }))}
                className="w-24 cursor-pointer"
              />
            </label>

            {selectedWidgetConf && selectedWidgetMeta && (
              <div className="flex flex-wrap items-center gap-1.5 ml-auto bg-black/30 px-2.5 py-1 rounded-lg border border-white/15">
                <span className="font-bold text-amber-300">{selectedWidgetMeta.shortLabel}:</span>
                {['transparent', 'paper', 'dark'].map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateSingleWidget(selectedWidgetId, { bgMode: mode })}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                      selectedWidgetConf.bgMode === mode ? 'bg-amber-500 text-black' : 'bg-white/10 hover:bg-white/20'
                    }`}
                  >
                    {mode === 'transparent' ? 'Transp.' : mode === 'paper' ? 'Papel' : 'Oscuro'}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => updateSingleWidget(selectedWidgetId, { fontScale: Math.max(0.7, Number(((selectedWidgetConf.fontScale || 1) - 0.1).toFixed(2))) })}
                  className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] font-bold cursor-pointer"
                >A-</button>
                <button
                  type="button"
                  onClick={() => updateSingleWidget(selectedWidgetId, { fontScale: Math.min(1.6, Number(((selectedWidgetConf.fontScale || 1) + 0.1).toFixed(2))) })}
                  className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] font-bold cursor-pointer"
                >A+</button>
                <button
                  type="button"
                  onClick={() => {
                    updateSingleWidget(selectedWidgetId, { hidden: true });
                    setSelectedWidgetId(null);
                  }}
                  className="px-1.5 py-0.5 rounded bg-red-600/70 hover:bg-red-500 text-white text-[10px] font-bold cursor-pointer"
                >👁️ Ocultar</button>
              </div>
            )}
          </div>

          {hiddenWidgets.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/10 text-[11px]">
              <span className="opacity-70 font-bold">Bloques ocultos (clic para añadir a la hoja):</span>
              {hiddenWidgets.map(hw => (
                <button
                  key={`add-${hw.id}`}
                  type="button"
                  onClick={() => {
                    updateSingleWidget(hw.id, { hidden: false });
                    setSelectedWidgetId(hw.id);
                  }}
                  className="px-2 py-0.5 rounded-full bg-white/10 hover:bg-emerald-600 hover:text-white transition-colors font-semibold cursor-pointer"
                >
                  + {hw.shortLabel}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Aviso si la imagen no se encuentra en Fondos fichas */}
      {hasImageError ? (
        <div className={`p-8 rounded-2xl border-2 text-center space-y-4 ${tConf.panelClass} ${tConf.accentBorder}`}>
          <div className="text-4xl">🖼️</div>
          <h3 className={`text-lg font-bold ${tConf.accentText}`}>No se encontró la imagen &quot;{bgFilename}&quot;</h3>
          <p className="text-sm opacity-80">
            Es posible que el archivo se haya movido o renombrado dentro de la carpeta <code className="px-1 py-0.5 rounded bg-black/20">Fondos fichas</code>.
          </p>
          <div className="flex justify-center gap-3">
            {onOpenGallery && (
              <button
                type="button"
                onClick={onOpenGallery}
                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer ${tConf.accentBg} ${tConf.accentBgHover}`}
              >
                🖼️ Elegir otro fondo
              </button>
            )}
            <button
              type="button"
              onClick={() => handleFieldChange('sheet_background', null)}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer ${tConf.accentSoftBg}`}
            >
              ⚔️ Volver a Diseño Clásico
            </button>
          </div>
        </div>
      ) : (
        /* Contenedor scrollable con tamaño exacto escalado */
        <div className="w-full overflow-x-auto pb-2 flex justify-center">
          <div
            className="relative flex-shrink-0 rounded-xl shadow-2xl overflow-hidden border border-black/30"
            style={{ width: `${scaledWidth}px`, height: `${scaledHeight}px` }}
          >
            <div
              ref={canvasRef}
              onClick={() => {
                if (isEditingLayout) setSelectedWidgetId(null);
              }}
              style={{
                width: `${BASE_WIDTH}px`,
                height: `${baseHeight}px`,
                transform: `scale(${effectiveScale})`,
                transformOrigin: 'top left'
              }}
              className="relative select-none"
            >
              <img
                src={bgImageUrl}
                alt={resolvedLayout.title}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                    setNaturalSize({
                      filename: bgFilename,
                      ratio: img.naturalWidth / img.naturalHeight
                    });
                  }
                  if (imgErrorFile === bgFilename) {
                    setImgErrorFile(null);
                  }
                }}
                onError={() => setImgErrorFile(bgFilename)}
                className="w-full h-full object-fill pointer-events-none block"
                draggable={false}
              />

              {/* Widgets posicionados */}
              {WIDGET_CATALOG.map((meta) => {
                const wConf = effectiveWidgets[meta.id];
                if (!wConf || wConf.hidden) return null;
                const isSelected = isEditingLayout && selectedWidgetId === meta.id;

                return (
                  <div
                    key={meta.id}
                    style={{
                      ...getWidgetStyle(wConf),
                      zIndex: isSelected ? 60 : (meta.id === 'condiciones' && conditionMenuOpen ? 70 : 20)
                    }}
                    className={`absolute transition-shadow ${
                      isEditingLayout
                        ? `cursor-move rounded ${
                            isSelected
                              ? 'ring-2 ring-amber-400 bg-amber-400/15 shadow-lg'
                              : 'ring-1 ring-dashed ring-emerald-500/75 hover:ring-2 hover:ring-emerald-400 bg-emerald-500/5'
                          }`
                        : 'hover:ring-1 hover:ring-amber-500/35 rounded'
                    }`}
                    onClick={isEditingLayout ? (e) => e.stopPropagation() : undefined}
                    onPointerDown={isEditingLayout ? (e) => startWidgetDrag(e, meta.id, 'move') : undefined}
                    onPointerMove={isEditingLayout && dragState?.widgetId === meta.id ? handleWidgetPointerMove : undefined}
                    onPointerUp={isEditingLayout && dragState?.widgetId === meta.id ? endWidgetDrag : undefined}
                    onPointerCancel={isEditingLayout && dragState?.widgetId === meta.id ? endWidgetDrag : undefined}
                  >
                    {isEditingLayout ? (
                      <>
                        <div className="w-full h-full flex items-center justify-center pointer-events-none overflow-hidden px-1">
                          <span className="px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold truncate shadow">
                            {meta.shortLabel}
                          </span>
                        </div>
                        <div
                          onPointerDown={(e) => startWidgetDrag(e, meta.id, 'resize')}
                          onPointerMove={dragState?.widgetId === meta.id ? handleWidgetPointerMove : undefined}
                          onPointerUp={dragState?.widgetId === meta.id ? endWidgetDrag : undefined}
                          onPointerCancel={dragState?.widgetId === meta.id ? endWidgetDrag : undefined}
                          className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-amber-400 border border-black rounded-sm cursor-nwse-resize z-30 shadow"
                          title="Redimensionar"
                        />
                      </>
                    ) : (
                      renderWidgetContent(meta.id, wConf)
                    )}
                  </div>
                );
              })}

              {/* Stickers sobre la hoja ilustrada */}
              {!isEditingLayout && (
                <StickerLayer
                  stickers={player.principal_stickers}
                  onUpdate={(newStickers) => handleFieldChange('principal_stickers', newStickers)}
                  isReadOnly={isForeignProfile}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
