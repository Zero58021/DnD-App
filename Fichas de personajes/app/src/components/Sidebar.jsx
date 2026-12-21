import { useState, useRef, useEffect } from 'react';
import { getTheme } from '../utils/themeConfig';
import { emitPlayerEmote } from '../socketClient';

const BRAWL_EMOTES = [
  { emoji: '😄', label: 'GG', style: 'happy' },
  { emoji: '👍', label: 'Bien', style: 'happy' },
  { emoji: '😂', label: 'Jaja', style: 'laugh' },
  { emoji: '😡', label: 'Grr', style: 'angry' },
  { emoji: '😭', label: 'RIP', style: 'sad' },
  { emoji: '😮', label: '¡Wow!', style: 'wow' },
  { emoji: '💀', label: 'Muerto', style: 'skull' },
  { emoji: '🔥', label: 'Fuego', style: 'fire' },
  { emoji: '❤️', label: 'Amor', style: 'love' },
  { emoji: '⚔️', label: 'Combate', style: 'fight' },
  { emoji: '🎲', label: 'Suerte', style: 'dice' },
  { emoji: '👑', label: 'Rey', style: 'crown' }
];

export default function Sidebar({ players, allPlayers, openPlayer, activeTab, isReadOnly, loginUser, onPlayersRefresh, onGroupsRefresh, onLogout, onSwitchCharacter, groups, selectedGroup, onGroupChange, onOpenRollsLog, onOpenMusicSelector, onOpenShop, onOpenGroupInfo, onOpenMobileAdmin, onOpenGames, onOpenNotifications, onSendDmMessage, onOpenAssignEquipment, dmRollsPublic = false, onToggleDmRollsPublic, unreadNotificationsCount = 0, activeGamesCount = 0, activeEmotes = [], selectedProfileId = null, deviceMode }) {
  const activePlayer = players.find(p => p.id === activeTab);
  const activeTheme = activePlayer?.theme || 'dark';
  const colors = getTheme(activeTheme);

  const activePlayers = players.filter(p => !p.inBench);
  const benchPlayers = players.filter(p => p.inBench);
  const pendingCount = benchPlayers.filter(p => p.benchStatus === 'pending').length;

  const dmTargetName = loginUser || 'DM';
  const isOwnedByDm = (p) => Boolean(
    !isReadOnly &&
    p?.owner &&
    p.owner.toLowerCase() === dmTargetName.toLowerCase()
  );
  const dmCharacters = !isReadOnly
    ? (allPlayers || players).filter(p => isOwnedByDm(p))
    : [];

  const handleDmClaimToggle = async (e, player) => {
    e.stopPropagation();
    const targetOwner = isOwnedByDm(player) ? null : dmTargetName;
    try {
      const res = await fetch(`/api/players/${player.id}/claim`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner: targetOwner })
      });
      if (res.ok && onPlayersRefresh) onPlayersRefresh();
    } catch (err) {
      console.error('Error actualizando asociación de personaje:', err);
    }
  };

  const [showPlayerCreateForm, setShowPlayerCreateForm] = useState(false);
  const [newBenchName, setNewBenchName] = useState('');
  const [newBenchClass, setNewBenchClass] = useState('Aventurero');
  const [newBenchRace, setNewBenchRace] = useState('');
  const [benchCreateError, setBenchCreateError] = useState('');
  const [showEmotePicker, setShowEmotePicker] = useState(false);
  const emotePickerRef = useRef(null);

  useEffect(() => {
    if (!showEmotePicker) return undefined;
    const handleOutside = (e) => {
      if (emotePickerRef.current && !emotePickerRef.current.contains(e.target)) {
        setShowEmotePicker(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [showEmotePicker]);

  const handleSendEmote = (emote) => {
    const myChar = isReadOnly
      ? (players.find(p => p.id === selectedProfileId) || activePlayer)
      : (activePlayer || dmCharacters[0] || null);
    emitPlayerEmote({
      emoji: emote.emoji,
      label: emote.label,
      style: emote.style,
      playerId: isReadOnly ? (myChar?.id || selectedProfileId || null) : (myChar?.id || null),
      playerName: isReadOnly
        ? (myChar?.name || loginUser || 'Aventurero')
        : (loginUser || 'DM'),
      avatar: isReadOnly ? (myChar?.avatar || null) : (myChar?.avatar || null),
      group: isReadOnly ? (myChar?.group || 'Grupo Principal') : (selectedGroup !== 'Nuevo Grupo...' ? selectedGroup : 'Grupo Principal')
    });
    setShowEmotePicker(false);
  };

  const getLatestEmoteForPlayer = (playerId) => {
    for (let i = activeEmotes.length - 1; i >= 0; i--) {
      if (activeEmotes[i]?.playerId === playerId) return activeEmotes[i];
    }
    return null;
  };

  const handleBenchAction = async (e, playerId, inBench) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/players/${playerId}/bench`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inBench,
          benchStatus: inBench ? 'reserve' : 'approved'
        })
      });
      if (res.ok && onPlayersRefresh) onPlayersRefresh();
    } catch (err) {
      console.error('Error actualizando banquillo:', err);
    }
  };

  const handleRejectBench = async (e, player) => {
    e.stopPropagation();
    if (!window.confirm(`¿Rechazar y eliminar a "${player.name}" del banquillo?`)) return;
    try {
      const res = await fetch(`/api/players/${player.id}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (res.ok && onPlayersRefresh) onPlayersRefresh();
    } catch (err) {
      console.error('Error eliminando del banquillo:', err);
    }
  };

  const handleCreateBenchCharacter = async (e) => {
    e.preventDefault();
    if (!newBenchName.trim()) return;
    setBenchCreateError('');
    try {
      const res = await fetch('/api/players', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newBenchName.trim(),
          clase: newBenchClass.trim() || 'Aventurero',
          raza: newBenchRace.trim(),
          hp_current: 10,
          hp_max: 10
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.player) {
        setNewBenchName('');
        setNewBenchClass('Aventurero');
        setNewBenchRace('');
        setShowPlayerCreateForm(false);
        if (onPlayersRefresh) await onPlayersRefresh();
        openPlayer(data.player.id);
      } else {
        setBenchCreateError(data.error || 'No se pudo crear el personaje.');
      }
    } catch (err) {
      console.error('Error creando personaje en banquillo:', err);
      setBenchCreateError('Error de conexión con el servidor.');
    }
  };

  const optionStyle = colors.isLight
    ? { backgroundColor: '#ffffff', color: '#1c1917' }
    : { backgroundColor: '#18181b', color: '#f4f4f5' };

  return (
    <div data-theme={activeTheme} className={`${deviceMode === 'mobile' ? 'w-full' : 'w-64'} ${colors.sidebarBg} ${colors.sidebarText} border-r ${colors.accentBorderSubtle} flex flex-col h-full shadow-lg z-10 transition-colors duration-500`}>
      <div className={`p-6 border-b ${colors.accentBorderSubtle} transition-colors duration-500`}>
        <div className="flex items-center justify-between gap-2 mb-2">
          {!isReadOnly ? (
            <div className={`text-xs font-semibold flex items-center gap-1.5 min-w-0 ${colors.sidebarMuted}`}>
              <span>👑</span>
              <span className="truncate">DM: {loginUser || 'Maestro del Calabozo'}</span>
            </div>
          ) : (
            <div className={`text-xs font-semibold truncate ${colors.sidebarMuted}`}>
              ⚔️ Aventurero
            </div>
          )}

          <div className="flex items-center gap-1.5 flex-shrink-0 relative" ref={emotePickerRef}>
            <button
              type="button"
              onClick={() => setShowEmotePicker(v => !v)}
              className={`relative px-2 py-1 rounded-lg border text-xs font-bold transition-colors flex items-center justify-center cursor-pointer ${
                showEmotePicker
                  ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                  : `${colors.subPanelClass} ${colors.accentHoverBorder}`
              }`}
              title="Lanzar emote (estilo Brawl)"
            >
              <span>😄</span>
            </button>
            {showEmotePicker && (
              <div
                className="absolute right-0 top-full mt-2 z-50 w-56 p-2.5 rounded-2xl bg-neutral-900/95 border-2 border-amber-500/70 shadow-[0_12px_32px_rgba(0,0,0,0.85)] backdrop-blur-md"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-400 mb-2 text-center">
                  ¡Lanza un Emote!
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {BRAWL_EMOTES.map((em) => (
                    <button
                      key={em.label}
                      type="button"
                      onClick={() => handleSendEmote(em)}
                      className="flex flex-col items-center justify-center p-1.5 rounded-xl bg-neutral-800/90 hover:bg-amber-500/25 border border-neutral-700 hover:border-amber-400 transition-all hover:scale-110 active:scale-95 cursor-pointer"
                      title={em.label}
                    >
                      <span className="text-xl leading-none">{em.emoji}</span>
                      <span className="text-[9px] font-bold text-neutral-300 mt-0.5 leading-none truncate w-full text-center">
                        {em.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => onOpenGames && onOpenGames()}
              className={`relative px-2 py-1 rounded-lg border text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer ${colors.subPanelClass} ${colors.accentHoverBorder}`}
              title="Juegos de Taberna y Ruleta"
            >
              <span>🎮</span>
              {activeGamesCount > 0 && (
                <span className="px-1 rounded-full bg-emerald-500 text-black text-[10px] font-black leading-tight">
                  {activeGamesCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onOpenNotifications && onOpenNotifications('inbox')}
              className={`relative px-2 py-1 rounded-lg border text-xs font-bold transition-colors flex items-center justify-center cursor-pointer ${
                unreadNotificationsCount > 0
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300 animate-pulse'
                  : `${colors.subPanelClass} ${colors.accentHoverBorder}`
              }`}
              title="Campanita de Notificaciones y Mensajes"
            >
              <span>🔔</span>
              {unreadNotificationsCount > 0 && (
                <span className="ml-1 px-1.5 rounded-full bg-red-600 text-white text-[10px] font-black leading-tight">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
          </div>
        </div>
        {!isReadOnly && dmCharacters.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1">
            {dmCharacters.map(char => {
              const charGroup = char.group || 'Grupo Principal';
              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => {
                    if (charGroup !== selectedGroup) {
                      onGroupChange(charGroup);
                    }
                    openPlayer(char.id);
                  }}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border transition-colors truncate max-w-full cursor-pointer ${colors.accentSoftBg} ${colors.accentBorderSubtle}`}
                  title={`Abrir tu personaje "${char.name}" (${charGroup})`}
                >
                  👑 Mi PJ: {char.name}
                </button>
              );
            })}
          </div>
        )}
        <h1 className={`text-2xl font-bold font-serif tracking-wider mb-2 ${colors.accentText}`}>
          {isReadOnly ? (activePlayer?.group || 'Grupo Principal') : (selectedGroup === 'Nuevo Grupo...' ? 'Aventureros' : selectedGroup || 'Aventureros')}
        </h1>
        {!isReadOnly && groups && (
          <div className="flex flex-col gap-2 mt-1">
            <div className={`flex items-center gap-1.5 p-1 rounded-lg border ${colors.subPanelClass} ${colors.accentBorderSubtle} group transition-colors`}>
              <div className="relative flex-1 min-w-0">
                <select
                  value={selectedGroup}
                  onChange={async (e) => {
                    const val = e.target.value;
                    if (val === 'Nuevo Grupo...') {
                      const newGroupName = window.prompt("Nombre del nuevo grupo:");
                      if (newGroupName && newGroupName.trim()) {
                        const cleanName = newGroupName.trim();
                        const password = window.prompt(`Contraseña para el grupo "${cleanName}" (opcional):`) || '';
                        try {
                          const res = await fetch('/api/groups/password', {
                            method: 'POST',
                            credentials: 'include',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ group: cleanName, password })
                          });
                          if (!res.ok) return;
                          if (onGroupsRefresh) await onGroupsRefresh();
                          onGroupChange(cleanName);
                        } catch (err) {
                          console.error("Error saving group password:", err);
                        }
                      }
                      return;
                    }
                    onGroupChange(val);
                  }}
                  className={`w-full appearance-none bg-transparent border-none ${colors.accentText} font-medium text-sm rounded-md pl-3 pr-8 py-1.5 focus:outline-none cursor-pointer transition-opacity hover:opacity-80 ${colors.isLight ? '[color-scheme:light]' : '[color-scheme:dark]'}`}
                >
                  {groups.map(g => (
                    <option key={g} value={g} style={optionStyle} className={colors.isLight ? 'bg-white text-neutral-900 font-sans' : 'bg-neutral-900 text-neutral-200 font-sans'}>{g}</option>
                  ))}
                  <option value="Nuevo Grupo..." style={optionStyle} className={colors.isLight ? 'bg-white text-amber-800 italic font-semibold' : 'bg-neutral-900 text-amber-400 italic font-semibold'}>+ Crear Nuevo Grupo</option>
                </select>
                <div className={`absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none opacity-60 group-hover:opacity-100 transition-opacity ${colors.accentText}`}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
              </div>

              {selectedGroup !== 'Nuevo Grupo...' && (
                <div className={`flex items-center gap-0.5 pr-1 border-l ${colors.accentBorderSubtle} pl-1 transition-colors flex-shrink-0`}>
                  <button
                    type="button"
                    onClick={onOpenGroupInfo}
                    className="p-1.5 opacity-70 hover:opacity-100 hover:bg-black/10 rounded-md transition-all duration-200 text-xs leading-none"
                    title="Ver información del grupo (contraseña, jugadores, etc.)"
                  >
                    ℹ️
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const newName = window.prompt("Nuevo nombre para el grupo:", selectedGroup);
                      if (newName && newName.trim() && newName.trim() !== selectedGroup) {
                        const cleanNew = newName.trim();
                        try {
                          const res = await fetch('/api/groups/rename', {
                            method: 'POST',
                            credentials: 'include',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ oldName: selectedGroup, newName: cleanNew })
                          });
                          if (!res.ok) return;
                          if (onGroupsRefresh) await onGroupsRefresh();
                          onGroupChange(cleanNew);
                        } catch (e) {
                          console.error(e);
                        }
                      }
                    }}
                    className="p-1.5 opacity-60 hover:opacity-100 hover:bg-black/10 rounded-md transition-all duration-200"
                    title="Renombrar Grupo"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (window.confirm(`¿Seguro que quieres borrar el grupo "${selectedGroup}" Y TODOS SUS PERSONAJES? Esta acción no se puede deshacer.`)) {
                        try {
                          await fetch('/api/groups/delete', {
                            method: 'POST',
                            credentials: 'include',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ group: selectedGroup })
                          });
                          if (onGroupsRefresh) onGroupsRefresh();
                          if (onPlayersRefresh) onPlayersRefresh();
                        } catch (e) {
                          console.error(e);
                        }
                      }
                    }}
                    className="p-1.5 opacity-60 hover:opacity-100 hover:text-red-500 hover:bg-red-500/15 rounded-md transition-all duration-200"
                    title="Borrar Grupo"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
        {activePlayers.map(player => {
          const playerTheme = player.theme || 'dark';
          const playerColors = getTheme(playerTheme);
          const isActive = activeTab === player.id;

          if (isReadOnly) {
            const hpCurrent = player.hp_current || 0;
            const hpMax = player.hp_max || 10;
            const hpPercent = Math.max(0, Math.min(100, (hpCurrent / hpMax) * 100));
            const cardEmote = getLatestEmoteForPlayer(player.id);

            return (
              <div
                key={player.id}
                onClick={() => openPlayer(player.id)}
                className={`relative w-full text-left px-4 py-3 rounded-lg mb-2 transition-colors cursor-pointer ${isActive
                  ? `border-2 ${playerColors.accentBorder} ${playerColors.sidebarTabBg} shadow-sm`
                  : `border ${colors.subPanelClass} ${playerColors.accentHoverBorder}`
                  }`}
              >
                {cardEmote && (
                  <div
                    key={cardEmote.id}
                    className="brawl-pin-mini pointer-events-none absolute -top-3 right-2 z-30 flex items-center gap-1 px-2 py-0.5 rounded-full bg-white text-neutral-900 border-2 border-neutral-900 shadow-lg"
                  >
                    <span className="text-base leading-none">{cardEmote.emoji}</span>
                    {cardEmote.label && <span className="text-[9px] font-black uppercase leading-none">{cardEmote.label}</span>}
                  </div>
                )}
                <div className="flex items-center gap-3 mb-2">
                  <div className={`w-8 h-8 rounded-full border ${isActive ? playerColors.accentBorder : colors.accentBorderSubtle} overflow-hidden flex-shrink-0 flex items-center justify-center bg-black/20`}>
                    {player.avatar ? (
                      <img src={player.avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span className={`text-xs font-bold ${playerColors.accentText}`}>{player.name.charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="flex-1 flex justify-between items-center min-w-0">
                    <span className={`font-bold truncate pr-2 ${playerColors.accentText} ${isActive ? 'text-lg' : 'text-base'}`}>
                      {player.name}
                    </span>
                    <span className={`text-xs font-bold flex-shrink-0 flex items-center gap-1 ${colors.sidebarMuted}`}>
                      {hpCurrent}/{hpMax}
                      {player.hp_temp > 0 && <span className="text-blue-400">+{player.hp_temp}</span>}
                    </span>
                  </div>
                </div>
                <div className={`w-full h-1.5 rounded-full overflow-hidden border ${colors.isLight ? 'bg-black/10 border-black/15' : 'bg-black/40 border-black/50'}`}>
                  <div
                    className={`h-full transition-all duration-500 ${hpPercent > 50 ? 'bg-green-500' : hpPercent > 20 ? 'bg-amber-500' : 'bg-red-500'}`}
                    style={{ width: `${hpPercent}%` }}
                  />
                </div>
              </div>
            );
          }

          const ownedByMe = isOwnedByDm(player);
          const cardEmote = getLatestEmoteForPlayer(player.id);

          return (
            <div
              key={player.id}
              role="button"
              tabIndex={0}
              onClick={() => openPlayer(player.id)}
              onKeyDown={(e) => { if (e.target !== e.currentTarget) return; if (e.key === 'Enter' || e.key === ' ') openPlayer(player.id); }}
              className={`relative w-full text-left px-3.5 py-3 rounded-lg transition-colors duration-200 flex items-center justify-between gap-2 group cursor-pointer ${isActive
                ? `border ${playerColors.accentBorder} ${playerColors.sidebarTabBg} shadow-sm`
                : `border ${colors.subPanelClass} ${playerColors.accentHoverBorder}`
                }`}
            >
              {cardEmote && (
                <div
                  key={cardEmote.id}
                  className="brawl-pin-mini pointer-events-none absolute -top-3 right-2 z-30 flex items-center gap-1 px-2 py-0.5 rounded-full bg-white text-neutral-900 border-2 border-neutral-900 shadow-lg"
                >
                  <span className="text-base leading-none">{cardEmote.emoji}</span>
                  {cardEmote.label && <span className="text-[9px] font-black uppercase leading-none">{cardEmote.label}</span>}
                </div>
              )}
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className={`w-8 h-8 rounded-full border ${isActive ? playerColors.accentBorder : colors.accentBorderSubtle} overflow-hidden flex-shrink-0 flex items-center justify-center bg-black/20`}>
                  {player.avatar ? (
                    <img src={player.avatar} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className={`text-xs font-bold ${playerColors.accentText}`}>{player.name.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className={`font-bold ${playerColors.accentText} truncate`}>
                    {player.name}
                  </span>
                  <span className={`text-xs mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 ${colors.sidebarMuted}`}>
                    <span className="truncate max-w-[95px]">Lv {player.nivel || 1} • {player.clase || 'Desconocido'}</span>
                    <span className="text-green-500 font-mono flex items-center gap-1">
                      {player.hp_current || 0}/{player.hp_max || 10}
                      {player.hp_temp > 0 && <span className="text-blue-400">+{player.hp_temp}</span>}
                    </span>
                  </span>
                  {(ownedByMe || player.owner) && (
                    <span className={`text-[10px] mt-0.5 truncate ${ownedByMe ? `${playerColors.accentText} font-semibold` : colors.sidebarMuted}`}>
                      {ownedByMe ? '👑 Tu PJ' : `👤 ${player.owner}`}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onOpenAssignEquipment) onOpenAssignEquipment(player.id);
                  }}
                  className="w-6 h-6 rounded-md flex items-center justify-center text-xs transition-all cursor-pointer opacity-45 group-hover:opacity-100 hover:bg-amber-500/20"
                  title={`Asignar equipamiento D&D 5e a ${player.name}`}
                >
                  🎒
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onSendDmMessage) onSendDmMessage(player);
                  }}
                  className="w-6 h-6 rounded-md flex items-center justify-center text-xs transition-all cursor-pointer opacity-45 group-hover:opacity-100 hover:bg-amber-500/20"
                  title={`Enviar mensaje de DM a ${player.name}`}
                >
                  ✉️
                </button>
                <button
                  type="button"
                  onClick={(e) => handleBenchAction(e, player.id, true)}
                  className="w-6 h-6 rounded-md flex items-center justify-center text-xs transition-all cursor-pointer opacity-45 group-hover:opacity-100 hover:bg-emerald-500/20"
                  title={`Enviar a ${player.name} al banquillo (mantiene su dueño vinculado)`}
                >
                  🪑
                </button>
                <button
                  type="button"
                  onClick={(e) => handleDmClaimToggle(e, player)}
                  className={`w-6 h-6 rounded-md flex items-center justify-center text-xs transition-all cursor-pointer ${
                    ownedByMe
                      ? `${colors.accentSoftBg} opacity-100`
                      : 'opacity-40 group-hover:opacity-90 hover:bg-black/15'
                  }`}
                  title={ownedByMe ? 'Desvincular de tu perfil DM' : 'Asociar opcionalmente a tu perfil DM'}
                >
                  {ownedByMe ? '👑' : '🔗'}
                </button>
                <div className={`w-2 h-2 rounded-full transition-opacity duration-300 ${isActive ? playerColors.dot : 'bg-current opacity-20 group-hover:opacity-60'}`} />
              </div>
            </div>
          );
        })}
        {activePlayers.length === 0 && (
          <div className={`text-center p-4 italic text-xs ${colors.sidebarMuted}`}>
            Sin personajes activos en este grupo.
          </div>
        )}

        {/* Sección Banquillo */}
        <details className={`mt-4 border rounded-lg overflow-hidden ${colors.panelClass} ${colors.accentBorderSubtle}`} open={benchPlayers.length > 0}>
          <summary className={`px-3 py-2 cursor-pointer font-bold text-xs uppercase tracking-wider flex items-center justify-between select-none ${colors.subPanelClass} ${colors.accentText} hover:opacity-90`}>
            <span className="flex items-center gap-1.5">
              <span>🪑</span> Banquillo ({benchPlayers.length})
            </span>
            {!isReadOnly && pendingCount > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${colors.accentSoftBg}`}>
                {pendingCount} ⏳
              </span>
            )}
          </summary>

          <div className="p-2 space-y-2">
            {benchPlayers.map(p => (
              <div
                key={p.id}
                onClick={() => openPlayer(p.id)}
                className={`p-2 rounded-lg border cursor-pointer transition-colors flex items-center justify-between gap-2 ${activeTab === p.id
                    ? `${colors.sidebarTabBg} ${colors.accentBorder}`
                    : `${colors.subPanelClass} ${colors.accentHoverBorder}`
                  }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-xs font-bold truncate ${colors.accentText}`}>{p.name}</span>
                    {p.benchStatus === 'pending' && <span className="text-[10px]" title="Pendiente de aprobación">⏳</span>}
                  </div>
                  <div className={`text-[10px] truncate ${colors.sidebarMuted}`}>
                    Lv {p.nivel || 1} • {p.clase || 'Aventurero'}
                    {p.owner ? ` • 👤 ${p.owner}` : ''}
                  </div>
                </div>
                {!isReadOnly && (
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      type="button"
                      onClick={(e) => handleBenchAction(e, p.id, false)}
                      className={`w-6 h-6 rounded text-xs font-bold flex items-center justify-center transition-colors ${colors.accentSoftBg}`}
                      title="Aprobar y meter al grupo activo"
                    >
                      ✓
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleRejectBench(e, p)}
                      className="w-6 h-6 rounded bg-red-500/15 hover:bg-red-600 text-red-500 hover:text-white text-xs font-bold flex items-center justify-center transition-colors"
                      title="Rechazar y eliminar personaje"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>
            ))}

            {benchPlayers.length === 0 && (
              <div className={`text-[11px] italic text-center py-2 ${colors.sidebarMuted}`}>
                Banquillo vacío
              </div>
            )}

            {isReadOnly && (
              <div className="pt-1">
                {!showPlayerCreateForm ? (
                  <button
                    type="button"
                    onClick={() => setShowPlayerCreateForm(true)}
                    className={`w-full py-1.5 px-2 rounded text-[11px] font-bold transition-colors cursor-pointer ${colors.accentSoftBg}`}
                  >
                    + Crear Personaje (Al Banquillo)
                  </button>
                ) : (
                  <form onSubmit={handleCreateBenchCharacter} className={`space-y-1.5 p-2 rounded border ${colors.subPanelClass}`}>
                    <input
                      type="text"
                      value={newBenchName}
                      onChange={(e) => setNewBenchName(e.target.value)}
                      placeholder="Nombre *"
                      className={`w-full px-2 py-1 text-xs rounded border focus:outline-none ${colors.inputBgClass}`}
                      required
                    />
                    <input
                      type="text"
                      value={newBenchClass}
                      onChange={(e) => setNewBenchClass(e.target.value)}
                      placeholder="Clase"
                      className={`w-full px-2 py-1 text-xs rounded border focus:outline-none ${colors.inputBgClass}`}
                    />
                    <input
                      type="text"
                      value={newBenchRace}
                      onChange={(e) => setNewBenchRace(e.target.value)}
                      placeholder="Raza"
                      className={`w-full px-2 py-1 text-xs rounded border focus:outline-none ${colors.inputBgClass}`}
                    />
                    {benchCreateError && (
                      <div className="text-[10px] text-red-400 bg-red-950/40 border border-red-800/50 rounded px-2 py-1">
                        {benchCreateError}
                      </div>
                    )}
                    <div className="flex gap-1">
                      <button type="submit" className={`flex-1 py-1 rounded text-[11px] font-bold ${colors.accentBg} ${colors.accentBgHover}`}>Crear</button>
                      <button type="button" onClick={() => { setShowPlayerCreateForm(false); setBenchCreateError(''); }} className={`px-2 py-1 rounded border text-[11px] opacity-75 hover:opacity-100 ${colors.subPanelClass}`}>Cancelar</button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </details>
      </div>

      <div className={`p-3 border-t ${colors.accentBorderSubtle} space-y-2 transition-colors duration-500`}>
        {!isReadOnly ? (
          <>
            <details className={`group border rounded-lg overflow-hidden shadow-sm ${colors.panelClass} ${colors.accentBorderSubtle}`} open>
              <summary className={`p-2 cursor-pointer font-bold text-xs uppercase tracking-wider flex justify-between items-center select-none border-b ${colors.subPanelClass} ${colors.accentText} ${colors.accentBorderSubtle} hover:opacity-90`}>
                <span className="flex items-center gap-1.5">
                  <span>⚙️</span> Herramientas DM
                </span>
                <span className="text-[10px] opacity-70 group-open:rotate-180 transition-transform">▼</span>
              </summary>

              <div className="p-2 space-y-1.5">
                {/* Fila 1: Alucinación y Registro de Tiradas */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={async () => {
                      try {
                        await fetch('/api/events/hallucination', { method: 'POST', credentials: 'include' });
                      } catch (e) {
                        console.error(e);
                      }
                    }}
                    className={`py-1.5 px-2 rounded text-xs font-semibold transition-colors border flex items-center justify-center gap-1 truncate ${colors.subPanelClass} ${colors.accentHoverBorder} opacity-85 hover:opacity-100`}
                    title="Causar Alucinación en las pantallas de los jugadores"
                  >
                    <span>🌀</span> Alucinación
                  </button>

                  <div className="flex gap-1 min-w-0">
                    <button
                      onClick={onOpenRollsLog}
                      className={`flex-1 py-1.5 px-1.5 rounded text-xs font-semibold transition-colors border flex items-center justify-center gap-1 truncate ${colors.subPanelClass} ${colors.accentHoverBorder} opacity-85 hover:opacity-100`}
                      title="Abrir Registro de Tiradas"
                    >
                      <span>📜</span> Tiradas
                    </button>
                    {onToggleDmRollsPublic && (
                      <button
                        type="button"
                        onClick={onToggleDmRollsPublic}
                        className={`px-2 py-1.5 rounded text-xs flex items-center justify-center font-bold transition-colors border cursor-pointer ${
                          dmRollsPublic
                            ? `${colors.accentSoftBg} ${colors.accentBorder}`
                            : `${colors.subPanelClass} ${colors.accentHoverBorder} opacity-85 hover:opacity-100`
                        }`}
                        title={dmRollsPublic ? 'Tiradas DM: Públicas (clic para ocultar)' : 'Tiradas DM: Ocultas (clic para mostrar a jugadores)'}
                      >
                        {dmRollsPublic ? '👁️' : '🙈'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Fila 2: Música y Bazar */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={onOpenMusicSelector}
                    className={`py-1.5 px-2 rounded text-xs font-semibold transition-colors border flex items-center justify-center gap-1 truncate ${colors.subPanelClass} ${colors.accentHoverBorder} opacity-85 hover:opacity-100`}
                    title="Seleccionar y reproducir música ambiental"
                  >
                    <span>🎵</span> Música
                  </button>

                  <div className="flex gap-1 min-w-0">
                    <button
                      type="button"
                      onClick={onOpenShop}
                      className={`flex-1 py-1.5 px-1.5 rounded text-xs font-semibold transition-colors flex items-center justify-center gap-1 truncate ${colors.accentSoftBg}`}
                      title="Abrir El Bazar (Tienda)"
                    >
                      <span>🏪</span> Bazar
                    </button>
                    <a
                      href="/tienda/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`px-2 py-1.5 rounded text-xs flex items-center justify-center font-bold transition-colors ${colors.accentSoftBg}`}
                      title="Abrir tienda en pestaña nueva"
                    >
                      ↗
                    </a>
                  </div>
                </div>

                {/* Fila 2b: Juegos y Mensaje DM */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenGames && onOpenGames()}
                    className={`py-1.5 px-2 rounded text-xs font-semibold transition-colors border flex items-center justify-center gap-1 truncate cursor-pointer ${colors.subPanelClass} ${colors.accentHoverBorder} opacity-90 hover:opacity-100`}
                    title="Abrir Juegos Multijugador y Ruleta"
                  >
                    <span>🎮</span> Juegos
                    {activeGamesCount > 0 && (
                      <span className="px-1 rounded-full bg-emerald-500 text-black text-[10px] font-black">
                        {activeGamesCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenNotifications && onOpenNotifications('compose')}
                    className={`py-1.5 px-2 rounded text-xs font-semibold transition-colors border flex items-center justify-center gap-1 truncate cursor-pointer ${colors.subPanelClass} ${colors.accentHoverBorder} opacity-90 hover:opacity-100`}
                    title="Enviar mensaje de DM a un jugador específico"
                  >
                    <span>✉️</span> Mensaje DM
                  </button>
                </div>

                {/* Fila 3: Descansos */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={async () => {
                      if (window.confirm(`¿Descanso Corto para "${selectedGroup}"? Esto recargará recursos de descanso corto (ej. espacios de pacto de Brujo y Ki de Monje).`)) {
                        try {
                          await fetch('/api/short-rest', {
                            method: 'POST',
                            credentials: 'include',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ group: selectedGroup })
                          });
                        } catch (e) {
                          console.error(e);
                        }
                      }
                    }}
                    className={`py-1.5 px-2 border rounded text-xs font-medium transition-colors truncate ${colors.subPanelClass} ${colors.accentHoverBorder} opacity-85 hover:opacity-100`}
                    title="Descanso Corto (1h): Recarga magia de brujo y Ki"
                  >
                    ☕ D. Corto (1h)
                  </button>

                  <button
                    onClick={async () => {
                      if (window.confirm(`¿Descanso Largo para "${selectedGroup}"? Esto restaurará toda la vida, hechizos y recursos de este grupo.`)) {
                        try {
                          await fetch('/api/long-rest', {
                            method: 'POST',
                            credentials: 'include',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ group: selectedGroup })
                          });
                        } catch (e) {
                          console.error(e);
                        }
                      }
                    }}
                    className={`py-1.5 px-2 border rounded text-xs font-medium transition-colors truncate ${colors.subPanelClass} ${colors.accentHoverBorder} opacity-85 hover:opacity-100`}
                    title="Descanso Largo: Restaura vida y hechizos"
                  >
                    🌙 Dormir (Largo)
                  </button>
                </div>

                {/* Fila 4: Backup y Restaurar */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const res = await fetch('/api/backup', { credentials: 'include' });
                        if (!res.ok) throw new Error("No autorizado");
                        const blob = await res.blob();
                        const url = window.URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `dnd_backup_${new Date().toISOString().slice(0, 10)}.json`;
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                        window.URL.revokeObjectURL(url);
                      } catch (err) {
                        alert("Error descargando copia de seguridad: " + err.message);
                      }
                    }}
                    className={`py-1 px-1.5 border rounded text-[11px] font-bold transition-colors text-center truncate ${colors.subPanelClass} ${colors.accentHoverBorder} opacity-85 hover:opacity-100`}
                    title="Descargar copia de seguridad en JSON"
                  >
                    💾 Backup
                  </button>

                  <label
                    className={`py-1 px-1.5 border rounded text-[11px] font-bold transition-colors text-center cursor-pointer truncate ${colors.subPanelClass} ${colors.accentHoverBorder} opacity-85 hover:opacity-100`}
                    title="Restaurar copia de seguridad desde archivo JSON"
                  >
                    📥 Restaurar
                    <input
                      type="file"
                      accept=".json"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files[0];
                        if (!file) return;
                        if (!window.confirm("¿Seguro que deseas restaurar esta copia? Sobrescribirá los personajes y tiendas actuales.")) return;
                        try {
                          const text = await file.text();
                          const json = JSON.parse(text);
                          const res = await fetch('/api/restore', {
                            method: 'POST',
                            credentials: 'include',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(json)
                          });
                          if (res.ok) {
                            alert("¡Partida restaurada con éxito!");
                            window.location.reload();
                          } else {
                            const err = await res.json();
                            alert("Error al restaurar: " + (err.error || "Desconocido"));
                          }
                        } catch (err) {
                          alert("Archivo JSON inválido o error al restaurar: " + err.message);
                        }
                        e.target.value = null;
                      }}
                    />
                  </label>
                </div>

                {/* Fila 5: Plantilla JSON e Importar Personaje (Solo DM) */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const res = await fetch('/plantilla_personaje_dnd.json');
                        if (!res.ok) throw new Error('No se encontró la plantilla');
                        const blob = await res.blob();
                        const url = window.URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = 'plantilla_personaje_dnd.json';
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                        window.URL.revokeObjectURL(url);
                      } catch (err) {
                        alert('Error descargando plantilla JSON: ' + err.message);
                      }
                    }}
                    className={`py-1 px-1.5 border rounded text-[11px] font-bold transition-colors text-center truncate cursor-pointer ${colors.subPanelClass} ${colors.accentHoverBorder} opacity-85 hover:opacity-100`}
                    title="Descargar ficha JSON en blanco para rellenar personajes"
                  >
                    📄 Plantilla JSON
                  </button>

                  <label
                    className={`py-1 px-1.5 border rounded text-[11px] font-bold transition-colors text-center cursor-pointer truncate ${colors.subPanelClass} ${colors.accentHoverBorder} opacity-85 hover:opacity-100`}
                    title="Importar uno o varios personajes desde archivo JSON"
                  >
                    📥 Importar PJ
                    <input
                      type="file"
                      accept=".json"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files[0];
                        if (!file) return;
                        try {
                          const text = await file.text();
                          const json = JSON.parse(text);
                          const targetGroup = (selectedGroup && selectedGroup !== 'Nuevo Grupo...') ? selectedGroup : 'Grupo Principal';
                          const res = await fetch('/api/players/import', {
                            method: 'POST',
                            credentials: 'include',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ data: json, group: targetGroup })
                          });
                          const result = await res.json();
                          if (res.ok) {
                            alert(`¡${result.count || 1} personaje(s) importado(s) en "${targetGroup}"!`);
                            if (onPlayersRefresh) onPlayersRefresh();
                          } else {
                            alert('Error al importar: ' + (result.error || 'Desconocido'));
                          }
                        } catch (err) {
                          alert('Archivo JSON inválido: ' + err.message);
                        }
                        e.target.value = null;
                      }}
                    />
                  </label>
                </div>

                {/* Fila 6: Asignar Equipamiento 5e e Información de Grupos */}
                <button
                  type="button"
                  onClick={() => onOpenAssignEquipment && onOpenAssignEquipment(null)}
                  className={`w-full py-1.5 px-2 rounded text-xs font-bold transition-colors border flex items-center justify-center gap-1.5 truncate cursor-pointer ${colors.accentSoftBg} ${colors.accentBorderSubtle} hover:opacity-100`}
                  title="Asignar armas, armaduras, objetos, paquetes, herramientas, monturas y servicios D&D 5e a los jugadores"
                >
                  <span>🎒</span> Asignar Equipo 5e
                </button>

                <button
                  type="button"
                  onClick={onOpenGroupInfo}
                  className={`w-full py-1.5 px-2 rounded text-xs font-semibold transition-colors border flex items-center justify-center gap-1.5 truncate ${colors.subPanelClass} ${colors.accentHoverBorder} opacity-90 hover:opacity-100`}
                  title="Ver contraseñas, jugadores y personajes de cada grupo"
                >
                  <span>📋</span> Info de Grupos
                </button>

                {onOpenMobileAdmin && (
                  <button
                    type="button"
                    onClick={onOpenMobileAdmin}
                    className={`w-full py-1.5 px-2 rounded text-xs font-semibold transition-colors border flex items-center justify-center gap-1.5 truncate ${colors.subPanelClass} ${colors.accentHoverBorder} opacity-90 hover:opacity-100`}
                    title="Conectar tu móvil en la red Wi-Fi local para editar fichas y tienda"
                  >
                    <span>📱</span> App Móvil DM
                  </button>
                )}
              </div>
            </details>

            {/* Acciones principales fuera del menú colapsable */}
            <div className="flex gap-1.5 pt-0.5">
              <button
                onClick={async () => {
                  let targetGroup = selectedGroup;
                  if (targetGroup === 'Nuevo Grupo...') {
                    targetGroup = window.prompt("Nombre del nuevo grupo:") || 'Grupo Principal';
                    if (targetGroup) {
                      const password = window.prompt(`Contraseña para el grupo "${targetGroup}":`) || '';
                      try {
                        await fetch('/api/groups/password', {
                          method: 'POST',
                          credentials: 'include',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ group: targetGroup, password })
                        });
                      } catch (e) {
                        console.error("Error saving group password:", e);
                      }
                      onGroupChange(targetGroup);
                    }
                  }

                  const name = window.prompt("Nombre del personaje:");
                  if (!name) return;
                  const clase = window.prompt("Clase del personaje:", "Aventurero");
                  if (clase === null) return;
                  const nivelStr = window.prompt("Nivel del personaje:", "1");
                  if (nivelStr === null) return;
                  const nivel = parseInt(nivelStr) || 1;

                  try {
                    const res = await fetch('/api/players', {
                      method: 'POST',
                      credentials: 'include',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ name, clase, nivel, hp_current: 10, hp_max: 10, group: targetGroup })
                    });
                    if (res.ok && onPlayersRefresh) onPlayersRefresh();
                  } catch (e) {
                    console.error(e);
                  }
                }}
                className={`flex-1 py-1.5 rounded border text-xs font-semibold transition-colors truncate ${colors.subPanelClass} ${colors.accentHoverBorder}`}
              >
                + Personaje
              </button>

              <button
                onClick={onLogout}
                className="py-1.5 px-3 bg-red-500/15 hover:bg-red-500/25 text-red-500 rounded border border-red-500/30 text-xs font-medium transition-colors"
                title="Cerrar sesión de Dungeon Master"
              >
                Salir
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-3">
            <div className={`text-center text-xs italic ${colors.sidebarMuted}`}>
              {loginUser ? `👤 ${loginUser} • Modo Jugador` : 'Modo Solo Lectura'}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onOpenGames && onOpenGames()}
                className={`py-2 px-2 rounded-md text-xs font-bold transition-colors border flex items-center justify-center gap-1 cursor-pointer ${colors.subPanelClass} ${colors.accentHoverBorder}`}
              >
                <span>🎮</span> Juegos
                {activeGamesCount > 0 && (
                  <span className="px-1.5 rounded-full bg-emerald-500 text-black text-[10px] font-black">
                    {activeGamesCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => onOpenNotifications && onOpenNotifications('inbox')}
                className={`py-2 px-2 rounded-md text-xs font-bold transition-colors border flex items-center justify-center gap-1 cursor-pointer ${
                  unreadNotificationsCount > 0
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                    : `${colors.subPanelClass} ${colors.accentHoverBorder}`
                }`}
              >
                <span>🔔</span> Avisos
                {unreadNotificationsCount > 0 && (
                  <span className="px-1.5 rounded-full bg-red-600 text-white text-[10px] font-black">
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>
            </div>

            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={onOpenShop}
                className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${colors.accentSoftBg}`}
              >
                🏪 El Bazar (Tienda)
              </button>
              <a
                href="/tienda/"
                target="_blank"
                rel="noopener noreferrer"
                className={`px-3 py-2 rounded-md text-sm flex items-center justify-center transition-colors font-bold ${colors.accentSoftBg}`}
                title="Abrir tienda en pestaña nueva"
              >
                ↗
              </a>
            </div>

            <button
              onClick={onSwitchCharacter}
              className={`w-full py-2 border rounded-md text-xs transition-colors opacity-80 hover:opacity-100 ${colors.subPanelClass} ${colors.accentHoverBorder}`}
            >
              Cambiar Personaje
            </button>
            <button
              onClick={onLogout}
              className="w-full py-2 bg-red-500/15 hover:bg-red-500/25 text-red-500 border border-red-500/30 rounded-md text-xs transition-colors"
            >
              Salir de la partida
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
