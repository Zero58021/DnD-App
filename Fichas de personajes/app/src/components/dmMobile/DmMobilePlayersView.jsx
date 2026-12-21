import React, { useMemo, useState, lazy, Suspense } from 'react';
import {
  updatePlayerRemote,
  createPlayerRemote,
  deletePlayerRemote,
  triggerGroupRest
} from './dmMobileApi';
import { ATTRIBUTE_KEYS, COIN_KEYS, normalizeCharacter } from '../../utils/characterSchema';
import { applyLevelUp } from '../../utils/levelUpHelper';

const AssignEquipmentModal = lazy(() => import('../AssignEquipmentModal'));

const ATTR_LABELS = {
  fuerza: 'FUE',
  destreza: 'DES',
  constitucion: 'CON',
  inteligencia: 'INT',
  sabiduria: 'SAB',
  carisma: 'CAR',
  belleza: 'BEL'
};

const COIN_LABELS = {
  ppt: 'PPT',
  po: 'PO',
  pe: 'PE',
  pp: 'PP',
  pc: 'PC'
};

function getModifierText(score) {
  const mod = Math.floor(((Number(score) || 10) - 10) / 2);
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

export default function DmMobilePlayersView({
  players,
  groups,
  onPlayersChange,
  onRefresh,
  onToast
}) {
  const [selectedGroup, setSelectedGroup] = useState('ALL');
  const [search, setSearch] = useState('');
  const [editingPlayer, setEditingPlayer] = useState(null);
  const [editorTab, setEditorTab] = useState('stats'); // 'stats' | 'money' | 'combat' | 'magic'
  const [savingId, setSavingId] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newCharName, setNewCharName] = useState('');
  const [newCharClass, setNewCharClass] = useState('Guerrero');
  const [newCharGroup, setNewCharGroup] = useState('Grupo Principal');
  const [newCharLevel, setNewCharLevel] = useState(1);
  const [assignModalPlayerId, setAssignModalPlayerId] = useState(null);
  const [newInvName, setNewInvName] = useState('');
  const [newInvQty, setNewInvQty] = useState(1);
  const [newAtk, setNewAtk] = useState({ nombre: '', bonificador: '+5', dano: '1d8+3' });

  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (players || []).filter((p) => {
      if (selectedGroup !== 'ALL' && (p.group || 'Grupo Principal') !== selectedGroup) {
        return false;
      }
      if (!q) return true;
      return (
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.clase || '').toLowerCase().includes(q) ||
        String(p.raza || '').toLowerCase().includes(q) ||
        String(p.owner || '').toLowerCase().includes(q)
      );
    });
  }, [players, selectedGroup, search]);

  const activeGroupForRest = selectedGroup === 'ALL' ? (groups[0] || 'Grupo Principal') : selectedGroup;

  const handleQuickHp = async (player, delta) => {
    const nextHp = Math.max(0, Math.min((parseInt(player.hp_max, 10) || 999) + 50, (parseInt(player.hp_current, 10) || 0) + delta));
    setSavingId(player.id);
    try {
      const res = await updatePlayerRemote(player.id, { hp_current: nextHp });
      if (res.player) {
        onPlayersChange((prev) => prev.map((x) => (x.id === player.id ? res.player : x)));
        if (editingPlayer?.id === player.id) setEditingPlayer(res.player);
      }
    } catch (err) {
      onToast(err.message || 'Error al ajustar vida', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const handleRest = async (type) => {
    try {
      await triggerGroupRest(type, activeGroupForRest);
      onToast(`${type === 'short' ? 'Descanso corto' : 'Descanso largo'} aplicado a ${activeGroupForRest}`);
      onRefresh?.();
    } catch (err) {
      onToast(err.message || 'Error al aplicar descanso', 'error');
    }
  };

  const openEditor = (p) => {
    setEditingPlayer(normalizeCharacter(p, { keepId: true }));
    setEditorTab('stats');
  };

  const saveEditorChanges = async () => {
    if (!editingPlayer) return;
    setSavingId(editingPlayer.id);
    try {
      const normalized = normalizeCharacter(editingPlayer, { keepId: true });
      const res = await updatePlayerRemote(editingPlayer.id, normalized);
      if (res.player) {
        onPlayersChange((prev) => prev.map((x) => (x.id === res.player.id ? res.player : x)));
        setEditingPlayer(res.player);
        onToast(`Ficha de ${res.player.name} guardada`);
      }
    } catch (err) {
      onToast(err.message || 'Error al guardar ficha', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const handleCreateCharacter = async (e) => {
    e.preventDefault();
    if (!newCharName.trim()) {
      onToast('Escribe un nombre para el personaje', 'error');
      return;
    }
    try {
      const created = await createPlayerRemote({
        name: newCharName.trim(),
        clase: newCharClass.trim() || 'Aventurero',
        group: newCharGroup || 'Grupo Principal',
        nivel: Math.max(1, Math.min(20, parseInt(newCharLevel, 10) || 1))
      });
      if (created?.id) {
        onPlayersChange((prev) => [...prev, created]);
        setShowCreateModal(false);
        setNewCharName('');
        onToast(`Personaje ${created.name} creado`);
      }
    } catch (err) {
      onToast(err.message || 'No se pudo crear el personaje', 'error');
    }
  };

  const handleDeleteCharacter = async (p) => {
    if (!window.confirm(`¿Eliminar permanentemente a "${p.name}"?`)) return;
    try {
      await deletePlayerRemote(p.id);
      onPlayersChange((prev) => prev.filter((x) => x.id !== p.id));
      if (editingPlayer?.id === p.id) setEditingPlayer(null);
      onToast(`${p.name} eliminado`);
    } catch (err) {
      onToast(err.message || 'No se pudo eliminar', 'error');
    }
  };

  if (editingPlayer) {
    const money = editingPlayer.money || { ppt: 0, po: 0, pe: 0, pp: 0, pc: 0 };
    const attrs = editingPlayer.atributos || {};
    const inv = Array.isArray(editingPlayer.inventory) ? editingPlayer.inventory : [];
    const atks = Array.isArray(editingPlayer.ataques) ? editingPlayer.ataques : [];
    const magic = editingPlayer.magic || {};
    const spellSlots = Array.isArray(magic.slots) ? magic.slots : [];

    return (
      <div className="space-y-3 pb-24">
        {/* Sticky editor bar */}
        <div className="sticky top-0 z-20 bg-zinc-950/95 backdrop-blur border-b border-amber-500/30 py-2.5 px-1 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setEditingPlayer(null)}
            className="px-3 py-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200"
          >
            ← Volver
          </button>
          <div className="min-w-0 text-center flex-1">
            <div className="font-bold text-sm text-amber-200 truncate">{editingPlayer.name}</div>
            <div className="text-[11px] text-zinc-400 truncate">
              Nv {editingPlayer.nivel} • {editingPlayer.clase || 'Sin clase'} • {editingPlayer.group || 'Grupo Principal'}
            </div>
          </div>
          <button
            type="button"
            disabled={savingId === editingPlayer.id}
            onClick={saveEditorChanges}
            className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-black font-bold text-xs disabled:opacity-50"
          >
            {savingId === editingPlayer.id ? 'Guardando...' : '💾 Guardar'}
          </button>
        </div>

        {/* Subtabs */}
        <div className="grid grid-cols-4 gap-1.5 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
          {[
            { id: 'stats', label: '📊 Stats' },
            { id: 'money', label: '💰 Equipo' },
            { id: 'combat', label: '⚔️ Combate' },
            { id: 'magic', label: '✨ Magia' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setEditorTab(t.id)}
              className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                editorTab === t.id
                  ? 'bg-amber-600 text-black'
                  : 'text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {editorTab === 'stats' && (
          <div className="space-y-3">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs text-zinc-400 block">
                  Nombre
                  <input
                    type="text"
                    value={editingPlayer.name || ''}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, name: e.target.value })}
                    className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-2 text-sm text-white"
                  />
                </label>
                <label className="text-xs text-zinc-400 block">
                  Grupo
                  <select
                    value={editingPlayer.group || 'Grupo Principal'}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, group: e.target.value })}
                    className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-2 text-sm text-white"
                  >
                    {Array.from(new Set(['Grupo Principal', ...groups, editingPlayer.group].filter(Boolean))).map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs text-zinc-400 block">
                  Clase
                  <input
                    type="text"
                    value={editingPlayer.clase || ''}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, clase: e.target.value })}
                    className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-2 text-sm text-white"
                  />
                </label>
                <label className="text-xs text-zinc-400 block">
                  Raza / Especie
                  <input
                    type="text"
                    value={editingPlayer.raza || ''}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, raza: e.target.value })}
                    className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-2 text-sm text-white"
                  />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-2 items-end">
                <label className="text-xs text-zinc-400 block">
                  Nivel
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={editingPlayer.nivel || 1}
                    onChange={(e) => {
                      const nextLvl = Math.max(1, Math.min(20, parseInt(e.target.value, 10) || 1));
                      setEditingPlayer(applyLevelUp(editingPlayer, nextLvl));
                    }}
                    className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-2 text-sm text-white font-bold text-center"
                  />
                </label>
                <label className="text-xs text-zinc-400 block">
                  CA
                  <input
                    type="number"
                    value={editingPlayer.ca ?? 10}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, ca: parseInt(e.target.value, 10) || 10 })}
                    className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-2 text-sm text-white font-bold text-center"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const nextLvl = Math.min(20, (parseInt(editingPlayer.nivel, 10) || 1) + 1);
                    setEditingPlayer(applyLevelUp(editingPlayer, nextLvl));
                  }}
                  className="py-2 rounded-lg bg-emerald-700/40 border border-emerald-500/40 text-emerald-200 text-xs font-bold"
                >
                  ⬆ Subir Nv
                </button>
              </div>
            </div>

            {/* HP & Speed */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <label className="text-xs text-red-400 block font-semibold">
                  PG Actual
                  <input
                    type="number"
                    value={editingPlayer.hp_current ?? 0}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, hp_current: parseInt(e.target.value, 10) || 0 })}
                    className="mt-1 w-full bg-zinc-950 border border-red-500/40 rounded-lg px-2 py-2 text-base font-bold text-center text-white"
                  />
                </label>
                <label className="text-xs text-zinc-400 block">
                  PG Máx
                  <input
                    type="number"
                    value={editingPlayer.hp_max ?? 10}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, hp_max: parseInt(e.target.value, 10) || 1 })}
                    className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-2 text-base font-bold text-center text-white"
                  />
                </label>
                <label className="text-xs text-cyan-400 block">
                  PG Temp
                  <input
                    type="number"
                    value={editingPlayer.hp_temp ?? 0}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, hp_temp: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                    className="mt-1 w-full bg-zinc-950 border border-cyan-500/30 rounded-lg px-2 py-2 text-base font-bold text-center text-white"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800">
                <div>
                  <div className="text-xs font-bold text-amber-300">Velocidad (pies)</div>
                  <div className="text-[11px] text-zinc-400">
                    🏃 {Math.floor((Number(editingPlayer.velocidad) || 30) / 5)} casillas por turno
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingPlayer({ ...editingPlayer, velocidad: Math.max(0, (parseInt(editingPlayer.velocidad, 10) || 30) - 5) })}
                    className="w-9 h-9 rounded-lg bg-zinc-800 border border-zinc-700 font-bold text-sm"
                  >
                    -5
                  </button>
                  <input
                    type="number"
                    step="5"
                    value={editingPlayer.velocidad ?? 30}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, velocidad: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                    className="w-16 bg-zinc-950 border border-amber-500/40 rounded-lg py-1.5 text-center font-bold text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setEditingPlayer({ ...editingPlayer, velocidad: (parseInt(editingPlayer.velocidad, 10) || 30) + 5 })}
                    className="w-9 h-9 rounded-lg bg-zinc-800 border border-zinc-700 font-bold text-sm"
                  >
                    +5
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-zinc-800">
                <label className="flex items-center gap-2 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={Boolean(editingPlayer.inspiracion)}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, inspiracion: e.target.checked })}
                    className="w-4 h-4 accent-amber-500"
                  />
                  Inspiración Heroica
                </label>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-zinc-400">Ki:</span>
                  <input
                    type="number"
                    min="0"
                    value={editingPlayer.ki_current ?? 0}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, ki_current: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                    className="w-12 bg-zinc-950 border border-zinc-700 rounded px-1.5 py-1 text-center text-white"
                  />
                  <span>/</span>
                  <input
                    type="number"
                    min="0"
                    value={editingPlayer.ki_max ?? 0}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, ki_max: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                    className="w-12 bg-zinc-950 border border-zinc-700 rounded px-1.5 py-1 text-center text-white"
                  />
                </div>
              </div>
            </div>

            {/* Attributes */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
              <div className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Atributos</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {ATTRIBUTE_KEYS.map((key) => {
                  const val = attrs[key] ?? 10;
                  return (
                    <div key={key} className="bg-zinc-950 border border-zinc-800 rounded-lg p-2 flex items-center justify-between">
                      <div>
                        <div className="text-[11px] font-bold text-amber-300">{ATTR_LABELS[key] || key}</div>
                        <div className="text-xs text-zinc-400">{getModifierText(val)}</div>
                      </div>
                      <input
                        type="number"
                        min="1"
                        max="30"
                        value={val}
                        onChange={(e) =>
                          setEditingPlayer({
                            ...editingPlayer,
                            atributos: { ...attrs, [key]: parseInt(e.target.value, 10) || 10 }
                          })
                        }
                        className="w-12 bg-zinc-900 border border-zinc-700 rounded py-1 text-center font-bold text-white"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {editorTab === 'money' && (
          <div className="space-y-3">
            {/* Money */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">Monedero</div>
              <div className="grid grid-cols-5 gap-1.5">
                {COIN_KEYS.map((c) => (
                  <label key={c} className="bg-zinc-950 border border-zinc-800 rounded-lg p-2 flex flex-col items-center">
                    <span className="text-[10px] font-bold text-amber-400">{COIN_LABELS[c]}</span>
                    <input
                      type="number"
                      min="0"
                      value={money[c] ?? 0}
                      onChange={(e) =>
                        setEditingPlayer({
                          ...editingPlayer,
                          money: { ...money, [c]: Math.max(0, parseInt(e.target.value, 10) || 0) }
                        })
                      }
                      className="mt-1 w-full bg-zinc-900 border border-zinc-700 rounded py-1 text-center text-sm font-bold text-white"
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Assign Compendium Equipment */}
            <button
              type="button"
              onClick={() => setAssignModalPlayerId(editingPlayer.id)}
              className="w-full py-2.5 rounded-xl bg-amber-600/20 border border-amber-500/40 text-amber-200 font-bold text-xs"
            >
              🎒 Asignar del Compendio 5e
            </button>

            {/* Inventory */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">Inventario ({inv.length})</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Añadir objeto rápido..."
                  value={newInvName}
                  onChange={(e) => setNewInvName(e.target.value)}
                  className="flex-1 bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-2 text-xs text-white"
                />
                <input
                  type="number"
                  min="1"
                  value={newInvQty}
                  onChange={(e) => setNewInvQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-14 bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-2 text-xs text-center text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newInvName.trim()) return;
                    const updatedInv = [...inv, { name: newInvName.trim(), qty: newInvQty, desc: '' }];
                    setEditingPlayer({ ...editingPlayer, inventory: updatedInv });
                    setNewInvName('');
                    setNewInvQty(1);
                  }}
                  className="px-3 rounded-lg bg-emerald-600 text-black font-bold text-xs"
                >
                  +
                </button>
              </div>

              <div className="space-y-1.5 max-h-72 overflow-y-auto">
                {inv.map((item, idx) => (
                  <div key={`${item.name}-${idx}`} className="bg-zinc-950 border border-zinc-800 rounded-lg p-2 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-white truncate">{item.name}</div>
                      {item.desc && <div className="text-[10px] text-zinc-400 truncate">{item.desc}</div>}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const nextQty = (parseInt(item.qty, 10) || 1) - 1;
                          const nextInv = nextQty <= 0
                            ? inv.filter((_, i) => i !== idx)
                            : inv.map((it, i) => (i === idx ? { ...it, qty: nextQty } : it));
                          setEditingPlayer({ ...editingPlayer, inventory: nextInv });
                        }}
                        className="w-7 h-7 rounded bg-zinc-800 text-xs font-bold"
                      >
                        -
                      </button>
                      <span className="w-7 text-center text-xs font-bold">{item.qty || 1}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const nextInv = inv.map((it, i) => (i === idx ? { ...it, qty: (parseInt(it.qty, 10) || 1) + 1 } : it));
                          setEditingPlayer({ ...editingPlayer, inventory: nextInv });
                        }}
                        className="w-7 h-7 rounded bg-zinc-800 text-xs font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
                {inv.length === 0 && (
                  <div className="text-xs text-zinc-500 text-center py-3">Sin objetos en la mochila</div>
                )}
              </div>
            </div>

            <label className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 block">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Notas de Equipo</span>
              <textarea
                rows={4}
                value={editingPlayer.equipamiento || ''}
                onChange={(e) => setEditingPlayer({ ...editingPlayer, equipamiento: e.target.value })}
                className="mt-1.5 w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2.5 text-xs text-white"
              />
            </label>
          </div>
        )}

        {editorTab === 'combat' && (
          <div className="space-y-3">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">Ataques y Armas</div>
              <div className="grid grid-cols-12 gap-1.5">
                <input
                  type="text"
                  placeholder="Arma"
                  value={newAtk.nombre}
                  onChange={(e) => setNewAtk({ ...newAtk, nombre: e.target.value })}
                  className="col-span-5 bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="+Atk"
                  value={newAtk.bonificador}
                  onChange={(e) => setNewAtk({ ...newAtk, bonificador: e.target.value })}
                  className="col-span-2 bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-2 text-xs text-center text-white"
                />
                <input
                  type="text"
                  placeholder="1d8+3"
                  value={newAtk.dano}
                  onChange={(e) => setNewAtk({ ...newAtk, dano: e.target.value })}
                  className="col-span-3 bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-2 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newAtk.nombre.trim()) return;
                    setEditingPlayer({ ...editingPlayer, ataques: [...atks, { ...newAtk, nombre: newAtk.nombre.trim() }] });
                    setNewAtk({ nombre: '', bonificador: '+5', dano: '1d8+3' });
                  }}
                  className="col-span-2 rounded-lg bg-emerald-600 text-black font-bold text-xs"
                >
                  +
                </button>
              </div>
              <div className="space-y-1.5">
                {atks.map((atk, idx) => (
                  <div key={idx} className="bg-zinc-950 border border-zinc-800 rounded-lg p-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-bold text-white">{atk.nombre || atk.name}</span>
                      <span className="ml-2 text-amber-300">{atk.bonificador}</span>
                      <span className="ml-2 text-zinc-400">{atk.dano || atk.damage}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingPlayer({ ...editingPlayer, ataques: atks.filter((_, i) => i !== idx) })}
                      className="text-red-400 px-2 py-1"
                    >
                      🗑️
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <label className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 block">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Rasgos y Dotes</span>
              <textarea
                rows={5}
                value={editingPlayer.rasgos || ''}
                onChange={(e) => setEditingPlayer({ ...editingPlayer, rasgos: e.target.value })}
                className="mt-1.5 w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2.5 text-xs text-white"
              />
            </label>

            <label className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 block">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Notas Personales</span>
              <textarea
                rows={4}
                value={editingPlayer.personal_notes || ''}
                onChange={(e) => setEditingPlayer({ ...editingPlayer, personal_notes: e.target.value })}
                className="mt-1.5 w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2.5 text-xs text-white"
              />
            </label>
          </div>
        )}

        {editorTab === 'magic' && (
          <div className="space-y-3">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 grid grid-cols-3 gap-2">
              <label className="text-xs text-zinc-400 block">
                Atributo
                <input
                  type="text"
                  value={magic.spell_ability || ''}
                  onChange={(e) => setEditingPlayer({ ...editingPlayer, magic: { ...magic, spell_ability: e.target.value } })}
                  placeholder="INT/SAB/CAR"
                  className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-2 text-xs text-white"
                />
              </label>
              <label className="text-xs text-zinc-400 block">
                CD Salvación
                <input
                  type="text"
                  value={magic.spell_save_dc || ''}
                  onChange={(e) => setEditingPlayer({ ...editingPlayer, magic: { ...magic, spell_save_dc: e.target.value } })}
                  className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-2 text-xs text-center text-white"
                />
              </label>
              <label className="text-xs text-zinc-400 block">
                Ataque
                <input
                  type="text"
                  value={magic.spell_attack_bonus || ''}
                  onChange={(e) => setEditingPlayer({ ...editingPlayer, magic: { ...magic, spell_attack_bonus: e.target.value } })}
                  className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-2 text-xs text-center text-white"
                />
              </label>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-purple-300">Ranuras de Conjuro</div>
              <div className="grid grid-cols-3 gap-2">
                {spellSlots.map((slot, idx) => (
                  <div key={slot.level || idx} className="bg-zinc-950 border border-zinc-800 rounded-lg p-2 text-center space-y-1">
                    <div className="text-[11px] font-bold text-purple-300">Nv {slot.level || idx + 1}</div>
                    <div className="flex items-center justify-center gap-1 text-xs">
                      <input
                        type="number"
                        min="0"
                        value={slot.used ?? 0}
                        onChange={(e) => {
                          const nextSlots = spellSlots.map((s, i) => (i === idx ? { ...s, used: Math.max(0, parseInt(e.target.value, 10) || 0) } : s));
                          setEditingPlayer({ ...editingPlayer, magic: { ...magic, slots: nextSlots } });
                        }}
                        className="w-10 bg-zinc-900 border border-zinc-700 rounded py-0.5 text-center text-white"
                        title="Usadas"
                      />
                      <span>/</span>
                      <input
                        type="number"
                        min="0"
                        value={slot.max ?? 0}
                        onChange={(e) => {
                          const nextSlots = spellSlots.map((s, i) => (i === idx ? { ...s, max: Math.max(0, parseInt(e.target.value, 10) || 0) } : s));
                          setEditingPlayer({ ...editingPlayer, magic: { ...magic, slots: nextSlots } });
                        }}
                        className="w-10 bg-zinc-900 border border-zinc-700 rounded py-0.5 text-center text-white"
                        title="Máximas"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {assignModalPlayerId && (
          <Suspense fallback={null}>
            <AssignEquipmentModal
              isOpen={Boolean(assignModalPlayerId)}
              onClose={() => setAssignModalPlayerId(null)}
              players={players}
              selectedGroup={editingPlayer.group}
              preselectedPlayerId={assignModalPlayerId}
              onAssigned={() => {
                onRefresh?.();
                onToast('Equipamiento asignado correctamente');
              }}
            />
          </Suspense>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-24">
      {/* Controls */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3 space-y-2.5">
        <div className="flex gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar jugador, clase o propietario..."
            className="flex-1 bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white placeholder-zinc-500"
          />
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="px-3.5 py-2 rounded-xl bg-amber-600 text-black font-bold text-xs shrink-0"
          >
            + PJ
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedGroup('ALL')}
            className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 border ${
              selectedGroup === 'ALL'
                ? 'bg-amber-600 border-amber-500 text-black'
                : 'bg-zinc-950 border-zinc-700 text-zinc-300'
            }`}
          >
            Todos ({players.length})
          </button>
          {groups.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setSelectedGroup(g)}
              className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 border ${
                selectedGroup === g
                  ? 'bg-amber-600 border-amber-500 text-black'
                  : 'bg-zinc-950 border-zinc-700 text-zinc-300'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-zinc-800">
          <button
            type="button"
            onClick={() => handleRest('short')}
            className="py-2 rounded-xl bg-sky-900/30 border border-sky-500/30 text-sky-200 text-xs font-bold"
          >
            ⛺ Descanso Corto ({activeGroupForRest})
          </button>
          <button
            type="button"
            onClick={() => handleRest('long')}
            className="py-2 rounded-xl bg-emerald-900/30 border border-emerald-500/30 text-emerald-200 text-xs font-bold"
          >
            🏕️ Descanso Largo ({activeGroupForRest})
          </button>
        </div>
      </div>

      {/* Player cards */}
      <div className="space-y-2.5">
        {filteredPlayers.map((p) => {
          const hpCur = parseInt(p.hp_current, 10) || 0;
          const hpMax = Math.max(1, parseInt(p.hp_max, 10) || 1);
          const hpPct = Math.max(0, Math.min(100, Math.round((hpCur / hpMax) * 100)));
          const money = p.money || {};

          return (
            <div key={p.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 space-y-2.5">
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  {p.avatar ? (
                    <img src={p.avatar} alt={p.name} className="w-11 h-11 rounded-xl object-cover border border-amber-500/30 shrink-0" />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-lg shrink-0">
                      🧙
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-white truncate">
                      {p.name}
                      {p.inBench && (
                        <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400">Banquillo</span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-400 truncate">
                      Nv {p.nivel || 1} {p.clase || 'Sin clase'} • CA {p.ca || 10} • 🏃 {p.velocidad ?? 30}ft
                    </div>
                    <div className="text-[11px] text-amber-400/90 truncate">
                      {money.po || 0} PO • {money.pp || 0} PP • {money.pc || 0} PC
                      {p.owner ? ` • 👤 ${p.owner}` : ''}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openEditor(p)}
                  className="px-3 py-1.5 rounded-xl bg-amber-600 text-black font-bold text-xs shrink-0"
                >
                  ✏️ Ficha
                </button>
              </div>

              {/* HP quick bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-red-400 font-bold">HP {hpCur} / {hpMax}{p.hp_temp ? ` (+${p.hp_temp})` : ''}</span>
                  <div className="flex items-center gap-1">
                    {[-5, -1, 1, 5].map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        disabled={savingId === p.id}
                        onClick={() => handleQuickHp(p, delta)}
                        className={`px-2 py-1 rounded-lg text-xs font-bold border ${
                          delta < 0
                            ? 'bg-red-950/50 border-red-500/30 text-red-300'
                            : 'bg-emerald-950/50 border-emerald-500/30 text-emerald-300'
                        }`}
                      >
                        {delta > 0 ? `+${delta}` : delta}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleDeleteCharacter(p)}
                      className="px-2 py-1 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-400 text-xs"
                      title="Eliminar personaje"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
                <div className="h-2 rounded-full bg-zinc-950 overflow-hidden border border-zinc-800">
                  <div
                    className={`h-full transition-all ${hpPct > 50 ? 'bg-emerald-500' : hpPct > 25 ? 'bg-amber-500' : 'bg-red-500'}`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
        {filteredPlayers.length === 0 && (
          <div className="text-center text-sm text-zinc-500 py-8">No hay personajes que coincidan.</div>
        )}
      </div>

      {/* Create Character Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form onSubmit={handleCreateCharacter} className="w-full max-w-sm bg-zinc-900 border border-amber-500/40 rounded-2xl p-4 space-y-3">
            <h3 className="font-bold text-base text-amber-300">Nuevo Personaje</h3>
            <input
              type="text"
              placeholder="Nombre del personaje"
              value={newCharName}
              onChange={(e) => setNewCharName(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Clase"
                value={newCharClass}
                onChange={(e) => setNewCharClass(e.target.value)}
                className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
              />
              <input
                type="number"
                min="1"
                max="20"
                value={newCharLevel}
                onChange={(e) => setNewCharLevel(e.target.value)}
                className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white text-center"
              />
            </div>
            <select
              value={newCharGroup}
              onChange={(e) => setNewCharGroup(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
            >
              {Array.from(new Set(['Grupo Principal', ...groups])).map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreateModal(false)} className="px-3 py-2 rounded-xl bg-zinc-800 text-xs font-bold">
                Cancelar
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-amber-600 text-black text-xs font-bold">
                Crear
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
