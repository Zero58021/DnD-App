import { useState, useEffect, useCallback, useRef } from 'react';

export default function GroupInfoModal({
  isOpen,
  onClose,
  initialGroup,
  onSelectGroup,
  onOpenPlayer,
  onGroupsChanged,
  loginUser
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [groupsData, setGroupsData] = useState([]);
  const [dmsList, setDmsList] = useState([]);
  const [activeGroupName, setActiveGroupName] = useState(initialGroup || '');

  // Estados de acciones inline
  const [editingPassword, setEditingPassword] = useState(false);
  const [passwordDraft, setPasswordDraft] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState('');
  const [revealedUserPasswords, setRevealedUserPasswords] = useState({});
  const [copiedUserMsg, setCopiedUserMsg] = useState({});
  const copyTimerRef = useRef(null);
  const userCopyTimersRef = useRef({});

  useEffect(() => {
    const timers = userCopyTimersRef.current;
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      Object.values(timers).forEach(t => clearTimeout(t));
    };
  }, []);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupPassword, setNewGroupPassword] = useState('');
  const [creatingGroup, setCreatingGroup] = useState(false);

  const loadDetails = useCallback(async (preferredGroup = null) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/groups/details?t=${Date.now()}`, {
        credentials: 'include',
        cache: 'no-store'
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Error del servidor (${res.status}).`);
      }
      const data = await res.json();
      const list = Array.isArray(data.groups) ? data.groups : [];
      setGroupsData(list);
      setDmsList(Array.isArray(data.dms) ? data.dms : []);

      setActiveGroupName(prev => {
        const target = preferredGroup || prev || initialGroup;
        if (target && list.some(g => g.name === target)) {
          return target;
        }
        return list.length > 0 ? list[0].name : '';
      });
    } catch (err) {
      setError(err.message || 'Error cargando información de los grupos.');
    } finally {
      setLoading(false);
    }
  }, [initialGroup]);

  useEffect(() => {
    if (isOpen) {
      setEditingPassword(false);
      setShowCreateForm(false);
      setCopiedMsg('');
      loadDetails(initialGroup);
    }
  }, [isOpen, initialGroup, loadDetails]);

  if (!isOpen) return null;

  const selectedGroupObj = groupsData.find(g => g.name === activeGroupName) || groupsData[0] || null;

  const handleSelectGroupTab = (name) => {
    setActiveGroupName(name);
    setEditingPassword(false);
    setCopiedMsg('');
  };

  const copyTextWithFallback = async (text) => {
    if (!text) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopyPassword = async (pw) => {
    if (!pw) return;
    const ok = await copyTextWithFallback(pw);
    if (ok) {
      setCopiedMsg('¡Copiada!');
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedMsg(''), 2000);
    }
  };

  const handleCopyUserPassword = async (username, pw) => {
    if (!pw) return;
    const ok = await copyTextWithFallback(pw);
    if (ok) {
      setCopiedUserMsg(prev => ({ ...prev, [username]: '¡Copiada!' }));
      if (userCopyTimersRef.current[username]) clearTimeout(userCopyTimersRef.current[username]);
      userCopyTimersRef.current[username] = setTimeout(() => {
        setCopiedUserMsg(prev => {
          const next = { ...prev };
          delete next[username];
          return next;
        });
      }, 2000);
    }
  };

  const handleResetUserPassword = async (userObj) => {
    const newPw = window.prompt(`Nueva contraseña para el jugador "${userObj.username}":`, userObj.password || '');
    if (newPw === null) return;
    if (!newPw.trim()) {
      setError('La contraseña no puede estar vacía.');
      return;
    }
    try {
      const res = await fetch('/api/users/reset-password', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: userObj.username, newPassword: newPw })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'No se pudo cambiar la contraseña del jugador.');
      }
      setRevealedUserPasswords(prev => ({ ...prev, [userObj.username]: true }));
      await loadDetails(activeGroupName);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleBenchCharacter = async (e, charId, toBench) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/players/${charId}/bench`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inBench: toBench,
          benchStatus: toBench ? 'reserve' : 'approved'
        })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'No se pudo mover el personaje al banquillo.');
      }
      await loadDetails(activeGroupName);
      if (onGroupsChanged) onGroupsChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    if (!selectedGroupObj) return;
    setSavingPassword(true);
    try {
      const res = await fetch('/api/groups/password', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          group: selectedGroupObj.name,
          password: passwordDraft
        })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'No se pudo guardar la contraseña');
      }
      setEditingPassword(false);
      await loadDetails(selectedGroupObj.name);
      if (onGroupsChanged) onGroupsChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    const cleanName = newGroupName.trim();
    if (!cleanName) return;
    setCreatingGroup(true);
    setError('');
    try {
      const res = await fetch('/api/groups/password', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          group: cleanName,
          password: newGroupPassword
        })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'No se pudo crear el grupo');
      }
      setNewGroupName('');
      setNewGroupPassword('');
      setShowCreateForm(false);
      await loadDetails(cleanName);
      if (onGroupsChanged) onGroupsChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleRenameGroup = async () => {
    if (!selectedGroupObj) return;
    const newName = window.prompt('Nuevo nombre para el grupo:', selectedGroupObj.name);
    if (!newName || !newName.trim() || newName.trim() === selectedGroupObj.name) return;
    const cleanNew = newName.trim();
    try {
      const res = await fetch('/api/groups/rename', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldName: selectedGroupObj.name, newName: cleanNew })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Error renombrando el grupo');
      }
      await loadDetails(cleanNew);
      if (onSelectGroup && initialGroup === selectedGroupObj.name) {
        onSelectGroup(cleanNew);
      }
      if (onGroupsChanged) onGroupsChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteGroup = async () => {
    if (!selectedGroupObj) return;
    if (!window.confirm(`¿Seguro que quieres borrar el grupo "${selectedGroupObj.name}" Y TODOS SUS PERSONAJES? Esta acción no se puede deshacer.`)) {
      return;
    }
    try {
      const res = await fetch('/api/groups/delete', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ group: selectedGroupObj.name })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Error eliminando el grupo');
      }
      await loadDetails();
      if (onGroupsChanged) onGroupsChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleClaimCharacter = async (e, charId, targetOwner) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/players/${charId}/claim`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner: targetOwner })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'No se pudo actualizar la asociación del personaje.');
      }
      await loadDetails(activeGroupName);
      if (onGroupsChanged) onGroupsChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const formatDate = (ts) => {
    if (!ts) return 'Fecha desconocida';
    try {
      return new Date(ts).toLocaleDateString('es-ES', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return 'Fecha desconocida';
    }
  };

  const renderCharacterCard = (char, isBench = false) => {
    const hpCur = char.hp_current ?? 0;
    const hpMax = char.hp_max || 10;
    const hpPct = Math.max(0, Math.min(100, (hpCur / hpMax) * 100));
    const dmTargetName = loginUser || 'DM';
    const isMine = Boolean(char.owner && char.owner.toLowerCase() === dmTargetName.toLowerCase());

    return (
      <div
        key={char.id}
        onClick={() => {
          if (selectedGroupObj && onSelectGroup) {
            onSelectGroup(selectedGroupObj.name);
          }
          if (onOpenPlayer) {
            onOpenPlayer(char.id);
          }
          onClose();
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === 'Enter' || e.key === ' ') {
            if (selectedGroupObj && onSelectGroup) onSelectGroup(selectedGroupObj.name);
            if (onOpenPlayer) onOpenPlayer(char.id);
            onClose();
          }
        }}
        className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center gap-3 group ${
          isBench
            ? 'bg-neutral-950/70 border-emerald-800/40 hover:border-emerald-500/70'
            : 'bg-neutral-950/70 border-neutral-800 hover:border-amber-500/60'
        }`}
      >
        <div className={`w-11 h-11 rounded-full border flex-shrink-0 overflow-hidden flex items-center justify-center bg-neutral-900 ${
          isBench ? 'border-emerald-600/50' : 'border-amber-600/40'
        }`}>
          {char.avatar ? (
            <img src={char.avatar} alt={char.name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-base font-bold font-serif text-amber-400">
              {(char.name || '?').charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-sm text-neutral-100 group-hover:text-amber-400 truncate">
              {char.name}
            </span>
            <span className="text-[11px] font-mono text-emerald-400 flex-shrink-0">
              {hpCur}/{hpMax} HP
            </span>
          </div>
          <div className="text-xs text-neutral-400 truncate">
            Nv {char.nivel || 1} • {char.clase || 'Aventurero'}
            {char.subclase ? ` (${char.subclase})` : ''}
            {char.raza ? ` • ${char.raza}` : ''}
          </div>
          <div className="flex items-center justify-between gap-2 mt-1.5">
            <div className="flex-1 h-1.5 bg-neutral-800 rounded-full overflow-hidden">
              <div
                className={`h-full ${hpPct > 50 ? 'bg-green-500' : hpPct > 20 ? 'bg-amber-500' : 'bg-red-500'}`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
            <span className={`text-[10px] flex-shrink-0 ${isMine ? 'text-amber-300 font-semibold' : 'text-neutral-400'}`}>
              {isMine ? `👑 Tu PJ (${char.owner})` : char.owner ? `👤 ${char.owner}` : 'Sin jugador vinculado'}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
            {isBench ? (
              <span className={`inline-block text-[10px] px-1.5 py-0.5 rounded border font-semibold ${
                char.benchStatus === 'pending'
                  ? 'bg-amber-950/60 border-amber-600/50 text-amber-300'
                  : 'bg-emerald-950/60 border-emerald-600/50 text-emerald-300'
              }`}>
                {char.benchStatus === 'pending' ? '⏳ Pendiente de aprobación' : '🪑 En Reserva'}
              </span>
            ) : <span />}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => handleToggleBenchCharacter(e, char.id, !isBench)}
                className={`px-2 py-0.5 rounded border text-[10px] font-semibold transition-colors cursor-pointer ${
                  isBench
                    ? 'bg-emerald-950/70 hover:bg-emerald-800/80 border-emerald-500/40 text-emerald-200'
                    : 'bg-amber-950/70 hover:bg-amber-800/80 border-amber-500/40 text-amber-200'
                }`}
                title={isBench ? 'Activar personaje en el grupo (mantiene su dueño)' : 'Enviar al banquillo (mantiene su dueño vinculado)'}
              >
                {isBench ? '✅ Activar' : '🪑 Al Banquillo'}
              </button>
              {!isMine && (
                <button
                  type="button"
                  onClick={(e) => handleClaimCharacter(e, char.id, dmTargetName)}
                  className="px-2 py-0.5 rounded bg-indigo-950/70 hover:bg-indigo-800/80 border border-indigo-500/40 text-indigo-200 text-[10px] font-semibold transition-colors cursor-pointer"
                  title="Asociar opcionalmente este personaje a tu perfil de DM"
                >
                  👑 Asociarme (DM)
                </button>
              )}
              {char.owner && (
                <button
                  type="button"
                  onClick={(e) => handleClaimCharacter(e, char.id, null)}
                  className="px-2 py-0.5 rounded bg-red-950/50 hover:bg-red-800/70 border border-red-600/40 text-red-300 text-[10px] font-semibold transition-colors cursor-pointer"
                  title="Desvincular personaje"
                >
                  ✕ Desvincular
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="bg-neutral-900 border border-amber-600/60 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-[0_0_40px_rgba(245,158,11,0.2)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-amber-600/40 bg-black/40">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🛡️</span>
            <div>
              <h2 className="text-lg sm:text-xl font-bold font-serif text-amber-400 tracking-wide">
                Información de Grupos y Campañas
              </h2>
              <p className="text-xs text-neutral-400">
                Acceso total de DM{loginUser ? ` (${loginUser})` : ''} — Contraseñas, jugadores, fichas y tesorería
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="px-3 py-1.5 rounded-lg bg-emerald-800/50 hover:bg-emerald-700/70 border border-emerald-500/40 text-emerald-200 text-xs font-bold transition-colors"
            >
              + Crear Grupo
            </button>
            <button
              type="button"
              onClick={() => loadDetails(activeGroupName)}
              className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 text-xs font-semibold transition-colors"
              title="Actualizar información"
            >
              ↻ Actualizar
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-red-500/15 hover:bg-red-600 text-red-300 hover:text-white transition-colors text-lg"
              title="Cerrar"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Inline Create Group Form */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateGroup}
            className="px-5 py-3 bg-emerald-950/25 border-b border-emerald-700/40 flex flex-wrap items-end gap-3"
          >
            <div className="flex-1 min-w-[180px]">
              <label className="block text-[11px] uppercase tracking-wider text-emerald-300 font-bold mb-1">
                Nombre del Nuevo Grupo
              </label>
              <input
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="Ej: La Hermandad del Acero"
                className="w-full px-3 py-1.5 rounded-lg bg-black/60 border border-emerald-700/50 text-sm text-white focus:outline-none focus:border-emerald-400"
                required
              />
            </div>
            <div className="flex-1 min-w-[160px]">
              <label className="block text-[11px] uppercase tracking-wider text-emerald-300 font-bold mb-1">
                Contraseña (opcional)
              </label>
              <input
                type="text"
                value={newGroupPassword}
                onChange={(e) => setNewGroupPassword(e.target.value)}
                placeholder="Vacío = sin contraseña"
                className="w-full px-3 py-1.5 rounded-lg bg-black/60 border border-emerald-700/50 text-sm text-white focus:outline-none focus:border-emerald-400"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={creatingGroup}
                className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider disabled:opacity-50"
              >
                {creatingGroup ? 'Creando...' : 'Guardar Grupo'}
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        {error && (
          <div className="mx-5 mt-3 p-3 rounded-lg bg-red-950/50 border border-red-700 text-red-300 text-xs flex items-center justify-between">
            <span>⚠️ {error}</span>
            <button type="button" onClick={() => setError('')} className="text-red-400 hover:text-white">✕</button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
          {/* Left Groups Selector */}
          <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-neutral-800 bg-black/25 p-3 overflow-x-auto md:overflow-y-auto flex md:flex-col gap-2 flex-shrink-0 custom-scrollbar">
            <div className="hidden md:block text-[11px] font-bold uppercase tracking-wider text-neutral-500 px-2 pb-1">
              Grupos ({groupsData.length})
            </div>
            {loading && groupsData.length === 0 ? (
              <div className="text-xs text-neutral-500 p-3">Cargando grupos...</div>
            ) : groupsData.length === 0 ? (
              <div className="text-xs text-neutral-500 p-3">No hay grupos registrados.</div>
            ) : (
              groupsData.map(g => {
                const isSelected = selectedGroupObj?.name === g.name;
                const totalChars = (g.activeCharacters?.length || 0) + (g.benchCharacters?.length || 0);
                return (
                  <button
                    key={g.name}
                    type="button"
                    onClick={() => handleSelectGroupTab(g.name)}
                    className={`text-left px-3 py-2.5 rounded-xl border transition-all flex-shrink-0 md:w-full ${
                      isSelected
                        ? 'bg-amber-900/25 border-amber-500/70 text-amber-300 shadow-sm'
                        : 'bg-neutral-900/60 border-neutral-800 text-neutral-300 hover:border-neutral-600'
                    }`}
                  >
                    <div className="font-bold text-sm truncate flex items-center justify-between gap-2">
                      <span className="truncate">{g.name}</span>
                      <span className="text-[11px] flex-shrink-0" title={g.hasPassword ? 'Con contraseña' : 'Sin contraseña'}>
                        {g.hasPassword ? '🔒' : '🔓'}
                      </span>
                    </div>
                    <div className="text-[11px] text-neutral-500 mt-0.5 flex items-center gap-2">
                      <span>👤 {g.registeredUsers?.length || 0}</span>
                      <span>•</span>
                      <span>⚔️ {totalChars}</span>
                    </div>
                  </button>
                );
              })
            )}

            {/* DMs List on Sidebar Desktop */}
            <div className="hidden md:block mt-auto pt-4 border-t border-neutral-800/80">
              <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 px-2 mb-2 flex items-center gap-1.5">
                <span>👑</span> DMs Registrados ({dmsList.length})
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                {dmsList.length === 0 ? (
                  <div className="text-[11px] text-neutral-500 px-2 italic">
                    Ningún perfil DM creado todavía.
                  </div>
                ) : (
                  dmsList.map(dm => (
                    <div
                      key={dm.username}
                      className="px-2.5 py-1.5 rounded-lg bg-indigo-950/30 border border-indigo-800/40 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-indigo-200 truncate">{dm.username}</span>
                        <span className="text-[10px] text-indigo-400/80 flex-shrink-0">Todos</span>
                      </div>
                      <div className="text-[10px] text-indigo-300/75 leading-snug">
                        {dm.characters && dm.characters.length > 0 ? (
                          dm.characters.map(c => `⚔️ ${c.name} (${c.group})`).join(', ')
                        ) : (
                          <span className="italic text-neutral-500">Sin PJ asociado</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right Group Details */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 custom-scrollbar">
            {!selectedGroupObj ? (
              <div className="text-center text-neutral-500 py-12 italic">
                Selecciona un grupo para ver su información detallada.
              </div>
            ) : (
              <>
                {/* Group Header & Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-800">
                  <div>
                    <h3 className="text-2xl font-bold font-serif text-amber-400">
                      {selectedGroupObj.name}
                    </h3>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      {selectedGroupObj.activeCharacters.length} personaje(s) activo(s) •{' '}
                      {selectedGroupObj.benchCharacters.length} en banquillo •{' '}
                      {selectedGroupObj.registeredUsers.length} jugador(es) con cuenta
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {onSelectGroup && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectGroup(selectedGroupObj.name);
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-black text-xs font-bold transition-colors"
                      >
                        Ir a este grupo
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleRenameGroup}
                      className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-xs font-semibold transition-colors"
                    >
                      ✏️ Renombrar
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteGroup}
                      className="px-3 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-800 border border-red-700/60 text-red-300 hover:text-white text-xs font-semibold transition-colors"
                    >
                      🗑️ Eliminar
                    </button>
                  </div>
                </div>

                {/* Top Cards: Password & Vault */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Password Card */}
                  <div className="p-4 rounded-xl bg-neutral-950/70 border border-neutral-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                        <span>🔑</span> Contraseña del Grupo
                      </span>
                      {!editingPassword && (
                        <button
                          type="button"
                          onClick={() => {
                            setPasswordDraft(selectedGroupObj.password || '');
                            setEditingPassword(true);
                          }}
                          className="text-xs text-amber-400 hover:text-amber-300 font-semibold"
                        >
                          Cambiar contraseña
                        </button>
                      )}
                    </div>

                    {!editingPassword ? (
                      <div className="flex items-center justify-between gap-2 bg-black/50 border border-neutral-800 rounded-lg px-3 py-2.5">
                        <span className={`font-mono text-sm break-all ${selectedGroupObj.hasPassword ? 'text-white font-bold' : 'text-neutral-500 italic'}`}>
                          {selectedGroupObj.hasPassword ? selectedGroupObj.password : 'Sin contraseña'}
                        </span>
                        {selectedGroupObj.hasPassword && (
                          <button
                            type="button"
                            onClick={() => handleCopyPassword(selectedGroupObj.password)}
                            className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-200 font-semibold flex-shrink-0 transition-colors"
                          >
                            {copiedMsg || '📋 Copiar'}
                          </button>
                        )}
                      </div>
                    ) : (
                      <form onSubmit={handleSavePassword} className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={passwordDraft}
                          onChange={(e) => setPasswordDraft(e.target.value)}
                          placeholder="Nueva contraseña (vacío = sin contraseña)"
                          className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg bg-black/60 border border-amber-500/60 text-sm text-white focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={savingPassword}
                          className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-black text-xs font-bold disabled:opacity-50"
                        >
                          {savingPassword ? 'Guardando...' : 'Guardar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPassword(false)}
                          className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs"
                        >
                          Cancelar
                        </button>
                      </form>
                    )}
                  </div>

                  {/* Common Vault Card */}
                  <div className="p-4 rounded-xl bg-neutral-950/70 border border-neutral-800 space-y-3">
                    <div className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                      <span>💰</span> Cofre Común del Grupo
                    </div>
                    <div className="grid grid-cols-5 gap-2 text-center">
                      {[
                        { key: 'ppt', label: 'PPT', color: 'text-cyan-300' },
                        { key: 'po', label: 'PO', color: 'text-amber-400' },
                        { key: 'pe', label: 'PE', color: 'text-sky-300' },
                        { key: 'pp', label: 'PP', color: 'text-neutral-300' },
                        { key: 'pc', label: 'PC', color: 'text-orange-400' }
                      ].map(coin => (
                        <div key={coin.key} className="bg-black/50 border border-neutral-800 rounded-lg py-2 px-1">
                          <div className={`text-sm font-bold font-mono ${coin.color}`}>
                            {selectedGroupObj.vault?.[coin.key] || 0}
                          </div>
                          <div className="text-[10px] text-neutral-500 font-bold">{coin.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Registered Players */}
                <div className="space-y-3">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-neutral-300 flex items-center gap-2">
                    <span>👥</span> Jugadores Registrados ({selectedGroupObj.registeredUsers.length})
                  </h4>
                  {selectedGroupObj.registeredUsers.length === 0 ? (
                    <div className="p-4 rounded-xl bg-neutral-950/50 border border-neutral-800 text-xs text-neutral-500 italic">
                      No hay cuentas de jugador registradas en este grupo (pueden entrar usando "Solo Grupo" con la contraseña).
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {selectedGroupObj.registeredUsers.map(u => {
                        const isRevealed = Boolean(revealedUserPasswords[u.username]);
                        const hasPlainPw = Boolean(u.password !== null && u.password !== undefined && u.password !== '');
                        return (
                          <div
                            key={u.username}
                            className="p-3 rounded-xl bg-neutral-950/70 border border-neutral-800 flex flex-col gap-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-sm text-amber-300">👤 {u.username}</span>
                              <span className="text-[10px] text-neutral-500">{formatDate(u.createdAt)}</span>
                            </div>
                            <div className="text-xs text-neutral-400">
                              {u.characters && u.characters.length > 0 ? (
                                <span>
                                  Personajes:{' '}
                                  <span className="text-neutral-200">
                                    {u.characters.map(c => `${c.name}${c.inBench ? ' (Banquillo)' : ''}`).join(', ')}
                                  </span>
                                </span>
                              ) : (
                                <span className="italic text-neutral-500">Sin personajes vinculados</span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 bg-black/50 border border-neutral-800 rounded-lg px-2.5 py-1.5 text-xs">
                              <span className="text-[11px] text-neutral-500 flex-shrink-0">🔑</span>
                              {hasPlainPw ? (
                                <>
                                  <span className="font-mono text-neutral-200 flex-1 min-w-0 truncate select-all">
                                    {isRevealed ? u.password : '••••••••'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setRevealedUserPasswords(prev => ({ ...prev, [u.username]: !prev[u.username] }))}
                                    className="px-1.5 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 cursor-pointer flex-shrink-0"
                                    title={isRevealed ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                  >
                                    {isRevealed ? '🙈' : '👁️'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyUserPassword(u.username, u.password)}
                                    className="px-1.5 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 cursor-pointer flex-shrink-0"
                                    title="Copiar contraseña"
                                  >
                                    {copiedUserMsg[u.username] || '📋'}
                                  </button>
                                </>
                              ) : (
                                <span className="text-[11px] text-neutral-500 italic flex-1 min-w-0 truncate">
                                  Se guardará al entrar
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleResetUserPassword(u)}
                                className="px-1.5 py-0.5 rounded bg-amber-900/40 hover:bg-amber-700/60 border border-amber-600/40 text-amber-300 text-[10px] font-bold cursor-pointer flex-shrink-0"
                                title={hasPlainPw ? 'Cambiar contraseña' : 'Asignar nueva contraseña'}
                              >
                                {hasPlainPw ? 'Cambiar' : 'Asignar'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Active Characters */}
                <div className="space-y-3">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-neutral-300 flex items-center gap-2">
                    <span>⚔️</span> Personajes Activos ({selectedGroupObj.activeCharacters.length})
                  </h4>
                  {selectedGroupObj.activeCharacters.length === 0 ? (
                    <div className="p-4 rounded-xl bg-neutral-950/50 border border-neutral-800 text-xs text-neutral-500 italic">
                      No hay personajes activos en este grupo.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {selectedGroupObj.activeCharacters.map(c => renderCharacterCard(c, false))}
                    </div>
                  )}
                </div>

                {/* Bench Characters */}
                <div className="space-y-3">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                    <span>🪑</span> Banquillo del Grupo ({selectedGroupObj.benchCharacters.length})
                  </h4>
                  {selectedGroupObj.benchCharacters.length === 0 ? (
                    <div className="p-4 rounded-xl bg-neutral-950/50 border border-neutral-800 text-xs text-neutral-500 italic">
                      No hay personajes en el banquillo de este grupo.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {selectedGroupObj.benchCharacters.map(c => renderCharacterCard(c, true))}
                    </div>
                  )}
                </div>

                {/* DMs List on Mobile */}
                <div className="md:hidden space-y-2 pt-3 border-t border-neutral-800">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                    <span>👑</span> DMs Registrados ({dmsList.length})
                  </h4>
                  {dmsList.length === 0 ? (
                    <div className="text-xs text-neutral-500 italic">Ningún perfil DM creado todavía.</div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {dmsList.map(dm => (
                        <div
                          key={dm.username}
                          className="px-3 py-2 rounded-lg bg-indigo-950/40 border border-indigo-800/50 text-xs text-indigo-200 space-y-1"
                        >
                          <div className="font-semibold">👑 {dm.username}</div>
                          <div className="text-[11px] text-indigo-300/75">
                            {dm.characters && dm.characters.length > 0
                              ? dm.characters.map(c => `⚔️ ${c.name} (${c.group})`).join(', ')
                              : <span className="italic text-neutral-500">Sin PJ asociado</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
