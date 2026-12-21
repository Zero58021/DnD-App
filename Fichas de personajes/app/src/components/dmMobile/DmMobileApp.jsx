import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  verifyDmSession,
  loginDm,
  logoutDm,
  fetchPlayers,
  fetchGroups,
  fetchMusicState,
  fetchSellRequests,
  storeDmToken
} from './dmMobileApi';
import DmMobilePlayersView from './DmMobilePlayersView';
import DmMobileShopView from './DmMobileShopView';
import DmMobileLiveView from './DmMobileLiveView';
import { socket, setSocketSessionContext, emitMusicControl } from '../../socketClient';

const getSongUrl = (track) => {
  if (!track) return '';
  return `/music/${track.split('/').map(encodeURIComponent).join('/')}`;
};

const formatSongTime = (secs) => {
  if (isNaN(secs) || secs < 0) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};

export default function DmMobileApp() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [dmUsername, setDmUsername] = useState(null);
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');

  const [activeTab, setActiveTab] = useState('players'); // 'players' | 'shop' | 'live'
  const [players, setPlayers] = useState([]);
  const [groups, setGroups] = useState(['Grupo Principal']);
  const [sellRequests, setSellRequests] = useState([]);
  const [connected, setConnected] = useState(false);
  const [dmRollsPublic, setDmRollsPublic] = useState(false);
  const [toast, setToast] = useState(null);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [musicState, setMusicState] = useState(null);
  const [musicCurrentTime, setMusicCurrentTime] = useState(0);
  const [musicDuration, setMusicDuration] = useState(0);
  const [localAudioEnabled, setLocalAudioEnabled] = useState(() => localStorage.getItem('dmMobileLocalAudio') === 'true');
  const audioRef = useRef(null);
  const loadedTrackRef = useRef(null);
  const pendingSeekRef = useRef(null);
  const localAudioEnabledRef = useRef(localAudioEnabled);

  useEffect(() => {
    localAudioEnabledRef.current = localAudioEnabled;
    localStorage.setItem('dmMobileLocalAudio', String(localAudioEnabled));
    const audio = audioRef.current;
    if (!audio) return;
    if (!localAudioEnabled) {
      audio.pause();
    } else if (musicState?.track && musicState?.isPlaying) {
      audio.play().catch(() => {});
    }
  }, [localAudioEnabled, musicState]);

  const syncAudioElement = useCallback((stateObj) => {
    const audio = audioRef.current;
    if (!stateObj?.track) {
      loadedTrackRef.current = null;
      pendingSeekRef.current = null;
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }
      setMusicCurrentTime(0);
      setMusicDuration(0);
      return;
    }

    let targetTime = stateObj.effectiveTime ?? stateObj.currentTime ?? 0;
    if (stateObj.effectiveTime === undefined && stateObj.isPlaying && stateObj.timestamp) {
      targetTime += Math.max(0, (Date.now() - stateObj.timestamp) / 1000);
    }
    setMusicCurrentTime(targetTime);

    if (!audio) return;
    if (loadedTrackRef.current !== stateObj.track) {
      loadedTrackRef.current = stateObj.track;
      audio.src = getSongUrl(stateObj.track);
      audio.load();
    }
    if (audio.readyState >= 1) {
      if (Math.abs((audio.currentTime || 0) - targetTime) > 1.2) {
        audio.currentTime = Math.max(0, targetTime);
      }
    } else {
      pendingSeekRef.current = Math.max(0, targetTime);
    }

    if (localAudioEnabledRef.current && stateObj.isPlaying) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ id: Date.now(), message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3000);
  }, []);

  const loadMesaData = useCallback(async () => {
    try {
      const [pList, gList, srList] = await Promise.all([
        fetchPlayers(),
        fetchGroups(),
        fetchSellRequests().catch(() => [])
      ]);
      setPlayers(Array.isArray(pList) ? pList : []);
      setGroups(Array.isArray(gList) && gList.length > 0 ? gList : ['Grupo Principal']);
      setSellRequests(Array.isArray(srList) ? srList : []);
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        setDmUsername(null);
      }
    }
  }, []);

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  useEffect(() => {
    let active = true;
    verifyDmSession()
      .then((res) => {
        if (!active) return;
        if (res?.success) {
          setDmUsername(res.username || 'DM');
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingAuth(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!dmUsername) return undefined;
    setSocketSessionContext({ role: 'DM', username: dmUsername, dmRollsPublic });
    if (!socket.connected) socket.connect();

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const onUpdate = () => loadMesaData();
    const onPlayerUpdated = (updated) => {
      if (!updated?.id) return;
      setPlayers((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    };
    const onMusicControl = (payload) => {
      if (!payload) return;
      if (payload.action === 'stop') {
        setMusicState(null);
        syncAudioElement(null);
        return;
      }
      if (payload.action === 'seek' && payload.senderSocketId && payload.senderSocketId === socket.id) {
        if (payload.state) setMusicState(payload.state);
        return;
      }
      if (payload.state) {
        setMusicState(payload.state);
        syncAudioElement(payload.state);
      }
    };
    const onMusicSync = (state) => {
      setMusicState(state || null);
      syncAudioElement(state || null);
    };
    const onSellRequestsUpdated = (list) => {
      if (Array.isArray(list)) setSellRequests(list);
    };
    const onSellRequestCreated = (reqItem) => {
      if (reqItem) {
        showToast(`⚖️ ${reqItem.playerName} quiere vender ${reqItem.itemQty}x ${reqItem.itemName}`);
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('update', onUpdate);
    socket.on('player_updated', onPlayerUpdated);
    socket.on('music_control', onMusicControl);
    socket.on('music_sync', onMusicSync);
    socket.on('sell_requests_updated', onSellRequestsUpdated);
    socket.on('sell_request_created', onSellRequestCreated);
    setConnected(socket.connected);
    loadMesaData();
    fetchMusicState()
      .then((ms) => {
        if (ms?.track) {
          setMusicState(ms);
          syncAudioElement(ms);
        }
      })
      .catch(() => {});

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('update', onUpdate);
      socket.off('player_updated', onPlayerUpdated);
      socket.off('music_control', onMusicControl);
      socket.off('music_sync', onMusicSync);
      socket.off('sell_requests_updated', onSellRequestsUpdated);
      socket.off('sell_request_created', onSellRequestCreated);
    };
  }, [dmUsername, dmRollsPublic, loadMesaData, syncAudioElement, showToast]);

  const handleMusicPlay = useCallback((track) => {
    emitMusicControl({ action: 'play', track, time: 0 });
  }, []);

  const handleMusicPause = useCallback(() => {
    const time = audioRef.current?.currentTime || musicCurrentTime || 0;
    emitMusicControl({ action: 'pause', time });
  }, [musicCurrentTime]);

  const handleMusicResume = useCallback(() => {
    const time = audioRef.current?.currentTime || musicCurrentTime || 0;
    emitMusicControl({ action: 'resume', time });
  }, [musicCurrentTime]);

  const handleMusicSeek = useCallback((newTime) => {
    const dur = audioRef.current?.duration || musicDuration;
    let clamped = Math.max(0, Number(newTime) || 0);
    if (Number.isFinite(dur) && dur > 0) clamped = Math.min(dur, clamped);
    if (audioRef.current) {
      if (audioRef.current.readyState >= 1) {
        audioRef.current.currentTime = clamped;
      } else {
        pendingSeekRef.current = clamped;
      }
    }
    setMusicCurrentTime(clamped);
    emitMusicControl({ action: 'seek', time: clamped });
  }, [musicDuration]);

  const handleMusicSkip = useCallback((delta) => {
    const curr = audioRef.current?.currentTime ?? musicCurrentTime ?? 0;
    handleMusicSeek(Math.max(0, curr + delta));
  }, [musicCurrentTime, handleMusicSeek]);

  const handleMusicStop = useCallback(() => {
    emitMusicControl({ action: 'stop' });
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await loginDm({ username: usernameInput, password: passwordInput });
      if (res.success) {
        if (res.token) storeDmToken(res.token);
        setDmUsername(res.username || 'DM');
        setPasswordInput('');
      } else {
        setLoginError(res.error || 'Credenciales incorrectas.');
      }
    } catch (err) {
      setLoginError(err.message || 'No se pudo iniciar sesión.');
    }
  };

  const handleLogout = async () => {
    await logoutDm();
    setSocketSessionContext({ role: null, username: null });
    socket.disconnect();
    setDmUsername(null);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-zinc-950 text-amber-300 flex items-center justify-center font-bold">
        Conectando con la mesa...
      </div>
    );
  }

  if (!dmUsername) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-4">
        <form onSubmit={handleLogin} className="w-full max-w-sm bg-zinc-900 border border-amber-500/40 rounded-3xl p-6 space-y-4 shadow-2xl">
          <div className="text-center space-y-1">
            <img src="/dm-icon.svg" alt="DM Mobile" className="w-16 h-16 mx-auto rounded-2xl shadow-lg" />
            <h1 className="text-xl font-black text-amber-300">DM Mobile</h1>
            <p className="text-xs text-zinc-400">Edita fichas y tienda desde tu móvil mientras el servidor esté activo</p>
          </div>
          {loginError && (
            <div className="bg-red-950/60 border border-red-500/40 text-red-200 rounded-xl p-2.5 text-xs text-center">
              {loginError}
            </div>
          )}
          <input
            type="text"
            placeholder="Usuario DM (opcional si usas clave maestra)"
            value={usernameInput}
            onChange={(e) => setUsernameInput(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
          />
          <input
            type="password"
            placeholder="Contraseña de DM"
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
            required
          />
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-black font-black text-sm shadow-lg"
          >
            Entrar como Dungeon Master
          </button>
          <a href="/" className="block text-center text-xs text-zinc-500 underline pt-1">
            Ir a la vista de escritorio
          </a>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-zinc-950/95 backdrop-blur border-b border-zinc-800 px-3 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <img src="/dm-icon.svg" alt="DM" className="w-8 h-8 rounded-lg shrink-0" />
          <div className="min-w-0">
            <div className="text-sm font-black text-amber-300 leading-tight truncate">DM Mobile</div>
            <div className="text-[11px] text-zinc-400 flex items-center gap-1.5">
              <span className={`inline-block w-2 h-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-red-500'}`} />
              <span>{dmUsername}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {installPrompt && (
            <button
              type="button"
              onClick={async () => {
                await installPrompt.prompt();
                setInstallPrompt(null);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-amber-600/20 border border-amber-500/40 text-amber-200 text-xs font-bold"
            >
              📲 Instalar
            </button>
          )}
          <button
            type="button"
            onClick={loadMesaData}
            className="px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs"
            title="Sincronizar"
          >
            🔄
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-red-300"
            title="Cerrar sesión"
          >
            Salir
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-3 pt-3">
        {activeTab === 'players' && (
          <DmMobilePlayersView
            players={players}
            groups={groups}
            onPlayersChange={setPlayers}
            onRefresh={loadMesaData}
            onToast={showToast}
          />
        )}
        {activeTab === 'shop' && (
          <DmMobileShopView
            players={players}
            groups={groups}
            sellRequests={sellRequests}
            onRefreshSellRequests={async () => {
              const srList = await fetchSellRequests().catch(() => null);
              if (Array.isArray(srList)) setSellRequests(srList);
            }}
            onRefreshPlayers={loadMesaData}
            onToast={showToast}
          />
        )}
        {activeTab === 'live' && (
          <DmMobileLiveView
            players={players}
            groups={groups}
            dmRollsPublic={dmRollsPublic}
            onToggleDmRollsPublic={setDmRollsPublic}
            onToast={showToast}
            musicState={musicState}
            musicCurrentTime={musicCurrentTime}
            musicDuration={musicDuration}
            localAudioEnabled={localAudioEnabled}
            onToggleLocalAudio={() => setLocalAudioEnabled((v) => !v)}
            onMusicPlay={handleMusicPlay}
            onMusicPause={handleMusicPause}
            onMusicResume={handleMusicResume}
            onMusicSeek={handleMusicSeek}
            onMusicSkip={handleMusicSkip}
            onMusicStop={handleMusicStop}
          />
        )}
      </main>

      {/* Barra flotante persistente de música en segundo plano */}
      {musicState?.track && (
        <div className="fixed bottom-16 inset-x-0 z-20 px-3 pointer-events-none">
          <div className="max-w-2xl mx-auto pointer-events-auto bg-zinc-900/95 backdrop-blur border border-amber-500/40 rounded-2xl px-3 py-2 flex items-center justify-between gap-2 shadow-xl">
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-amber-300 truncate">
                🎵 {musicState.track.split('/').pop().replace(/\.mp3$/i, '')}
              </div>
              <div className="text-[10px] text-zinc-400 font-mono">
                {formatSongTime(musicCurrentTime)} / {musicDuration > 0 ? formatSongTime(musicDuration) : '--:--'}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleMusicSkip(-10)}
                className="px-2 py-1 rounded-lg bg-zinc-800 text-xs font-bold"
                title="Retroceder 10s"
              >
                ⏪
              </button>
              <button
                type="button"
                onClick={musicState.isPlaying ? handleMusicPause : handleMusicResume}
                className="px-2.5 py-1 rounded-lg bg-amber-600 text-black text-xs font-bold"
              >
                {musicState.isPlaying ? '⏸' : '▶'}
              </button>
              <button
                type="button"
                onClick={() => handleMusicSkip(10)}
                className="px-2 py-1 rounded-lg bg-zinc-800 text-xs font-bold"
                title="Adelantar 10s"
              >
                ⏩
              </button>
              <button
                type="button"
                onClick={() => setLocalAudioEnabled((v) => !v)}
                className={`px-2 py-1 rounded-lg text-xs border ${
                  localAudioEnabled
                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                }`}
                title={localAudioEnabled ? 'Silenciar audio en este móvil' : 'Escuchar también en este móvil'}
              >
                {localAudioEnabled ? '🔊' : '🔇'}
              </button>
            </div>
          </div>
        </div>
      )}

      <audio
        ref={audioRef}
        loop
        playsInline
        preload="auto"
        onTimeUpdate={(e) => setMusicCurrentTime(e.target.currentTime)}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          setMusicDuration(Number.isFinite(el.duration) ? el.duration : 0);
          if (pendingSeekRef.current !== null) {
            const target = pendingSeekRef.current;
            pendingSeekRef.current = null;
            el.currentTime = target;
            setMusicCurrentTime(target);
          }
        }}
        onDurationChange={(e) => {
          const dur = e.target.duration;
          setMusicDuration(Number.isFinite(dur) ? dur : 0);
        }}
      />

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full text-xs font-bold shadow-xl border ${
            toast.type === 'error'
              ? 'bg-red-950 border-red-500 text-red-200'
              : 'bg-zinc-900 border-amber-500/60 text-amber-200'
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* Bottom Tab Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-zinc-950/95 backdrop-blur border-t border-zinc-800 px-3 py-2">
        <div className="max-w-2xl mx-auto grid grid-cols-3 gap-2">
          {[
            { id: 'players', icon: '🧙', label: 'Fichas' },
            { id: 'shop', icon: '🛒', label: 'Tienda' },
            { id: 'live', icon: '🎲', label: 'Mesa' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative py-2 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold transition-colors ${
                activeTab === tab.id
                  ? 'bg-amber-600 text-black'
                  : 'bg-zinc-900 text-zinc-300 border border-zinc-800'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
              {tab.id === 'shop' && sellRequests.some((r) => r && r.status === 'pending') && (
                <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black leading-none">
                  {sellRequests.filter((r) => r && r.status === 'pending').length}
                </span>
              )}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
