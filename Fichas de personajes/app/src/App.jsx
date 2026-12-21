import React, { useState, useEffect, lazy, Suspense } from 'react';
import Sidebar from './components/Sidebar';
import SheetArea from './components/SheetArea';
import ProfileSelector from './components/ProfileSelector';
import LoginScreen from './components/LoginScreen';
import DeviceSelectorScreen from './components/DeviceSelectorScreen';
import GroupInfoModal from './components/GroupInfoModal';
import { socket, setSocketSessionContext, subscribeQuickDiceRoll, emitMusicControl } from './socketClient';
import {
  getViewerId,
  isNotificationForViewer,
  isNotificationUnread
} from './utils/notificationUtils';

const MusicSelector = lazy(() => import('./components/MusicSelector'));
const NotificationsModal = lazy(() => import('./components/NotificationsModal'));
const GamesModal = lazy(() => import('./components/GamesModal'));
const AssignEquipmentModal = lazy(() => import('./components/AssignEquipmentModal'));
const QuickDiceRollOverlay = lazy(() => import('./components/dice/QuickDiceRollOverlay'));

function App() {
  const [players, setPlayers] = useState([]);
  const [openTabs, setOpenTabs] = useState([]);
  const [activeTab, setActiveTab] = useState(null);
  const [isHallucinating, setIsHallucinating] = useState(false);
  const [showGlobalMap, setShowGlobalMap] = useState(false);
  const [showRollLog, setShowRollLog] = useState(false);
  const [showMusicSelector, setShowMusicSelector] = useState(false);
  const [showEmbeddedShop, setShowEmbeddedShop] = useState(false);
  const [showGroupInfoModal, setShowGroupInfoModal] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [notificationsInitialTab, setNotificationsInitialTab] = useState('inbox');
  const [dmMessageTargetId, setDmMessageTargetId] = useState(null);
  const [games, setGames] = useState([]);
  const [activeGameId, setActiveGameId] = useState(null);
  const [showGamesModal, setShowGamesModal] = useState(false);
  const [gamesInitialSection, setGamesInitialSection] = useState(null);
  const [showAssignEquipmentModal, setShowAssignEquipmentModal] = useState(false);
  const [assignEquipmentTargetId, setAssignEquipmentTargetId] = useState(null);
  const [liveNotifToast, setLiveNotifToast] = useState(null);
  const liveNotifTimerRef = React.useRef(null);
  const [shopAlert, setShopAlert] = useState(null);
  const [pendingSellRequests, setPendingSellRequests] = useState([]);
  const [sellRequestActionBusy, setSellRequestActionBusy] = useState(null);
  const [rollHistory, setRollHistory] = useState([]);
  const [availableGroups, setAvailableGroups] = useState([]);
  const [recentRoll, setRecentRoll] = useState(null);
  const [quickRollAnim, setQuickRollAnim] = useState(null);
  const [showMobileAdminModal, setShowMobileAdminModal] = useState(false);
  const [lanInfo, setLanInfo] = useState(null);
  const [lanError, setLanError] = useState('');
  const [copiedUrl, setCopiedUrl] = useState('');
  const [dmRollsPublic, setDmRollsPublic] = useState(() => localStorage.getItem('dmRollsPublic') === 'true');
  const recentRollTimerRef = React.useRef(null);
  const shopAlertTimerRef = React.useRef(null);
  const benchAlertTimerRef = React.useRef(null);
  const hallucinationTimerRef = React.useRef(null);
  const audioRef = React.useRef(null);

  const [activeEmotes, setActiveEmotes] = useState([]);
  const emoteTimersRef = React.useRef({});
  const playersRef = React.useRef(players);
  const pendingUpdatesRef = React.useRef({});
  const staleRemoteSyncRef = React.useRef({});
  const miniSliderValueRef = React.useRef(0);
  const handleCloseQuickRoll = React.useCallback(() => setQuickRollAnim(null), []);

  useEffect(() => {
    playersRef.current = players;
  }, [players]);

  useEffect(() => {
    return subscribeQuickDiceRoll((payload) => {
      setQuickRollAnim({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        payload
      });
    });
  }, []);
  const audioUnlockedRef = React.useRef(false);
  const pendingAutoplayRef = React.useRef(false);
  const loadedTrackRef = React.useRef(null);
  const pendingSeekRef = React.useRef(null);
  const latestMusicStateRef = React.useRef(null);

  const [musicVolume, setMusicVolume] = useState(() => {
    const saved = localStorage.getItem('musicVolume');
    return saved !== null ? parseFloat(saved) : 0.7;
  });
  const [musicMuted, setMusicMuted] = useState(false);
  const [currentSongTitle, setCurrentSongTitle] = useState(null);
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const [musicCurrentTime, setMusicCurrentTime] = useState(0);
  const [musicDuration, setMusicDuration] = useState(0);
  const [isDraggingMiniSlider, setIsDraggingMiniSlider] = useState(false);
  const [miniSliderValue, setMiniSliderValue] = useState(0);
  const [miniPlayerCollapsed, setMiniPlayerCollapsed] = useState(false);

  const getSongUrl = (track) => {
    if (!track) return '';
    const parts = track.split('/').map(encodeURIComponent);
    return `/music/${parts.join('/')}`;
  };

  const formatSongTime = (secs) => {
    if (isNaN(secs) || secs < 0) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const musicVolumeRef = React.useRef(musicVolume);
  const musicMutedRef = React.useRef(musicMuted);

  useEffect(() => {
    musicVolumeRef.current = musicVolume;
    musicMutedRef.current = musicMuted;
    if (audioRef.current) {
      audioRef.current.volume = musicMuted ? 0 : musicVolume;
    }
  }, [musicVolume, musicMuted]);

  useEffect(() => {
    if (!isDraggingMiniSlider) {
      setMiniSliderValue(musicCurrentTime || 0);
      miniSliderValueRef.current = musicCurrentTime || 0;
    }
  }, [musicCurrentTime, isDraggingMiniSlider]);

  const applyTrackAndTime = React.useCallback((audio, track, timeSeconds, shouldPlay) => {
    if (!audio || !track) return;
    if (loadedTrackRef.current !== track) {
      loadedTrackRef.current = track;
      audio.src = getSongUrl(track);
      audio.load();
    }
    setCurrentSongTitle(track);
    if (typeof timeSeconds === 'number' && Number.isFinite(timeSeconds)) {
      const clamped = Math.max(0, timeSeconds);
      if (audio.readyState >= 1) {
        try {
          audio.currentTime = clamped;
        } catch {
          pendingSeekRef.current = clamped;
        }
      } else {
        pendingSeekRef.current = clamped;
      }
      setMusicCurrentTime(clamped);
    }
    audio.volume = musicMutedRef.current ? 0 : musicVolumeRef.current;
    if (shouldPlay === true) {
      setIsPlayingMusic(true);
      audio.play()
        .then(() => {
          audioUnlockedRef.current = true;
          pendingAutoplayRef.current = false;
        })
        .catch(() => {
          audioUnlockedRef.current = false;
          pendingAutoplayRef.current = true;
        });
    } else if (shouldPlay === false) {
      audio.pause();
      setIsPlayingMusic(false);
    }
  }, []);

  const unlockAudio = () => {
    const audio = audioRef.current;
    if (audio && pendingAutoplayRef.current && loadedTrackRef.current) {
      audio.volume = musicMutedRef.current ? 0 : musicVolumeRef.current;
      audio.play()
        .then(() => {
          audioUnlockedRef.current = true;
          pendingAutoplayRef.current = false;
        })
        .catch(() => {
          audioUnlockedRef.current = false;
        });
    }
  };

  const [deviceMode, setDeviceMode] = useState(() => localStorage.getItem('deviceMode') || null);
  const [showMobileSidebar, setShowMobileSidebar] = useState(true);

  const [loginRole, setLoginRole] = useState(() => localStorage.getItem('loginRole') || null);
  const [loginGroup, setLoginGroup] = useState(() => localStorage.getItem('loginGroup') || null);
  const [loginUser, setLoginUser] = useState(() => localStorage.getItem('loginUser') || null);
  const [benchAlert, setBenchAlert] = useState(null);

  const [selectedProfileId, setSelectedProfileId] = useState(() => {
    return localStorage.getItem('selectedProfileId') || null;
  });
  const selectedProfileIdRef = React.useRef(selectedProfileId);
  const loginUserRef = React.useRef(loginUser);
  const loginGroupRef = React.useRef(loginGroup);
  useEffect(() => {
    selectedProfileIdRef.current = selectedProfileId;
  }, [selectedProfileId]);
  useEffect(() => {
    loginUserRef.current = loginUser;
  }, [loginUser]);
  useEffect(() => {
    loginGroupRef.current = loginGroup;
  }, [loginGroup]);
  const [selectedGroup, setSelectedGroup] = useState(() => {
    return localStorage.getItem('selectedGroup') || 'Grupo Principal';
  });
  const [mapData, setMapData] = useState({ playerPositions: {}, npcTokens: [] });

  const toggleDmRollsPublic = React.useCallback(() => {
    setDmRollsPublic(prev => {
      const next = !prev;
      localStorage.setItem('dmRollsPublic', String(next));
      return next;
    });
  }, []);

  useEffect(() => {
    setSocketSessionContext({
      role: loginRole,
      group: loginRole === 'DM' ? selectedGroup : (loginGroup || 'Grupo Principal'),
      username: loginUser,
      dmRollsPublic
    });
  }, [loginRole, loginGroup, selectedGroup, loginUser, dmRollsPublic]);

  const handleLogout = React.useCallback(() => {
    const currentRole = localStorage.getItem('loginRole');
    const token = localStorage.getItem('authToken') || '';
    const logoutHeaders = token ? { 'x-auth-token': token } : undefined;
    if (currentRole === 'DM') {
      fetch('/api/dm/logout', { method: 'POST', credentials: 'include', headers: logoutHeaders }).catch(() => { });
    } else if (currentRole === 'PLAYER') {
      fetch('/api/groups/logout', { method: 'POST', credentials: 'include', headers: logoutHeaders }).catch(() => { });
    }
    setLoginRole(null);
    setLoginGroup(null);
    setLoginUser(null);
    setSelectedProfileId(null);
    setOpenTabs([]);
    setActiveTab(null);
    setPlayers([]);
    setRollHistory([]);
    setNotifications([]);
    setPendingSellRequests([]);
    setGames([]);
    setMapData({ playerPositions: {}, npcTokens: [] });
    setShowGlobalMap(false);
    setShowRollLog(false);
    setShowMusicSelector(false);
    setShowEmbeddedShop(false);
    setShowGroupInfoModal(false);
    setShowNotificationsModal(false);
    setShowGamesModal(false);
    setShowAssignEquipmentModal(false);
    setShowMobileAdminModal(false);
    setRecentRoll(null);
    setShopAlert(null);
    setBenchAlert(null);
    setLiveNotifToast(null);
    setActiveEmotes([]);
    setQuickRollAnim(null);
    loadedTrackRef.current = null;
    pendingSeekRef.current = null;
    pendingAutoplayRef.current = false;
    Object.values(emoteTimersRef.current).forEach(clearTimeout);
    emoteTimersRef.current = {};
    localStorage.removeItem('loginRole');
    localStorage.removeItem('loginGroup');
    localStorage.removeItem('loginUser');
    localStorage.removeItem('selectedProfileId');
    localStorage.removeItem('authToken');
    // Clear tokens
    document.cookie = "dm_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    document.cookie = "player_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
  }, []);

  const loadGroups = React.useCallback(() => {
    return fetch(`/api/groups?t=${Date.now()}`, { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setAvailableGroups(data);
        return data;
      })
      .catch(err => {
        console.error("Error fetching groups:", err);
        return [];
      });
  }, []);

  const verifySession = React.useCallback(() => {
    const role = localStorage.getItem('loginRole');
    if (!role) return;

    if (role === 'DM') {
      fetch('/api/dm/verify', { credentials: 'include' })
        .then(res => {
          if (res.status === 401 || res.status === 403) {
            handleLogout();
            return null;
          }
          return res.json();
        })
        .then(data => {
          if (!data) return;
          if (!data.success) {
            handleLogout();
          } else if (data.username !== undefined) {
            setLoginUser(data.username || null);
            if (data.username) localStorage.setItem('loginUser', data.username);
            else localStorage.removeItem('loginUser');
          }
        })
        .catch(err => {
          console.warn("No se pudo verificar la sesión DM (error de red):", err);
        });
    } else if (role === 'PLAYER') {
      fetch('/api/groups/verify-session', { credentials: 'include' })
        .then(res => {
          if (res.status === 401 || res.status === 403) {
            handleLogout();
            return null;
          }
          return res.json();
        })
        .then(data => {
          if (!data) return;
          if (!data.success) {
            handleLogout();
          } else {
            if (data.group && data.group !== localStorage.getItem('loginGroup')) {
              setLoginGroup(data.group);
              localStorage.setItem('loginGroup', data.group);
            }
            if (data.username !== undefined) {
              setLoginUser(data.username || null);
              if (data.username) localStorage.setItem('loginUser', data.username);
              else localStorage.removeItem('loginUser');
            }
          }
        })
        .catch(err => {
          console.warn("No se pudo verificar la sesión de jugador (error de red):", err);
        });
    }
  }, [handleLogout]);

  useEffect(() => {
    // Fetch available groups for the login screen
    loadGroups();
    verifySession();
  }, [loadGroups, verifySession]);

  useEffect(() => {
    if (!loginRole) return;

    const loadPlayers = () => {
      fetch(`/api/players?t=${Date.now()}`, { credentials: 'include', cache: 'no-store' })
        .then(res => {
          if (!res.ok) {
            if (res.status === 401) handleLogout();
            throw new Error('Unauthorized');
          }
          return res.json();
        })
        .then(data => {
          if (Array.isArray(data)) setPlayers(data);
        })
        .catch(err => console.error("Error fetching players:", err));
    };

    const loadMap = () => {
      fetch(`/api/map?t=${Date.now()}`, { credentials: 'include', cache: 'no-store' })
        .then(res => {
          if (!res.ok) {
            if (res.status === 401) handleLogout();
            throw new Error('Unauthorized');
          }
          return res.json();
        })
        .then(data => setMapData(data))
        .catch(err => console.error("Error fetching map:", err));
    };

    const loadRolls = () => {
      fetch(`/api/dm/rolls?t=${Date.now()}`, { credentials: 'include', cache: 'no-store' })
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) setRollHistory(data);
        })
        .catch(err => console.error("Error fetching rolls:", err));
    };

    const loadNotifications = () => {
      fetch(`/api/notifications?t=${Date.now()}`, { credentials: 'include', cache: 'no-store' })
        .then(res => (res.ok ? res.json() : []))
        .then(data => {
          if (Array.isArray(data)) setNotifications(data);
        })
        .catch(err => console.error("Error fetching notifications:", err));
    };

    const loadGames = () => {
      fetch(`/api/games?t=${Date.now()}`, { credentials: 'include', cache: 'no-store' })
        .then(res => (res.ok ? res.json() : []))
        .then(data => {
          if (Array.isArray(data)) setGames(data);
        })
        .catch(err => console.error("Error fetching games:", err));
    };

    const loadPendingSellRequests = () => {
      const token = localStorage.getItem('authToken');
      fetch(`/api/shop/sell-requests?status=pending&t=${Date.now()}`, {
        credentials: 'include',
        cache: 'no-store',
        headers: token ? { 'x-auth-token': token } : undefined
      })
        .then(res => (res.ok ? res.json() : []))
        .then(data => {
          if (Array.isArray(data)) setPendingSellRequests(data);
        })
        .catch(err => console.error("Error fetching pending sell requests:", err));
    };

    loadPlayers();
    loadMap();
    loadNotifications();
    loadGames();
    if (loginRole === 'DM') {
      loadRolls();
      loadPendingSellRequests();
    }

    const audioEl = audioRef.current;
    socket.connect();

    const handleConnect = () => {
      verifySession();
    };

    let updateTimeout;
    let mapUpdateTimeout;

    const handleUpdate = () => {
      clearTimeout(updateTimeout);
      updateTimeout = setTimeout(() => {
        loadPlayers();
        loadMap();
        loadGroups();
      }, 300);
    };

    const handlePlayerUpdated = (updatedPlayer) => {
      if (updatedPlayer && updatedPlayer.id) {
        if ((pendingUpdatesRef.current[updatedPlayer.id] || 0) > 0) {
          staleRemoteSyncRef.current[updatedPlayer.id] = updatedPlayer;
          return;
        }
        setPlayers(prev => prev.map(p => p.id === updatedPlayer.id ? updatedPlayer : p));
      }
    };

    const handleMapUpdated = () => {
      clearTimeout(mapUpdateTimeout);
      mapUpdateTimeout = setTimeout(() => {
        loadMap();
      }, 150);
    };

    socket.on('connect', handleConnect);
    socket.on('update', handleUpdate);
    socket.on('player_updated', handlePlayerUpdated);
    socket.on('map_updated', handleMapUpdated);

    socket.on('hallucination', () => {
      setIsHallucinating(true);
      if (hallucinationTimerRef.current) clearTimeout(hallucinationTimerRef.current);
      hallucinationTimerRef.current = setTimeout(() => setIsHallucinating(false), 5000);
    });

    const showRollToast = (data) => {
      setRecentRoll(data);
      if (recentRollTimerRef.current) clearTimeout(recentRollTimerRef.current);
      recentRollTimerRef.current = setTimeout(() => setRecentRoll(null), 8000);
    };

    socket.on('dice_roll_result', (data) => {
      if (!data) return;
      if (loginRole === 'DM') {
        showRollToast(data);
        setRollHistory(prev => {
          if (data.id && prev.some(r => r.id === data.id)) {
            return prev.map(r => (r.id === data.id ? data : r));
          }
          const updated = [...prev, data];
          return updated.length > 200 ? updated.slice(updated.length - 200) : updated;
        });
      } else if (loginRole === 'PLAYER') {
        const myGroup = loginGroupRef.current || 'Grupo Principal';
        const groupMatches = !data.group || data.group === 'ALL' || data.group === myGroup;
        if (!data.isHidden && groupMatches) {
          showRollToast(data);
        }
      }
    });

    socket.on('roll_updated', (updated) => {
      if (!updated || !updated.id) return;
      setRollHistory(prev => prev.map(r => (r.id === updated.id ? updated : r)));
      setRecentRoll(prev => (prev && prev.id === updated.id ? updated : prev));
    });

    socket.on('rolls_cleared', () => {
      setRollHistory([]);
      setRecentRoll(null);
    });

    socket.on('shop_alert', (data) => {
      if (loginRole === 'DM') {
        setShopAlert(data);
        if (shopAlertTimerRef.current) clearTimeout(shopAlertTimerRef.current);
        shopAlertTimerRef.current = setTimeout(() => setShopAlert(null), 7000);
      }
    });

    socket.on('bench_request', (data) => {
      if (loginRole === 'DM') {
        setBenchAlert(data);
        if (benchAlertTimerRef.current) clearTimeout(benchAlertTimerRef.current);
        benchAlertTimerRef.current = setTimeout(() => setBenchAlert(null), 9000);
      }
    });

    socket.on('notification_new', (notif) => {
      if (!notif || !notif.id) return;
      setNotifications(prev => [notif, ...prev.filter(n => n.id !== notif.id)].slice(0, 300));
      const curProfile = selectedProfileIdRef.current;
      const curUser = loginUserRef.current;
      const viewerId = getViewerId(loginRole, curProfile);
      if (
        isNotificationForViewer(notif, { loginRole, selectedProfileId: curProfile, loginUser: curUser }) &&
        isNotificationUnread(notif, viewerId)
      ) {
        setLiveNotifToast(notif);
        if (liveNotifTimerRef.current) clearTimeout(liveNotifTimerRef.current);
        liveNotifTimerRef.current = setTimeout(() => setLiveNotifToast(null), 10000);
      }
    });

    socket.on('notifications_updated', (list) => {
      if (Array.isArray(list)) {
        setNotifications(list);
      }
    });

    socket.on('sell_requests_updated', (list) => {
      if (loginRole === 'DM' && Array.isArray(list)) {
        setPendingSellRequests(list.filter(r => r && r.status === 'pending'));
      }
    });

    socket.on('game_created', (game) => {
      if (game && game.id) {
        setGames(prev => [game, ...prev.filter(g => g.id !== game.id)]);
      }
    });

    socket.on('game_updated', (game) => {
      if (game && game.id) {
        setGames(prev => prev.some(g => g.id === game.id) ? prev.map(g => g.id === game.id ? game : g) : [game, ...prev]);
      }
    });

    socket.on('game_deleted', (data) => {
      if (data && data.gameId) {
        setGames(prev => prev.filter(g => g.id !== data.gameId));
      }
    });

    socket.on('player_emote', (emote) => {
      if (!emote || !emote.id) return;
      setActiveEmotes(prev => [...prev.slice(-7), emote]);
      const timer = setTimeout(() => {
        setActiveEmotes(prev => prev.filter(e => e.id !== emote.id));
        delete emoteTimersRef.current[emote.id];
      }, 3600);
      emoteTimersRef.current[emote.id] = timer;
    });

    socket.on('music_control', (data) => {
      if (!data) return;
      if (data.state) {
        latestMusicStateRef.current = data.state;
      }
      const audio = audioRef.current;

      if (data.action === 'stop') {
        loadedTrackRef.current = null;
        pendingSeekRef.current = null;
        pendingAutoplayRef.current = false;
        latestMusicStateRef.current = null;
        if (audio) {
          audio.pause();
          audio.removeAttribute('src');
          audio.load();
        }
        setCurrentSongTitle(null);
        setIsPlayingMusic(false);
        setMusicCurrentTime(0);
        setMusicDuration(0);
        return;
      }

      if (data.action === 'seek' && data.senderSocketId && data.senderSocketId === socket.id) {
        return;
      }

      const track = data.track || data.state?.track || loadedTrackRef.current;
      if (!audio) {
        if (track) setCurrentSongTitle(track);
        setIsPlayingMusic(data.action === 'play' || data.action === 'resume' || Boolean(data.state?.isPlaying));
        if (typeof data.time === 'number') setMusicCurrentTime(Math.max(0, data.time));
        return;
      }

      if (data.action === 'play') {
        applyTrackAndTime(audio, track, typeof data.time === 'number' ? data.time : 0, true);
      } else if (data.action === 'pause') {
        applyTrackAndTime(audio, track, typeof data.time === 'number' ? data.time : undefined, false);
      } else if (data.action === 'resume') {
        const remoteTime = typeof data.time === 'number' ? data.time : undefined;
        const shouldResync = remoteTime !== undefined && Math.abs((audio.currentTime || 0) - remoteTime) > 1.5;
        applyTrackAndTime(audio, track, shouldResync ? remoteTime : undefined, true);
      } else if (data.action === 'seek') {
        const nextTime = typeof data.time === 'number' ? Math.max(0, data.time) : 0;
        applyTrackAndTime(audio, track, nextTime, undefined);
      }
    });

    socket.on('music_sync', (state) => {
      latestMusicStateRef.current = state || null;
      if (!state || !state.track) return;

      let targetTime = state.currentTime || 0;
      if (state.isPlaying) {
        const elapsed = (Date.now() - (state.timestamp || Date.now())) / 1000;
        targetTime += Math.max(0, elapsed);
      }

      const audio = audioRef.current;
      if (!audio) {
        setCurrentSongTitle(state.track);
        setIsPlayingMusic(Boolean(state.isPlaying));
        setMusicCurrentTime(targetTime);
        return;
      }
      applyTrackAndTime(audio, state.track, targetTime, Boolean(state.isPlaying));
    });

    return () => {
      clearTimeout(updateTimeout);
      clearTimeout(mapUpdateTimeout);
      if (liveNotifTimerRef.current) clearTimeout(liveNotifTimerRef.current);
      if (recentRollTimerRef.current) clearTimeout(recentRollTimerRef.current);
      if (shopAlertTimerRef.current) clearTimeout(shopAlertTimerRef.current);
      if (benchAlertTimerRef.current) clearTimeout(benchAlertTimerRef.current);
      if (hallucinationTimerRef.current) clearTimeout(hallucinationTimerRef.current);
      Object.values(emoteTimersRef.current).forEach(clearTimeout);
      emoteTimersRef.current = {};
      socket.off('connect', handleConnect);
      socket.off('update', handleUpdate);
      socket.off('player_updated', handlePlayerUpdated);
      socket.off('map_updated', handleMapUpdated);
      socket.off('hallucination');
      socket.off('dice_roll_result');
      socket.off('roll_updated');
      socket.off('rolls_cleared');
      socket.off('shop_alert');
      socket.off('bench_request');
      socket.off('notification_new');
      socket.off('notifications_updated');
      socket.off('sell_requests_updated');
      socket.off('game_created');
      socket.off('game_updated');
      socket.off('game_deleted');
      socket.off('player_emote');
      socket.off('music_control');
      socket.off('music_sync');
      socket.disconnect();
      if (audioEl) {
        audioEl.pause();
      }
    };
  }, [loginRole, handleLogout, loadGroups, verifySession, applyTrackAndTime]);

  const refreshPlayers = () => {
    loadGroups();
    return fetch(`/api/players?t=${Date.now()}`, { credentials: 'include', cache: 'no-store' })
      .then(res => {
        if (!res.ok) {
          if (res.status === 401) handleLogout();
          throw new Error('Unauthorized');
        }
        return res.json();
      })
      .then(data => {
        if (Array.isArray(data)) setPlayers(data);
        return data;
      })
      .catch(err => console.error("Error refreshing players:", err));
  };

  const openPlayer = (playerId) => {
    setShowGlobalMap(false);
    setOpenTabs(prev => (prev.includes(playerId) ? prev : [...prev, playerId]));
    setActiveTab(playerId);
    setShowMobileSidebar(false);
  };

  const closePlayer = (playerId) => {
    const newTabs = openTabs.filter(id => id !== playerId);
    setOpenTabs(newTabs);
    if (activeTab === playerId) {
      setActiveTab(newTabs.length > 0 ? newTabs[newTabs.length - 1] : null);
    }
    if (newTabs.length === 0) {
      setShowGlobalMap(false);
    }
  };

  const updatePlayer = (updatedPlayer) => {
    const pid = updatedPlayer.id;
    const prevPlayer = playersRef.current.find(p => p.id === pid);

    // Optimistic UI update
    playersRef.current = playersRef.current.map(p => p.id === pid ? updatedPlayer : p);
    setPlayers(prev => prev.map(p => p.id === pid ? updatedPlayer : p));

    let payload = updatedPlayer;
    if (prevPlayer) {
      const diff = {};
      const keys = new Set([...Object.keys(prevPlayer), ...Object.keys(updatedPlayer)]);
      for (const k of keys) {
        const a = prevPlayer[k];
        const b = updatedPlayer[k];
        if (!Object.is(a, b)) {
          if (typeof a === 'object' && typeof b === 'object' && a !== null && b !== null) {
            if (JSON.stringify(a) !== JSON.stringify(b)) {
              diff[k] = b;
            }
          } else {
            diff[k] = b;
          }
        }
      }
      if (Object.keys(diff).length === 0) return;
      payload = diff;
    }

    pendingUpdatesRef.current[pid] = (pendingUpdatesRef.current[pid] || 0) + 1;
    fetch(`/api/players/${pid}`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(async (res) => {
        if (res.status === 401) {
          handleLogout();
          return;
        }
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          console.error('Error guardando personaje:', errData.error || res.status);
          if (prevPlayer) {
            setPlayers(prev => prev.map(p => p.id === pid ? prevPlayer : p));
          }
        }
      })
      .catch(err => {
        console.error("Error updating player:", err);
      })
      .finally(() => {
        pendingUpdatesRef.current[pid] = Math.max(0, (pendingUpdatesRef.current[pid] || 1) - 1);
        if (pendingUpdatesRef.current[pid] === 0 && staleRemoteSyncRef.current[pid]) {
          delete staleRemoteSyncRef.current[pid];
          refreshPlayers();
        }
      });
  };

  const deletePlayer = (playerId) => {
    if (window.confirm("¿Estás seguro de que quieres eliminar a este personaje?")) {
      setPlayers(prev => prev.filter(p => p.id !== playerId));
      closePlayer(playerId);
      fetch(`/api/players/${playerId}`, {
        method: 'DELETE',
        credentials: 'include'
      })
        .then(res => {
          if (!res.ok) {
            if (res.status === 401) handleLogout();
            refreshPlayers();
          }
        })
        .catch(err => {
          console.error("Error deleting player:", err);
          refreshPlayers();
        });
    }
  };

  const handleSelectProfile = (id) => {
    setSelectedProfileId(id);
    setActiveTab(id);
    setOpenTabs([id]);
    localStorage.setItem('selectedProfileId', id);
    setShowMobileSidebar(false);
  };

  const handleSwitchCharacter = () => {
    setSelectedProfileId(null);
    setActiveTab(null);
    setOpenTabs([]);
    loadedTrackRef.current = null;
    localStorage.removeItem('selectedProfileId');
  };

  const handleGroupChange = (group) => {
    if (group && group !== 'Nuevo Grupo...') {
      setAvailableGroups(prev => (prev.includes(group) ? prev : [...prev, group]));
    }
    setSelectedGroup(group);
    localStorage.setItem('selectedGroup', group);
    // Optionally clear active tab when switching groups
    setActiveTab(null);
    setOpenTabs([]);
  };

  const handleClearRolls = async () => {
    if (window.confirm("¿Seguro que quieres borrar todas las tiradas registradas?")) {
      try {
        await fetch('/api/dm/rolls', {
          method: 'DELETE',
          credentials: 'include'
        });
        setRollHistory([]);
      } catch (err) {
        console.error("Error clearing rolls:", err);
      }
    }
  };

  const handleRevealRoll = async (rollId) => {
    if (!rollId || loginRole !== 'DM') return;
    try {
      const targetGroup = selectedGroup && selectedGroup !== 'Nuevo Grupo...' ? selectedGroup : undefined;
      const res = await fetch(`/api/dm/rolls/${rollId}/reveal`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetGroup })
      });
      if (res.ok) {
        const data = await res.json();
        const updated = data?.roll;
        if (updated) {
          setRollHistory(prev => prev.map(r => (r.id === updated.id ? updated : r)));
          setRecentRoll(prev => (prev && prev.id === updated.id ? updated : prev));
        }
      }
    } catch (err) {
      console.error("Error revelando tirada:", err);
    }
  };

  const handleMusicPlay = React.useCallback((track) => {
    emitMusicControl({ action: 'play', track, time: 0 });
  }, []);

  const handleMusicPause = React.useCallback(() => {
    const time = audioRef.current?.currentTime || 0;
    emitMusicControl({ action: 'pause', time });
  }, []);

  const handleMusicResume = React.useCallback(() => {
    const time = audioRef.current?.currentTime || 0;
    emitMusicControl({ action: 'resume', time });
  }, []);

  const handleMusicSeek = React.useCallback((newTime) => {
    const dur = audioRef.current?.duration;
    let clamped = Math.max(0, Number(newTime) || 0);
    if (Number.isFinite(dur) && dur > 0) {
      clamped = Math.min(dur, clamped);
    }
    if (audioRef.current) {
      if (audioRef.current.readyState >= 1) {
        audioRef.current.currentTime = clamped;
      } else {
        pendingSeekRef.current = clamped;
      }
      setMusicCurrentTime(clamped);
    }
    emitMusicControl({ action: 'seek', time: clamped });
  }, []);

  const handleMusicSkip = React.useCallback((secondsDelta) => {
    const curr = audioRef.current?.currentTime ?? musicCurrentTime ?? 0;
    const dur = audioRef.current?.duration;
    let target = Math.max(0, curr + secondsDelta);
    if (Number.isFinite(dur) && dur > 0 && target > dur) {
      target = dur;
    }
    handleMusicSeek(target);
  }, [musicCurrentTime, handleMusicSeek]);

  const handleMusicStop = React.useCallback(() => {
    emitMusicControl({ action: 'stop' });
  }, []);

  useEffect(() => {
    if (!isDraggingMiniSlider) return undefined;
    const finishDrag = () => {
      setIsDraggingMiniSlider(false);
      handleMusicSeek(miniSliderValueRef.current);
    };
    window.addEventListener('mouseup', finishDrag);
    window.addEventListener('touchend', finishDrag);
    window.addEventListener('touchcancel', finishDrag);
    return () => {
      window.removeEventListener('mouseup', finishDrag);
      window.removeEventListener('touchend', finishDrag);
      window.removeEventListener('touchcancel', finishDrag);
    };
  }, [isDraggingMiniSlider, handleMusicSeek]);

  useEffect(() => {
    if (!loginRole || (loginRole !== 'DM' && !selectedProfileId)) {
      loadedTrackRef.current = null;
      return;
    }
    const audio = audioRef.current;
    const state = latestMusicStateRef.current;
    if (!audio || !state?.track || loadedTrackRef.current) return;
    let targetTime = state.currentTime || 0;
    if (state.isPlaying) {
      const elapsed = (Date.now() - (state.timestamp || Date.now())) / 1000;
      targetTime += Math.max(0, elapsed);
    }
    applyTrackAndTime(audio, state.track, targetTime, Boolean(state.isPlaying));
  }, [loginRole, selectedProfileId, deviceMode, applyTrackAndTime]);

  useEffect(() => {
    if (players.length === 0) return;
    const validIds = new Set(players.map(p => p.id));
    setOpenTabs(prev => {
      const filtered = prev.filter(id => validIds.has(id));
      return filtered.length === prev.length ? prev : filtered;
    });
    setActiveTab(prev => {
      if (!prev || validIds.has(prev)) return prev;
      const remaining = openTabs.filter(id => validIds.has(id));
      return remaining.length > 0 ? remaining[remaining.length - 1] : null;
    });
  }, [players, openTabs]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return undefined;
    if (!currentSongTitle) {
      navigator.mediaSession.metadata = null;
      return undefined;
    }
    const clean = currentSongTitle.split('/').pop().replace(/\.mp3$/i, '');
    if (typeof window !== 'undefined' && typeof window.MediaMetadata === 'function') {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: clean,
        artist: 'Ambientación de Mesa D&D',
        artwork: [{ src: '/dm-icon.svg', sizes: '512x512', type: 'image/svg+xml' }]
      });
    }
    navigator.mediaSession.playbackState = isPlayingMusic ? 'playing' : 'paused';
    if (loginRole === 'DM') {
      navigator.mediaSession.setActionHandler('play', handleMusicResume);
      navigator.mediaSession.setActionHandler('pause', handleMusicPause);
      navigator.mediaSession.setActionHandler('seekbackward', () => handleMusicSkip(-10));
      navigator.mediaSession.setActionHandler('seekforward', () => handleMusicSkip(10));
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details?.seekTime === 'number') handleMusicSeek(details.seekTime);
      });
    }
    return () => {
      try {
        navigator.mediaSession.setActionHandler('play', null);
        navigator.mediaSession.setActionHandler('pause', null);
        navigator.mediaSession.setActionHandler('seekbackward', null);
        navigator.mediaSession.setActionHandler('seekforward', null);
        navigator.mediaSession.setActionHandler('seekto', null);
      } catch {
        // Ignore unsupported action clear
      }
    };
  }, [currentSongTitle, isPlayingMusic, loginRole, handleMusicResume, handleMusicPause, handleMusicSkip, handleMusicSeek]);

  const allGroups = Array.from(new Set([
    ...availableGroups,
    ...players.map(p => p.group || 'Grupo Principal')
  ]));

  useEffect(() => {
    if (
      loginRole === 'DM' &&
      allGroups.length > 0 &&
      selectedGroup !== 'Nuevo Grupo...' &&
      !allGroups.includes(selectedGroup)
    ) {
      setSelectedGroup(allGroups[0]);
      localStorage.setItem('selectedGroup', allGroups[0]);
    }
  }, [loginRole, allGroups, selectedGroup]);

  if (!deviceMode) {
    return (
      <DeviceSelectorScreen
        onSelectDevice={(mode) => {
          setDeviceMode(mode);
          localStorage.setItem('deviceMode', mode);
        }}
      />
    );
  }

  if (!loginRole) {
    return (
      <LoginScreen
        groups={availableGroups.length > 0 ? availableGroups : ['Grupo Principal']}
        onLoginDM={(username = null) => {
          setLoginRole('DM');
          setLoginUser(username || null);
          localStorage.setItem('loginRole', 'DM');
          if (username) localStorage.setItem('loginUser', username);
          else localStorage.removeItem('loginUser');
          loadGroups();
        }}
        onLoginPlayer={(group, username = null) => {
          setLoginRole('PLAYER');
          setLoginGroup(group);
          setLoginUser(username || null);
          localStorage.setItem('loginRole', 'PLAYER');
          localStorage.setItem('loginGroup', group);
          if (username) localStorage.setItem('loginUser', username);
          else localStorage.removeItem('loginUser');
        }}
      />
    );
  }

  const isReadOnly = loginRole !== 'DM';

  // Si es jugador y aún no ha seleccionado su personaje, le mostramos el selector
  if (isReadOnly && !selectedProfileId) {
    // Filtramos para que solo vea los personajes de su grupo
    const groupPlayers = players.filter(p => (p.group || 'Grupo Principal') === loginGroup);
    return (
      <ProfileSelector
        players={groupPlayers}
        loginUser={loginUser}
        loginGroup={loginGroup}
        onSelect={handleSelectProfile}
        onLogout={handleLogout}
        onPlayersRefresh={refreshPlayers}
      />
    );
  }

  const currentOpenTabs = isReadOnly ? Array.from(new Set([selectedProfileId, activeTab].filter(Boolean))) : openTabs;
  const currentActiveTab = isReadOnly ? (activeTab || selectedProfileId) : activeTab;

  // Filter players for the view
  const dmPlayers = players.filter(p => (p.group || 'Grupo Principal') === selectedGroup);
  const playerParty = players.filter(p => (p.group || 'Grupo Principal') === loginGroup);

  const visiblePlayers = isReadOnly ? playerParty : dmPlayers;
  const activeMapPlayers = visiblePlayers.filter(p => !p.inBench);

  const renderSidebar = deviceMode === 'pc' || showMobileSidebar;
  const renderSheetArea = deviceMode === 'pc' || !showMobileSidebar;

  const viewerId = getViewerId(loginRole, selectedProfileId);
  const unreadNotificationsCount = notifications.filter(
    (n) =>
      isNotificationForViewer(n, { loginRole, selectedProfileId, loginUser }) &&
      isNotificationUnread(n, viewerId)
  ).length;
  const activeGamesCount = games.filter((g) => g.status === 'active').length;

  const openNotifications = (tab = 'inbox', targetPlayerId = null) => {
    setNotificationsInitialTab(tab);
    setDmMessageTargetId(targetPlayerId);
    setShowNotificationsModal(true);
  };

  const openGames = (gameId = null, section = null) => {
    if (gameId) setActiveGameId(gameId);
    setGamesInitialSection(section);
    setShowGamesModal(true);
  };

  const openAssignEquipment = (targetPlayerId = null) => {
    if (loginRole !== 'DM') return;
    setAssignEquipmentTargetId(targetPlayerId);
    setShowAssignEquipmentModal(true);
  };

  const openMobileAdminModal = () => {
    if (loginRole !== 'DM') return;
    setShowMobileAdminModal(true);
    setLanError('');
    setCopiedUrl('');
    const token = localStorage.getItem('authToken');
    fetch('/api/dm/lan-info', {
      credentials: 'include',
      cache: 'no-store',
      headers: token ? { 'x-auth-token': token } : undefined
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('No se pudo obtener la IP local'))))
      .then((data) => setLanInfo(data))
      .catch((err) => setLanError(err.message || 'Error al consultar la red'));
  };

  const handleMarkNotificationRead = (notificationId) => {
    if (!viewerId) return;
    fetch('/api/notifications/read', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ viewerId, notificationId })
    }).catch(() => {});
  };

  const handleApproveSellRequest = async (requestId, priceOverride = null) => {
    if (loginRole !== 'DM' || !requestId) return null;
    setSellRequestActionBusy(requestId);
    try {
      const token = localStorage.getItem('authToken');
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const body = priceOverride ? { priceNum: priceOverride.priceNum, priceCoin: priceOverride.priceCoin } : {};
      const res = await fetch(`/api/shop/sell-requests/${encodeURIComponent(requestId)}/approve`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify(body)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'No se pudo aceptar la venta.');
      setPendingSellRequests(prev => prev.filter(r => r.id !== requestId));
      refreshPlayers();
      return data;
    } finally {
      setSellRequestActionBusy(null);
    }
  };

  const handleRejectSellRequest = async (requestId, reason = '') => {
    if (loginRole !== 'DM' || !requestId) return null;
    setSellRequestActionBusy(requestId);
    try {
      const token = localStorage.getItem('authToken');
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch(`/api/shop/sell-requests/${encodeURIComponent(requestId)}/reject`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({ reason })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'No se pudo rechazar la venta.');
      setPendingSellRequests(prev => prev.filter(r => r.id !== requestId));
      return data;
    } finally {
      setSellRequestActionBusy(null);
    }
  };

  return (
    <div onClick={unlockAudio} className={`flex ${deviceMode === 'mobile' ? 'min-h-[100dvh] flex-col' : 'h-screen overflow-hidden'} bg-neutral-900 text-white font-sans ${isHallucinating ? 'animate-hallucination pointer-events-none' : ''}`}>
      {renderSidebar && (
        <Sidebar
          players={visiblePlayers}
          allPlayers={players}
          openPlayer={openPlayer}
          activeTab={currentActiveTab}
          isReadOnly={isReadOnly}
          loginUser={loginUser}
          onPlayersRefresh={refreshPlayers}
          onGroupsRefresh={loadGroups}
          onLogout={handleLogout}
          onSwitchCharacter={handleSwitchCharacter}
          groups={allGroups}
          selectedGroup={selectedGroup}
          onGroupChange={handleGroupChange}
          onOpenGlobalMap={() => { setShowGlobalMap(true); setShowMobileSidebar(false); }}
          onOpenRollsLog={() => setShowRollLog(true)}
          onOpenMusicSelector={() => setShowMusicSelector(true)}
          onOpenShop={() => setShowEmbeddedShop(true)}
          onOpenGroupInfo={() => setShowGroupInfoModal(true)}
          onOpenMobileAdmin={loginRole === 'DM' ? openMobileAdminModal : null}
          onOpenGames={openGames}
          onOpenNotifications={openNotifications}
          onSendDmMessage={(targetPlayer) => openNotifications('compose', targetPlayer.id)}
          onOpenAssignEquipment={loginRole === 'DM' ? openAssignEquipment : null}
          dmRollsPublic={dmRollsPublic}
          onToggleDmRollsPublic={toggleDmRollsPublic}
          unreadNotificationsCount={unreadNotificationsCount}
          activeGamesCount={activeGamesCount}
          activeEmotes={activeEmotes}
          selectedProfileId={selectedProfileId}
          deviceMode={deviceMode}
        />
      )}
      {renderSheetArea && (
        <div className={`flex-1 flex flex-col min-w-0 ${deviceMode === 'mobile' ? 'min-h-[100dvh]' : ''}`}>
          <SheetArea
            players={visiblePlayers}
            mapPlayers={activeMapPlayers}
            openTabs={currentOpenTabs}
            activeTab={currentActiveTab}
            setActiveTab={isReadOnly ? () => { } : setActiveTab}
            closePlayer={isReadOnly ? () => { } : closePlayer}
            updatePlayer={updatePlayer}
            deletePlayer={deletePlayer}
            isReadOnly={isReadOnly}
            loginUser={loginUser}
            onLogout={handleLogout}
            onSwitchCharacter={handleSwitchCharacter}
            groups={allGroups}
            mapData={mapData}
            setMapData={setMapData}
            showGlobalMap={showGlobalMap}
            selectedProfileId={selectedProfileId}
            deviceMode={deviceMode}
            onBackToMenu={() => setShowMobileSidebar(true)}
            onPlayersRefresh={refreshPlayers}
            onOpenGames={openGames}
            onOpenNotifications={openNotifications}
            onOpenShop={() => setShowEmbeddedShop(true)}
            onOpenAssignEquipment={loginRole === 'DM' ? openAssignEquipment : null}
            dmRollsPublic={dmRollsPublic}
            onToggleDmRollsPublic={toggleDmRollsPublic}
            unreadNotificationsCount={unreadNotificationsCount}
            activeGamesCount={activeGamesCount}
          />
        </div>
      )}

      {/* Roll Log Modal for DM */}
      {showRollLog && loginRole === 'DM' && (
        <div className="fixed inset-0 z-[9999] bg-black/80 flex justify-center items-center backdrop-blur-sm p-4">
          <div className="bg-neutral-900 border border-amber-600 rounded-xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-[0_0_30px_rgba(245,158,11,0.2)]">
            <div className="flex justify-between items-center p-4 border-b border-amber-600/50">
              <h2 className="text-xl font-bold text-amber-500 flex items-center gap-2">
                📜 Registro de Tiradas
              </h2>
              <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-end">
                <button
                  type="button"
                  onClick={toggleDmRollsPublic}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    dmRollsPublic
                      ? 'bg-emerald-900/40 hover:bg-emerald-800/60 border-emerald-500/60 text-emerald-300'
                      : 'bg-neutral-800/80 hover:bg-neutral-700 border-amber-500/40 text-amber-300'
                  }`}
                  title={dmRollsPublic ? 'Tus tiradas como DM son públicas. Clic para ocultarlas.' : 'Tus tiradas como DM son ocultas. Clic para hacerlas públicas.'}
                >
                  {dmRollsPublic ? '👁️ DM: Públicas' : '🙈 DM: Ocultas'}
                </button>
                {rollHistory.length > 0 && (
                  <button
                    onClick={handleClearRolls}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-red-900/40 hover:bg-red-800/70 border border-red-500/60 text-red-300 hover:text-white rounded-lg text-xs font-bold transition-all shadow-[0_0_10px_rgba(239,68,68,0.25)] hover:scale-105 active:scale-95"
                    title="Borrar todas las tiradas registradas"
                  >
                    🗑️ Limpiar Registro
                  </button>
                )}
                <button
                  onClick={() => setShowRollLog(false)}
                  className="text-neutral-400 hover:text-white transition-colors text-2xl leading-none w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10"
                >
                  &times;
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar flex flex-col-reverse">
              {rollHistory.length === 0 ? (
                <div className="text-center text-neutral-500 italic py-8">No hay tiradas registradas aún.</div>
              ) : (
                [...rollHistory].reverse().map((roll, idx) => {
                  const date = new Date(roll.timestamp);
                  const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                  const diceBreakdown = roll.dice && roll.dice.length > 0
                    ? roll.dice.map(d => `d${d.sides}: ${d.value}`).join(' + ')
                    : '';
                  const modPart = typeof roll.mod === 'number' && roll.mod !== 0
                    ? (roll.mod > 0 ? ` + ${roll.mod}` : ` - ${Math.abs(roll.mod)}`)
                    : '';
                  return (
                    <div key={roll.id || idx} className="flex items-center gap-3 bg-black/40 border border-neutral-800 rounded-lg p-3 hover:border-neutral-600 transition-colors">
                      {roll.avatar ? (
                        <img src={roll.avatar} alt="Avatar" className="w-10 h-10 rounded-full border border-neutral-600 object-cover" />
                      ) : (
                        <div className="w-10 h-10 rounded-full border border-neutral-600 bg-neutral-800 flex items-center justify-center font-bold text-neutral-400">
                          {roll.playerName ? roll.playerName.charAt(0).toUpperCase() : '?'}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-baseline mb-1 gap-2">
                          <span className="font-bold text-amber-500 truncate">{roll.playerName || 'Jugador'}</span>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {roll.rollerRole === 'DM' && (
                              roll.isHidden ? (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-600 text-neutral-300 font-bold">
                                  🙈 Oculta
                                </span>
                              ) : (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950/60 border border-emerald-600/50 text-emerald-300 font-bold">
                                  👁️ Visible
                                </span>
                              )
                            )}
                            <span className="text-xs text-neutral-500 font-mono">{timeStr}</span>
                          </div>
                        </div>
                        <div className="text-sm text-neutral-300 truncate">
                          {roll.label ? (
                            <span className="font-semibold text-amber-300">{roll.label} </span>
                          ) : (
                            <>Tirada: </>
                          )}
                          {(diceBreakdown || modPart) && (
                            <span className="text-neutral-500">({diceBreakdown}{modPart})</span>
                          )}
                        </div>
                      </div>
                      {roll.rollerRole === 'DM' && roll.isHidden && roll.id && (
                        <button
                          type="button"
                          onClick={() => handleRevealRoll(roll.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-600/25 hover:bg-amber-600 border border-amber-500/60 text-amber-300 hover:text-black text-xs font-bold transition-colors flex-shrink-0 cursor-pointer"
                          title="Mostrar esta tirada a los jugadores ahora"
                        >
                          👁️ Revelar
                        </button>
                      )}
                      <div className="flex items-center justify-center bg-black/50 border border-amber-700/50 rounded-lg min-w-[3rem] px-2 py-1">
                        <span className="text-2xl font-black text-amber-400 drop-shadow-md">{roll.totalValue}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {recentRoll && (() => {
        const diceList = recentRoll.dice && recentRoll.dice.length > 0 ? recentRoll.dice : [];
        const modNum = typeof recentRoll.mod === 'number' ? recentRoll.mod : 0;
        const modText = modNum !== 0 ? (modNum > 0 ? ` + ${modNum}` : ` - ${Math.abs(modNum)}`) : '';
        const detailText = diceList.length > 0
          ? `${diceList.map(d => `${d.value}`).join(' + ')}${modText}`
          : (modText ? `${recentRoll.totalValue}` : '');
        return (
        <div className="fixed top-8 right-8 z-[9999] bg-black/90 border-2 border-amber-500 rounded-xl p-4 shadow-[0_0_20px_rgba(245,158,11,0.5)] flex items-center gap-4 min-w-[280px] max-w-md animate-bounce-short">
          {recentRoll.avatar ? (
            <img src={recentRoll.avatar} alt="Avatar" className="w-14 h-14 rounded-full border-2 border-amber-500 object-cover" />
          ) : (
            <div className="w-14 h-14 rounded-full border-2 border-amber-500 bg-black/50 flex items-center justify-center text-xl font-bold text-amber-500">
              {recentRoll.playerName ? recentRoll.playerName.charAt(0).toUpperCase() : '?'}
            </div>
          )}
          <div className="flex flex-col flex-1 min-w-0">
            <span className="text-xs text-neutral-300 truncate">
              {recentRoll.label ? (
                <>🎲 <span className="font-bold text-amber-400">{recentRoll.label}</span> (<span className="text-white">{recentRoll.playerName || 'Jugador'}</span>)</>
              ) : (
                <>Tirada de <span className="font-bold text-white">{recentRoll.playerName || 'Jugador'}</span></>
              )}
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black text-amber-500 drop-shadow-md">{recentRoll.totalValue}</span>
              {detailText && (
                <span className="text-xs text-neutral-500 font-mono">
                  ({detailText})
                </span>
              )}
            </div>
            {loginRole === 'DM' && recentRoll.rollerRole === 'DM' && (
              <div className="mt-1 flex items-center gap-2">
                {recentRoll.isHidden ? (
                  <>
                    <span className="text-[10px] text-neutral-400 font-bold">🙈 Oculta</span>
                    {recentRoll.id && (
                      <button
                        type="button"
                        onClick={() => handleRevealRoll(recentRoll.id)}
                        className="px-2 py-0.5 rounded bg-amber-600/30 hover:bg-amber-500 border border-amber-500/60 text-amber-300 hover:text-black text-[10px] font-bold transition-colors cursor-pointer"
                      >
                        👁️ Revelar
                      </button>
                    )}
                  </>
                ) : (
                  <span className="text-[10px] text-emerald-400 font-bold">👁️ Visible para jugadores</span>
                )}
              </div>
            )}
          </div>
          {recentRoll.dice && recentRoll.dice.some(d => d.sides === 20 && d.value === 20) && (
            <img src="/Dados/D20.png?v=3" alt="Crítico" className="w-16 h-16 rounded-md object-cover shadow-[0_0_15px_rgba(250,204,21,0.8)] animate-pulse border-2 border-yellow-400" />
          )}
          {recentRoll.dice && recentRoll.dice.some(d => d.sides === 20 && d.value === 1) && !recentRoll.dice.some(d => d.sides === 20 && d.value === 20) && (
            <img src="/Dados/D1.png?v=3" alt="Pifia" className="w-16 h-16 rounded-md object-cover shadow-[0_0_15px_rgba(239,68,68,0.8)] animate-pulse border-2 border-red-500" />
          )}
          <button
            type="button"
            onClick={() => setRecentRoll(null)}
            className="text-neutral-500 hover:text-white text-sm self-start leading-none p-1 cursor-pointer"
            title="Cerrar aviso"
          >
            ✕
          </button>
        </div>
        );
      })()}

      {/* Live DM Alert for Shop Purchases and Sales */}
      {shopAlert && (
        <div className="fixed top-24 right-8 z-[9999] bg-neutral-900/95 border-2 border-amber-500 rounded-xl p-3.5 shadow-[0_0_25px_rgba(245,158,11,0.4)] flex items-center gap-3.5 min-w-[280px] max-w-md backdrop-blur-md animate-bounce-short">
          <span className="text-3xl">{shopAlert.type === 'buy' ? '🛒' : '💰'}</span>
          <div className="flex flex-col text-sm flex-1 min-w-0">
            <span className="font-bold text-amber-400 font-serif tracking-wide text-xs uppercase">
              {shopAlert.type === 'buy' ? '¡Nueva Compra en el Bazar!' : '¡Venta de Botín!'}
            </span>
            <span className="text-neutral-200 font-medium truncate text-sm">
              <strong className="text-white">{shopAlert.playerName}</strong> {shopAlert.type === 'buy' ? `compró ${shopAlert.itemsSummary}` : `vendió ${shopAlert.qty || 1}x ${shopAlert.itemName}`}
            </span>
            <span className="text-xs text-amber-500/90 font-mono mt-0.5">
              {shopAlert.type === 'buy' ? `Coste: ${shopAlert.costFormatted}${shopAlert.payWithVault ? ' (Cofre Común)' : ''}` : `Ganancia: +${shopAlert.earnedFormatted}`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShopAlert(null)}
            className="text-neutral-400 hover:text-white text-lg p-1 leading-none"
            title="Cerrar aviso"
          >
            ✕
          </button>
        </div>
      )}

      {/* Live DM Panel for Pending Shop Sell Approvals */}
      {loginRole === 'DM' && pendingSellRequests.length > 0 && !showEmbeddedShop && (() => {
        const reqItem = pendingSellRequests[0];
        const isBusy = sellRequestActionBusy === reqItem.id;
        return (
          <div className="fixed top-6 right-8 z-[9998] bg-neutral-900/95 border-2 border-amber-400 rounded-xl p-3.5 shadow-[0_0_28px_rgba(251,191,36,0.45)] flex flex-col gap-2.5 min-w-[300px] max-w-sm backdrop-blur-md">
            <div className="flex items-start gap-3">
              <span className="text-2xl">⚖️</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-amber-300 font-serif tracking-wide text-[11px] uppercase">
                    Venta pendiente ({pendingSellRequests.length})
                  </span>
                </div>
                <div className="text-sm text-white font-semibold truncate">
                  {reqItem.playerName}: {reqItem.itemQty}x {reqItem.itemName}
                </div>
                <div className="text-xs text-neutral-300 truncate">
                  {reqItem.vendorName ? `${reqItem.vendorName} • ` : ''}
                  <span className="text-emerald-400 font-bold">{reqItem.priceFormatted}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleApproveSellRequest(reqItem.id).catch(err => window.alert(err.message))}
                className="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                ✅ Aceptar
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleRejectSellRequest(reqItem.id).catch(err => window.alert(err.message))}
                className="flex-1 py-1.5 px-2.5 rounded-lg bg-red-600/80 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                ❌ Rechazar
              </button>
              <button
                type="button"
                onClick={() => openNotifications('inbox')}
                className="py-1.5 px-2.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-amber-500/40 text-amber-300 text-xs font-bold cursor-pointer"
                title="Abrir todas en la Campanita"
              >
                {pendingSellRequests.length > 1 ? `Ver (${pendingSellRequests.length})` : 'Editar'}
              </button>
            </div>
          </div>
        );
      })()}

      {/* Live DM Alert for Bench Character Requests */}
      {benchAlert && loginRole === 'DM' && (
        <div className="fixed bottom-20 right-8 z-[9999] bg-neutral-900/95 border-2 border-emerald-500 rounded-xl p-3.5 shadow-[0_0_25px_rgba(16,185,129,0.35)] flex items-center gap-3.5 min-w-[280px] max-w-md backdrop-blur-md">
          <span className="text-3xl">🪑</span>
          <div className="flex flex-col text-sm flex-1 min-w-0">
            <span className="font-bold text-emerald-400 font-serif tracking-wide text-xs uppercase">
              Nuevo Personaje en Banquillo
            </span>
            <span className="text-neutral-200 font-medium truncate text-sm">
              <strong className="text-white">{benchAlert.playerName}</strong>
              {benchAlert.owner ? ` (por ${benchAlert.owner})` : ''}
            </span>
            <span className="text-xs text-emerald-300/80 truncate">
              Grupo: {benchAlert.group || 'Grupo Principal'} — Pendiente de aprobación
            </span>
          </div>
          <button
            type="button"
            onClick={() => setBenchAlert(null)}
            className="text-neutral-400 hover:text-white text-lg p-1 leading-none"
            title="Cerrar aviso"
          >
            ✕
          </button>
        </div>
      )}

      {/* Floating Music Control Bar (persiste en segundo plano mientras usas el resto de la app) */}
      {currentSongTitle && (
        <div className="fixed bottom-4 left-4 z-[9999] bg-neutral-900/95 border-2 border-amber-500/60 rounded-full px-3 py-1.5 flex items-center gap-2 shadow-[0_0_20px_rgba(0,0,0,0.85)] backdrop-blur-md max-w-[95vw]">
          <button
            type="button"
            onClick={() => setMiniPlayerCollapsed((c) => !c)}
            className="text-xs text-amber-400 font-bold truncate max-w-[110px] sm:max-w-[160px] md:max-w-[200px] hover:text-amber-300 text-left cursor-pointer"
            title={`${currentSongTitle} (Clic para ${miniPlayerCollapsed ? 'expandir' : 'minimizar'} barra)`}
          >
            🎵 {currentSongTitle.split('/').pop().replace(/\.mp3$/i, '')}
          </button>

          {!miniPlayerCollapsed && loginRole === 'DM' && (
            <div className="flex items-center gap-1.5 border-l border-r border-neutral-700/60 px-2">
              <button
                type="button"
                onClick={() => handleMusicSkip(-10)}
                className="w-7 h-7 flex items-center justify-center rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors text-xs active:scale-95 cursor-pointer"
                title="Retroceder 10s"
              >
                ⏪
              </button>
              <button
                type="button"
                onClick={isPlayingMusic ? handleMusicPause : handleMusicResume}
                className="w-7 h-7 flex items-center justify-center rounded-full bg-amber-600 hover:bg-amber-500 text-black font-bold transition-transform active:scale-95 text-xs shadow-sm cursor-pointer"
                title={isPlayingMusic ? "Pausar música" : "Reanudar música"}
              >
                {isPlayingMusic ? '⏸' : '▶'}
              </button>
              <button
                type="button"
                onClick={() => handleMusicSkip(10)}
                className="w-7 h-7 flex items-center justify-center rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors text-xs active:scale-95 cursor-pointer"
                title="Adelantar 10s"
              >
                ⏩
              </button>
              <input
                type="range"
                min="0"
                max={musicDuration > 0 ? musicDuration : Math.max(100, Math.ceil((miniSliderValue || 0) + 60))}
                step="0.5"
                value={miniSliderValue || 0}
                onMouseDown={() => setIsDraggingMiniSlider(true)}
                onTouchStart={() => setIsDraggingMiniSlider(true)}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setMiniSliderValue(val);
                  miniSliderValueRef.current = val;
                }}
                onMouseUp={(e) => {
                  const val = parseFloat(e.target.value);
                  setIsDraggingMiniSlider(false);
                  handleMusicSeek(val);
                }}
                onTouchEnd={(e) => {
                  const val = parseFloat(e.target.value);
                  setIsDraggingMiniSlider(false);
                  handleMusicSeek(val);
                }}
                onKeyUp={(e) => {
                  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) {
                    handleMusicSeek(parseFloat(e.target.value));
                  }
                }}
                className="w-16 sm:w-24 md:w-28 h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                title={`Posición: ${formatSongTime(miniSliderValue)} / ${musicDuration > 0 ? formatSongTime(musicDuration) : '--:--'}`}
              />
              <span className="text-[11px] font-mono text-neutral-400 whitespace-nowrap hidden sm:inline">
                {formatSongTime(miniSliderValue)}
              </span>
              <button
                type="button"
                onClick={() => setShowMusicSelector(true)}
                className="w-7 h-7 flex items-center justify-center rounded-full bg-blue-900/40 hover:bg-blue-800/60 text-blue-300 hover:text-white transition-colors text-xs ml-0.5 cursor-pointer"
                title="Abrir selector de pistas"
              >
                ⚙️
              </button>
            </div>
          )}

          {!miniPlayerCollapsed && loginRole !== 'DM' && (
            <span className="text-[11px] font-mono text-neutral-400 whitespace-nowrap">
              {formatSongTime(musicCurrentTime)}
            </span>
          )}

          {!miniPlayerCollapsed && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMusicMuted(!musicMuted)}
                className="text-sm text-neutral-300 hover:text-white transition-colors cursor-pointer"
                title={musicMuted ? "Reactivar sonido" : "Silenciar música"}
              >
                {musicMuted || musicVolume === 0 ? "🔇" : "🔊"}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={musicMuted ? 0 : musicVolume}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setMusicVolume(val);
                  setMusicMuted(false);
                  localStorage.setItem('musicVolume', String(val));
                }}
                className="w-14 sm:w-16 md:w-20 h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-amber-500"
                title={`Volumen de música: ${Math.round((musicMuted ? 0 : musicVolume) * 100)}%`}
              />
            </div>
          )}
        </div>
      )}

      {/* Music Selector Modal for DM */}
      {showMusicSelector && loginRole === 'DM' && (
        <Suspense fallback={null}>
          <MusicSelector
            isOpen={showMusicSelector && loginRole === 'DM'}
            onClose={() => setShowMusicSelector(false)}
            currentSongTitle={currentSongTitle}
            isPlaying={isPlayingMusic}
            currentTime={musicCurrentTime}
            duration={musicDuration}
            onPlay={handleMusicPlay}
            onPause={handleMusicPause}
            onResume={handleMusicResume}
            onSeek={handleMusicSeek}
            onSkip={handleMusicSkip}
            onStop={handleMusicStop}
          />
        </Suspense>
      )}

      {/* Group Info Modal for DM */}
      {showGroupInfoModal && loginRole === 'DM' && (
        <GroupInfoModal
          isOpen={showGroupInfoModal && loginRole === 'DM'}
          onClose={() => setShowGroupInfoModal(false)}
          initialGroup={selectedGroup !== 'Nuevo Grupo...' ? selectedGroup : allGroups[0]}
          onSelectGroup={(groupName) => {
            if (groupName && groupName !== selectedGroup) {
              handleGroupChange(groupName);
            }
          }}
          onOpenPlayer={(playerId) => openPlayer(playerId)}
          onGroupsChanged={() => {
            loadGroups();
            refreshPlayers();
          }}
          loginUser={loginUser}
        />
      )}
      {/* Embedded Shop Modal */}
      {showEmbeddedShop && (
        <div className="fixed inset-0 z-[9999] bg-black/85 flex flex-col p-2 sm:p-4 backdrop-blur-md">
          <div className="bg-neutral-900 border-2 border-amber-500 rounded-xl flex-1 flex flex-col overflow-hidden shadow-[0_0_40px_rgba(245,158,11,0.3)]">
            <div className="flex justify-between items-center p-3 sm:p-4 border-b border-amber-500/40 bg-black/50">
              <div className="flex items-center gap-2">
                <span className="text-xl sm:text-2xl">🏪</span>
                <h2 className="text-base sm:text-xl font-bold font-serif uppercase tracking-widest text-amber-500">
                  El Bazar de los 11 Reinos
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="/tienda/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-amber-900/40 hover:bg-amber-800/60 border border-amber-500/50 text-amber-300 hover:text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1 shadow-sm"
                  title="Abrir la Tienda en una pestaña independiente"
                >
                  ↗ Abrir en pestaña nueva
                </a>
                <button
                  type="button"
                  onClick={() => setShowEmbeddedShop(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition-colors border border-red-500/50 text-xl leading-none"
                  title="Cerrar"
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="flex-1 w-full bg-neutral-950 overflow-hidden relative">
              <iframe
                src="/tienda/"
                title="El Bazar de los 11 Reinos"
                className="w-full h-full border-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Toast Emergente de Campanita / Invitación a Juego */}
      {liveNotifToast && (
        <div className="fixed bottom-6 right-6 z-[9998] bg-neutral-900/95 border-2 border-amber-500 rounded-2xl p-4 shadow-[0_0_30px_rgba(245,158,11,0.45)] flex items-start gap-3 min-w-[280px] max-w-sm backdrop-blur-md">
          <span className="text-2xl animate-bounce">
            {liveNotifToast.type === 'game_invite'
              ? '🎮'
              : liveNotifToast.type === 'dm_equipment'
              ? '🎒'
              : liveNotifToast.type === 'sell_request'
              ? '⚖️'
              : liveNotifToast.type === 'sell_request_result'
              ? '💰'
              : '🔔'}
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                {liveNotifToast.tag || '📩 Nuevo Aviso'}
              </span>
              <button
                type="button"
                onClick={() => setLiveNotifToast(null)}
                className="text-neutral-400 hover:text-white text-sm leading-none cursor-pointer"
                title="Cerrar aviso"
              >
                ✕
              </button>
            </div>
            {liveNotifToast.title && (
              <div className="font-bold text-sm text-white mt-0.5 truncate">
                {liveNotifToast.title}
              </div>
            )}
            <p className="text-xs text-neutral-300 mt-1 line-clamp-3 whitespace-pre-wrap">
              {liveNotifToast.message}
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              {liveNotifToast.gameId ? (
                <button
                  type="button"
                  onClick={() => {
                    handleMarkNotificationRead(liveNotifToast.id);
                    openGames(liveNotifToast.gameId, 'play');
                    setLiveNotifToast(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow cursor-pointer"
                >
                  🎮 ¡Entrar al Juego!
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    openNotifications('inbox');
                    setLiveNotifToast(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold shadow cursor-pointer"
                >
                  🔔 Ver en Campanita
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de Campanita / Mensajes DM */}
      {showNotificationsModal && (
        <Suspense fallback={null}>
          <NotificationsModal
            isOpen={showNotificationsModal}
            onClose={() => {
              setShowNotificationsModal(false);
              setDmMessageTargetId(null);
            }}
            notifications={notifications}
            loginRole={loginRole}
            loginUser={loginUser}
            selectedProfileId={selectedProfileId}
            players={loginRole === 'DM' ? players : visiblePlayers}
            selectedGroup={selectedGroup}
            initialTab={notificationsInitialTab}
            preselectedTargetId={dmMessageTargetId}
            onOpenGame={(gameId) => openGames(gameId, 'play')}
            pendingSellRequests={pendingSellRequests}
            onApproveSellRequest={handleApproveSellRequest}
            onRejectSellRequest={handleRejectSellRequest}
          />
        </Suspense>
      )}

      {/* Modal de Juegos de Taberna y Ruleta */}
      {showGamesModal && (
        <Suspense fallback={null}>
          <GamesModal
            isOpen={showGamesModal}
            onClose={() => {
              setShowGamesModal(false);
              setGamesInitialSection(null);
            }}
            games={games}
            activeGameId={activeGameId}
            setActiveGameId={setActiveGameId}
            loginRole={loginRole}
            loginUser={loginUser}
            selectedProfileId={selectedProfileId}
            players={loginRole === 'DM' ? players : visiblePlayers}
            selectedGroup={selectedGroup}
            initialSection={gamesInitialSection}
            dmRollsPublic={dmRollsPublic}
            onToggleDmRollsPublic={toggleDmRollsPublic}
          />
        </Suspense>
      )}

      {/* Modal de Asignar Equipamiento D&D 5e (Solo DM) */}
      {showAssignEquipmentModal && loginRole === 'DM' && (
        <Suspense fallback={null}>
          <AssignEquipmentModal
            isOpen={showAssignEquipmentModal && loginRole === 'DM'}
            onClose={() => {
              setShowAssignEquipmentModal(false);
              setAssignEquipmentTargetId(null);
            }}
            players={players}
            selectedGroup={selectedGroup}
            preselectedPlayerId={assignEquipmentTargetId}
            onAssigned={refreshPlayers}
          />
        </Suspense>
      )}

      {/* Modal de App Móvil DM (LAN Wi-Fi / PWA) */}
      {showMobileAdminModal && loginRole === 'DM' && (
        <div
          className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowMobileAdminModal(false)}
        >
          <div
            className="w-full max-w-md bg-neutral-900 border border-amber-500/40 rounded-2xl p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">📱</span>
                <div>
                  <h3 className="text-base font-bold text-amber-300">App Móvil para el DM</h3>
                  <p className="text-xs text-neutral-400">Edita fichas y tienda desde tu móvil en la misma red Wi-Fi</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMobileAdminModal(false)}
                className="text-neutral-400 hover:text-white text-lg px-1.5"
              >
                ✕
              </button>
            </div>

            {lanError && (
              <div className="text-xs text-red-300 bg-red-950/50 border border-red-500/40 rounded-lg p-2.5">
                {lanError}
              </div>
            )}

            <div className="space-y-2.5 max-h-60 overflow-y-auto">
              {(lanInfo?.urls || []).map((entry) => {
                const preferredUrl = window.location.port === '5174' ? entry.devUrl : entry.serverUrl;
                return (
                  <div key={entry.ip} className="bg-neutral-950 border border-neutral-800 rounded-xl p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-neutral-400">
                      <span className="font-semibold text-neutral-300">{entry.iface}</span>
                      <span>IP {entry.ip}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <code className="text-xs text-amber-300 break-all">{preferredUrl}</code>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(preferredUrl);
                          setCopiedUrl(preferredUrl);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-600/20 border border-amber-500/40 text-amber-200 text-xs font-bold shrink-0"
                      >
                        {copiedUrl === preferredUrl ? '✓ Copiado' : 'Copiar'}
                      </button>
                    </div>
                    {window.location.port === '5174' && (
                      <div className="text-[11px] text-neutral-500">
                        Servidor directo: <code className="text-neutral-400">{entry.serverUrl}</code>
                      </div>
                    )}
                  </div>
                );
              })}
              {!lanInfo && !lanError && (
                <div className="text-xs text-neutral-400 text-center py-3">Detectando direcciones IP locales...</div>
              )}
              {lanInfo && (!lanInfo.urls || lanInfo.urls.length === 0) && (
                <div className="text-xs text-neutral-400">
                  Abre <code className="text-amber-300">{window.location.origin}/dm-mobile</code> desde tu móvil usando la IP de este PC.
                </div>
              )}
            </div>

            <div className="bg-neutral-950/80 border border-neutral-800 rounded-xl p-3 text-xs text-neutral-300 space-y-1">
              <div className="font-bold text-amber-200">Cómo instalarla en el móvil (PWA):</div>
              <p>1. Conecta el móvil a la misma red Wi-Fi que este PC mientras el servidor esté abierto.</p>
              <p>2. Abre la URL de arriba en Chrome (Android) o Safari (iPhone) e inicia sesión como DM.</p>
              <p>3. Pulsa <strong>«Instalar app»</strong> o <strong>«Añadir a pantalla de inicio»</strong>.</p>
            </div>

            <div className="flex justify-end gap-2">
              <a
                href="/dm-mobile"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-black text-xs font-bold"
              >
                ↗ Probar aquí
              </a>
              <button
                type="button"
                onClick={() => setShowMobileAdminModal(false)}
                className="px-3 py-1.5 rounded-lg bg-neutral-800 text-neutral-200 text-xs font-bold"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Emotes Flotantes estilo Brawl Stars */}
      {activeEmotes.length > 0 && (
        <div className="fixed bottom-20 left-4 sm:left-72 z-[9990] pointer-events-none flex flex-col gap-2.5 items-start">
          {activeEmotes.slice(-4).map((em) => (
            <div
              key={em.id}
              className="brawl-emote-toast flex items-center gap-2.5 bg-white text-neutral-900 border-[3px] border-neutral-900 rounded-2xl px-3.5 py-2 shadow-[0_6px_0_rgba(0,0,0,0.65),0_12px_28px_rgba(0,0,0,0.5)]"
            >
              <div className="w-9 h-9 rounded-full border-2 border-neutral-900 overflow-hidden bg-amber-300 flex items-center justify-center flex-shrink-0">
                {em.avatar ? (
                  <img src={em.avatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-sm font-black">{(em.playerName || '?').charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-[11px] font-black uppercase tracking-wide text-neutral-800">{em.playerName}</span>
                {em.label && (
                  <span className="text-[10px] font-extrabold uppercase text-amber-600">{em.label}</span>
                )}
              </div>
              <span className="text-4xl leading-none ml-1 drop-shadow-sm">{em.emoji}</span>
            </div>
          ))}
        </div>
      )}

      {/* Animación de dados en pantalla para tiradas rápidas desde ficha o conjuros */}
      {quickRollAnim && (
        <Suspense fallback={null}>
          <QuickDiceRollOverlay
            activeRoll={quickRollAnim}
            onClose={handleCloseQuickRoll}
          />
        </Suspense>
      )}

      <audio
        ref={audioRef}
        loop
        playsInline
        preload="auto"
        onTimeUpdate={(e) => setMusicCurrentTime(e.target.currentTime)}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          const dur = Number.isFinite(el.duration) ? el.duration : 0;
          setMusicDuration(dur);
          if (pendingSeekRef.current !== null) {
            const rawTarget = pendingSeekRef.current;
            pendingSeekRef.current = null;
            const target = dur > 0 ? (rawTarget % dur) : Math.max(0, rawTarget);
            el.currentTime = target;
            setMusicCurrentTime(target);
          }
        }}
        onDurationChange={(e) => {
          const dur = e.target.duration;
          setMusicDuration(Number.isFinite(dur) ? dur : 0);
        }}
        onPlay={() => setIsPlayingMusic(true)}
        onPause={() => setIsPlayingMusic(false)}
      />
    </div>
  );
}

export default App;
