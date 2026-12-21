import React, { useEffect, useState, useCallback } from 'react';
import {
  fetchDmRolls,
  revealDmRoll,
  clearDmRolls,
  fetchNotifications,
  sendDmNotification,
  fetchMusicList
} from './dmMobileApi';
import { socket, emitDiceRoll, setSocketSessionContext } from '../../socketClient';

const DICE_OPTIONS = [4, 6, 8, 10, 12, 20, 100];

function formatTime(secs) {
  if (isNaN(secs) || secs < 0) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export default function DmMobileLiveView({
  players,
  groups,
  dmRollsPublic,
  onToggleDmRollsPublic,
  onToast,
  musicState,
  musicCurrentTime = 0,
  musicDuration = 0,
  localAudioEnabled = false,
  onToggleLocalAudio,
  onMusicPlay,
  onMusicPause,
  onMusicResume,
  onMusicSeek,
  onMusicSkip,
  onMusicStop
}) {
  const [rolls, setRolls] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [musicList, setMusicList] = useState([]);
  const [musicSearch, setMusicSearch] = useState('');
  const [draggingSlider, setDraggingSlider] = useState(false);
  const [sliderVal, setSliderVal] = useState(0);
  const [msgText, setMsgText] = useState('');
  const [msgTarget, setMsgTarget] = useState('ALL');
  const [rollGroup, setRollGroup] = useState('Grupo Principal');
  const [rollLabel, setRollLabel] = useState('Tirada del DM');

  useEffect(() => {
    if (!draggingSlider) {
      setSliderVal(musicCurrentTime || 0);
    }
  }, [musicCurrentTime, draggingSlider]);

  const loadLiveData = useCallback(async () => {
    try {
      const [r, n, m] = await Promise.all([
        fetchDmRolls(),
        fetchNotifications(),
        fetchMusicList().catch(() => [])
      ]);
      setRolls(Array.isArray(r) ? r.slice().reverse() : []);
      setNotifications(Array.isArray(n) ? n : []);
      setMusicList(Array.isArray(m) ? m : []);
    } catch {
      // Non-fatal
    }
  }, []);

  useEffect(() => {
    loadLiveData();
    const onRoll = (rollData) => {
      setRolls((prev) => [rollData, ...prev].slice(0, 60));
    };
    const onNotif = (notif) => {
      setNotifications((prev) => [notif, ...prev]);
    };
    socket.on('dice_roll_result', onRoll);
    socket.on('notification_new', onNotif);
    return () => {
      socket.off('dice_roll_result', onRoll);
      socket.off('notification_new', onNotif);
    };
  }, [loadLiveData]);

  const handleToggleVisibility = () => {
    const next = !dmRollsPublic;
    onToggleDmRollsPublic(next);
    setSocketSessionContext({ dmRollsPublic: next });
  };

  const handleQuickDie = (sides) => {
    const value = Math.floor(Math.random() * sides) + 1;
    emitDiceRoll({
      playerName: 'DM',
      totalValue: value,
      dice: [{ sides, value }],
      mod: 0,
      label: `${rollLabel || 'Tirada del DM'} (d${sides})`,
      group: rollGroup || 'Grupo Principal'
    });
    onToast(`d${sides} -> ${value} (${dmRollsPublic ? 'Pública' : 'Oculta'})`);
  };

  const handleReveal = async (rollId) => {
    try {
      await revealDmRoll(rollId);
      setRolls((prev) => prev.map((r) => (r.id === rollId ? { ...r, isHidden: false, revealed: true } : r)));
      onToast('Tirada revelada a los jugadores');
    } catch (err) {
      onToast(err.message || 'Error al revelar tirada', 'error');
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!msgText.trim()) return;
    try {
      await sendDmNotification({
        targetPlayerIds: msgTarget === 'ALL' ? ['ALL'] : [msgTarget],
        message: msgText.trim(),
        title: 'Mensaje del DM'
      });
      setMsgText('');
      onToast('Mensaje enviado a la mesa');
    } catch (err) {
      onToast(err.message || 'Error al enviar mensaje', 'error');
    }
  };

  const filteredSongs = musicSearch.trim()
    ? musicList.filter((t) => t.toLowerCase().includes(musicSearch.trim().toLowerCase()))
    : musicList;

  return (
    <div className="space-y-3 pb-32">
      {/* DM Quick Roll */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-300">Tirada Rápida DM</span>
          <button
            type="button"
            onClick={handleToggleVisibility}
            className={`px-3 py-1 rounded-full text-xs font-bold border ${
              dmRollsPublic
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                : 'bg-zinc-800 border-zinc-600 text-zinc-300'
            }`}
          >
            {dmRollsPublic ? '👁️ Pública' : '🙈 Oculta'}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={rollLabel}
            onChange={(e) => setRollLabel(e.target.value)}
            placeholder="Motivo de la tirada"
            className="bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-xs text-white"
          />
          <select
            value={rollGroup}
            onChange={(e) => setRollGroup(e.target.value)}
            className="bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-xs text-white"
          >
            {Array.from(new Set(['Grupo Principal', ...groups])).map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {DICE_OPTIONS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleQuickDie(d)}
              className="py-2 rounded-lg bg-zinc-950 border border-amber-500/30 text-amber-200 font-bold text-xs active:scale-95"
            >
              d{d}
            </button>
          ))}
        </div>
      </div>

      {/* Music Control Deck */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold uppercase tracking-wider text-amber-300">🎵 Música Global</span>
          <button
            type="button"
            onClick={onToggleLocalAudio}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
              localAudioEnabled
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                : 'bg-zinc-950 border-zinc-700 text-zinc-400'
            }`}
          >
            {localAudioEnabled ? '🔊 Móvil: Activado' : '🔇 Móvil: Silenciado'}
          </button>
        </div>

        {musicState?.track ? (
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-white truncate">
                {musicState.track.split('/').pop().replace(/\.mp3$/i, '')}
              </span>
              <span className="font-mono text-zinc-400 shrink-0">
                {formatTime(sliderVal)} / {musicDuration > 0 ? formatTime(musicDuration) : '--:--'}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max={musicDuration > 0 ? musicDuration : Math.max(100, Math.ceil((sliderVal || 0) + 60))}
              step="0.5"
              value={sliderVal || 0}
              onMouseDown={() => setDraggingSlider(true)}
              onTouchStart={() => setDraggingSlider(true)}
              onChange={(e) => setSliderVal(parseFloat(e.target.value))}
              onMouseUp={(e) => {
                setDraggingSlider(false);
                onMusicSeek?.(parseFloat(e.target.value));
              }}
              onTouchEnd={(e) => {
                setDraggingSlider(false);
                onMusicSeek?.(parseFloat(e.target.value));
              }}
              className="w-full accent-amber-500"
            />
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => onMusicSkip?.(-10)}
                className="py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-bold"
              >
                ⏪ -10s
              </button>
              <button
                type="button"
                onClick={musicState.isPlaying ? onMusicPause : onMusicResume}
                className="py-1.5 rounded-lg bg-amber-600 text-black text-xs font-bold"
              >
                {musicState.isPlaying ? '⏸ Pausar' : '▶ Reanudar'}
              </button>
              <button
                type="button"
                onClick={() => onMusicSkip?.(10)}
                className="py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-bold"
              >
                +10s ⏩
              </button>
              <button
                type="button"
                onClick={onMusicStop}
                className="py-1.5 rounded-lg bg-red-950/60 border border-red-700/50 text-red-300 text-xs font-bold"
              >
                ⏹ Parar
              </button>
            </div>
          </div>
        ) : (
          <div className="text-xs text-zinc-500">No hay pista reproduciéndose.</div>
        )}

        {musicList.length > 0 && (
          <div className="space-y-1.5">
            <input
              type="search"
              value={musicSearch}
              onChange={(e) => setMusicSearch(e.target.value)}
              placeholder="Buscar pista..."
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-white"
            />
            <select
              value={musicState?.track || ''}
              onChange={(e) => {
                if (!e.target.value) return;
                onMusicPlay?.(e.target.value);
              }}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white"
            >
              <option value="">Elegir pista de música ({filteredSongs.length})...</option>
              {filteredSongs.map((track) => (
                <option key={track} value={track}>{track}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Live Rolls */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Historial de Tiradas</span>
          <button
            type="button"
            onClick={async () => {
              await clearDmRolls();
              setRolls([]);
            }}
            className="text-[11px] text-zinc-400 underline"
          >
            Limpiar
          </button>
        </div>
        <div className="space-y-1.5 max-h-56 overflow-y-auto">
          {rolls.slice(0, 20).map((r) => (
            <div key={r.id || r.timestamp} className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="font-bold text-white truncate">
                  {r.playerName} • <span className="text-amber-300">{r.totalValue}</span>
                  {r.isHidden && <span className="ml-1.5 text-[10px] text-zinc-400">(Oculta)</span>}
                </div>
                <div className="text-[11px] text-zinc-400 truncate">{r.label || 'Tirada'}</div>
              </div>
              {r.isHidden && r.rollerRole === 'DM' && (
                <button
                  type="button"
                  onClick={() => handleReveal(r.id)}
                  className="px-2 py-1 rounded-lg bg-amber-600/20 border border-amber-500/40 text-amber-200 text-[11px] font-bold shrink-0"
                >
                  👁️ Revelar
                </button>
              )}
            </div>
          ))}
          {rolls.length === 0 && <div className="text-xs text-zinc-500 text-center py-3">Sin tiradas recientes</div>}
        </div>
      </div>

      {/* Message */}
      <form onSubmit={handleSendMessage} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">Enviar Aviso a la Mesa</div>
        <div className="flex gap-2">
          <select
            value={msgTarget}
            onChange={(e) => setMsgTarget(e.target.value)}
            className="bg-zinc-950 border border-zinc-700 rounded-xl px-2 py-2 text-xs text-white max-w-[130px]"
          >
            <option value="ALL">Todos</option>
            {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <input
            type="text"
            value={msgText}
            onChange={(e) => setMsgText(e.target.value)}
            placeholder="Mensaje del DM..."
            className="flex-1 bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white"
          />
          <button type="submit" className="px-3 py-2 rounded-xl bg-amber-600 text-black font-bold text-xs">
            Enviar
          </button>
        </div>
        {notifications.length > 0 && (
          <div className="text-[11px] text-zinc-400 pt-1">
            Último aviso: <span className="text-zinc-200">{notifications[0]?.message}</span>
          </div>
        )}
      </form>
    </div>
  );
}
