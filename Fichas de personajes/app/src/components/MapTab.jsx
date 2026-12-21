import React, { useState, useRef, useEffect, useMemo } from 'react';
import { compressAndUploadImage } from '../utils/imageUtils';
import {
  DEFAULT_MAP_CONFIGS,
  getEffectiveGridConfig,
  percentToCell,
  cellToPercent,
  snapPercentToGrid,
  getEffectiveSpeedFeet,
  getMaxMoveCells,
  computeReachableCells
} from '../utils/mapGridUtils';

const DEFAULT_STICKERS = [
  '🌲', '📦', '🪨', '🔥', '⛺', '💀', '🩸', '🚪', '🕳️', '✨', '💧', '⚔️',
  '🗡️', '🛡️', '🏹', '💣', '🧨', '📜', '🕯️', '🔮', '⚡', '🪄', '🧪', '💎', '🔑', '🧭',
  '🌸', '🍃', '🌊', '❄️', '🌪️', '🍄', '🦴', '👁️', '🐾', '🦇', '🕷️', '🕸️', '🐉', '🐍', '🐺',
  '👑', '⭐', '❤️', '💔', '💍', '💰', '🪙', '⚜️', '🎭', '🎲'
].map(emoji => ({ id: emoji, type: 'sticker_emoji', content: emoji, name: 'Sticker' }));

const STATUS_EFFECTS = {
  agarrado: { name: 'Agarrado', icon: '🦇', desc: 'La velocidad de la criatura pasa a ser 0 y no puede beneficiarse de ningún bonificador a la velocidad. El estado termina si el atacante que la tiene agarrada queda Incapacitado. El estado también termina si un efecto aleja a la criatura del alcance de quien la agarra o del efecto de agarre (por ejemplo, el conjuro Onda atronadora).' },
  agotamiento: { name: 'Agotamiento', icon: '💨', desc: '1: Desventaja en pruebas de característica. 2: Velocidad reducida a la mitad. 3: Desventaja en tiradas de ataque y salvación. 4: Puntos de golpe máximos reducidos a la mitad. 5: Velocidad reducida a 0. 6: Muerte. Nota: Terminar un descanso largo reduce el nivel en 1 si comió y bebió algo.', hasLevels: true },
  asustado: { name: 'Asustado', icon: '👻', desc: 'La criatura tiene desventaja en las pruebas de característica y las tiradas de ataque mientras la fuente de su miedo esté en su línea de visión. La criatura no puede acercarse voluntariamente a la fuente de su miedo.' },
  aturdido: { name: 'Aturdido', icon: '💫', desc: 'La criatura está Incapacitada, no puede moverse y solo puede hablar de forma balbuceante. Falla automáticamente las tiradas de salvación de Fuerza y Destreza. Las tiradas de ataque contra la criatura tienen ventaja.' },
  cegado: { name: 'Cegado', icon: '🙈', desc: 'La criatura no puede ver y falla automáticamente cualquier prueba de característica que requiera el uso de la vista. Las tiradas de ataque contra la criatura tienen ventaja y las tiradas de ataque de la criatura tienen desventaja.' },
  derrumbado: { name: 'Derrumbado', icon: '🛌', desc: 'La única opción de movimiento es arrastrarse, a menos que se ponga de pie (gasta la mitad de su velocidad). Desventaja en sus tiradas de ataque. Las tiradas de ataque contra la criatura tienen ventaja si el atacante está a 5 pies o menos. Si está a más de 5 pies, la tirada tiene desventaja.' },
  ensordecido: { name: 'Ensordecido', icon: '🙉', desc: 'La criatura no puede oír y falla automáticamente cualquier prueba de característica que requiera el uso del oído.' },
  envenenado: { name: 'Envenenado', icon: '🧪', desc: 'La criatura tiene desventaja en las tiradas de ataque y en las pruebas de característica.' },
  hechizado: { name: 'Hechizado', icon: '💖', desc: 'La criatura no puede atacar al hechizador ni elegirle como objetivo de aptitudes dañinas o efectos mágicos. El hechizador tiene ventaja en cualquier prueba de característica para interactuar socialmente con la criatura.' },
  incapacitado: { name: 'Incapacitado', icon: '🛑', desc: 'La criatura no puede realizar acciones ni reacciones. (Muchos otros estados, como Aturdido o Paralizado, incluyen este estado por defecto).' },
  inconsciente: { name: 'Inconsciente', icon: '😴', desc: 'Está Incapacitada, no puede moverse ni hablar, y no es consciente de su entorno. Suelta lo que sostiene y cae Derrumbada. Falla salvaciones de Fuerza y Destreza. Ataques en su contra tienen ventaja. Cualquier ataque que impacte es un golpe crítico si el atacante está a 5 pies o menos.' },
  invisible: { name: 'Invisible', icon: '🫥', desc: 'Imposible de ver sin magia o sentidos especiales. Para esconderse, está fuertemente oscurecida. Su ubicación puede ser detectada por ruido o huellas. Ataques contra ella tienen desventaja y sus propios ataques tienen ventaja.' },
  paralizado: { name: 'Paralizado', icon: '⚡', desc: 'La criatura está Incapacitada y no puede moverse ni hablar. Falla automáticamente las tiradas de salvación de Fuerza y Destreza. Las tiradas de ataque en su contra tienen ventaja. Cualquier ataque que impacte es un golpe crítico si el atacante está a 5 pies o menos.' },
  petrificado: { name: 'Petrificado', icon: '🗿', desc: 'Se transforma en sustancia inanimada sólida. Peso x10. Incapacitada, no puede moverse ni hablar, no es consciente del entorno. Ataques en contra tienen ventaja. Falla salvaciones de Fuerza y Destreza. Tiene resistencia a todo el daño. Inmune a veneno y enfermedades (las que tuviera quedan suspendidas).' },
  restringido: { name: 'Restringido', icon: '⛓️', desc: 'La velocidad pasa a ser 0 y no puede beneficiarse de bonificadores a la velocidad. Las tiradas de ataque contra la criatura tienen ventaja y las de la criatura desventaja. Tiene desventaja en las tiradas de salvación de Destreza.' }
};

export default function MapTab({ player, isReadOnly, mapData, setMapData, allPlayers, inputBgClass, bgClass }) {
  const mapRef = useRef(null);
  const dragDataRef = useRef(null);
  const pointerDragRef = useRef(null);
  const wallPaintActionRef = useRef(null); // 'add' | 'remove' | null
  const wallDirtyRef = useRef(false);
  const mapWarningTimerRef = useRef(null);
  const hasErasedRef = useRef(false);
  const erasedDataRef = useRef(null);

  const [npcForm, setNpcForm] = useState({ name: '', hp: 10, maxHp: 10 });
  const [statusModal, setStatusModal] = useState(null);
  const [availableMaps, setAvailableMaps] = useState([]);
  const [customStickers, setCustomStickers] = useState([]);
  const [availableJefes, setAvailableJefes] = useState([]);
  const [bossForm, setBossForm] = useState({ name: '', hp: 100, maxHp: 100, image: '', isVisible: false });
  const [isDrawingMode, setIsDrawingMode] = useState(false);
  const [isWallEditMode, setIsWallEditMode] = useState(false);
  const [currentLine, setCurrentLine] = useState(null);
  const [drawingColor, setDrawingColor] = useState('#ef4444');
  const [drawingSize, setDrawingSize] = useState(5);
  const [activeMapData, setActiveMapData] = useState(mapData);
  const [activeMenu, setActiveMenu] = useState(null);
  const [showInitiative, setShowInitiative] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [selectedToken, setSelectedToken] = useState(null); // { type, id }
  const [activeDrag, setActiveDrag] = useState(null); // { type, id, x, y, hoverCell }
  const [hoverMapCell, setHoverMapCell] = useState(null); // { col, row } when token selected
  const [mapWarning, setMapWarning] = useState(null);
  const [uploadingMap, setUploadingMap] = useState(false);
  const [mapPixelSize, setMapPixelSize] = useState({ width: 0, height: 0 });
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const activeMapRef = useRef(activeMapData);

  useEffect(() => {
    activeMapRef.current = activeMapData;
  }, [activeMapData]);

  useEffect(() => {
    if (wallPaintActionRef.current || hasErasedRef.current) return;
    setActiveMapData(mapData);
    activeMapRef.current = mapData;
  }, [mapData]);

  useEffect(() => {
    return () => {
      if (mapWarningTimerRef.current) clearTimeout(mapWarningTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const el = mapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setMapPixelSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [zoom]);

  const showWarning = (msg) => {
    setMapWarning(msg);
    if (mapWarningTimerRef.current) clearTimeout(mapWarningTimerRef.current);
    mapWarningTimerRef.current = setTimeout(() => setMapWarning(null), 2800);
  };

  const persistMapData = (newMapData, customPayload = null) => {
    setActiveMapData(newMapData);
    if (typeof setMapData === 'function') {
      setMapData(newMapData);
    }
    let payload = customPayload;
    if (!payload) {
      const { groupNotes: _gn, groupNotesStickers: _gns, ...rest } = newMapData || {};
      payload = rest;
    }
    fetch('/api/map', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(async res => {
        if (!res.ok) {
          let errMsg = `Error guardando mapa (${res.status})`;
          try {
            const d = await res.json();
            if (d?.error) errMsg = d.error;
          } catch {}
          if (isReadOnly) {
            showWarning(`⚠️ ${errMsg}`);
            // Re-sync map from server if player move was rejected
            fetch(`/api/map?t=${Date.now()}`, { credentials: 'include', cache: 'no-store' })
              .then(r => (r.ok ? r.json() : null))
              .then(fresh => {
                if (fresh) {
                  setActiveMapData(fresh);
                  if (typeof setMapData === 'function') setMapData(fresh);
                }
              })
              .catch(() => {});
          }
          console.error(errMsg);
        }
      })
      .catch(err => console.error('Error guardando mapa:', err));
  };

  const toggleMenu = (menu) => {
    setActiveMenu(prev => {
      const next = prev === menu ? null : menu;
      if (next === 'map' && !isReadOnly && availableMaps.length === 0) {
        fetch('/api/maps-list', { credentials: 'include' })
          .then(res => res.json())
          .then(data => { if (Array.isArray(data)) setAvailableMaps(data); })
          .catch(console.error);
      }
      return next;
    });
    if (showInitiative) setShowInitiative(false);
  };

  useEffect(() => {
    if (!isReadOnly) {
      fetch('/api/maps-list', { credentials: 'include' })
        .then(res => res.json())
        .then(data => { if (Array.isArray(data)) setAvailableMaps(data); })
        .catch(console.error);

      fetch('/api/stickers-list', { credentials: 'include' })
        .then(res => res.json())
        .then(data => { if (Array.isArray(data)) setCustomStickers(data); })
        .catch(console.error);

      fetch('/api/jefes-list', { credentials: 'include' })
        .then(res => res.json())
        .then(data => { if (Array.isArray(data)) setAvailableJefes(data); })
        .catch(console.error);
    }
  }, [isReadOnly]);

  const storedProfileId = typeof window !== 'undefined' ? localStorage.getItem('selectedProfileId') : null;
  const myProfileId = (storedProfileId && allPlayers?.some(p => p.id === storedProfileId))
    ? storedProfileId
    : (player?.id || storedProfileId);

  const currentMapImage = activeMapData?.mapImage || 'mapa_base.jpg';
  const grid = useMemo(
    () => getEffectiveGridConfig(activeMapData, currentMapImage),
    [activeMapData, currentMapImage]
  );

  const updateCurrentMapGridConfig = (patch) => {
    if (isReadOnly) return;
    const newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
    if (!newMapData.mapConfigs) newMapData.mapConfigs = {};
    const existing = newMapData.mapConfigs[currentMapImage] || {};
    newMapData.mapConfigs[currentMapImage] = { ...existing, ...patch };
    persistMapData(newMapData);
  };

  const resetCurrentMapGridConfig = () => {
    if (isReadOnly) return;
    const newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
    if (newMapData.mapConfigs && newMapData.mapConfigs[currentMapImage]) {
      delete newMapData.mapConfigs[currentMapImage];
    }
    persistMapData(newMapData);
  };

  const matchSquareRowsToAspect = () => {
    if (isReadOnly || !naturalSize.width || !naturalSize.height) return;
    const aspect = naturalSize.height / naturalSize.width;
    const nextRows = Math.max(4, Math.min(100, Math.round(grid.cols * aspect * (grid.gridW / grid.gridH))));
    updateCurrentMapGridConfig({ rows: nextRows });
  };

  const handleUploadNewMap = async (e) => {
    const file = e.target.files?.[0];
    if (!file || isReadOnly) return;
    setUploadingMap(true);
    try {
      const url = await compressAndUploadImage(file, {
        maxWidth: 2400,
        maxHeight: 2400,
        quality: 0.88,
        prefix: 'mapa',
        folder: 'Mapas'
      });
      const filename = url.split('/').pop();
      if (filename && !url.startsWith('data:')) {
        const listRes = await fetch('/api/maps-list', { credentials: 'include' });
        if (listRes.ok) {
          const data = await listRes.json();
          if (Array.isArray(data)) setAvailableMaps(data);
        }
        changeMap(filename);
      } else {
        showWarning('No se pudo subir el mapa al servidor. Verifica tu sesión de DM y el formato de imagen.');
      }
    } catch (err) {
      console.error('Error subiendo mapa:', err);
      showWarning('Error al subir el mapa al servidor.');
    } finally {
      setUploadingMap(false);
      e.target.value = '';
    }
  };

  const getRelativePercent = (clientX, clientY) => {
    if (!mapRef.current) return { x: 50, y: 50 };
    const rect = mapRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    return { x, y };
  };

  // Reachability computation for selected or currently dragged token
  const activeMoveSubject = useMemo(() => {
    const target = (activeDrag && (activeDrag.type === 'player' || activeDrag.type === 'npc'))
      ? activeDrag
      : (selectedToken && (selectedToken.type === 'player' || selectedToken.type === 'npc'))
      ? selectedToken
      : null;

    if (!target) return null;

    let entity = null;
    let pos = null;
    if (target.type === 'player') {
      entity = allPlayers?.find(p => p.id === target.id) || null;
      pos = activeMapData?.playerPositions?.[target.id] || null;
    } else if (target.type === 'npc') {
      entity = activeMapData?.npcTokens?.find(n => n.id === target.id) || null;
      pos = entity;
    }
    if (!entity || !pos) return null;

    const startCell = percentToCell(pos.x, pos.y, grid);
    const effectiveFeet = getEffectiveSpeedFeet(entity, pos.statuses);
    const maxCells = getMaxMoveCells(entity, pos.statuses, grid);
    const reachable = computeReachableCells(startCell.col, startCell.row, maxCells, grid);

    return {
      type: target.type,
      id: target.id,
      name: entity.name || 'Token',
      startCell,
      effectiveFeet,
      maxCells,
      reachable
    };
  }, [activeDrag, selectedToken, allPlayers, activeMapData, grid]);

  const commitTokenMove = (type, id, rawX, rawY) => {
    const targetCell = percentToCell(rawX, rawY, grid);
    const targetKey = `${targetCell.col},${targetCell.row}`;
    const snapped = grid.snapToGrid
      ? cellToPercent(targetCell.col, targetCell.row, grid)
      : { x: Math.max(0, Math.min(100, rawX)), y: Math.max(0, Math.min(100, rawY)) };

    let newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
    if (!newMapData.playerPositions) newMapData.playerPositions = {};
    if (!newMapData.npcTokens) newMapData.npcTokens = [];

    if (isReadOnly) {
      if (type === 'player') {
        const isMe = id === myProfileId || id === player?.id;
        if (!isMe) return;

        if ((grid.blockedCells || []).includes(targetKey)) {
          showWarning('🚫 Esa casilla está bloqueada por un muro u obstáculo.');
          return;
        }

        const prevPos = newMapData.playerPositions[id];
        const movingEntity = allPlayers?.find(p => p.id === id) || player;
        if (grid.enforceMovement && prevPos && typeof prevPos.x === 'number' && typeof prevPos.y === 'number') {
          const startCell = percentToCell(prevPos.x, prevPos.y, grid);
          const maxCells = getMaxMoveCells(movingEntity, prevPos.statuses, grid);
          const reachable = computeReachableCells(startCell.col, startCell.row, maxCells, grid);
          if (!reachable.has(targetKey)) {
            showWarning(`⚠️ Fuera de tu alcance (máx. ${maxCells} casillas / ${maxCells * grid.feetPerCell} pies).`);
            return;
          }
        }

        newMapData.playerPositions[id] = { ...newMapData.playerPositions[id], x: snapped.x, y: snapped.y };
        persistMapData(newMapData, { playerId: id, x: snapped.x, y: snapped.y });
      } else if (type === 'sticker_move') {
        const stk = newMapData.stickers?.find(s => s.id === id && s.type === 'sticker_ruler');
        if (!stk) return;
        stk.x = rawX;
        stk.y = rawY;
        persistMapData(newMapData, { rulerUpdate: { id, x: rawX, y: rawY } });
      }
      return;
    }

    // DM movement (sin restricción de velocidad ni muros)
    if (type === 'player') {
      newMapData.playerPositions[id] = { ...newMapData.playerPositions[id], x: snapped.x, y: snapped.y };
    } else if (type === 'npc') {
      const npcIndex = newMapData.npcTokens.findIndex(n => n.id === id);
      if (npcIndex !== -1) {
        newMapData.npcTokens[npcIndex].x = snapped.x;
        newMapData.npcTokens[npcIndex].y = snapped.y;
      }
    } else if (type === 'boss_move') {
      if (!newMapData.boss) newMapData.boss = {};
      newMapData.boss.x = snapped.x;
      newMapData.boss.y = snapped.y;
    } else if (type === 'sticker_move') {
      const stk = newMapData.stickers?.find(s => s.id === id);
      if (stk) {
        stk.x = rawX;
        stk.y = rawY;
      }
    }

    persistMapData(newMapData);
  };

  // HTML5 Drag & Drop para barras de herramientas (jugadores sin colocar, estados, stickers nuevos)
  const handleDragStart = (e, type, id, extra = null) => {
    if (isDrawingMode || isWallEditMode) { e.preventDefault(); return; }

    const startDrag = (payload) => {
      dragDataRef.current = payload;
      try {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', JSON.stringify(payload));
      } catch {
        // Fallback relies on dragDataRef
      }
    };

    if (type === 'status') {
      if (isReadOnly) { e.preventDefault(); return; }
      startDrag({ type, id });
      return;
    }

    if (type === 'sticker_emoji' || type === 'sticker_img' || type === 'sticker_ruler') {
      if (isReadOnly && type !== 'sticker_ruler') { e.preventDefault(); return; }
      startDrag({ type, id, extra });
      return;
    }

    const isMe = id === myProfileId || id === player?.id;
    if (isReadOnly && (type !== 'player' || !isMe)) {
      e.preventDefault();
      return;
    }
    startDrag({ type, id });
  };

  const handleDragEnd = () => {
    dragDataRef.current = null;
  };

  const readDragPayload = (e) => {
    try {
      const raw = e.dataTransfer?.getData('text/plain');
      if (raw) return JSON.parse(raw);
    } catch {
      // Fallback to ref
    }
    return dragDataRef.current;
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (!mapRef.current || isDrawingMode || isWallEditMode) return;

    const { x, y } = getRelativePercent(e.clientX, e.clientY);

    try {
      const data = readDragPayload(e);
      dragDataRef.current = null;
      if (!data || !data.type) return;

      if (data.type === 'status') return;

      let newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
      if (!newMapData.playerPositions) newMapData.playerPositions = {};
      if (!newMapData.npcTokens) newMapData.npcTokens = [];

      if (data.type === 'player') {
        const snapped = snapPercentToGrid(x, y, grid);
        newMapData.playerPositions[data.id] = { ...newMapData.playerPositions[data.id], x: snapped.x, y: snapped.y };
        if (activeMenu === 'players') setActiveMenu(null);
      } else if (data.type === 'sticker_emoji' || data.type === 'sticker_img' || data.type === 'sticker_ruler') {
        if (isReadOnly && data.type !== 'sticker_ruler') return;
        if (!newMapData.stickers) newMapData.stickers = [];
        newMapData.stickers.push({
          id: 'stk_' + Date.now() + Math.random().toString(36).substr(2, 5),
          type: data.type,
          content: data.id,
          name: data.extra || 'Sticker',
          x, y,
          scale: 1,
          rotate: 0
        });
      } else {
        return;
      }

      if (isReadOnly && data.type === 'player') {
        const snapped = snapPercentToGrid(x, y, grid);
        persistMapData(newMapData, { playerId: data.id, x: snapped.x, y: snapped.y });
      } else {
        persistMapData(newMapData);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'move';
    }
  };

  const handleTokenDrop = (e, type, id) => {
    if (isReadOnly) return;

    const data = readDragPayload(e);
    if (!data || data.type !== 'status') {
      return;
    }

    e.stopPropagation();
    e.preventDefault();
    dragDataRef.current = null;

    let newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
    const targetToken = type === 'npc'
      ? newMapData.npcTokens?.find(n => n.id === id)
      : newMapData.playerPositions?.[id];

    if (targetToken && STATUS_EFFECTS[data.id]) {
      if (!targetToken.statuses) targetToken.statuses = {};
      if (STATUS_EFFECTS[data.id].hasLevels) {
        targetToken.statuses[data.id] = (targetToken.statuses[data.id] || 0) + 1;
      } else {
        targetToken.statuses[data.id] = 1;
      }
      persistMapData(newMapData);
    }
  };

  const applyWallPaintAt = (col, row, action) => {
    const key = `${col},${row}`;
    setActiveMapData(prev => {
      const base = JSON.parse(JSON.stringify(activeMapRef.current || prev || mapData || {}));
      if (!base.mapConfigs) base.mapConfigs = {};
      const curCfg = base.mapConfigs[currentMapImage] || {};
      const curBlocked = new Set(
        Array.isArray(curCfg.blockedCells) ? curCfg.blockedCells : grid.blockedCells
      );
      const changed = action === 'add' ? !curBlocked.has(key) : curBlocked.has(key);
      if (!changed) return prev;
      if (action === 'add') curBlocked.add(key);
      else curBlocked.delete(key);
      base.mapConfigs[currentMapImage] = {
        ...curCfg,
        blockedCells: Array.from(curBlocked)
      };
      wallDirtyRef.current = true;
      activeMapRef.current = base;
      return base;
    });
  };

  const handleTokenPointerDown = (e, type, id, currentPos) => {
    if (isDrawingMode || isWallEditMode) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const isMe = type === 'player' && (id === myProfileId || id === player?.id);
    if (isReadOnly) {
      if (type === 'player' && !isMe) return;
      if (type === 'npc' || type === 'boss_move') return;
      if (type === 'sticker_move') {
        const stk = activeMapData?.stickers?.find(s => s.id === id);
        if (!stk || stk.type !== 'sticker_ruler') return;
      }
    }

    e.stopPropagation();

    const hoverCell = percentToCell(currentPos.x, currentPos.y, grid);
    pointerDragRef.current = {
      type,
      id,
      startX: currentPos.x,
      startY: currentPos.y,
      originClientX: e.clientX,
      originClientY: e.clientY,
      moved: false,
      pointerId: e.pointerId
    };
    setActiveDrag({ type, id, x: currentPos.x, y: currentPos.y, hoverCell });
    try {
      mapRef.current?.setPointerCapture(e.pointerId);
    } catch {}
  };

  const removeStatus = (tokenType, tokenId, statusId) => {
    if (isReadOnly) return;
    let newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
    const targetToken = tokenType === 'npc'
      ? newMapData.npcTokens?.find(n => n.id === tokenId)
      : newMapData.playerPositions?.[tokenId];

    if (targetToken && targetToken.statuses) {
      delete targetToken.statuses[statusId];
      persistMapData(newMapData);
    }
    setStatusModal(null);
  };

  const addNpc = (e) => {
    e.preventDefault();
    if (!npcForm.name.trim()) return;
    let newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
    if (!newMapData.npcTokens) newMapData.npcTokens = [];
    const center = cellToPercent(Math.floor(grid.cols / 2), Math.floor(grid.rows / 2), grid);
    newMapData.npcTokens.push({
      id: 'npc_' + Date.now(),
      name: npcForm.name,
      hp: parseInt(npcForm.hp) || 1,
      maxHp: parseInt(npcForm.maxHp) || 1,
      x: center.x,
      y: center.y
    });
    persistMapData(newMapData);
    setNpcForm({ name: '', hp: 10, maxHp: 10 });
  };

  const deleteNpc = (id) => {
    if (isReadOnly) return;
    let newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
    newMapData.npcTokens = (newMapData.npcTokens || []).filter(n => n.id !== id);
    persistMapData(newMapData);
  };

  const updateNpcHp = (id, delta) => {
    if (isReadOnly) return;
    let newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
    const npc = (newMapData.npcTokens || []).find(n => n.id === id);
    if (npc) {
      npc.hp += delta;
      if (npc.hp > npc.maxHp) npc.hp = npc.maxHp;
      persistMapData(newMapData);
    }
  };

  const updateBossHp = (delta) => {
    if (isReadOnly || !activeMapData?.boss) return;
    let newMapData = JSON.parse(JSON.stringify(activeMapData));
    newMapData.boss.hp += delta;
    if (newMapData.boss.hp > newMapData.boss.maxHp) newMapData.boss.hp = newMapData.boss.maxHp;
    if (newMapData.boss.hp < 0) newMapData.boss.hp = 0;
    persistMapData(newMapData);
  };

  const saveBoss = (e) => {
    e.preventDefault();
    let newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
    const existing = newMapData.boss || {};
    newMapData.boss = { ...existing, ...bossForm, isVisible: true };
    persistMapData(newMapData);
    toggleMenu(null);
  };

  const updatePlayerHp = (id, delta) => {
    const targetPlayer = allPlayers?.find(p => p.id === id);
    if (!targetPlayer) return;
    if (isReadOnly && (myProfileId && id !== myProfileId)) return;

    let currentHp = parseInt(targetPlayer.hp_current) || 0;
    const maxHp = parseInt(targetPlayer.hp_max) || 0;

    currentHp += delta;
    if (currentHp > maxHp) currentHp = maxHp;

    fetch(`/api/players/${id}`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hp_current: currentHp })
    });
  };

  const changeMap = (mapName) => {
    if (isReadOnly) return;
    let newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
    newMapData.mapImage = mapName;
    setSelectedToken(null);
    persistMapData(newMapData);
  };

  const placePlayerOnMap = (id) => {
    if (isReadOnly) return;
    let newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
    if (!newMapData.playerPositions) newMapData.playerPositions = {};
    const center = cellToPercent(Math.floor(grid.cols / 2), Math.floor(grid.rows / 2), grid);
    newMapData.playerPositions[id] = { ...newMapData.playerPositions[id], x: center.x, y: center.y };
    persistMapData(newMapData);
  };

  const deletePlayerPos = (id) => {
    if (isReadOnly) return;
    let newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
    if (newMapData.playerPositions && newMapData.playerPositions[id]) {
      delete newMapData.playerPositions[id];
      persistMapData(newMapData);
    }
  };

  const deleteSticker = (id) => {
    if (isReadOnly) return;
    let newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
    if (newMapData.stickers) {
      newMapData.stickers = newMapData.stickers.filter(s => s.id !== id);
      persistMapData(newMapData);
    }
  };

  const adjustSticker = (id, property, delta) => {
    let newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
    const stk = newMapData.stickers?.find(s => s.id === id);
    if (!stk) return;
    if (isReadOnly && stk.type !== 'sticker_ruler') return;

    if (property === 'scale') {
      stk.scale = Math.max(0.3, Math.min(10, (stk.scale || 1) + delta));
    } else {
      stk.rotate = (stk.rotate || 0) + delta;
    }

    persistMapData(newMapData, isReadOnly ? { rulerUpdate: { id, rotate: stk.rotate } } : null);
  };

  const dist2 = (v, w) => Math.pow(v.x - w.x, 2) + Math.pow(v.y - w.y, 2);
  const distToSegmentSquared = (p, v, w) => {
    const l2 = dist2(v, w);
    if (l2 === 0) return dist2(p, v);
    let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
    t = Math.max(0, Math.min(1, t));
    return dist2(p, { x: v.x + t * (w.x - v.x), y: v.y + t * (w.y - v.y) });
  };

  const eraseLinesAt = (x, y) => {
    if (!activeMapData?.lines) return;
    const eraserRadiusSquared = Math.pow(1.5, 2);

    let newLines = [];
    let changed = false;
    const baseSource = erasedDataRef.current || activeMapRef.current || activeMapData;
    if (!baseSource?.lines) return;

    baseSource.lines.forEach(line => {
      let currentChunk = [line.points[0]];
      let lineChanged = false;

      for (let i = 0; i < line.points.length - 1; i++) {
        let p1 = line.points[i];
        let p2 = line.points[i + 1];
        if (distToSegmentSquared({ x, y }, p1, p2) <= eraserRadiusSquared) {
          if (currentChunk.length > 1) {
            newLines.push({ ...line, id: 'line_' + Date.now() + Math.random().toString(36).substr(2, 5), points: currentChunk });
          }
          currentChunk = [];
          lineChanged = true;
          changed = true;
        } else {
          if (currentChunk.length === 0) currentChunk.push(p1);
          currentChunk.push(p2);
        }
      }

      if (currentChunk.length > 1) {
        if (lineChanged) {
          newLines.push({ ...line, id: 'line_' + Date.now() + Math.random().toString(36).substr(2, 5), points: currentChunk });
        } else {
          newLines.push(line);
        }
      }
    });

    if (changed) {
      let newMapData = JSON.parse(JSON.stringify(baseSource));
      newMapData.lines = newLines;
      activeMapRef.current = newMapData;
      setActiveMapData(newMapData);
      hasErasedRef.current = true;
      erasedDataRef.current = newMapData;
    }
  };

  const handlePointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const { x, y } = getRelativePercent(e.clientX, e.clientY);

    if (isWallEditMode && !isReadOnly) {
      const cell = percentToCell(x, y, grid);
      const key = `${cell.col},${cell.row}`;
      const isBlocked = (grid.blockedCells || []).includes(key);
      const action = isBlocked ? 'remove' : 'add';
      wallPaintActionRef.current = action;
      wallDirtyRef.current = false;
      applyWallPaintAt(cell.col, cell.row, action);
      try {
        mapRef.current?.setPointerCapture(e.pointerId);
      } catch {}
      return;
    }

    if (isDrawingMode && !isReadOnly) {
      if (drawingColor === 'eraser') {
        eraseLinesAt(x, y);
        try { mapRef.current?.setPointerCapture(e.pointerId); } catch {}
        return;
      }
      setCurrentLine({ points: [{ x, y }], color: drawingColor, size: drawingSize });
      try { mapRef.current?.setPointerCapture(e.pointerId); } catch {}
      return;
    }

    if (selectedToken) {
      commitTokenMove(selectedToken.type, selectedToken.id, x, y);
      setSelectedToken(null);
      setHoverMapCell(null);
    }
  };

  const handlePointerMove = (e) => {
    const { x, y } = getRelativePercent(e.clientX, e.clientY);

    if (isWallEditMode && !isReadOnly && wallPaintActionRef.current) {
      const cell = percentToCell(x, y, grid);
      applyWallPaintAt(cell.col, cell.row, wallPaintActionRef.current);
      return;
    }

    if (isDrawingMode && !isReadOnly) {
      if (drawingColor === 'eraser' && e.buttons === 1) {
        eraseLinesAt(x, y);
        return;
      }
      if (!currentLine) return;
      setCurrentLine(prev => ({ ...prev, points: [...prev.points, { x, y }] }));
      return;
    }

    if (pointerDragRef.current) {
      const d = pointerDragRef.current;
      if (!d.moved && Math.hypot(e.clientX - d.originClientX, e.clientY - d.originClientY) > 5) {
        d.moved = true;
      }
      if (d.moved) {
        const hoverCell = percentToCell(x, y, grid);
        setActiveDrag({ type: d.type, id: d.id, x, y, hoverCell });
      }
      return;
    }

    if (selectedToken) {
      setHoverMapCell(percentToCell(x, y, grid));
    }
  };

  const handlePointerUp = (e) => {
    try {
      if (mapRef.current?.hasPointerCapture?.(e.pointerId)) {
        mapRef.current.releasePointerCapture(e.pointerId);
      }
    } catch {}

    if (isWallEditMode && !isReadOnly && wallPaintActionRef.current) {
      wallPaintActionRef.current = null;
      if (wallDirtyRef.current) {
        wallDirtyRef.current = false;
        persistMapData(activeMapRef.current || activeMapData);
      }
      return;
    }

    if (pointerDragRef.current) {
      const d = pointerDragRef.current;
      pointerDragRef.current = null;
      setActiveDrag(null);

      if (!d.moved) {
        if (d.type === 'player' || d.type === 'npc' || d.type === 'boss_move') {
          setSelectedToken(prev => (prev && prev.type === d.type && prev.id === d.id ? null : { type: d.type, id: d.id }));
        }
        return;
      }

      const { x, y } = getRelativePercent(e.clientX, e.clientY);
      commitTokenMove(d.type, d.id, x, y);
      setSelectedToken(null);
      setHoverMapCell(null);
      return;
    }

    if (!isDrawingMode || isReadOnly) return;

    if (hasErasedRef.current && erasedDataRef.current) {
      hasErasedRef.current = false;
      const dataToSave = erasedDataRef.current;
      erasedDataRef.current = null;
      persistMapData(dataToSave);
    }

    if (!currentLine || drawingColor === 'eraser') return;

    if (currentLine.points.length > 1) {
      let newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
      if (!newMapData.lines) newMapData.lines = [];
      newMapData.lines.push({ id: 'line_' + Date.now(), points: currentLine.points, color: currentLine.color, size: currentLine.size });
      persistMapData(newMapData);
    }
    setCurrentLine(null);
  };

  const clearLines = () => {
    if (isReadOnly) return;
    let newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
    newMapData.lines = [];
    persistMapData(newMapData);
    setActiveMenu(null);
  };

  const unplacedPlayers = allPlayers?.filter(p => !activeMapData?.playerPositions?.[p.id]) || [];
  const mapSelectOptions = availableMaps.includes(currentMapImage)
    ? availableMaps
    : [currentMapImage, ...availableMaps];

  const hasMeasuredSize = mapPixelSize.width > 0 && mapPixelSize.height > 0;
  const cellPxW = hasMeasuredSize ? (mapPixelSize.width * (grid.gridW / 100)) / grid.cols : 40;
  const cellPxH = hasMeasuredSize ? (mapPixelSize.height * (grid.gridH / 100)) / grid.rows : 40;
  const cellPx = Math.min(cellPxW, cellPxH);
  const tokenSizePx = Math.max(22, Math.min(84, Math.round(cellPx * 0.84)));

  const cellWPercent = grid.gridW / grid.cols;
  const cellHPercent = grid.gridH / grid.rows;
  const showVisualGrid = grid.showGrid || (!isReadOnly && (activeMenu === 'map' || isWallEditMode));
  const blockedSet = useMemo(() => new Set(grid.blockedCells || []), [grid.blockedCells]);
  const previewCell = activeDrag?.hoverCell || (selectedToken ? hoverMapCell : null);
  const previewDist = activeMoveSubject && previewCell
    ? activeMoveSubject.reachable.get(`${previewCell.col},${previewCell.row}`)
    : undefined;
  const previewBlocked = previewCell ? blockedSet.has(`${previewCell.col},${previewCell.row}`) : false;

  const isDraggingBoss = activeDrag?.type === 'boss_move';
  const bossX = isDraggingBoss ? activeDrag.x : (activeMapData?.boss?.x ?? 50);
  const bossY = isDraggingBoss ? activeDrag.y : (activeMapData?.boss?.y ?? 80);

  const renderStatuses = (statuses, tokenType, tokenId) => {
    if (!statuses) return null;
    return (
      <div
        className="absolute -top-3 -right-3 flex flex-wrap gap-0.5 justify-end w-16 pointer-events-auto z-20"
        onPointerDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
      >
        {Object.entries(statuses).map(([statusId, level]) => {
          const sDef = STATUS_EFFECTS[statusId];
          if (!sDef) return null;
          return (
            <div key={statusId}
              onClick={(e) => { e.stopPropagation(); setStatusModal({ ...sDef, id: statusId, level, tokenType, tokenId }); }}
              className="w-5 h-5 bg-neutral-900 border border-neutral-600 rounded-full flex items-center justify-center text-xs shadow-md cursor-pointer hover:scale-110 transition-transform relative"
              title={sDef.name}>
              {sDef.icon}
              {sDef.hasLevels && <span className="absolute -bottom-1 -right-1 bg-red-600 text-[8px] font-bold px-1 rounded-full">{level}</span>}
            </div>
          );
        })}
      </div>
    );
  };

  const hasPresetOrSaved = Boolean(DEFAULT_MAP_CONFIGS[currentMapImage] || activeMapData?.mapConfigs?.[currentMapImage]);

  return (
    <div className={`flex flex-col gap-6 p-6 md:p-10 rounded-xl border backdrop-blur-sm h-full w-full ${bgClass || ''} relative`}>
      <div className="w-full h-[600px] flex-1 flex flex-col gap-4 relative">
        {statusModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setStatusModal(null)}>
            <div className="bg-neutral-900 border-2 border-neutral-700 p-4 rounded-xl max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <span className="text-2xl">{statusModal.icon}</span>
                  {statusModal.name} {statusModal.hasLevels && `(Nivel ${statusModal.level})`}
                </h3>
                <button onClick={() => setStatusModal(null)} className="text-neutral-500 hover:text-white">✕</button>
              </div>
              <p className="text-sm text-neutral-300 mb-4 bg-black/40 p-3 rounded">{statusModal.desc}</p>
              {!isReadOnly && (
                <button onClick={() => removeStatus(statusModal.tokenType, statusModal.tokenId, statusModal.id)}
                  className="w-full py-2 bg-red-900 hover:bg-red-800 text-white font-bold rounded flex items-center justify-center gap-2 transition-colors">
                  <span>✕</span> Eliminar este estado
                </button>
              )}
            </div>
          </div>
        )}

        {/* Aviso temporal de movimiento / bloqueo */}
        {mapWarning && (
          <div className="absolute bottom-4 left-4 z-[70] bg-neutral-950/90 border border-amber-500/70 text-amber-200 px-3.5 py-2 rounded-xl text-xs font-bold shadow-xl backdrop-blur-md pointer-events-none">
            {mapWarning}
          </div>
        )}

        {/* Indicador de distancia y alcance activo */}
        {!mapWarning && activeMoveSubject && (
          <div className="absolute bottom-4 left-4 z-[65] bg-neutral-950/90 border border-white/20 text-neutral-200 px-3 py-1.5 rounded-xl text-xs font-medium shadow-xl backdrop-blur-md pointer-events-none flex items-center gap-2">
            <span>🏃</span>
            <span>
              <strong className="text-amber-400">{activeMoveSubject.name}</strong>:
              {previewCell && previewDist !== undefined ? (
                <> <strong className="text-emerald-400">{previewDist}</strong> / {activeMoveSubject.maxCells} casillas ({previewDist * grid.feetPerCell} / {activeMoveSubject.effectiveFeet} pies)</>
              ) : previewCell && previewBlocked ? (
                <span className="text-red-400 font-bold"> 🚫 Casilla bloqueada</span>
              ) : previewCell && isReadOnly && grid.enforceMovement ? (
                <span className="text-red-400 font-bold"> ⚠️ Fuera de alcance (máx. {activeMoveSubject.maxCells} casillas)</span>
              ) : (
                <> alcance {activeMoveSubject.maxCells} casillas ({activeMoveSubject.effectiveFeet} pies)</>
              )}
            </span>
          </div>
        )}

        {/* Banner modo edición de muros (DM) */}
        {!isReadOnly && isWallEditMode && (
          <div className="absolute bottom-4 left-4 z-[70] bg-neutral-900/95 border border-red-500/60 text-white px-3 py-2 rounded-xl text-xs font-bold shadow-2xl backdrop-blur-md flex items-center gap-2.5">
            <span>🧱 Arrastra para pintar o borrar muros ({grid.blockedCells.length})</span>
            {grid.blockedCells.length > 0 && (
              <button
                type="button"
                onClick={() => updateCurrentMapGridConfig({ blockedCells: [] })}
                className="px-2 py-1 rounded bg-red-900/60 hover:bg-red-800 text-red-200 text-[11px] cursor-pointer"
              >
                Limpiar
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsWallEditMode(false)}
              className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-black font-bold text-[11px] cursor-pointer"
            >
              ✓ Terminar
            </button>
          </div>
        )}

        <div className="absolute bottom-4 right-4 flex flex-col md:flex-row gap-2 z-[60] pointer-events-auto items-center">
          <button onClick={() => setZoom(z => Math.max(50, z - 25))} className="w-8 h-8 md:w-10 md:h-10 bg-neutral-800 border border-neutral-600 rounded-full text-white font-bold shadow-lg flex items-center justify-center hover:bg-neutral-700" title="Alejar">−</button>
          <button onClick={() => setZoom(100)} title="Resetear Zoom al 100%" className="w-12 h-8 md:w-16 md:h-10 bg-black/60 rounded-full flex items-center justify-center text-xs md:text-sm font-bold border border-neutral-600 hover:border-amber-500 cursor-pointer">{zoom}%</button>
          <button onClick={() => setZoom(z => Math.min(300, z + 25))} className="w-8 h-8 md:w-10 md:h-10 bg-neutral-800 border border-neutral-600 rounded-full text-white font-bold shadow-lg flex items-center justify-center hover:bg-neutral-700" title="Acercar">+</button>
        </div>

          {!isReadOnly && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[55] pointer-events-auto flex gap-2 bg-black/40 backdrop-blur-md p-2 rounded-full border border-white/20 shadow-2xl" onPointerDown={e => e.stopPropagation()}>

              <div className="relative">
                <button onClick={() => toggleMenu('map')} className={`flex items-center justify-center w-10 h-10 rounded-full text-white transition-colors shadow-lg border ${activeMenu === 'map' || isWallEditMode ? 'bg-amber-600 border-amber-400' : 'bg-white/10 border-white/20 hover:bg-white/20'}`} title="Cambiar Mapa y Cuadrícula">🗺️</button>
                {activeMenu === 'map' && (
                  <div className="absolute top-full mt-4 left-1/2 -translate-x-1/2 bg-neutral-900/95 border border-white/20 p-3 rounded-lg shadow-2xl w-72 backdrop-blur-md space-y-3 max-h-[75vh] overflow-y-auto custom-scrollbar">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-widest text-center mb-2 text-white/70">Mapa Actual</h3>
                      <select
                        value={currentMapImage}
                        onChange={(e) => { changeMap(e.target.value); }}
                        className={`w-full px-3 py-2 text-sm rounded-md focus:outline-none focus:ring-2 border border-transparent ${inputBgClass || ''}`}>
                        {mapSelectOptions.map(m => <option key={m} value={m} style={{ backgroundColor: '#18181b', color: '#f4f4f5' }} className="bg-neutral-900 text-neutral-100">{m}</option>)}
                      </select>
                      <label className="mt-2 w-full py-1.5 px-2 bg-white/10 hover:bg-white/20 border border-white/15 rounded text-[11px] font-bold text-center text-amber-300 cursor-pointer block transition-colors">
                        {uploadingMap ? '⏳ Subiendo mapa...' : '📤 Subir Nuevo Mapa'}
                        <input type="file" accept="image/*" className="hidden" onChange={handleUploadNewMap} disabled={uploadingMap} />
                      </label>
                    </div>

                    <div className="border-t border-white/10 pt-2.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-white/70">Cuadrícula y Casillas</span>
                        {!hasPresetOrSaved && naturalSize.width > 0 && (
                          <button
                            type="button"
                            onClick={matchSquareRowsToAspect}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 font-semibold cursor-pointer"
                            title="Calcular filas cuadradas según el tamaño del mapa"
                          >
                            Auto-cuadrar
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] uppercase font-bold opacity-60 block">Columnas</label>
                          <input
                            type="number"
                            min="4"
                            max="100"
                            value={grid.cols}
                            onChange={(e) => updateCurrentMapGridConfig({ cols: Math.max(4, Math.min(100, parseInt(e.target.value, 10) || 20)) })}
                            className={`w-full px-2 py-1 text-xs rounded border border-white/15 ${inputBgClass || ''}`}
                          />
                        </div>
                        <div>
                          <label className="text-[10px] uppercase font-bold opacity-60 block">Filas</label>
                          <input
                            type="number"
                            min="4"
                            max="100"
                            value={grid.rows}
                            onChange={(e) => updateCurrentMapGridConfig({ rows: Math.max(4, Math.min(100, parseInt(e.target.value, 10) || 20)) })}
                            className={`w-full px-2 py-1 text-xs rounded border border-white/15 ${inputBgClass || ''}`}
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        <label className="flex items-center justify-between gap-2 cursor-pointer">
                          <span className="text-neutral-200">Encajar fichas en casillas</span>
                          <input
                            type="checkbox"
                            checked={grid.snapToGrid}
                            onChange={(e) => updateCurrentMapGridConfig({ snapToGrid: e.target.checked })}
                            className="accent-amber-500 cursor-pointer"
                          />
                        </label>
                        <label className="flex items-center justify-between gap-2 cursor-pointer">
                          <span className="text-neutral-200">Mostrar rejilla visual</span>
                          <input
                            type="checkbox"
                            checked={grid.showGrid}
                            onChange={(e) => updateCurrentMapGridConfig({ showGrid: e.target.checked })}
                            className="accent-amber-500 cursor-pointer"
                          />
                        </label>
                        <label className="flex items-center justify-between gap-2 cursor-pointer">
                          <span className="text-neutral-200">Limitar por Velocidad</span>
                          <input
                            type="checkbox"
                            checked={grid.enforceMovement}
                            onChange={(e) => updateCurrentMapGridConfig({ enforceMovement: e.target.checked })}
                            className="accent-amber-500 cursor-pointer"
                          />
                        </label>
                      </div>

                      <details className="text-[11px] text-neutral-300 bg-black/30 rounded p-2 border border-white/10">
                        <summary className="cursor-pointer font-semibold text-amber-300/90 select-none">Ajustar márgenes (%)</summary>
                        <div className="grid grid-cols-2 gap-1.5 mt-2">
                          <div>
                            <label className="text-[10px] opacity-60 block">Inicio X %</label>
                            <input type="number" step="0.2" min="0" max="45" value={grid.offsetX}
                              onChange={(e) => updateCurrentMapGridConfig({ offsetX: parseFloat(e.target.value) || 0 })}
                              className={`w-full px-1.5 py-0.5 text-xs rounded border border-white/15 ${inputBgClass || ''}`} />
                          </div>
                          <div>
                            <label className="text-[10px] opacity-60 block">Inicio Y %</label>
                            <input type="number" step="0.2" min="0" max="45" value={grid.offsetY}
                              onChange={(e) => updateCurrentMapGridConfig({ offsetY: parseFloat(e.target.value) || 0 })}
                              className={`w-full px-1.5 py-0.5 text-xs rounded border border-white/15 ${inputBgClass || ''}`} />
                          </div>
                          <div>
                            <label className="text-[10px] opacity-60 block">Ancho %</label>
                            <input type="number" step="0.2" min="10" max="100" value={grid.gridW}
                              onChange={(e) => updateCurrentMapGridConfig({ gridW: parseFloat(e.target.value) || 100 })}
                              className={`w-full px-1.5 py-0.5 text-xs rounded border border-white/15 ${inputBgClass || ''}`} />
                          </div>
                          <div>
                            <label className="text-[10px] opacity-60 block">Alto %</label>
                            <input type="number" step="0.2" min="10" max="100" value={grid.gridH}
                              onChange={(e) => updateCurrentMapGridConfig({ gridH: parseFloat(e.target.value) || 100 })}
                              className={`w-full px-1.5 py-0.5 text-xs rounded border border-white/15 ${inputBgClass || ''}`} />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={resetCurrentMapGridConfig}
                          className="mt-2 w-full py-1 rounded bg-white/10 hover:bg-white/20 text-[10px] font-bold text-neutral-300 cursor-pointer"
                        >
                          Restaurar calibración por defecto
                        </button>
                      </details>

                      <button
                        type="button"
                        onClick={() => {
                          setIsDrawingMode(false);
                          setIsWallEditMode(w => !w);
                          setActiveMenu(null);
                        }}
                        className={`w-full py-1.5 px-2 rounded text-xs font-bold transition-colors border cursor-pointer ${
                          isWallEditMode
                            ? 'bg-red-700 border-red-400 text-white'
                            : 'bg-red-950/50 hover:bg-red-900/70 border-red-500/40 text-red-200'
                        }`}
                      >
                        🧱 {isWallEditMode ? 'Dejar de editar muros' : `Editar Muros (${grid.blockedCells.length})`}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="relative">
                <button onClick={() => toggleMenu('players')} className={`flex items-center justify-center w-10 h-10 rounded-full text-white transition-colors shadow-lg border ${activeMenu === 'players' ? 'bg-amber-600 border-amber-400' : 'bg-white/10 border-white/20 hover:bg-white/20'}`} title="Jugadores fuera del mapa">👥</button>
                {activeMenu === 'players' && (
                  <div className="absolute top-full mt-4 left-1/2 -translate-x-1/2 bg-neutral-900/95 border border-white/20 p-3 rounded-lg shadow-2xl w-64 backdrop-blur-md">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-center mb-2 text-white/70">Jugadores Fuera</h3>
                    {unplacedPlayers.length === 0 ? (
                      <p className="text-[10px] text-neutral-500 text-center italic">Todos en el mapa</p>
                    ) : (
                      <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
                        {unplacedPlayers.map(p => (
                          <div key={p.id} draggable={!isDrawingMode && !isWallEditMode} onDragStart={(e) => handleDragStart(e, 'player', p.id)} onDragEnd={handleDragEnd} className="p-2 rounded bg-white/5 border border-white/10 cursor-move hover:bg-white/10 hover:border-amber-500 transition-colors flex items-center gap-2">
                            {p.avatar ? <img src={p.avatar} draggable={false} className="w-6 h-6 rounded-full object-cover pointer-events-none" /> : <div className="w-6 h-6 rounded-full bg-neutral-600 flex items-center justify-center text-[10px] pointer-events-none">👤</div>}
                            <span className="text-xs font-bold truncate text-white flex-1">{p.name}</span>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); placePlayerOnMap(p.id); }}
                              className="px-2 py-0.5 text-[10px] font-bold bg-amber-600/80 hover:bg-amber-500 text-white rounded transition-colors"
                              title="Colocar en el centro del mapa"
                            >
                              +
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="relative">
                <button onClick={() => toggleMenu('npc')} className={`flex items-center justify-center w-10 h-10 rounded-full text-white transition-colors shadow-lg border ${activeMenu === 'npc' ? 'bg-amber-600 border-amber-400' : 'bg-white/10 border-white/20 hover:bg-white/20'}`} title="Añadir Enemigo/NPC">👹</button>
                {activeMenu === 'npc' && (
                  <div className="absolute top-full mt-4 left-1/2 -translate-x-1/2 bg-neutral-900/95 border border-white/20 p-3 rounded-lg shadow-2xl w-64 backdrop-blur-md">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-center mb-3 text-white/70">Añadir Enemigo</h3>
                    <form onSubmit={(e) => { addNpc(e); toggleMenu(null); }} className="flex flex-col gap-2">
                      <input type="text" placeholder="Nombre" value={npcForm.name} onChange={e => setNpcForm({ ...npcForm, name: e.target.value })} className={`w-full px-2 py-1 text-sm rounded ${inputBgClass || ''} border border-transparent`} />
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className="text-[10px] uppercase font-bold opacity-50 px-1">HP Actual</label>
                          <input type="number" min="1" value={npcForm.hp} onChange={e => setNpcForm({ ...npcForm, hp: e.target.value })} className={`w-full px-2 py-1 text-sm rounded ${inputBgClass || ''} border border-transparent`} />
                        </div>
                        <div className="flex-1">
                          <label className="text-[10px] uppercase font-bold opacity-50 px-1">HP Máx</label>
                          <input type="number" min="1" value={npcForm.maxHp} onChange={e => setNpcForm({ ...npcForm, maxHp: e.target.value })} className={`w-full px-2 py-1 text-sm rounded ${inputBgClass || ''} border border-transparent`} />
                        </div>
                      </div>
                      <button type="submit" className="w-full mt-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold uppercase tracking-widest py-2 rounded transition-colors shadow-md">Crear Token</button>
                    </form>
                  </div>
                )}
              </div>

              <div className="relative">
                <button onClick={() => toggleMenu('status')} className={`flex items-center justify-center w-10 h-10 rounded-full text-white transition-colors shadow-lg border ${activeMenu === 'status' ? 'bg-amber-600 border-amber-400' : 'bg-white/10 border-white/20 hover:bg-white/20'}`} title="Estados Alterados">🎭</button>
                {activeMenu === 'status' && (
                  <div className="absolute top-full mt-4 left-1/2 -translate-x-1/2 bg-neutral-900/95 border border-white/20 p-3 rounded-lg shadow-2xl w-64 backdrop-blur-md">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-center mb-2 text-white/70">Estados</h3>
                    <div className="grid grid-cols-2 gap-2 max-h-72 overflow-y-auto custom-scrollbar">
                      {Object.entries(STATUS_EFFECTS).map(([id, stat]) => (
                        <div key={id} draggable onDragStart={(e) => handleDragStart(e, 'status', id)} onDragEnd={handleDragEnd} className={`flex items-center gap-2 p-2 rounded-lg bg-white/5 border border-white/10 transition-colors group text-white ${!isDrawingMode ? 'cursor-move hover:border-amber-500 hover:bg-white/10' : 'opacity-50 cursor-not-allowed'}`} title={stat.name}>
                          <span className="text-xl group-hover:scale-110 transition-transform">{stat.icon}</span>
                          <span className="text-[10px] font-bold truncate leading-tight">{stat.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="relative">
                <button onClick={() => toggleMenu('draw')} className={`flex items-center justify-center w-10 h-10 rounded-full text-white transition-colors shadow-lg border ${activeMenu === 'draw' || isDrawingMode ? 'bg-amber-600 border-amber-400' : 'bg-white/10 border-white/20 hover:bg-white/20'}`} title="Herramientas de Dibujo">🖌️</button>
                {activeMenu === 'draw' && (
                  <div className="absolute top-full mt-4 left-1/2 -translate-x-1/2 bg-neutral-900/95 border border-white/20 p-3 rounded-lg shadow-2xl w-64 backdrop-blur-md">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-center mb-2 text-white/70">Dibujo Libre</h3>

                    <div className="flex gap-2 mb-3">
                      <button onClick={() => { setIsWallEditMode(false); setIsDrawingMode(!isDrawingMode); }} className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-colors border ${isDrawingMode ? 'bg-amber-600 border-amber-400 text-white shadow-[0_0_10px_rgba(217,119,6,0.6)]' : 'bg-black/40 border-white/20 text-white hover:bg-white/10'}`}>
                        {isDrawingMode ? '✔️ Dibujando' : '🖌️ Activar'}
                      </button>
                      <button onClick={clearLines} className="px-3 py-1.5 rounded-md text-xs font-bold bg-black/40 border border-white/20 text-red-400 hover:bg-red-900/50 hover:text-red-300 transition-colors">
                        Borrar Todo
                      </button>
                    </div>

                    {isDrawingMode && (
                      <div className="flex flex-col gap-2 p-2 bg-black/40 rounded-md border border-white/10">
                        <div className="flex gap-2 justify-between flex-wrap">
                          {['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#ffffff', '#9ca3af', '#000000', '#78350f'].map(c => (
                            <button key={c} onClick={() => setDrawingColor(c)} className={`w-4 h-4 rounded-full border-2 transition-transform ${drawingColor === c ? 'border-amber-400 scale-150 z-10' : 'border-neutral-500'}`} style={{ backgroundColor: c }} />
                          ))}
                          <button onClick={() => setDrawingColor('eraser')} className={`text-sm ml-2 transition-transform ${drawingColor === 'eraser' ? 'text-amber-400 scale-125 drop-shadow-[0_0_5px_rgba(251,191,36,0.8)]' : 'text-neutral-400 opacity-70 hover:opacity-100'}`} title="Borrador">🧽</button>
                        </div>
                        <div className="flex gap-3 items-center justify-center px-1 mt-1 border-t border-white/10 pt-2">
                          <span className="text-[10px] uppercase font-bold opacity-50 text-white">Grosor:</span>
                          {[2, 5, 10, 15].map(s => (
                            <button key={s} onClick={() => setDrawingSize(s)} className={`rounded-full transition-all flex items-center justify-center ${drawingSize === s ? 'bg-amber-400 w-10 h-3 shadow-[0_0_5px_rgba(251,191,36,0.5)]' : 'bg-neutral-500 w-5 h-2 hover:bg-white/70'}`} />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="relative">
                <button onClick={() => toggleMenu('stickers')} className={`flex items-center justify-center w-10 h-10 rounded-full text-white transition-colors shadow-lg border ${activeMenu === 'stickers' ? 'bg-amber-600 border-amber-400' : 'bg-white/10 border-white/20 hover:bg-white/20'}`} title="Props y Pegatinas">✨</button>
                {activeMenu === 'stickers' && (
                  <div className="absolute top-full mt-4 left-1/2 -translate-x-1/2 bg-neutral-900/95 border border-white/20 p-3 rounded-lg shadow-2xl w-64 backdrop-blur-md">
                    <div className="text-xs font-bold uppercase tracking-widest text-center mb-2 text-white/70">Pegatinas y Props</div>
                    <div className="max-h-72 overflow-y-auto custom-scrollbar pr-1">
                      <div className="grid grid-cols-4 gap-2 mb-3">
                        {DEFAULT_STICKERS.map(stk => (
                          <div key={stk.id} draggable onDragStart={(e) => handleDragStart(e, stk.type, stk.content, stk.name)} onDragEnd={handleDragEnd} title={stk.name} className={`text-2xl hover:scale-125 transition-transform flex items-center justify-center w-10 h-10 rounded bg-white/5 hover:bg-white/10 ${!isDrawingMode ? 'cursor-move' : 'opacity-50 cursor-not-allowed'}`}>
                            {stk.content}
                          </div>
                        ))}
                      </div>
                      {customStickers.length > 0 && (
                        <>
                          <div className="text-[10px] font-bold uppercase tracking-widest text-white/50 mb-2 border-t border-white/10 pt-2 text-center">Tus Imágenes</div>
                          <div className="grid grid-cols-3 gap-2">
                            {customStickers.map(img => (
                               <div key={img} draggable onDragStart={(e) => handleDragStart(e, 'sticker_img', img, img)} onDragEnd={handleDragEnd} title={img} className={`aspect-square flex items-center justify-center bg-white/5 border border-white/10 rounded-md overflow-hidden transition-all p-1 hover:bg-white/10 ${!isDrawingMode ? 'cursor-move hover:scale-110' : 'opacity-50 cursor-not-allowed'}`}>
                                <img src={`/Stickers/${encodeURIComponent(img)}`} className="w-full h-full object-contain pointer-events-none" />
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                    <div className="mt-3 pt-3 border-t border-white/10">
                      <div draggable onDragStart={(e) => handleDragStart(e, 'sticker_ruler', 'ruler_8', 'Regla 40 pies')} onDragEnd={handleDragEnd} className={`p-2 bg-amber-600/30 border border-amber-400/50 rounded flex items-center justify-center gap-2 text-xs font-bold text-amber-200 transition-colors ${!isDrawingMode ? 'cursor-move hover:bg-amber-600/60' : 'opacity-50 cursor-not-allowed'}`}>
                        📏 Regla 40 pies (8 casillas)
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="relative">
                <button onClick={() => { setShowInitiative(!showInitiative); setActiveMenu(null); }} className={`flex items-center justify-center w-10 h-10 rounded-full text-white transition-colors shadow-lg border ${showInitiative ? 'bg-amber-600 border-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.5)]' : 'bg-white/10 border-white/20 hover:bg-white/20'}`} title="Orden de Iniciativa">⚡</button>
              </div>

              <div className="relative">
                <button onClick={() => toggleMenu('boss')} className={`flex items-center justify-center w-10 h-10 rounded-full text-white transition-colors shadow-lg border ${activeMenu === 'boss' ? 'bg-amber-600 border-amber-400' : 'bg-white/10 border-white/20 hover:bg-white/20'}`} title="Añadir Jefe (Overlay)">💀</button>
                {activeMenu === 'boss' && (
                  <div className="absolute top-full mt-4 left-1/2 -translate-x-1/2 bg-neutral-900/95 border border-white/20 p-3 rounded-lg shadow-2xl w-64 backdrop-blur-md">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-center mb-3 text-white/70">Jefe del Mapa</h3>
                    <form onSubmit={saveBoss} className="flex flex-col gap-2">
                      <input type="text" placeholder="Nombre del Jefe" value={bossForm.name} onChange={e => setBossForm({ ...bossForm, name: e.target.value })} className={`w-full px-2 py-1 text-sm rounded ${inputBgClass || ''} border border-transparent`} />
                      <select value={bossForm.image} onChange={e => setBossForm({ ...bossForm, image: e.target.value })} className={`w-full px-2 py-1 text-sm rounded ${inputBgClass || ''} border border-transparent`}>
                        <option value="" style={{ backgroundColor: '#18181b', color: '#f4f4f5' }} className="bg-neutral-900 text-neutral-100">(Sin imagen)</option>
                        {availableJefes.map(img => <option key={img} value={img} style={{ backgroundColor: '#18181b', color: '#f4f4f5' }} className="bg-neutral-900 text-neutral-100">{img}</option>)}
                      </select>
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className="text-[10px] uppercase font-bold opacity-50 px-1">HP</label>
                          <input type="number" min="0" value={bossForm.hp} onChange={e => setBossForm({ ...bossForm, hp: parseInt(e.target.value) || 0 })} className={`w-full px-2 py-1 text-sm rounded ${inputBgClass || ''} border border-transparent`} />
                        </div>
                        <div className="flex-1">
                          <label className="text-[10px] uppercase font-bold opacity-50 px-1">Max HP</label>
                          <input type="number" min="1" value={bossForm.maxHp} onChange={e => setBossForm({ ...bossForm, maxHp: Math.max(1, parseInt(e.target.value) || 1) })} className={`w-full px-2 py-1 text-sm rounded ${inputBgClass || ''} border border-transparent`} />
                        </div>
                      </div>
                      <button type="submit" className="w-full mt-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold uppercase tracking-widest py-2 rounded transition-colors shadow-md">Mostrar Jefe</button>
                    </form>
                  </div>
                )}
              </div>

            </div>
          )}

          {!isReadOnly && showInitiative && (
            <div className="absolute top-20 right-4 w-72 bg-neutral-900/95 border border-amber-600/50 rounded-xl shadow-[0_0_30px_rgba(0,0,0,0.8)] backdrop-blur-md z-[55] flex flex-col pointer-events-auto" onPointerDown={e => e.stopPropagation()}>
              <div className="flex justify-between items-center p-3 border-b border-amber-600/30">
                <h3 className="font-bold text-amber-500 uppercase tracking-widest text-sm flex items-center gap-2">
                  <span>⚡</span> Orden Iniciativa
                </h3>
                <button onClick={() => {
                  if (window.confirm("¿Limpiar todos los valores de iniciativa?")) {
                    let newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
                    newMapData.initiatives = {};
                    persistMapData(newMapData);
                  }
                }} className="text-xs text-neutral-400 hover:text-red-400 transition-colors bg-white/5 px-2 py-1 rounded">Reset</button>
              </div>
              <div className="flex-1 max-h-[60vh] overflow-y-auto custom-scrollbar p-2 flex flex-col gap-2">
                {[
                  ...(allPlayers || []).map(p => ({ id: p.id, type: 'player', name: p.name, hp: p.hp_current, maxHp: p.hp_max, avatar: p.avatar, isDead: p.hp_current <= 0 })),
                  ...(activeMapData?.npcTokens || []).map(n => ({ id: n.id, type: 'npc', name: n.name, hp: n.hp, maxHp: n.maxHp, isDead: n.hp <= 0 || n.isDead }))
                ].sort((a, b) => (activeMapData?.initiatives?.[b.id] || 0) - (activeMapData?.initiatives?.[a.id] || 0)).map((entity, index) => (
                  <div key={entity.id} className={`flex items-center gap-2 p-2 rounded-lg border transition-colors ${entity.isDead ? 'bg-red-950/20 border-red-900/30 grayscale opacity-70' : 'bg-black/40 border-white/10 hover:border-amber-500/50'}`}>
                    <div className="flex-shrink-0 w-6 text-center font-mono text-amber-600/50 text-xs">#{index + 1}</div>
                    <div className="flex-1 min-w-0 flex flex-col">
                      <span className={`text-sm font-bold truncate ${entity.type === 'player' ? 'text-amber-400' : 'text-red-400'}`}>{entity.name}</span>
                      <span className="text-[10px] font-mono text-neutral-400">{entity.hp}/{entity.maxHp} HP</span>
                    </div>
                    <div className="flex-shrink-0">
                      <input
                        type="number"
                        className="w-14 bg-black/60 border border-neutral-700 text-amber-500 font-bold text-center rounded px-1 py-1 focus:outline-none focus:border-amber-500 transition-colors"
                        placeholder="0"
                        value={activeMapData?.initiatives?.[entity.id] ?? ''}
                        onChange={(e) => {
                          let newMapData = JSON.parse(JSON.stringify(activeMapData || mapData || {}));
                          if (!newMapData.initiatives) newMapData.initiatives = {};
                          const raw = e.target.value;
                          if (raw === '' || raw === '-') {
                            delete newMapData.initiatives[entity.id];
                          } else {
                            const parsed = parseInt(raw, 10);
                            newMapData.initiatives[entity.id] = Number.isFinite(parsed) ? parsed : 0;
                          }
                          persistMapData(newMapData);
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        <div className={`relative w-full h-full rounded-xl overflow-auto custom-scrollbar border-2 border-neutral-700 bg-neutral-900 shadow-2xl ${isDrawingMode || isWallEditMode ? 'touch-none' : ''}`}>
          <div
            className={`relative select-none ${isWallEditMode ? 'cursor-crosshair' : ''}`}
            style={{ width: `${zoom}%` }}
            ref={mapRef}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >

          <img
            src={`/Mapas/${encodeURIComponent(currentMapImage)}`}
            alt="Mapa"
            draggable={false}
            onLoad={(e) => {
              setNaturalSize({
                width: e.currentTarget.naturalWidth,
                height: e.currentTarget.naturalHeight
              });
              const rect = mapRef.current?.getBoundingClientRect();
              if (rect && rect.width > 0 && rect.height > 0) {
                setMapPixelSize({ width: rect.width, height: rect.height });
              }
            }}
            className="block w-full h-auto opacity-90 pointer-events-none select-none"
            style={{ backgroundColor: '#2d2d2d' }}
          />

          {/* Capa SVG de Cuadrícula, Casillas Bloqueadas y Alcance de Movimiento */}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 3 }}>
            {/* Líneas de cuadrícula */}
            {showVisualGrid && (
              <g stroke="rgba(255,255,255,0.28)" strokeWidth="0.14">
                {Array.from({ length: grid.cols + 1 }, (_, i) => {
                  const xPos = grid.offsetX + i * cellWPercent;
                  return (
                    <line
                      key={`vg_${i}`}
                      x1={xPos}
                      y1={grid.offsetY}
                      x2={xPos}
                      y2={grid.offsetY + grid.gridH}
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                })}
                {Array.from({ length: grid.rows + 1 }, (_, j) => {
                  const yPos = grid.offsetY + j * cellHPercent;
                  return (
                    <line
                      key={`hg_${j}`}
                      x1={grid.offsetX}
                      y1={yPos}
                      x2={grid.offsetX + grid.gridW}
                      y2={yPos}
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                })}
              </g>
            )}

            {/* Casillas alcanzables según Velocidad */}
            {activeMoveSubject && Array.from(activeMoveSubject.reachable.entries()).map(([key, dist]) => {
              if (dist === 0) return null;
              const [cStr, rStr] = key.split(',');
              const c = parseInt(cStr, 10);
              const r = parseInt(rStr, 10);
              return (
                <rect
                  key={`reach_${key}`}
                  x={grid.offsetX + c * cellWPercent}
                  y={grid.offsetY + r * cellHPercent}
                  width={cellWPercent}
                  height={cellHPercent}
                  fill={isReadOnly ? 'rgba(16, 185, 129, 0.22)' : 'rgba(245, 158, 11, 0.18)'}
                  stroke={isReadOnly ? 'rgba(52, 211, 153, 0.55)' : 'rgba(251, 191, 36, 0.5)'}
                  strokeWidth="0.16"
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}

            {/* Muros / Casillas bloqueadas (visibles para DM) */}
            {!isReadOnly && (grid.blockedCells || []).map(key => {
              const [cStr, rStr] = key.split(',');
              const c = parseInt(cStr, 10);
              const r = parseInt(rStr, 10);
              return (
                <rect
                  key={`blk_${key}`}
                  x={grid.offsetX + c * cellWPercent}
                  y={grid.offsetY + r * cellHPercent}
                  width={cellWPercent}
                  height={cellHPercent}
                  fill={isWallEditMode ? 'rgba(220, 38, 38, 0.45)' : 'rgba(220, 38, 38, 0.22)'}
                  stroke={isWallEditMode ? 'rgba(248, 113, 113, 0.85)' : 'rgba(248, 113, 113, 0.4)'}
                  strokeWidth="0.16"
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}

            {/* Casilla destino apuntada */}
            {previewCell && (
              <rect
                x={grid.offsetX + previewCell.col * cellWPercent}
                y={grid.offsetY + previewCell.row * cellHPercent}
                width={cellWPercent}
                height={cellHPercent}
                fill={
                  isReadOnly && (previewBlocked || (grid.enforceMovement && activeMoveSubject && previewDist === undefined))
                    ? 'rgba(239, 68, 68, 0.38)'
                    : 'rgba(251, 191, 36, 0.35)'
                }
                stroke={
                  isReadOnly && (previewBlocked || (grid.enforceMovement && activeMoveSubject && previewDist === undefined))
                    ? 'rgba(248, 113, 113, 0.95)'
                    : 'rgba(251, 191, 36, 0.95)'
                }
                strokeWidth="0.3"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>

          {/* Capa SVG de Dibujo Libre */}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 4 }}>
            {activeMapData?.lines?.map(line => (
              <polyline key={line.id} points={line.points.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke={line.color || '#ef4444'} strokeWidth={line.size || 0.5} strokeLinecap="round" strokeLinejoin="round" opacity="0.8" vectorEffect="non-scaling-stroke" />
            ))}
            {currentLine && drawingColor !== 'eraser' && (
              <polyline points={currentLine.points.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke={currentLine.color} strokeWidth={currentLine.size} strokeLinecap="round" strokeLinejoin="round" opacity="0.8" vectorEffect="non-scaling-stroke" />
            )}
          </svg>


          {/* Stickers y Regla de Casillas */}
          {activeMapData?.stickers?.map(stk => {
            const isDraggingThis = activeDrag?.type === 'sticker_move' && activeDrag?.id === stk.id;
            const posX = isDraggingThis ? activeDrag.x : stk.x;
            const posY = isDraggingThis ? activeDrag.y : stk.y;
            const canMoveSticker = (!isReadOnly || stk.type === 'sticker_ruler') && !isDrawingMode && !isWallEditMode;
            const rulerWidthPx = Math.max(80, Math.round(cellPxW * 8));
            const rulerHeightPx = Math.max(18, Math.round(cellPxH));

            return (
              <div key={stk.id}
                onPointerDown={canMoveSticker ? (e) => handleTokenPointerDown(e, 'sticker_move', stk.id, { x: posX, y: posY }) : undefined}
                className={`absolute group ${canMoveSticker ? 'cursor-move touch-none hover:z-50 pointer-events-auto' : 'pointer-events-none'}`}
                style={{
                  left: `${posX}%`,
                  top: `${posY}%`,
                  zIndex: stk.type === 'sticker_ruler' ? 30 : 5,
                  transform: stk.type === 'sticker_ruler'
                    ? 'translate(-50%, -50%)'
                    : `translate(-50%, -50%) scale(${zoom / 100})`,
                  transformOrigin: 'center center'
                }}>
                <div className="transition-transform" style={{ transform: `rotate(${stk.rotate || 0}deg) scale(${stk.scale || 1})` }}>
                  {stk.type === 'sticker_emoji' ? (
                    <span className="text-4xl drop-shadow-xl select-none">{stk.content}</span>
                  ) : stk.type === 'sticker_ruler' ? (
                    <div
                      className="flex border-2 border-amber-400 bg-amber-500/30 shadow-[0_0_15px_rgba(251,191,36,0.5)] pointer-events-none backdrop-blur-sm rounded-sm"
                      style={{ width: `${rulerWidthPx}px`, height: `${rulerHeightPx}px` }}
                    >
                      {[...Array(8)].map((_, i) => (
                        <div key={i} className="flex-1 border-r last:border-r-0 border-amber-400/50 flex items-center justify-center text-[10px] text-amber-200 font-bold drop-shadow">
                          {(i + 1) * grid.feetPerCell}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <img src={`/Stickers/${encodeURIComponent(stk.content)}`} alt={stk.name} className="w-16 h-16 object-contain drop-shadow-xl pointer-events-none" />
                  )}
                </div>
                {canMoveSticker && (
                  <>
                    {!isReadOnly && (
                      <button onPointerDown={e => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); deleteSticker(stk.id); }} className="absolute -top-3 -right-3 bg-red-600/90 text-white text-xs w-6 h-6 flex items-center justify-center rounded-full opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto shadow-md hover:bg-red-500 hover:scale-110 z-50">✕</button>
                    )}
                    <div onPointerDown={e => e.stopPropagation()} className="absolute top-full mt-2 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-neutral-900/90 p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-50 shadow-xl border border-white/20 whitespace-nowrap pointer-events-auto">
                      {!isReadOnly && (
                        <>
                          <button className="text-white hover:bg-white/20 rounded w-7 h-7 flex items-center justify-center text-sm font-bold" onClick={(e) => { e.stopPropagation(); adjustSticker(stk.id, 'scale', -0.2); }}>−</button>
                          <button className="text-white hover:bg-white/20 rounded w-7 h-7 flex items-center justify-center text-sm font-bold" onClick={(e) => { e.stopPropagation(); adjustSticker(stk.id, 'scale', 0.2); }}>+</button>
                          <div className="w-[1px] h-5 bg-white/30 mx-1"></div>
                        </>
                      )}
                      <button className="text-white hover:bg-white/20 rounded w-7 h-7 flex items-center justify-center text-sm font-bold" onClick={(e) => { e.stopPropagation(); adjustSticker(stk.id, 'rotate', -15); }}>↺</button>
                      <button className="text-white hover:bg-white/20 rounded w-7 h-7 flex items-center justify-center text-sm font-bold" onClick={(e) => { e.stopPropagation(); adjustSticker(stk.id, 'rotate', 15); }}>↻</button>
                    </div>
                  </>
                )}
              </div>
            );
          })}

          {/* Tokens de NPCs / Enemigos */}
          {activeMapData?.npcTokens?.map(npc => {
            const isDraggingThis = activeDrag?.type === 'npc' && activeDrag?.id === npc.id;
            const isSelected = selectedToken?.type === 'npc' && selectedToken?.id === npc.id;
            const snappedPos = snapPercentToGrid(npc.x, npc.y, grid);
            const posX = isDraggingThis ? activeDrag.x : snappedPos.x;
            const posY = isDraggingThis ? activeDrag.y : snappedPos.y;
            const canMoveNpc = !isReadOnly && !isDrawingMode && !isWallEditMode;

            return (
              <div key={npc.id}
                onPointerDown={canMoveNpc ? (e) => handleTokenPointerDown(e, 'npc', npc.id, { x: posX, y: posY }) : undefined}
                onDragOver={handleDragOver}
                onDrop={(e) => handleTokenDrop(e, 'npc', npc.id)}
                className={`absolute flex items-center justify-center ${canMoveNpc ? 'cursor-move touch-none' : 'cursor-default'} drop-shadow-xl ${isDraggingThis ? 'z-50 scale-110 opacity-90' : ''}`}
                style={{
                  left: `${posX}%`,
                  top: `${posY}%`,
                  width: `${tokenSizePx}px`,
                  height: `${tokenSizePx}px`,
                  zIndex: isDraggingThis || isSelected ? 50 : 10,
                  transform: 'translate(-50%, -50%)'
                }}>

                {renderStatuses(npc.statuses, 'npc', npc.id)}

                {!isReadOnly && (
                  <div
                    className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 flex gap-1 items-center bg-black/80 rounded px-1 border border-neutral-700 pointer-events-auto whitespace-nowrap"
                    onPointerDown={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                  >
                    <button onClick={() => updateNpcHp(npc.id, -1)} className="text-red-400 font-bold px-1.5 hover:bg-white/20 rounded-l">-</button>
                    <span className="text-[10px] font-mono font-bold text-white px-1">{npc.hp}/{npc.maxHp}</span>
                    <button onClick={() => updateNpcHp(npc.id, 1)} className="text-green-400 font-bold px-1.5 hover:bg-white/20 rounded-r">+</button>
                    <button onClick={() => deleteNpc(npc.id)} className="text-neutral-500 text-[10px] ml-1 hover:text-red-500 px-1 border-l border-neutral-700">✕</button>
                  </div>
                )}

                <div className={`w-full h-full rounded-full bg-gradient-to-br from-red-800 to-red-950 border-2 ${isSelected ? 'border-amber-300 ring-2 ring-amber-400/70' : 'border-red-500'} flex items-center justify-center shadow-[0_0_15px_rgba(239,68,68,0.5)] ${(npc.hp <= 0 || npc.isDead) ? 'grayscale opacity-70 border-neutral-500' : ''}`}>
                  <span className="text-white font-bold text-sm drop-shadow-md">
                    {(npc.hp <= 0 || npc.isDead) ? '💀' : npc.name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className={`absolute top-full mt-1 left-1/2 -translate-x-1/2 text-[10px] font-bold text-white px-1.5 py-0.5 rounded border whitespace-nowrap shadow-md pointer-events-none ${(npc.hp <= 0 || npc.isDead) ? 'bg-red-950/90 border-red-800' : 'bg-black/80 border-neutral-700'}`}>
                  {(npc.hp <= 0 || npc.isDead) ? '☠️ MUERTO' : npc.name}
                </span>
              </div>
            );
          })}

          {/* Tokens de Jugadores */}
          {allPlayers?.map(p => {
            const pos = activeMapData?.playerPositions?.[p.id];
            if (!pos) return null;

            const isMe = p.id === myProfileId || p.id === player?.id;
            const canMove = (!isReadOnly || isMe) && !isDrawingMode && !isWallEditMode;
            const isDraggingThis = activeDrag?.type === 'player' && activeDrag?.id === p.id;
            const isSelected = selectedToken?.type === 'player' && selectedToken?.id === p.id;
            const snappedPos = snapPercentToGrid(pos.x, pos.y, grid);
            const posX = isDraggingThis ? activeDrag.x : snappedPos.x;
            const posY = isDraggingThis ? activeDrag.y : snappedPos.y;

            return (
              <div key={p.id}
                onPointerDown={canMove ? (e) => handleTokenPointerDown(e, 'player', p.id, { x: posX, y: posY }) : undefined}
                onDragOver={handleDragOver}
                onDrop={(e) => handleTokenDrop(e, 'player', p.id)}
                className={`absolute flex items-center justify-center ${canMove ? 'cursor-move touch-none' : 'cursor-default'} drop-shadow-xl ${isDraggingThis ? 'z-50 scale-110 opacity-90' : ''}`}
                style={{
                  left: `${posX}%`,
                  top: `${posY}%`,
                  width: `${tokenSizePx}px`,
                  height: `${tokenSizePx}px`,
                  zIndex: isDraggingThis || isSelected ? 50 : 20,
                  transform: 'translate(-50%, -50%)'
                }}>

                {renderStatuses(pos.statuses, 'player', p.id)}

                {(!isReadOnly || isMe) && (
                  <div
                    className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 flex gap-1 items-center bg-black/80 rounded px-1 border border-neutral-700 pointer-events-auto shadow-md whitespace-nowrap"
                    onPointerDown={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                  >
                    <button onClick={(e) => { e.stopPropagation(); updatePlayerHp(p.id, -1); }} className="text-red-400 font-bold px-1.5 hover:bg-white/20 rounded-l">-</button>
                    <span className="text-[10px] font-mono font-bold text-green-400 px-1 flex items-center">
                      {p.hp_current}/{p.hp_max}
                      {p.hp_temp > 0 && <span className="text-blue-400 ml-1">+{p.hp_temp}</span>}
                    </span>
                    <button onClick={(e) => { e.stopPropagation(); updatePlayerHp(p.id, 1); }} className="text-green-400 font-bold px-1.5 hover:bg-white/20 rounded-r">+</button>
                    {!isReadOnly && (
                      <button onClick={(e) => { e.stopPropagation(); deletePlayerPos(p.id); }} className="text-neutral-500 text-[10px] hover:text-red-500 px-1 border-l border-neutral-700" title="Quitar jugador del mapa">✕</button>
                    )}
                  </div>
                )}

                <div className={`w-full h-full rounded-full border-2 overflow-hidden bg-neutral-800 ${isSelected ? 'ring-2 ring-emerald-400 border-emerald-300' : isMe ? 'border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.6)]' : 'border-blue-400 shadow-[0_0_10px_rgba(96,165,250,0.4)]'} ${p.hp_current <= 0 ? 'grayscale opacity-70 border-neutral-500' : ''}`}>
                  {p.hp_current <= 0 ? (
                    <div className="w-full h-full flex items-center justify-center font-bold text-2xl bg-red-950/50">💀</div>
                  ) : p.avatar ? (
                    <img src={p.avatar} alt={p.name} draggable={false} className="w-full h-full object-cover pointer-events-none" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-bold text-xl">{p.name.charAt(0)}</div>
                  )}
                </div>
                <span className={`absolute top-full mt-1 left-1/2 -translate-x-1/2 text-[10px] font-bold text-white px-1.5 py-0.5 rounded border whitespace-nowrap shadow-md pointer-events-none ${p.hp_current <= 0 ? 'bg-red-950/90 border-red-800' : (isMe ? 'bg-amber-600/90 border-neutral-700' : 'bg-black/80 border-neutral-700')}`}>
                  {p.hp_current <= 0 ? `☠️ MUERTO (${p.name})` : p.name}
                </span>
              </div>
            );
          })}

          {activeMapData?.boss?.isVisible && (
            <div
              onPointerDown={!isReadOnly && !isDrawingMode && !isWallEditMode ? (e) => handleTokenPointerDown(e, 'boss_move', 'boss', { x: bossX, y: bossY }) : undefined}
              className={`absolute flex flex-col items-center z-[100] ${!isReadOnly && !isDrawingMode && !isWallEditMode ? 'cursor-move touch-none' : ''}`}
              style={{
                left: `${bossX}%`,
                top: `${bossY}%`,
                transform: `translate(-50%, -50%) scale(${zoom / 100})`,
                transformOrigin: 'center center',
                pointerEvents: isReadOnly ? 'none' : 'auto'
              }}
            >
              {activeMapData.boss.image && (
                <img src={`/Jefes/${encodeURIComponent(activeMapData.boss.image)}`} className="w-48 h-48 object-contain filter drop-shadow-[0_10px_10px_rgba(0,0,0,0.8)] -mb-12 pointer-events-none" alt="Boss Portrait" />
              )}
              <div className="relative pointer-events-none w-[320px]">
                <img src="/Jefes/Barra_frame.png" className="w-full h-auto object-contain pointer-events-none relative z-20 block" alt="Boss Health Bar Frame" />

                <img
                  src="/Jefes/Barra_red.png"
                  className="w-full h-full object-contain pointer-events-none absolute inset-0 z-10"
                  style={{
                    clipPath: `inset(0 ${83.24 - (72.49 * (Math.max(0, Math.min(1, (Number(activeMapData.boss.hp) || 0) / Math.max(1, Number(activeMapData.boss.maxHp) || 1)))))}% 0 0)`,
                    transition: 'clip-path 0.3s ease'
                  }}
                  alt="Boss Health Red Bar"
                />

                <div className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none">
                  <span className="text-white font-bold text-base drop-shadow-[0_2px_2px_rgba(0,0,0,1)] ml-10 uppercase tracking-widest">{activeMapData.boss.name}</span>
                </div>
              </div>

              {!isReadOnly && (
                <div className="flex gap-2 mt-2 bg-black/90 rounded-lg px-3 py-2 border border-neutral-700 shadow-xl pointer-events-auto backdrop-blur-sm" onPointerDown={e => e.stopPropagation()}>
                  <button onClick={() => updateBossHp(-1)} className="text-red-400 font-bold px-3 py-1 hover:bg-white/20 rounded text-lg">-</button>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      value={activeMapData.boss.hp}
                      onChange={(e) => {
                        let val = parseInt(e.target.value) || 0;
                        let newMapData = JSON.parse(JSON.stringify(activeMapData));
                        newMapData.boss.hp = val;
                        if (newMapData.boss.hp > newMapData.boss.maxHp) newMapData.boss.hp = newMapData.boss.maxHp;
                        if (newMapData.boss.hp < 0) newMapData.boss.hp = 0;
                        persistMapData(newMapData);
                      }}
                      className="w-16 bg-black/50 border border-neutral-600 text-amber-400 font-mono font-bold text-center rounded px-1 py-0.5 focus:outline-none focus:border-amber-500"
                    />
                    <span className="text-sm font-mono font-bold text-white px-1">/ {activeMapData.boss.maxHp}</span>
                  </div>
                  <button onClick={() => updateBossHp(1)} className="text-green-400 font-bold px-3 py-1 hover:bg-white/20 rounded text-lg">+</button>
                  <button onClick={() => {
                    let newMapData = JSON.parse(JSON.stringify(activeMapData));
                    newMapData.boss.isVisible = false;
                    persistMapData(newMapData);
                  }} className="text-red-500 text-xs ml-4 hover:text-red-400 border-l border-neutral-600 pl-4 font-bold uppercase">Ocultar</button>
                </div>
              )}
            </div>
          )}

          </div>
        </div>
      </div>
    </div>
  );
}
