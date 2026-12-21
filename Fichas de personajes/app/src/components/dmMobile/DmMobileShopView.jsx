import React, { useEffect, useState, useCallback } from 'react';
import {
  fetchShopVendors,
  mutateShopVendor,
  fetchShopItems,
  mutateShopItem,
  transferShopItems,
  giveShopItem,
  setShopHaggle,
  fetchBank,
  setBankVault,
  uploadTiendaImage,
  approveSellRequest,
  rejectSellRequest
} from './dmMobileApi';
import { COIN_KEYS } from '../../utils/characterSchema';

const RARITIES = ['Común', 'Poco común', 'Raro', 'Muy raro', 'Legendario', 'Artefacto'];
const COINS = ['ppt', 'po', 'pe', 'pp', 'pc'];

export default function DmMobileShopView({
  players,
  groups,
  sellRequests = [],
  onRefreshSellRequests,
  onRefreshPlayers,
  onToast
}) {
  const [subTab, setSubTab] = useState('vendors'); // 'vendors' | 'items' | 'sales' | 'bank'
  const [salesEdits, setSalesEdits] = useState({});
  const [salesBusyId, setSalesBusyId] = useState(null);
  const [vendors, setVendors] = useState([]);
  const [haggle, setHaggle] = useState(0);
  const [selectedVendorKey, setSelectedVendorKey] = useState('');
  const [items, setItems] = useState([]);
  const [itemSearch, setItemSearch] = useState('');
  const [loading, setLoading] = useState(false);

  // Vendor modal state
  const [vendorForm, setVendorForm] = useState(null); // { mode: 'create'|'edit', vendorKey, name, title, isBlocked, image }
  // Item modal state
  const [itemForm, setItemForm] = useState(null); // { mode: 'create'|'edit', id, name, priceNum, priceCoin, rarity, category, desc, image }
  // Give item modal state
  const [giveTargetItem, setGiveTargetItem] = useState(null);
  const [giveVariantIndex, setGiveVariantIndex] = useState(0);
  const [givePlayerIds, setGivePlayerIds] = useState([]);
  const [giveQty, setGiveQty] = useState(1);
  const [giveCharge, setGiveCharge] = useState(false);
  const [selectedVariants, setSelectedVariants] = useState({});
  // Transfer item modal state
  const [transferModal, setTransferModal] = useState(null); // { item, targetVendorKey }
  // Item image lightbox state
  const [previewImage, setPreviewImage] = useState(null); // { url, name, meta }

  // Bank state
  const [bankGroup, setBankGroup] = useState('Grupo Principal');
  const [vaultForm, setVaultForm] = useState({ ppt: 0, po: 0, pe: 0, pp: 0, pc: 0 });
  const [transactions, setTransactions] = useState([]);

  const loadVendors = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchShopVendors();
      const list = data.vendors || [];
      setVendors(list);
      setHaggle(Number(data.haggleModifier) || 0);
      setSelectedVendorKey((prev) => (prev && list.some((v) => v.key === prev) ? prev : (list[0]?.key || '')));
    } catch (err) {
      onToast(err.message || 'Error al cargar tiendas', 'error');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  const loadVendorItems = useCallback(async (vKey, q = '') => {
    if (!vKey) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchShopItems(vKey, q);
      setItems(data.items || []);
    } catch (err) {
      onToast(err.message || 'Error al cargar objetos', 'error');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  const loadBank = useCallback(async (grp) => {
    try {
      const data = await fetchBank(grp);
      setVaultForm(data.vault || { ppt: 0, po: 0, pe: 0, pp: 0, pc: 0 });
      setTransactions(data.transactions || []);
    } catch (err) {
      onToast(err.message || 'Error al cargar bote común', 'error');
    }
  }, [onToast]);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  useEffect(() => {
    if (subTab === 'items' && selectedVendorKey) {
      loadVendorItems(selectedVendorKey, itemSearch);
    }
  }, [subTab, selectedVendorKey, itemSearch, loadVendorItems]);

  useEffect(() => {
    if (subTab === 'bank') {
      loadBank(bankGroup);
    }
  }, [subTab, bankGroup, loadBank]);

  const handleToggleBlock = async (v) => {
    try {
      const res = await mutateShopVendor({ action: 'toggleBlock', vendorKey: v.key });
      if (res.vendor) {
        setVendors((prev) => prev.map((x) => (x.key === v.key ? res.vendor : x)));
        onToast(`${res.vendor.name}: ${res.vendor.isBlocked ? 'Bloqueado' : 'Disponible'}`);
      }
    } catch (err) {
      onToast(err.message || 'No se pudo cambiar bloqueo', 'error');
    }
  };

  const handleSaveVendor = async (e) => {
    e.preventDefault();
    if (!vendorForm) return;
    try {
      const payload = {
        action: vendorForm.mode,
        vendorKey: vendorForm.vendorKey,
        name: vendorForm.name,
        title: vendorForm.title,
        isBlocked: vendorForm.isBlocked,
        ...(vendorForm.image !== undefined ? { image: vendorForm.image } : {})
      };
      const res = await mutateShopVendor(payload);
      if (res.vendor) {
        await loadVendors();
        setSelectedVendorKey(res.vendor.key);
        setVendorForm(null);
        onToast(`Vendedor ${res.vendor.name} guardado`);
      }
    } catch (err) {
      onToast(err.message || 'Error al guardar vendedor', 'error');
    }
  };

  const handleDeleteVendor = async (v) => {
    if (!window.confirm(`¿Eliminar vendedor "${v.name}" y todo su catálogo?`)) return;
    try {
      await mutateShopVendor({ action: 'delete', vendorKey: v.key });
      await loadVendors();
      onToast(`Vendedor ${v.name} eliminado`);
    } catch (err) {
      onToast(err.message || 'No se pudo eliminar vendedor', 'error');
    }
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (!itemForm || !selectedVendorKey) return;
    try {
      await mutateShopItem({
        action: itemForm.mode,
        vendorKey: selectedVendorKey,
        item: {
          id: itemForm.id,
          name: itemForm.name,
          priceNum: Array.isArray(itemForm.variants) && itemForm.variants.length > 0
            ? (Number(itemForm.variants[0].priceNum) || 0)
            : (Number(itemForm.priceNum) || 0),
          priceCoin: Array.isArray(itemForm.variants) && itemForm.variants.length > 0
            ? (itemForm.variants[0].priceCoin || 'po')
            : (itemForm.priceCoin || 'po'),
          rarity: itemForm.rarity || 'Común',
          category: itemForm.category || 'Equipamiento',
          desc: itemForm.desc || '',
          ...(Array.isArray(itemForm.variants) && itemForm.variants.length > 1 ? { variants: itemForm.variants } : {}),
          ...(itemForm.image !== undefined ? { image: itemForm.image } : {})
        }
      });
      setItemForm(null);
      await loadVendorItems(selectedVendorKey, itemSearch);
      await loadVendors();
      onToast(`Objeto "${itemForm.name}" guardado`);
    } catch (err) {
      onToast(err.message || 'Error al guardar objeto', 'error');
    }
  };

  const handleDeleteItem = async (item) => {
    if (!window.confirm(`¿Eliminar "${item.name}" de la tienda?`)) return;
    try {
      await mutateShopItem({ action: 'delete', vendorKey: selectedVendorKey, item: { id: item.id } });
      await loadVendorItems(selectedVendorKey, itemSearch);
      await loadVendors();
      onToast(`${item.name} eliminado`);
    } catch (err) {
      onToast(err.message || 'Error al eliminar objeto', 'error');
    }
  };

  const handleTransferConfirm = async (action) => {
    if (!transferModal || !transferModal.item || !transferModal.targetVendorKey || !selectedVendorKey) return;
    const { item, targetVendorKey } = transferModal;
    const targetVendor = vendors.find((v) => v.key === targetVendorKey);
    try {
      await transferShopItems({
        action,
        vendorKey: selectedVendorKey,
        targetVendorKey,
        itemIds: [item.id]
      });
      setTransferModal(null);
      await loadVendorItems(selectedVendorKey, itemSearch);
      await loadVendors();
      onToast(
        `${action === 'move' ? 'Movido' : 'Copiado'} "${item.name}" → ${targetVendor?.name || targetVendorKey}`
      );
    } catch (err) {
      onToast(err.message || 'Error al transferir objeto', 'error');
    }
  };

  const handleGiveConfirm = async () => {
    if (!giveTargetItem || givePlayerIds.length === 0) return;
    try {
      const hasVars = Array.isArray(giveTargetItem.variants) && giveTargetItem.variants.length > 1;
      const chosenVar = hasVars ? (giveTargetItem.variants[giveVariantIndex] || giveTargetItem.variants[0]) : null;
      const res = await giveShopItem({
        vendorKey: selectedVendorKey,
        itemId: giveTargetItem.id,
        playerIds: givePlayerIds,
        quantity: giveQty,
        chargePlayer: giveCharge,
        ...(chosenVar ? { variantKey: chosenVar.key, variantIndex: giveVariantIndex } : {})
      });
      setGiveTargetItem(null);
      setGivePlayerIds([]);
      setGiveQty(1);
      onRefreshPlayers?.();
      onToast(`Entregado ${res.qty}x ${res.itemName} a ${res.updatedPlayers?.length || 1} jugador(es)`);
    } catch (err) {
      onToast(err.message || 'Error al entregar objeto', 'error');
    }
  };

  const handleHaggleSave = async (val) => {
    const next = Math.max(-90, Math.min(200, Number(val) || 0));
    setHaggle(next);
    try {
      await setShopHaggle(next);
      onToast(`Regateo global: ${next >= 0 ? '+' : ''}${next}%`);
    } catch (err) {
      onToast(err.message || 'Error al actualizar regateo', 'error');
    }
  };

  const handleBankSave = async (e) => {
    e.preventDefault();
    try {
      await setBankVault({ group: bankGroup, vault: vaultForm });
      await loadBank(bankGroup);
      onToast(`Bote común (${bankGroup}) actualizado`);
    } catch (err) {
      onToast(err.message || 'Error al guardar bote común', 'error');
    }
  };

  const pendingSales = sellRequests.filter((r) => r && r.status === 'pending');
  const resolvedSales = sellRequests.filter((r) => r && r.status !== 'pending').slice(0, 10);

  const handleApproveSale = async (reqItem) => {
    if (!reqItem || salesBusyId) return;
    setSalesBusyId(reqItem.id);
    const edit = salesEdits[reqItem.id] || {
      priceNum: reqItem.priceNum,
      priceCoin: reqItem.priceCoin || 'po',
      reason: ''
    };
    try {
      const res = await approveSellRequest(reqItem.id, {
        priceNum: Number(edit.priceNum),
        priceCoin: edit.priceCoin
      });
      await onRefreshSellRequests?.();
      onRefreshPlayers?.();
      onToast(`Venta aceptada: ${reqItem.playerName} recibe +${res.earnedFormatted}`);
    } catch (err) {
      onToast(err.message || 'Error al aceptar venta', 'error');
    } finally {
      setSalesBusyId(null);
    }
  };

  const handleRejectSale = async (reqItem) => {
    if (!reqItem || salesBusyId) return;
    setSalesBusyId(reqItem.id);
    const edit = salesEdits[reqItem.id] || {};
    try {
      await rejectSellRequest(reqItem.id, edit.reason || '');
      await onRefreshSellRequests?.();
      onToast(`Venta rechazada: ${reqItem.itemName}`);
    } catch (err) {
      onToast(err.message || 'Error al rechazar venta', 'error');
    } finally {
      setSalesBusyId(null);
    }
  };

  return (
    <div className="space-y-3 pb-24">
      <div className="grid grid-cols-4 gap-1 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
        {[
          { id: 'vendors', label: '🏪 Tiendas' },
          { id: 'items', label: '🏷️ Objetos' },
          { id: 'sales', label: '⚖️ Ventas', badge: pendingSales.length },
          { id: 'bank', label: '💰 Bote' }
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`py-2 px-1 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 ${
              subTab === t.id ? 'bg-amber-600 text-black' : 'text-zinc-300'
            }`}
          >
            <span className="truncate">{t.label}</span>
            {t.badge > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[9px] font-black leading-none shrink-0">
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {subTab === 'vendors' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400 font-semibold">{vendors.length} vendedores</span>
            <button
              type="button"
              onClick={() => setVendorForm({ mode: 'create', name: '', title: '', isBlocked: false, image: '' })}
              className="px-3 py-1.5 rounded-xl bg-amber-600 text-black font-bold text-xs"
            >
              + Nuevo Vendedor
            </button>
          </div>

          {vendors.map((v) => (
            <div key={v.key} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 flex items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedVendorKey(v.key);
                  setSubTab('items');
                }}
                className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
              >
                {v.imageUrl ? (
                  <img src={v.imageUrl} alt={v.name} className="w-12 h-12 rounded-xl object-cover object-top border border-amber-500/30 shrink-0" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center text-lg shrink-0">🏪</div>
                )}
                <div className="min-w-0">
                  <div className="font-bold text-sm text-white truncate">{v.name}</div>
                  <div className="text-[11px] text-zinc-400 truncate">{v.title || 'Comerciante'} • {v.itemCount} obj.</div>
                </div>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleBlock(v)}
                  className={`px-2 py-1.5 rounded-lg text-xs font-bold border ${
                    v.isBlocked
                      ? 'bg-red-950/60 border-red-500/40 text-red-300'
                      : 'bg-emerald-950/50 border-emerald-500/30 text-emerald-300'
                  }`}
                  title={v.isBlocked ? 'Desbloquear vendedor' : 'Bloquear vendedor'}
                >
                  {v.isBlocked ? '🔒' : '🔓'}
                </button>
                <button
                  type="button"
                  onClick={() => setVendorForm({ mode: 'edit', vendorKey: v.key, name: v.name, title: v.title, isBlocked: v.isBlocked })}
                  className="px-2 py-1.5 rounded-lg bg-zinc-800 text-xs"
                  title="Editar"
                >
                  ✏️
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteVendor(v)}
                  className="px-2 py-1.5 rounded-lg bg-zinc-800 text-red-400 text-xs"
                  title="Eliminar"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'items' && (
        <div className="space-y-2.5">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 space-y-2">
            <div className="flex gap-2">
              <select
                value={selectedVendorKey}
                onChange={(e) => setSelectedVendorKey(e.target.value)}
                className="flex-1 bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-2 text-sm text-white font-semibold"
              >
                {vendors.map((v) => (
                  <option key={v.key} value={v.key}>
                    {v.isBlocked ? '🔒 ' : ''}{v.name} ({v.itemCount})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!selectedVendorKey}
                onClick={() =>
                  setItemForm({
                    mode: 'create',
                    name: '',
                    priceNum: 10,
                    priceCoin: 'po',
                    rarity: 'Común',
                    category: 'Equipamiento',
                    desc: ''
                  })
                }
                className="px-3 py-2 rounded-xl bg-amber-600 text-black font-bold text-xs shrink-0 disabled:opacity-50"
              >
                + Objeto
              </button>
            </div>
            <input
              type="search"
              placeholder="Buscar objeto por nombre, rareza o categoría..."
              value={itemSearch}
              onChange={(e) => setItemSearch(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>

          {loading && <div className="text-center text-xs text-zinc-400 py-4">Cargando catálogo...</div>}

          <div className="space-y-2">
            {items.map((item) => {
              const variants = Array.isArray(item.variants) && item.variants.length > 1 ? item.variants : [];
              const vIdx = variants.length > 0 ? Math.min(variants.length - 1, Math.max(0, selectedVariants[item.id] ?? 0)) : -1;
              const activeVar = vIdx >= 0 ? variants[vIdx] : null;
              const displayPriceNum = activeVar ? activeVar.priceNum : item.priceNum;
              const displayPriceCoin = activeVar ? (activeVar.priceCoin || 'po') : (item.priceCoin || 'po');
              const displayRarity = activeVar ? activeVar.rarity : item.rarity;
              const displayDesc = activeVar ? (activeVar.desc || item.desc) : item.desc;
              return (
              <div key={item.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 space-y-2">
                <div className="flex items-start gap-2.5">
                  {item.imageUrl ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewImage({
                          url: item.imageUrl,
                          name: activeVar ? activeVar.itemName : item.name,
                          meta: `${displayPriceNum} ${String(displayPriceCoin).toUpperCase()} • ${displayRarity}`
                        })
                      }
                      className="shrink-0 rounded-xl overflow-hidden border border-zinc-700 hover:border-amber-400/70 transition cursor-zoom-in"
                      title="Ampliar imagen"
                    >
                      <img src={item.imageUrl} alt={item.name} className="w-12 h-12 object-cover block" />
                    </button>
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center text-lg shrink-0">🏷️</div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm text-white truncate">{item.name}</div>
                    <div className="text-xs text-amber-300 font-semibold">
                      {displayPriceNum} {String(displayPriceCoin).toUpperCase()}
                      <span className="ml-2 text-zinc-400 font-normal">{displayRarity} • {item.category}</span>
                    </div>
                    {displayDesc && <div className="text-[11px] text-zinc-400 line-clamp-2 mt-0.5">{displayDesc}</div>}
                  </div>
                </div>
                {variants.length > 0 && (
                  <div className="bg-zinc-950/90 border border-amber-500/35 rounded-xl px-2.5 py-2 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      ✨ Rareza / Variante ({variants.length})
                    </div>
                    <select
                      value={vIdx}
                      onChange={(e) =>
                        setSelectedVariants((prev) => ({
                          ...prev,
                          [item.id]: parseInt(e.target.value, 10) || 0
                        }))
                      }
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs text-white font-semibold"
                    >
                      {variants.map((v, idx) => (
                        <option key={v.key || idx} value={idx}>
                          {v.label} — {v.priceNum} {String(v.priceCoin || 'po').toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-zinc-800">
                  <button
                    type="button"
                    onClick={() => {
                      setGiveTargetItem(item);
                      setGiveVariantIndex(vIdx >= 0 ? vIdx : 0);
                      setGivePlayerIds(players[0] ? [players[0].id] : []);
                      setGiveQty(1);
                      setGiveCharge(false);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-700/30 border border-emerald-500/40 text-emerald-200 text-xs font-bold"
                  >
                    🎁 {variants.length > 0 ? `Dar (${displayRarity})` : 'Dar / Vender'}
                  </button>
                  <button
                    type="button"
                    disabled={vendors.length < 2}
                    onClick={() => {
                      const firstOther = vendors.find((v) => v.key !== selectedVendorKey);
                      setTransferModal({ item, targetVendorKey: firstOther?.key || '' });
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-600/20 border border-amber-500/40 text-amber-200 text-xs font-bold disabled:opacity-40"
                    title="Mover o copiar a otro vendedor"
                  >
                    ⇄ Mover
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setItemForm({
                        mode: 'edit',
                        id: item.id,
                        name: item.name,
                        priceNum: item.priceNum,
                        priceCoin: item.priceCoin,
                        rarity: item.rarity,
                        category: item.category,
                        desc: item.desc,
                        variants: variants.length > 0 ? variants.map((v) => ({ ...v })) : null
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-zinc-800 text-xs font-bold"
                  >
                    ✏️ Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item)}
                    className="px-2.5 py-1.5 rounded-lg bg-zinc-800 text-red-400 text-xs"
                  >
                    🗑️
                  </button>
                </div>
              </div>
              );
            })}
            {!loading && items.length === 0 && (
              <div className="text-center text-xs text-zinc-500 py-8">Este vendedor no tiene objetos con ese filtro.</div>
            )}
          </div>
        </div>
      )}

      {subTab === 'sales' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Ventas Pendientes ({pendingSales.length})
            </span>
            <button
              type="button"
              onClick={() => onRefreshSellRequests?.()}
              className="px-2.5 py-1 rounded-lg bg-zinc-800 text-xs text-zinc-300"
            >
              🔄 Actualizar
            </button>
          </div>

          {pendingSales.length === 0 && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 text-center text-xs text-zinc-400">
              No hay solicitudes de venta pendientes ahora mismo.
            </div>
          )}

          {pendingSales.map((reqItem) => {
            const edit = salesEdits[reqItem.id] || {
              priceNum: reqItem.priceNum,
              priceCoin: reqItem.priceCoin || 'po',
              reason: ''
            };
            const busy = salesBusyId === reqItem.id;
            return (
              <div key={reqItem.id} className="bg-zinc-900 border border-amber-500/50 rounded-2xl p-3 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  {reqItem.itemImage ? (
                    <img
                      src={reqItem.itemImage}
                      alt={reqItem.itemName}
                      className="w-12 h-12 rounded-xl object-cover border border-zinc-700 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center text-lg shrink-0">
                      🎒
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm text-amber-300 truncate">
                      {reqItem.itemQty}x {reqItem.itemName}
                    </div>
                    <div className="text-xs text-zinc-300 truncate">
                      <strong className="text-white">{reqItem.playerName}</strong>
                      {reqItem.vendorName ? ` • ${reqItem.vendorName}` : ''}
                    </div>
                    <div className="text-[11px] text-emerald-400 font-semibold">
                      Propuesto: {reqItem.priceFormatted}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={edit.priceNum}
                    onChange={(e) =>
                      setSalesEdits((prev) => ({
                        ...prev,
                        [reqItem.id]: { ...edit, priceNum: e.target.value }
                      }))
                    }
                    className="bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-2 text-sm text-white text-center"
                  />
                  <select
                    value={edit.priceCoin}
                    onChange={(e) =>
                      setSalesEdits((prev) => ({
                        ...prev,
                        [reqItem.id]: { ...edit, priceCoin: e.target.value }
                      }))
                    }
                    className="bg-zinc-950 border border-zinc-700 rounded-xl px-2 py-2 text-xs text-white uppercase"
                  >
                    {COINS.map((c) => (
                      <option key={c} value={c}>{c.toUpperCase()}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Motivo..."
                    value={edit.reason || ''}
                    onChange={(e) =>
                      setSalesEdits((prev) => ({
                        ...prev,
                        [reqItem.id]: { ...edit, reason: e.target.value }
                      }))
                    }
                    className="bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-2 text-xs text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleRejectSale(reqItem)}
                    className="py-2 rounded-xl bg-red-950/70 border border-red-500/50 text-red-200 font-bold text-xs disabled:opacity-50"
                  >
                    ❌ Rechazar
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleApproveSale(reqItem)}
                    className="py-2 rounded-xl bg-emerald-600 text-black font-black text-xs disabled:opacity-50"
                  >
                    ✅ Aceptar Venta
                  </button>
                </div>
              </div>
            );
          })}

          {resolvedSales.length > 0 && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Historial reciente
              </div>
              {resolvedSales.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-2 text-xs text-zinc-300 border-b border-zinc-800/70 pb-1 last:border-0">
                  <span className="truncate">
                    <strong className="text-white">{r.playerName}</strong> — {r.itemQty}x {r.itemName} ({r.finalPriceFormatted || r.priceFormatted})
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      r.status === 'approved'
                        ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/40'
                        : r.status === 'rejected'
                        ? 'bg-red-950/60 text-red-300 border border-red-500/40'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {r.status === 'approved' ? 'Aceptada' : r.status === 'rejected' ? 'Rechazada' : 'Cancelada'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'bank' && (
        <div className="space-y-3">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">Regateo Global en Tiendas</span>
              <span className="text-sm font-black text-white">{haggle >= 0 ? '+' : ''}{haggle}%</span>
            </div>
            <input
              type="range"
              min="-50"
              max="100"
              step="5"
              value={haggle}
              onChange={(e) => setHaggle(Number(e.target.value))}
              onMouseUp={(e) => handleHaggleSave(e.target.value)}
              onTouchEnd={(e) => handleHaggleSave(e.target.value)}
              className="w-full accent-amber-500"
            />
            <div className="grid grid-cols-4 gap-1.5">
              {[-25, 0, 25, 50].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleHaggleSave(val)}
                  className={`py-1.5 rounded-lg text-xs font-bold border ${
                    haggle === val
                      ? 'bg-amber-600 border-amber-500 text-black'
                      : 'bg-zinc-950 border-zinc-700 text-zinc-300'
                  }`}
                >
                  {val > 0 ? `+${val}%` : `${val}%`}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleBankSave} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">Bote Común</span>
              <select
                value={bankGroup}
                onChange={(e) => setBankGroup(e.target.value)}
                className="bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-1 text-xs text-white"
              >
                {Array.from(new Set(['Grupo Principal', ...groups])).map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {COIN_KEYS.map((c) => (
                <label key={c} className="bg-zinc-950 border border-zinc-800 rounded-lg p-2 flex flex-col items-center">
                  <span className="text-[10px] font-bold text-amber-400 uppercase">{c}</span>
                  <input
                    type="number"
                    min="0"
                    value={vaultForm[c] ?? 0}
                    onChange={(e) => setVaultForm({ ...vaultForm, [c]: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                    className="mt-1 w-full bg-zinc-900 border border-zinc-700 rounded py-1 text-center text-sm font-bold text-white"
                  />
                </label>
              ))}
            </div>
            <button type="submit" className="w-full py-2 rounded-xl bg-emerald-600 text-black font-bold text-xs">
              💾 Guardar Bote Común
            </button>
          </form>

          {transactions.length > 0 && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">Últimos Movimientos</div>
              {transactions.slice(0, 8).map((tx) => (
                <div key={tx.id} className="text-xs text-zinc-300 border-b border-zinc-800/70 pb-1 last:border-0">
                  {tx.text || `${tx.playerName || 'Grupo'}: ${tx.itemsSummary || `${tx.amount} ${tx.coin || ''}`}`}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Vendor Modal */}
      {vendorForm && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form onSubmit={handleSaveVendor} className="w-full max-w-sm bg-zinc-900 border border-amber-500/40 rounded-2xl p-4 space-y-3">
            <h3 className="font-bold text-base text-amber-300">
              {vendorForm.mode === 'create' ? 'Nuevo Vendedor' : 'Editar Vendedor'}
            </h3>
            <input
              type="text"
              placeholder="Nombre del vendedor"
              value={vendorForm.name}
              onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
              required
            />
            <input
              type="text"
              placeholder="Título o especialidad (ej: Herrero Enano)"
              value={vendorForm.title}
              onChange={(e) => setVendorForm({ ...vendorForm, title: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
            />
            <label className="flex items-center gap-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={Boolean(vendorForm.isBlocked)}
                onChange={(e) => setVendorForm({ ...vendorForm, isBlocked: e.target.checked })}
                className="w-4 h-4 accent-amber-500"
              />
              Tienda bloqueada para jugadores
            </label>
            <label className="block text-xs text-zinc-400">
              Imagen del vendedor (opcional)
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    const imgPath = await uploadTiendaImage(f, 'Fotos vendedores');
                    setVendorForm((prev) => ({ ...prev, image: imgPath }));
                    onToast('Imagen subida');
                  } catch (err) {
                    onToast(err.message || 'Error al subir imagen', 'error');
                  }
                }}
                className="mt-1 w-full text-xs text-zinc-300"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setVendorForm(null)} className="px-3 py-2 rounded-xl bg-zinc-800 text-xs font-bold">
                Cancelar
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-amber-600 text-black text-xs font-bold">
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Item Modal */}
      {itemForm && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSaveItem} className="w-full max-w-sm bg-zinc-900 border border-amber-500/40 rounded-2xl p-4 space-y-2.5">
            <h3 className="font-bold text-base text-amber-300">
              {itemForm.mode === 'create' ? 'Nuevo Objeto en Tienda' : 'Editar Objeto'}
            </h3>
            <input
              type="text"
              placeholder="Nombre del objeto"
              value={itemForm.name}
              onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min="0"
                step="0.5"
                value={itemForm.priceNum}
                onChange={(e) => setItemForm({ ...itemForm, priceNum: e.target.value })}
                className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
              />
              <select
                value={itemForm.priceCoin}
                onChange={(e) => setItemForm({ ...itemForm, priceCoin: e.target.value })}
                className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white uppercase"
              >
                {COINS.map((c) => <option key={c} value={c}>{c.toUpperCase()}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={itemForm.rarity}
                onChange={(e) => setItemForm({ ...itemForm, rarity: e.target.value })}
                className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white"
              >
                {RARITIES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <input
                type="text"
                placeholder="Categoría"
                value={itemForm.category}
                onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <textarea
              rows={3}
              placeholder="Descripción..."
              value={itemForm.desc}
              onChange={(e) => setItemForm({ ...itemForm, desc: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white"
            />
            {Array.isArray(itemForm.variants) && itemForm.variants.length > 1 && (
              <div className="bg-zinc-950/90 border border-amber-500/35 rounded-xl p-2.5 space-y-1.5 max-h-40 overflow-y-auto">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Precios por rareza
                </div>
                {itemForm.variants.map((v, vIdx) => (
                  <div key={v.key || vIdx} className="grid grid-cols-12 gap-1.5 items-center text-[11px]">
                    <span className="col-span-6 truncate text-zinc-300" title={v.label}>{v.label}</span>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={v.priceNum}
                      onChange={(e) =>
                        setItemForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((pv, i) =>
                            i === vIdx ? { ...pv, priceNum: Number(e.target.value) || 0 } : pv
                          )
                        }))
                      }
                      className="col-span-3 bg-zinc-900 border border-zinc-700 rounded px-1.5 py-1 text-white text-center"
                    />
                    <select
                      value={v.priceCoin || 'po'}
                      onChange={(e) =>
                        setItemForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((pv, i) =>
                            i === vIdx ? { ...pv, priceCoin: e.target.value } : pv
                          )
                        }))
                      }
                      className="col-span-3 bg-zinc-900 border border-zinc-700 rounded px-1 py-1 text-white uppercase"
                    >
                      {COINS.map((c) => <option key={c} value={c}>{c.toUpperCase()}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            )}
            <label className="block text-xs text-zinc-400">
              Imagen (opcional)
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    const imgPath = await uploadTiendaImage(f, 'Fotos');
                    setItemForm((prev) => ({ ...prev, image: imgPath }));
                    onToast('Imagen subida');
                  } catch (err) {
                    onToast(err.message || 'Error al subir imagen', 'error');
                  }
                }}
                className="mt-1 w-full text-xs text-zinc-300"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setItemForm(null)} className="px-3 py-2 rounded-xl bg-zinc-800 text-xs font-bold">
                Cancelar
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-amber-600 text-black text-xs font-bold">
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Transfer Modal */}
      {transferModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-zinc-900 border border-amber-500/40 rounded-2xl p-4 space-y-3">
            <h3 className="font-bold text-sm text-amber-300">⇄ Mover / Copiar: {transferModal.item.name}</h3>
            <label className="block text-xs text-zinc-400">
              Vendedor de destino
              <select
                value={transferModal.targetVendorKey}
                onChange={(e) => setTransferModal((prev) => ({ ...prev, targetVendorKey: e.target.value }))}
                className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
              >
                {vendors
                  .filter((v) => v.key !== selectedVendorKey)
                  .map((v) => (
                    <option key={v.key} value={v.key}>
                      {v.isBlocked ? '🔒 ' : ''}{v.name} ({v.itemCount} obj.)
                    </option>
                  ))}
              </select>
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setTransferModal(null)} className="px-3 py-2 rounded-xl bg-zinc-800 text-xs font-bold">
                Cancelar
              </button>
              <button
                type="button"
                disabled={!transferModal.targetVendorKey}
                onClick={() => handleTransferConfirm('copy')}
                className="px-3 py-2 rounded-xl bg-sky-600/30 border border-sky-400/50 text-sky-200 text-xs font-bold disabled:opacity-50"
              >
                📋 Copiar
              </button>
              <button
                type="button"
                disabled={!transferModal.targetVendorKey}
                onClick={() => handleTransferConfirm('move')}
                className="px-4 py-2 rounded-xl bg-amber-600 text-black text-xs font-bold disabled:opacity-50"
              >
                ⇄ Mover
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Give/Sell Modal */}
      {giveTargetItem && (() => {
        const giveVars = Array.isArray(giveTargetItem.variants) && giveTargetItem.variants.length > 1 ? giveTargetItem.variants : [];
        const activeGiveVar = giveVars.length > 0 ? (giveVars[giveVariantIndex] || giveVars[0]) : null;
        const chargePriceNum = activeGiveVar ? activeGiveVar.priceNum : giveTargetItem.priceNum;
        const chargePriceCoin = activeGiveVar ? (activeGiveVar.priceCoin || 'po') : (giveTargetItem.priceCoin || 'po');
        return (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-zinc-900 border border-emerald-500/40 rounded-2xl p-4 space-y-3">
            <h3 className="font-bold text-sm text-emerald-300">
              Entregar: {activeGiveVar ? activeGiveVar.itemName : giveTargetItem.name}
            </h3>
            {giveVars.length > 0 && (
              <label className="block text-xs text-amber-300 font-semibold space-y-1">
                <span>Rareza / Variante</span>
                <select
                  value={giveVariantIndex}
                  onChange={(e) => setGiveVariantIndex(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-zinc-950 border border-amber-500/50 rounded-xl px-2.5 py-2 text-xs text-white font-semibold"
                >
                  {giveVars.map((v, idx) => (
                    <option key={v.key || idx} value={idx}>
                      {v.label} — {v.priceNum} {String(v.priceCoin || 'po').toUpperCase()}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="max-h-48 overflow-y-auto space-y-1.5">
              {players.map((p) => {
                const checked = givePlayerIds.includes(p.id);
                return (
                  <label key={p.id} className="flex items-center justify-between bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs">
                    <span className="font-semibold text-white">{p.name} ({p.money?.po || 0} PO)</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setGivePlayerIds((prev) =>
                          prev.includes(p.id) ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                        )
                      }
                      className="w-4 h-4 accent-emerald-500"
                    />
                  </label>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-2 text-xs">
              <label className="flex items-center gap-2 text-zinc-300">
                <input
                  type="checkbox"
                  checked={giveCharge}
                  onChange={(e) => setGiveCharge(e.target.checked)}
                  className="w-4 h-4 accent-amber-500"
                />
                Cobrar precio ({chargePriceNum} {chargePriceCoin})
              </label>
              <input
                type="number"
                min="1"
                max="99"
                value={giveQty}
                onChange={(e) => setGiveQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-14 bg-zinc-950 border border-zinc-700 rounded-lg py-1 text-center text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setGiveTargetItem(null)} className="px-3 py-2 rounded-xl bg-zinc-800 text-xs font-bold">
                Cancelar
              </button>
              <button
                type="button"
                disabled={givePlayerIds.length === 0}
                onClick={handleGiveConfirm}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-black text-xs font-bold disabled:opacity-50"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Image Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4 gap-3"
          onClick={() => setPreviewImage(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewImage(null)}
            className="fixed top-4 right-4 w-10 h-10 rounded-full bg-zinc-900/90 border border-amber-500/50 text-amber-300 font-bold text-lg flex items-center justify-center"
            aria-label="Cerrar imagen"
          >
            ✕
          </button>
          <img
            src={previewImage.url}
            alt={previewImage.name}
            className="max-w-full max-h-[78vh] rounded-xl object-contain border border-amber-500/40 shadow-2xl"
          />
          <div className="text-center">
            <div className="text-base font-bold text-amber-300">{previewImage.name}</div>
            {previewImage.meta && <div className="text-xs text-zinc-300 mt-0.5">{previewImage.meta}</div>}
          </div>
        </div>
      )}
    </div>
  );
}
