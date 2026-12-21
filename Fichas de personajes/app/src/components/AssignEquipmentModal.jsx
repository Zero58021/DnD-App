import React, { useState, useEffect, useMemo, useRef } from 'react';
import { safeJsonFetch } from '../utils/notificationUtils';
import { formatCopperToCoins, getPlayerTotalPC } from '../utils/equipmentAssignHelper';

let cachedCatalog = null;

function normalizeSearch(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export default function AssignEquipmentModal({
  isOpen,
  onClose,
  players = [],
  selectedGroup,
  preselectedPlayerId = null,
  onAssigned
}) {
  const [catalog, setCatalog] = useState(cachedCatalog);
  const [loadingCatalog, setLoadingCatalog] = useState(!cachedCatalog);
  const [catalogError, setCatalogError] = useState('');

  const [activeSheet, setActiveSheet] = useState('all');
  const [activeSubcategory, setActiveSubcategory] = useState('all');
  const [search, setSearch] = useState('');

  const [showAllGroups, setShowAllGroups] = useState(false);
  const [includeBench, setIncludeBench] = useState(false);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState([]);

  // Cart entries: [{ item, qty, unpack }]
  const [cart, setCart] = useState([]);

  // Assignment options
  const [addToInventory, setAddToInventory] = useState(true);
  const [addWeaponsToAttacks, setAddWeaponsToAttacks] = useState(true);
  const [autoEquipSlots, setAutoEquipSlots] = useState(false);
  const [unpackPacks, setUnpackPacks] = useState(true);
  const [chargePlayers, setChargePlayers] = useState(false);
  const [sendNotification, setSendNotification] = useState(true);
  const [dmNote, setDmNote] = useState('');

  const [mobilePane, setMobilePane] = useState('catalog'); // 'catalog' | 'assign'
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;
    setFeedback(null);

    if (preselectedPlayerId) {
      const target = players.find((p) => p.id === preselectedPlayerId);
      setSelectedPlayerIds([preselectedPlayerId]);
      if (target) {
        if (target.inBench) setIncludeBench(true);
        const targetGroup = target.group || 'Grupo Principal';
        if (selectedGroup && selectedGroup !== 'Nuevo Grupo...' && targetGroup !== selectedGroup) {
          setShowAllGroups(true);
        }
      }
    }

    if (!cachedCatalog) {
      setLoadingCatalog(true);
      setCatalogError('');
      fetch('/api/dnd/equipment-5e', { credentials: 'include' })
        .then((res) => safeJsonFetch(res, 'No se pudo cargar el catálogo de equipamiento 5e.'))
        .then((data) => {
          cachedCatalog = data;
          setCatalog(data);
        })
        .catch((err) => {
          setCatalogError(err.message || 'Error cargando el catálogo.');
        })
        .finally(() => setLoadingCatalog(false));
    }
  }, [isOpen, preselectedPlayerId, players, selectedGroup]);

  // Reset subcategory when changing sheet tab
  useEffect(() => {
    setActiveSubcategory('all');
  }, [activeSheet]);

  const categories = useMemo(() => catalog?.categories || [], [catalog]);
  const allItems = useMemo(() => catalog?.items || [], [catalog]);

  const availableSubcategories = useMemo(() => {
    if (activeSheet === 'all') return [];
    const catObj = categories.find((c) => c.id === activeSheet);
    return catObj?.subcategories || [];
  }, [categories, activeSheet]);

  const filteredItems = useMemo(() => {
    const q = normalizeSearch(search.trim());
    return allItems.filter((item) => {
      if (activeSheet !== 'all' && item.sheetId !== activeSheet) return false;
      if (activeSubcategory !== 'all' && item.category !== activeSubcategory) return false;
      if (q) {
        const hay = normalizeSearch(
          `${item.name} ${item.rawName || ''} ${item.category} ${item.sheetName} ${item.cost || ''} ${item.details?.damage || ''} ${item.details?.properties || ''} ${item.details?.ac || ''} ${item.details?.packContent || ''}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allItems, activeSheet, activeSubcategory, search]);

  const selectablePlayers = useMemo(() => {
    return players.filter((p) => {
      if (!includeBench && p.inBench) return false;
      if (!showAllGroups && selectedGroup && selectedGroup !== 'Nuevo Grupo...') {
        return (p.group || 'Grupo Principal') === selectedGroup;
      }
      return true;
    });
  }, [players, includeBench, showAllGroups, selectedGroup]);

  const cartById = useMemo(() => {
    const map = new Map();
    cart.forEach((entry) => map.set(entry.item.id, entry));
    return map;
  }, [cart]);

  const cartStats = useMemo(() => {
    let totalUnits = 0;
    let totalCostPC = 0;
    let totalWeightLb = 0;
    let hasWeapons = false;
    let hasPacks = false;
    let hasEquippables = false;
    let hasVariableCost = false;

    for (const entry of cart) {
      totalUnits += entry.qty;
      if (typeof entry.item.costPC === 'number' && Number.isFinite(entry.item.costPC)) {
        totalCostPC += entry.item.costPC * entry.qty;
      } else if (entry.item.cost && entry.item.cost !== '—') {
        hasVariableCost = true;
      }
      if (typeof entry.item.weightLb === 'number' && Number.isFinite(entry.item.weightLb)) {
        totalWeightLb += entry.item.weightLb * entry.qty;
      }
      if (entry.item.sheetId === 'armas') hasWeapons = true;
      if (entry.item.sheetId === 'paquetes') hasPacks = true;
      if (entry.item.suggestedSlot) hasEquippables = true;
    }

    return {
      totalUnits,
      totalCostPC,
      totalWeightLb: Math.round(totalWeightLb * 100) / 100,
      hasWeapons,
      hasPacks,
      hasEquippables,
      hasVariableCost
    };
  }, [cart]);

  const insufficientPlayers = useMemo(() => {
    if (!chargePlayers || cartStats.totalCostPC <= 0) return [];
    return selectedPlayerIds
      .map((pid) => players.find((p) => p.id === pid))
      .filter((p) => p && getPlayerTotalPC(p.money) < cartStats.totalCostPC);
  }, [chargePlayers, cartStats.totalCostPC, selectedPlayerIds, players]);

  if (!isOpen) return null;

  const togglePlayer = (pid) => {
    setSelectedPlayerIds((prev) =>
      prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid]
    );
  };

  const selectAllVisiblePlayers = () => {
    const ids = selectablePlayers.map((p) => p.id);
    setSelectedPlayerIds(ids);
  };

  const addToCart = (item, delta = 1) => {
    setFeedback(null);
    setCart((prev) => {
      const idx = prev.findIndex((e) => e.item.id === item.id);
      if (idx === -1) {
        if (delta <= 0) return prev;
        return [...prev, { item, qty: delta, unpack: unpackPacks }];
      }
      const nextQty = prev[idx].qty + delta;
      if (nextQty <= 0) {
        return prev.filter((_, i) => i !== idx);
      }
      return prev.map((e, i) => (i === idx ? { ...e, qty: Math.min(999, nextQty) } : e));
    });
  };

  const setCartQty = (itemId, rawVal) => {
    const parsed = parseInt(rawVal, 10);
    if (isNaN(parsed) || parsed <= 0) {
      setCart((prev) => prev.filter((e) => e.item.id !== itemId));
      return;
    }
    const clamped = Math.min(999, parsed);
    setCart((prev) => prev.map((e) => (e.item.id === itemId ? { ...e, qty: clamped } : e)));
  };

  const togglePackUnpack = (itemId) => {
    setCart((prev) =>
      prev.map((e) => (e.item.id === itemId ? { ...e, unpack: !e.unpack } : e))
    );
  };

  const handleAssign = async () => {
    setFeedback(null);
    if (selectedPlayerIds.length === 0) {
      setFeedback({ type: 'error', text: 'Selecciona al menos un jugador destinatario.' });
      return;
    }
    if (cart.length === 0) {
      setFeedback({ type: 'error', text: 'Añade al menos un objeto del catálogo al lote.' });
      return;
    }
    if (!addToInventory && !addWeaponsToAttacks && !autoEquipSlots && !chargePlayers) {
      setFeedback({ type: 'error', text: 'Activa al menos una acción (ej. Añadir a Mochila o Cobrar coste).' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/dm/assign-equipment', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerIds: selectedPlayerIds,
          items: cart.map((entry) => ({
            itemId: entry.item.id,
            qty: entry.qty,
            ...(entry.item.sheetId === 'paquetes' ? { unpack: entry.unpack } : {})
          })),
          options: {
            addToInventory,
            addWeaponsToAttacks,
            autoEquipSlots,
            unpackPacks,
            chargePlayers,
            sendNotification,
            note: dmNote.trim()
          }
        })
      });
      const data = await safeJsonFetch(res, 'No se pudo asignar el equipamiento.');
      const names = (data.summary?.playerNames || []).join(', ');
      const extraParts = [];
      if (data.summary?.addedAttacksTotal > 0) {
        extraParts.push(`+${data.summary.addedAttacksTotal} ataque(s)`);
      }
      if (data.summary?.equippedSlotsTotal > 0) {
        extraParts.push(`${data.summary.equippedSlotsTotal} equipado(s)`);
      }
      if (data.summary?.chargedPC > 0) {
        extraParts.push(`cobrado ${formatCopperToCoins(data.summary.chargedPC)}`);
      }
      const extraText = extraParts.length > 0 ? ` (${extraParts.join(' • ')})` : '';
      setFeedback({
        type: 'success',
        text: `¡Asignado a ${names}! ${data.summary?.itemsSummary || ''}${extraText}`
      });
      setCart([]);
      setDmNote('');
      if (onAssigned) onAssigned();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Error al asignar equipamiento.' });
    } finally {
      setSubmitting(false);
    }
  };

  const renderItemStats = (item) => {
    const badges = [];
    if (item.cost && item.cost !== '—') {
      badges.push(
        <span key="cost" className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300 font-mono">
          💰 {item.cost}
        </span>
      );
    }
    if (item.weight && item.weight !== '—') {
      badges.push(
        <span key="wt" className="px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-700 text-neutral-300">
          ⚖️ {item.weight}
        </span>
      );
    }
    if (item.details?.ac) {
      badges.push(
        <span key="ac" className="px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-500/35 text-sky-300 font-semibold">
          🛡️ CA {item.details.ac}
        </span>
      );
    }
    if (item.details?.strength && item.details.strength !== '—') {
      badges.push(
        <span key="str" className="px-1.5 py-0.5 rounded bg-orange-500/15 border border-orange-500/35 text-orange-300">
          💪 {item.details.strength}
        </span>
      );
    }
    if (item.details?.stealth && item.details.stealth !== '—') {
      badges.push(
        <span key="stealth" className="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-500/35 text-rose-300">
          👁️ Sigilo: {item.details.stealth}
        </span>
      );
    }
    if (item.details?.damage && item.details.damage !== '—') {
      badges.push(
        <span key="dmg" className="px-1.5 py-0.5 rounded bg-red-500/15 border border-red-500/35 text-red-300 font-semibold">
          💥 {item.details.damage}
        </span>
      );
    }
    if (item.details?.speed) {
      badges.push(
        <span key="spd" className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">
          🏃 {item.details.speed}
        </span>
      );
    }
    if (item.details?.carryingCapacity) {
      badges.push(
        <span key="cap" className="px-1.5 py-0.5 rounded bg-teal-500/15 border border-teal-500/35 text-teal-300">
          📦 {item.details.carryingCapacity}
        </span>
      );
    }
    return badges;
  };

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-neutral-900 border-2 border-amber-500/80 rounded-2xl w-full max-w-6xl h-[92vh] flex flex-col shadow-[0_0_45px_rgba(245,158,11,0.3)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-amber-500/30 bg-black/55 flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-2xl flex-shrink-0">🎒</span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-serif font-bold text-amber-400 tracking-wide truncate">
                Asignar Equipamiento D&amp;D 5e
              </h2>
              <p className="text-[11px] sm:text-xs text-neutral-400 truncate">
                Armaduras, armas, equipo de aventurero, paquetes, herramientas, monturas, mercancías y servicios ({catalog?.total || 261} objetos)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-red-500/25 text-neutral-400 hover:text-white flex items-center justify-center text-xl transition-colors cursor-pointer flex-shrink-0"
            title="Cerrar"
          >
            ✕
          </button>
        </div>

        {/* Selector de pestaña móvil (Catálogo vs Asignación) */}
        <div className="flex lg:hidden border-b border-neutral-800 bg-neutral-950/90 p-1.5 gap-1.5 flex-shrink-0">
          <button
            type="button"
            onClick={() => setMobilePane('catalog')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mobilePane === 'catalog'
                ? 'bg-amber-500 text-black'
                : 'bg-neutral-800 text-neutral-300'
            }`}
          >
            📖 Catálogo 5e ({filteredItems.length})
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('assign')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
              mobilePane === 'assign'
                ? 'bg-amber-500 text-black'
                : 'bg-neutral-800 text-neutral-300'
            }`}
          >
            <span>🎁 Entregar</span>
            {cartStats.totalUnits > 0 && (
              <span className="px-1.5 rounded-full bg-emerald-500 text-black text-[10px] font-black">
                {cartStats.totalUnits}
              </span>
            )}
          </button>
        </div>

        {/* Cuerpo Principal: 2 columnas en desktop */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
          {/* COLUMNA IZQUIERDA: Catálogo D&D 5e */}
          <div
            className={`flex-1 flex flex-col overflow-hidden min-h-0 lg:border-r border-neutral-800 ${
              mobilePane === 'catalog' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {/* Pestañas de hojas del Excel */}
            <div className="flex items-center gap-1.5 px-3 py-2 bg-neutral-950/80 border-b border-neutral-800 overflow-x-auto custom-scrollbar flex-shrink-0">
              <button
                type="button"
                onClick={() => setActiveSheet('all')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  activeSheet === 'all'
                    ? 'bg-amber-500 text-black shadow-sm'
                    : 'bg-neutral-800/80 text-neutral-300 hover:bg-neutral-700'
                }`}
              >
                📚 Todo ({allItems.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveSheet(cat.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors flex items-center gap-1 cursor-pointer ${
                    activeSheet === cat.id
                      ? 'bg-amber-500 text-black shadow-sm'
                      : 'bg-neutral-800/80 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.name}</span>
                  <span className="opacity-70 text-[10px]">({cat.count})</span>
                </button>
              ))}
            </div>

            {/* Buscador + Filtro de subcategoría */}
            <div className="flex flex-wrap items-center gap-2 px-3 py-2.5 bg-black/35 border-b border-neutral-800 flex-shrink-0">
              <div className="relative flex-1 min-w-[180px]">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="🔍 Buscar objeto, daño, propiedad (ej: sutil, placas, poción, caballo)..."
                  className="w-full px-3 py-1.5 pr-8 rounded-lg bg-neutral-950 border border-neutral-700 focus:border-amber-500 focus:outline-none text-xs sm:text-sm text-white placeholder:text-neutral-500"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white text-xs cursor-pointer"
                    title="Limpiar búsqueda"
                  >
                    ✕
                  </button>
                )}
              </div>

              {availableSubcategories.length > 1 && (
                <select
                  value={activeSubcategory}
                  onChange={(e) => setActiveSubcategory(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-neutral-950 border border-neutral-700 focus:border-amber-500 focus:outline-none text-xs text-neutral-200 cursor-pointer [color-scheme:dark]"
                >
                  <option value="all">Todas las subcategorías</option>
                  {availableSubcategories.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              )}

              <span className="text-[11px] text-neutral-400 font-mono">
                {filteredItems.length} resultado{filteredItems.length === 1 ? '' : 's'}
              </span>
            </div>

            {/* Lista de objetos */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
              {loadingCatalog ? (
                <div className="py-16 text-center text-neutral-400 text-sm">
                  Cargando catálogo de Equipamiento D&amp;D 5e...
                </div>
              ) : catalogError ? (
                <div className="p-4 rounded-xl bg-red-950/50 border border-red-600/50 text-red-300 text-xs">
                  ⚠️ {catalogError}
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="py-16 text-center text-neutral-500 italic text-sm">
                  No se encontraron objetos que coincidan con tu búsqueda.
                </div>
              ) : (
                filteredItems.map((item) => {
                  const inCart = cartById.get(item.id);
                  const sheetMeta = categories.find((c) => c.id === item.sheetId);
                  return (
                    <div
                      key={item.id}
                      className={`p-3 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                        inCart
                          ? 'bg-amber-500/10 border-amber-500/70 shadow-[0_0_12px_rgba(245,158,11,0.15)]'
                          : 'bg-neutral-950/70 border-neutral-800 hover:border-neutral-600'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm">{sheetMeta?.icon || '📦'}</span>
                          <span className="font-bold text-sm text-neutral-100">
                            {item.name}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800/90 text-neutral-400 border border-neutral-700/70">
                            {activeSheet === 'all'
                              ? `${item.sheetName}${item.category && item.category !== item.sheetName ? ` · ${item.category}` : ''}`
                              : item.category}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          {renderItemStats(item)}
                        </div>

                        {item.details?.properties && item.details.properties !== '—' && (
                          <div className="text-[11px] text-neutral-400 leading-snug">
                            <span className="text-neutral-500 font-semibold">Propiedades:</span>{' '}
                            {item.details.properties}
                          </div>
                        )}

                        {item.details?.packContent && (
                          <p className="text-[11px] text-neutral-300/90 leading-relaxed bg-black/35 rounded-lg p-2 border border-neutral-800/80">
                            {item.details.packContent}
                          </p>
                        )}
                      </div>

                      {/* Controles de cantidad / añadir */}
                      <div className="flex items-center gap-1 flex-shrink-0 pt-0.5">
                        {inCart ? (
                          <div className="flex items-center gap-1 bg-black/60 border border-amber-500/50 rounded-lg p-0.5">
                            <button
                              type="button"
                              onClick={() => addToCart(item, -1)}
                              className="w-7 h-7 rounded bg-neutral-800 hover:bg-red-600/70 text-white font-bold text-sm flex items-center justify-center cursor-pointer"
                              title="Quitar 1"
                            >
                              -
                            </button>
                            <span className="min-w-[26px] text-center font-mono font-bold text-xs text-amber-300">
                              {inCart.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => addToCart(item, 1)}
                              className="w-7 h-7 rounded bg-amber-500 hover:bg-amber-400 text-black font-black text-sm flex items-center justify-center cursor-pointer"
                              title="Añadir 1 más"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addToCart(item, 1)}
                            className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-black border border-amber-500/50 font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
                          >
                            + Añadir
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* COLUMNA DERECHA: Destinatarios, Lote y Opciones */}
          <div
            className={`w-full lg:w-[410px] xl:w-[440px] flex-shrink-0 flex flex-col overflow-hidden bg-neutral-950/75 min-h-0 ${
              mobilePane === 'assign' ? 'flex flex-1' : 'hidden lg:flex'
            }`}
          >
            <div className="flex-1 overflow-y-auto p-3.5 space-y-4 custom-scrollbar">
              {/* 1. Destinatarios */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                    <span>👥</span> Destinatarios ({selectedPlayerIds.length})
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={selectAllVisiblePlayers}
                      className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold cursor-pointer"
                    >
                      Todos
                    </button>
                    {selectedPlayerIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedPlayerIds([])}
                        className="text-[10px] px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold cursor-pointer"
                      >
                        Limpiar
                      </button>
                    )}
                  </div>
                </div>

                {/* Filtros de grupo / banquillo */}
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-neutral-400">
                  <label className="flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showAllGroups}
                      onChange={(e) => setShowAllGroups(e.target.checked)}
                      className="accent-amber-500 cursor-pointer"
                    />
                    <span>Todos los grupos</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeBench}
                      onChange={(e) => setIncludeBench(e.target.checked)}
                      className="accent-amber-500 cursor-pointer"
                    />
                    <span>🪑 Incluir banquillo</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5 max-h-44 overflow-y-auto custom-scrollbar pr-1">
                  {selectablePlayers.length === 0 ? (
                    <div className="text-xs italic text-neutral-500 py-3 text-center border border-dashed border-neutral-800 rounded-lg">
                      No hay personajes visibles en este filtro.
                    </div>
                  ) : (
                    selectablePlayers.map((p) => {
                      const checked = selectedPlayerIds.includes(p.id);
                      const wealthPC = getPlayerTotalPC(p.money);
                      const lacksMoney =
                        checked && chargePlayers && cartStats.totalCostPC > 0 && wealthPC < cartStats.totalCostPC;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => togglePlayer(p.id)}
                          className={`w-full text-left p-2 rounded-xl border transition-all flex items-center gap-2.5 cursor-pointer ${
                            lacksMoney
                              ? 'bg-red-950/40 border-red-500/80'
                              : checked
                              ? 'bg-amber-500/15 border-amber-400 shadow-sm'
                              : 'bg-neutral-900/80 border-neutral-800 hover:border-neutral-600'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 rounded-md border flex items-center justify-center text-xs font-black flex-shrink-0 ${
                              checked
                                ? 'bg-amber-500 border-amber-400 text-black'
                                : 'bg-neutral-950 border-neutral-700 text-transparent'
                            }`}
                          >
                            ✓
                          </div>
                          <div className="w-7 h-7 rounded-full border border-neutral-700 overflow-hidden flex-shrink-0 bg-neutral-800 flex items-center justify-center">
                            {p.avatar ? (
                              <img src={p.avatar} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-[11px] font-bold text-amber-400">
                                {(p.name || '?').charAt(0).toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-xs text-neutral-100 truncate">
                                {p.name}
                                {p.inBench ? ' 🪑' : ''}
                              </span>
                              {chargePlayers && (
                                <span
                                  className={`text-[10px] font-mono flex-shrink-0 ${
                                    lacksMoney ? 'text-red-400 font-bold' : 'text-amber-300'
                                  }`}
                                >
                                  {formatCopperToCoins(wealthPC)}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-neutral-400 truncate">
                              Nv {p.nivel || 1} • {p.clase || 'Aventurero'}
                              {showAllGroups ? ` · ${p.group || 'Grupo Principal'}` : ''}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* 2. Lote seleccionado */}
              <div className="space-y-2 border-t border-neutral-800 pt-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                    <span>📦</span> Lote a Asignar ({cartStats.totalUnits})
                  </h3>
                  {cart.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCart([])}
                      className="text-[10px] px-2 py-0.5 rounded bg-red-950/60 hover:bg-red-800/70 border border-red-600/40 text-red-300 font-bold cursor-pointer"
                    >
                      Vaciar lote
                    </button>
                  )}
                </div>

                {cart.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-neutral-800 text-center text-xs text-neutral-500 italic">
                    Pulsa <strong className="text-amber-400">+ Añadir</strong> en cualquier objeto del catálogo para preparar la entrega.
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-52 overflow-y-auto custom-scrollbar pr-1">
                    {cart.map((entry) => (
                      <div
                        key={entry.item.id}
                        className="p-2 rounded-xl bg-neutral-900 border border-neutral-800 flex flex-col gap-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-neutral-100 truncate">
                              {entry.item.name}
                            </div>
                            <div className="text-[10px] text-neutral-400">
                              {entry.item.cost && entry.item.cost !== '—' ? entry.item.cost : 'Sin coste fijo'}
                              {entry.item.weight && entry.item.weight !== '—' ? ` · ${entry.item.weight}` : ''}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 flex-shrink-0">
                            <button
                              type="button"
                              onClick={() => addToCart(entry.item, -1)}
                              className="w-6 h-6 rounded bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold cursor-pointer"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min="1"
                              max="999"
                              value={entry.qty}
                              onChange={(e) => setCartQty(entry.item.id, e.target.value)}
                              className="w-11 text-center py-0.5 rounded bg-neutral-950 border border-neutral-700 text-xs font-mono font-bold text-amber-300 focus:outline-none focus:border-amber-500"
                            />
                            <button
                              type="button"
                              onClick={() => addToCart(entry.item, 1)}
                              className="w-6 h-6 rounded bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold cursor-pointer"
                            >
                              +
                            </button>
                            <button
                              type="button"
                              onClick={() => addToCart(entry.item, -entry.qty)}
                              className="w-6 h-6 rounded bg-red-950/60 hover:bg-red-700 text-red-300 hover:text-white text-[11px] font-bold cursor-pointer ml-0.5"
                              title="Quitar del lote"
                            >
                              ✕
                            </button>
                          </div>
                        </div>

                        {entry.item.sheetId === 'paquetes' && entry.item.details?.packItems?.length > 0 && (
                          <label className="flex items-center gap-1.5 text-[10px] text-emerald-300 cursor-pointer select-none pt-1 border-t border-neutral-800/80">
                            <input
                              type="checkbox"
                              checked={entry.unpack}
                              onChange={() => togglePackUnpack(entry.item.id)}
                              className="accent-emerald-500 cursor-pointer"
                            />
                            <span>
                              Desempaquetar en sus {entry.item.details.packItems.length} objetos individuales
                            </span>
                          </label>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {cart.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-black/50 border border-neutral-800 text-[11px]">
                    <span className="text-neutral-400">
                      Valor est.:{' '}
                      <strong className="text-amber-300 font-mono">
                        {formatCopperToCoins(cartStats.totalCostPC)}
                        {cartStats.hasVariableCost ? ' (+ var.)' : ''}
                      </strong>
                    </span>
                    <span className="text-neutral-400">
                      Peso est.:{' '}
                      <strong className="text-neutral-200 font-mono">
                        {cartStats.totalWeightLb} lb.
                      </strong>
                    </span>
                  </div>
                )}
              </div>

              {/* 3. Opciones de Asignación */}
              <div className="space-y-2 border-t border-neutral-800 pt-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <span>⚙️</span> Opciones de Entrega
                </h3>

                <div className="space-y-1.5 text-xs text-neutral-300">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={addToInventory}
                      onChange={(e) => setAddToInventory(e.target.checked)}
                      className="accent-amber-500 cursor-pointer"
                    />
                    <span>🎒 Añadir a la Mochila / Inventario</span>
                  </label>

                  {cartStats.hasWeapons && (
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={addWeaponsToAttacks}
                        onChange={(e) => setAddWeaponsToAttacks(e.target.checked)}
                        className="accent-amber-500 cursor-pointer"
                      />
                      <span>⚔️ Añadir armas a &ldquo;Ataques y Conjuros&rdquo;</span>
                    </label>
                  )}

                  {cartStats.hasEquippables && (
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={autoEquipSlots}
                        onChange={(e) => setAutoEquipSlots(e.target.checked)}
                        className="accent-amber-500 cursor-pointer"
                      />
                      <span>🛡️ Equipar en ranuras de Equipo Puesto</span>
                    </label>
                  )}

                  {cartStats.hasPacks && (
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={unpackPacks}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setUnpackPacks(checked);
                          setCart((prev) =>
                            prev.map((entry) =>
                              entry.item.sheetId === 'paquetes'
                                ? { ...entry, unpack: checked }
                                : entry
                            )
                          );
                        }}
                        className="accent-emerald-500 cursor-pointer"
                      />
                      <span>🧰 Desempaquetar paquetes por defecto</span>
                    </label>
                  )}

                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={chargePlayers}
                      onChange={(e) => setChargePlayers(e.target.checked)}
                      className="accent-amber-500 cursor-pointer"
                    />
                    <span>
                      💰 Cobrar coste del monedero{' '}
                      {chargePlayers && cartStats.totalCostPC > 0 && (
                        <strong className="text-amber-300 font-mono">
                          ({formatCopperToCoins(cartStats.totalCostPC)})
                        </strong>
                      )}
                    </span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={sendNotification}
                      onChange={(e) => setSendNotification(e.target.checked)}
                      className="accent-amber-500 cursor-pointer"
                    />
                    <span>🔔 Notificar a los jugadores en tiempo real</span>
                  </label>
                </div>

                {insufficientPlayers.length > 0 && (
                  <div className="p-2 rounded-lg bg-red-950/60 border border-red-500/60 text-[11px] text-red-300">
                    ⚠️ Sin fondos suficientes:{' '}
                    <strong>{insufficientPlayers.map((p) => p.name).join(', ')}</strong>
                  </div>
                )}

                <input
                  type="text"
                  value={dmNote}
                  onChange={(e) => setDmNote(e.target.value)}
                  placeholder="Nota opcional del DM (ej: Botín del cofre, Equipo inicial...)"
                  className="w-full px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-700 focus:border-amber-500 focus:outline-none text-xs text-white placeholder:text-neutral-500"
                />
              </div>
            </div>

            {/* Footer de acción */}
            <div className="p-3.5 border-t border-neutral-800 bg-black/60 space-y-2 flex-shrink-0">
              {feedback && (
                <div
                  className={`p-2.5 rounded-xl border text-xs leading-snug ${
                    feedback.type === 'success'
                      ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-200'
                      : 'bg-red-950/60 border-red-500/60 text-red-200'
                  }`}
                >
                  {feedback.type === 'success' ? '✅ ' : '⚠️ '}
                  {feedback.text}
                </div>
              )}

              <button
                type="button"
                disabled={
                  submitting ||
                  cart.length === 0 ||
                  selectedPlayerIds.length === 0 ||
                  insufficientPlayers.length > 0
                }
                onClick={handleAssign}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:from-neutral-800 disabled:to-neutral-800 disabled:text-neutral-500 disabled:cursor-not-allowed text-black font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg transition-all active:scale-[0.99] cursor-pointer"
              >
                {submitting
                  ? '⏳ Asignando...'
                  : `🎁 Asignar ${cartStats.totalUnits} objeto${cartStats.totalUnits === 1 ? '' : 's'} a ${selectedPlayerIds.length} jugador${selectedPlayerIds.length === 1 ? '' : 'es'}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
