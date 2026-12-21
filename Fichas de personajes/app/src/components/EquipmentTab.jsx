import { useState, useRef, useEffect, useMemo } from 'react';
import { LocalTextarea } from './SharedInputs';
import { resolveItemImageUrl } from '../utils/imageUtils';
import { getTheme } from '../utils/themeConfig';
import {
  buildEquipmentCatalogContext,
  parseEquippedSlots,
  isItemNameEquipped,
  getItemPassivePreview,
  reconcileEquipmentPassives
} from '../utils/equipmentPassivesHelper';

const SLOT_DEFINITIONS = [
  { id: 'casco', label: 'Casco', icon: '🪖' },
  { id: 'capa', label: 'Capa', icon: '🧥' },
  { id: 'pechera', label: 'Pechera / Armadura', icon: '🛡️' },
  { id: 'ropa', label: 'Ropa', icon: '🥋' },
  { id: 'amuleto', label: 'Amuleto / Collar', icon: '📿' },
  { id: 'guantes', label: 'Guantes', icon: '🧤' },
  { id: 'anillos', label: 'Anillos (5 máx)', icon: '💍' },
  { id: 'pierna', label: 'Piernas / Pantalón', icon: '👖' },
  { id: 'botas', label: 'Botas', icon: '👢' },
  { id: 'armas', label: 'Armas Principales / Secundarias', icon: '⚔️' },
  { id: 'mascotas', label: 'Mascotas / Familiares', icon: '🐾' }
];

let cachedCatalogCtx = null;
let catalogLoadPromise = null;

function loadEquipmentCatalogContext() {
  if (cachedCatalogCtx) return Promise.resolve(cachedCatalogCtx);
  if (!catalogLoadPromise) {
    catalogLoadPromise = Promise.all([
      fetch('/api/shop', { credentials: 'include' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/dnd/equipment-5e', { credentials: 'include' }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
    ])
      .then(([shopData, eqData]) => {
        cachedCatalogCtx = buildEquipmentCatalogContext({
          shopData: shopData || {},
          equipment5eItems: eqData?.items || []
        });
        return cachedCatalogCtx;
      })
      .finally(() => {
        catalogLoadPromise = null;
      });
  }
  return catalogLoadPromise;
}

export default function EquipmentTab({ player, updatePlayer, theme, tBorder, tText, isReadOnly = false, onOpenAssignEquipment = null }) {
  const slots = useMemo(() => player.equipamiento_slots || {}, [player.equipamiento_slots]);
  const inventory = (Array.isArray(player.inventory) ? player.inventory : [])
    .map(item => (typeof item === 'string' ? { name: item, qty: 1, desc: '', image: null } : item))
    .filter(item => item && item.name);
  const [selectedSlotForEquip, setSelectedSlotForEquip] = useState(null);
  const [attackAddedFeedback, setAttackAddedFeedback] = useState(null);
  const [catalogContext, setCatalogContext] = useState(cachedCatalogCtx);
  const [slotWarning, setSlotWarning] = useState(null);
  const feedbackTimerRef = useRef(null);
  const warnTimerRef = useRef(null);

  useEffect(() => {
    let alive = true;
    loadEquipmentCatalogContext().then((ctx) => {
      if (alive) setCatalogContext(ctx);
    });
    return () => {
      alive = false;
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      if (warnTimerRef.current) clearTimeout(warnTimerRef.current);
    };
  }, []);

  const passiveState = player.equipment_passive_state || null;
  const activeSummaryBadges = Array.isArray(passiveState?.activeSummaryBadges) ? passiveState.activeSummaryBadges : [];
  const situationalToggles = Array.isArray(passiveState?.situationalToggles) ? passiveState.situationalToggles : [];
  const equippedItemsMeta = passiveState?.equippedItemsMeta || {};

  const parsedSlots = useMemo(() => parseEquippedSlots(slots), [slots]);

  const showTempWarning = (msg) => {
    setSlotWarning(msg);
    if (warnTimerRef.current) clearTimeout(warnTimerRef.current);
    warnTimerRef.current = setTimeout(() => setSlotWarning(null), 3200);
  };

  const applyWithPassives = (nextPlayer) => {
    const ctx = catalogContext || cachedCatalogCtx || buildEquipmentCatalogContext({});
    updatePlayer(reconcileEquipmentPassives(nextPlayer, ctx));
  };

  const addItemToAttacks = (item) => {
    if (!item || !item.name) return;
    const currentAtks = Array.isArray(player.ataques) ? [...player.ataques] : [];
    const exists = currentAtks.some(a => (a.nombre || a.name || '').trim().toLowerCase() === item.name.trim().toLowerCase());
    if (!exists) {
      const descText = String(item.desc || '');
      const descMatch = descText.match(/(\d+d\d+(?:\s*[+-]\s*(?:\d+|FL|FUE|DES|CON|INT|SAB|CAR))?(?:\s+[a-záéíóúñ]+)?)/i);
      const damageFormula = descMatch ? descMatch[1].trim() : '1d8+FL';
      const profNum = parseInt(String(player.prof_bonus || '+2').replace(/[^0-9-]/g, ''), 10) || 2;
      const strScore = parseInt(player.atributos?.fuerza?.score ?? 10, 10);
      const dexScore = parseInt(player.atributos?.destreza?.score ?? 10, 10);
      const strMod = Math.floor(((Number.isFinite(strScore) ? strScore : 10) - 10) / 2);
      const dexMod = Math.floor(((Number.isFinite(dexScore) ? dexScore : 10) - 10) / 2);
      const isRangedOrFinesse = /arco|ballesta|honda|dardo|sutil|finesse|distancia/i.test(`${item.name} ${descText}`);
      const abMod = isRangedOrFinesse ? Math.max(strMod, dexMod) : strMod;
      const totalBonus = profNum + abMod;
      const bonus = totalBonus >= 0 ? `+${totalBonus}` : String(totalBonus);
      currentAtks.push({
        nombre: item.name,
        name: item.name,
        bono: bonus,
        bonus: bonus,
        dano: damageFormula,
        damage: damageFormula,
        type: 'Equipo'
      });
      updatePlayer({ ...player, ataques: currentAtks });
    }
    setAttackAddedFeedback(item.name);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => setAttackAddedFeedback(null), 2000);
  };

  const handleSlotChange = (slot, value) => {
    applyWithPassives({
      ...player,
      equipamiento_slots: {
        ...slots,
        [slot]: value
      }
    });
  };

  const equipItemInSlot = (slotId, itemName) => {
    const existingEntries = parsedSlots[slotId] || [];
    if (slotId === 'anillos' && existingEntries.length >= 5) {
      showTempWarning('Ya llevas el máximo de 5 anillos equipados. Quita uno antes de añadir otro.');
      return;
    }
    const currentVal = String(slots[slotId] || '').trim();
    const newVal = currentVal ? `${currentVal}\n• ${itemName}` : itemName;
    handleSlotChange(slotId, newVal);
    setSelectedSlotForEquip(null);
  };

  const unequipItemFromSlot = (slotId, entryIndex) => {
    const entries = parsedSlots[slotId] || [];
    const remaining = entries.filter((_, i) => i !== entryIndex);
    const nextVal = remaining
      .map((e, idx) => {
        const qtySuffix = e.qty > 1 ? ` x${e.qty}` : '';
        const text = `${e.name}${qtySuffix}`;
        return idx === 0 ? text : `• ${text}`;
      })
      .join('\n');
    handleSlotChange(slotId, nextVal);
  };

  const clearSlot = (slotId) => {
    handleSlotChange(slotId, '');
  };

  const toggleSituationalBonus = (toggleId) => {
    const curMap = (player.equipped_situational_active && typeof player.equipped_situational_active === 'object')
      ? { ...player.equipped_situational_active }
      : {};
    if (curMap[toggleId]) {
      delete curMap[toggleId];
    } else {
      curMap[toggleId] = true;
    }
    applyWithPassives({
      ...player,
      equipped_situational_active: curMap
    });
  };

  const tConf = getTheme(theme);
  const isLight = tConf.isLight;
  const optionStyle = isLight
    ? { backgroundColor: '#ffffff', color: '#1c1917' }
    : { backgroundColor: '#18181b', color: '#f4f4f5' };
  const optionClass = isLight
    ? 'bg-white text-stone-900 font-sans'
    : 'bg-neutral-900 text-neutral-100 font-sans';
  const panelBg = `${tConf.panelClass} ${tConf.accentBorderSubtle}`;

  const renderSlotCard = (slot, className = "") => {
    if (!slot) return null;
    const val = slots[slot.id] || '';
    const slotEntries = parsedSlots[slot.id] || [];
    const slotMeta = Array.isArray(equippedItemsMeta[slot.id]) ? equippedItemsMeta[slot.id] : [];

    return (
      <div key={slot.id} className={`flex flex-col border rounded-xl p-3 relative group transition-colors shadow-sm ${className} ${panelBg}`}>
        <div className="flex justify-between items-center mb-1.5 border-b border-current/10 pb-1">
          <label className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${tText}`}>
            <span>{slot.icon}</span>
            <span>{slot.label}</span>
          </label>
          <div className="flex items-center gap-1">
            {val && (
              <button
                type="button"
                onClick={() => clearSlot(slot.id)}
                className="text-[10px] text-red-400 hover:text-red-300 opacity-60 hover:opacity-100 px-1 py-0.5 cursor-pointer"
                title="Vaciar ranura"
              >
                ✕
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedSlotForEquip(selectedSlotForEquip === slot.id ? null : slot.id)}
              className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider transition-colors cursor-pointer ${selectedSlotForEquip === slot.id ? tConf.accentBg : tConf.accentSoftBg}`}
              title="Equipar objeto de la mochila"
            >
              + Equipar
            </button>
          </div>
        </div>

        {selectedSlotForEquip === slot.id && (
          <div className={`absolute top-10 left-2 right-2 z-50 p-2 rounded-lg border-2 ${tBorder} ${tConf.modalClass} shadow-xl text-left`}>
            <div className={`flex justify-between items-center mb-1 text-[11px] font-bold ${tText}`}>
              <span>Elegir de tu mochila:</span>
              <button type="button" onClick={() => setSelectedSlotForEquip(null)} className="opacity-65 hover:opacity-100 cursor-pointer">✕</button>
            </div>
            <div className="max-h-48 overflow-y-auto space-y-1 custom-scrollbar">
              {inventory.length === 0 ? (
                <div className="text-[10px] opacity-60 italic py-2 text-center">Tu mochila está vacía. ¡Compra objetos en la Tienda!</div>
              ) : (
                inventory.map((item, idx) => {
                  const preview = getItemPassivePreview(player, item, catalogContext);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => equipItemInSlot(slot.id, item.name)}
                      className={`w-full text-left text-xs p-1.5 rounded flex flex-col gap-0.5 transition-colors border cursor-pointer ${tConf.subPanelClass} ${tConf.accentHoverBorder}`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-medium">{item.name}</span>
                        <span className="text-[10px] opacity-65 flex-shrink-0">x{item.qty || 1}</span>
                      </div>
                      {preview && (
                        <span className="text-[10px] text-emerald-400 font-semibold truncate">
                          ✨ {preview}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Chips de objetos equipados con badge de pasiva y botón quitar */}
        {slotEntries.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-1.5">
            {slotEntries.map((entry, eIdx) => {
              const meta = slotMeta[eIdx];
              const badgeTxt = meta?.badge || '';
              return (
                <div
                  key={`${slot.id}-chip-${eIdx}`}
                  className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-md border max-w-full ${tConf.subPanelClass} ${tConf.accentBorderSubtle}`}
                >
                  <span className="font-semibold truncate max-w-[140px]" title={entry.name}>
                    {entry.name}{entry.qty > 1 ? ` x${entry.qty}` : ''}
                  </span>
                  {badgeTxt && (
                    <span className="text-[9px] text-emerald-400 font-bold whitespace-nowrap" title={badgeTxt}>
                      ({badgeTxt})
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => unequipItemFromSlot(slot.id, eIdx)}
                    className="text-red-400 hover:text-red-300 font-bold leading-none ml-0.5 cursor-pointer flex-shrink-0"
                    title={`Desequipar ${entry.name}`}
                  >
                    ✕
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <LocalTextarea
          value={val}
          onChange={(e) => handleSlotChange(slot.id, e.target.value)}
          className="flex-1 w-full bg-transparent resize-none focus:outline-none text-xs md:text-sm custom-scrollbar leading-relaxed min-h-[38px]"
          placeholder="Sin equipar..."
        />
      </div>
    );
  };

  return (
    <div className="p-4 md:p-8 mt-2 max-w-7xl mx-auto flex flex-col lg:flex-row gap-6">
      {/* Visual Doll Layout */}
      <div className="flex-1 space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <h2 className={`text-xl font-bold font-serif uppercase tracking-widest ${tText}`}>
            🛡️ Equipo Puesto
          </h2>
          <span className="text-xs opacity-65">Las pasivas se suman y quitan automáticamente al equipar</span>
        </div>

        {/* Resumen de Bonificadores y Pasivas Activas */}
        {(activeSummaryBadges.length > 0 || situationalToggles.length > 0 || slotWarning) && (
          <div className={`rounded-xl border p-3 shadow-sm space-y-2 ${panelBg}`}>
            {slotWarning && (
              <div className="text-xs font-semibold text-amber-300 bg-amber-500/15 border border-amber-500/40 rounded-lg px-2.5 py-1.5">
                ⚠️ {slotWarning}
              </div>
            )}

            {activeSummaryBadges.length > 0 && (
              <div className="space-y-1">
                <div className={`text-[11px] font-bold uppercase tracking-wider ${tText}`}>
                  ✨ Bonificadores de Equipo Activos
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeSummaryBadges.map((b, idx) => (
                    <span
                      key={idx}
                      className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400"
                    >
                      {b}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {situationalToggles.length > 0 && (
              <div className="space-y-1 pt-1 border-t border-current/10">
                <div className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                  ⚡ Pasivas Situacionales (activar cuando aplique)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {situationalToggles.map((tog) => (
                    <button
                      key={tog.id}
                      type="button"
                      onClick={() => toggleSituationalBonus(tog.id)}
                      className={`text-[11px] px-2.5 py-1 rounded-lg border font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                        tog.active
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-sm'
                          : `${tConf.subPanelClass} opacity-75 hover:opacity-100`
                      }`}
                      title={`${tog.itemName}: ${tog.label}`}
                    >
                      <span>{tog.active ? '✅' : '⬜'}</span>
                      <span className="font-bold">{tog.itemName}:</span>
                      <span>{tog.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Fila 1: Ropa, Casco, Mascotas */}
          {renderSlotCard(SLOT_DEFINITIONS.find(s => s.id === 'ropa'), "min-h-[120px]")}
          {renderSlotCard(SLOT_DEFINITIONS.find(s => s.id === 'casco'), "min-h-[120px]")}
          {renderSlotCard(SLOT_DEFINITIONS.find(s => s.id === 'mascotas'), "min-h-[120px]")}

          {/* Fila 2: Capa, Pechera, Amuleto */}
          {renderSlotCard(SLOT_DEFINITIONS.find(s => s.id === 'capa'), "min-h-[130px]")}
          {renderSlotCard(SLOT_DEFINITIONS.find(s => s.id === 'pechera'), "min-h-[130px]")}
          {renderSlotCard(SLOT_DEFINITIONS.find(s => s.id === 'amuleto'), "min-h-[130px]")}

          {/* Fila 3: Guantes, Pierna, Anillos */}
          {renderSlotCard(SLOT_DEFINITIONS.find(s => s.id === 'guantes'), "min-h-[130px]")}
          {renderSlotCard(SLOT_DEFINITIONS.find(s => s.id === 'pierna'), "min-h-[130px]")}
          {renderSlotCard(SLOT_DEFINITIONS.find(s => s.id === 'anillos'), "min-h-[130px]")}

          {/* Fila 4: Botas (centrado) */}
          <div className="md:col-start-2">
            {renderSlotCard(SLOT_DEFINITIONS.find(s => s.id === 'botas'), "min-h-[120px]")}
          </div>

          {/* Armas: col-span completa */}
          <div className="md:col-span-3 mt-2">
            {renderSlotCard(SLOT_DEFINITIONS.find(s => s.id === 'armas'), "min-h-[140px]")}
          </div>
        </div>
      </div>

      {/* Mochila / Inventario Lateral */}
      <div className={`w-full lg:w-80 rounded-xl p-4 border flex flex-col ${panelBg} shadow-sm max-h-[820px]`}>
        <div className="flex justify-between items-center mb-3 border-b border-current/10 pb-2 gap-2">
          <h3 className={`text-base font-bold font-serif uppercase tracking-wider flex items-center gap-2 ${tText}`}>
            🎒 Mochila ({inventory.length})
          </h3>
          {!isReadOnly && onOpenAssignEquipment && (
            <button
              type="button"
              onClick={() => onOpenAssignEquipment(player.id)}
              className={`text-[10px] px-2 py-1 rounded font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${tConf.accentBg} ${tConf.accentBgHover}`}
              title="Asignar equipamiento del catálogo D&D 5e (Solo DM)"
            >
              + Equipo 5e
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar pr-1">
          {inventory.length === 0 ? (
            <div className="text-center py-12 opacity-60 italic text-sm">
              Tu inventario está vacío.<br />
              <span className="text-xs opacity-75">Los objetos comprados en la Tienda aparecerán aquí automáticamente.</span>
            </div>
          ) : (
            inventory.map((item, idx) => {
              const equipped = isItemNameEquipped(slots, item.name);
              const passivePreview = getItemPassivePreview(player, item, catalogContext);
              return (
                <div
                  key={idx}
                  className={`rounded-lg p-2.5 border transition-colors flex flex-col gap-1.5 ${tConf.subPanelClass} ${tConf.accentHoverBorder} ${equipped ? 'ring-1 ring-emerald-500/40' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {item.image ? (
                        <img src={resolveItemImageUrl(item.image)} alt="" className={`w-8 h-8 rounded object-cover flex-shrink-0 border ${tConf.accentBorderSubtle}`} />
                      ) : (
                        <div className={`w-8 h-8 rounded flex items-center justify-center text-xs flex-shrink-0 border ${tConf.panelClass}`}>📦</div>
                      )}
                      <div className="min-w-0">
                        <div className="font-bold text-sm truncate">{item.name}</div>
                        <div className="flex flex-wrap items-center gap-1 mt-0.5">
                          {item.rarity && (
                            <span className={`text-[9px] px-1.5 py-0.2 rounded uppercase font-bold tracking-wider ${tConf.accentSoftBg}`}>
                              {item.rarity}
                            </span>
                          )}
                          {equipped && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 font-bold uppercase">
                              Equipado
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <span className={`text-xs font-mono font-bold px-1.5 py-0.5 rounded flex-shrink-0 ${tConf.accentSoftBg}`}>
                      x{item.qty || 1}
                    </span>
                  </div>

                  {passivePreview && (
                    <div className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 rounded px-1.5 py-0.5 leading-snug">
                      ✨ Al equipar: {passivePreview}
                    </div>
                  )}

                  {item.desc && (
                    <p className="text-[11px] opacity-75 line-clamp-2 leading-tight">
                      {item.desc}
                    </p>
                  )}

                  <div className="flex items-center gap-1 mt-1 pt-1 border-t border-current/10">
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          equipItemInSlot(e.target.value, item.name);
                          e.target.value = "";
                        }
                      }}
                      className={`flex-1 min-w-0 text-[11px] border rounded px-2 py-1 focus:outline-none cursor-pointer ${tConf.inputBgClass} ${isLight ? '[color-scheme:light]' : '[color-scheme:dark]'}`}
                    >
                      <option value="" disabled style={optionStyle} className={optionClass}>Equipar en ranura...</option>
                      {SLOT_DEFINITIONS.map(s => (
                        <option key={s.id} value={s.id} style={optionStyle} className={optionClass}>{s.icon} {s.label}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => addItemToAttacks(item)}
                      className={`text-[10px] px-2 py-1 rounded font-bold whitespace-nowrap transition-colors cursor-pointer ${tConf.accentSoftBg}`}
                      title="Añadir este objeto a Ataques y Conjuros"
                    >
                      {attackAddedFeedback === item.name ? '✓ Añadido' : '⚔️ A Ataques'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
