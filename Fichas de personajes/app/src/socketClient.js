import { io } from 'socket.io-client';

export function getCurrentAuthToken() {
  try {
    return localStorage.getItem('authToken') || '';
  } catch {
    return '';
  }
}

export const socket = io({
  autoConnect: false,
  withCredentials: true,
  auth: (cb) => {
    cb({ token: getCurrentAuthToken() });
  }
});

let sessionContext = {
  role: null,
  group: 'Grupo Principal',
  username: null,
  dmRollsPublic: false
};

const quickRollListeners = new Set();

export function setSocketSessionContext(next = {}) {
  const prevRole = sessionContext.role;
  const prevGroup = sessionContext.group;
  const prevUsername = sessionContext.username;
  sessionContext = {
    ...sessionContext,
    ...next
  };
  const token = getCurrentAuthToken();
  if (
    socket.connected &&
    (sessionContext.role !== prevRole ||
      sessionContext.group !== prevGroup ||
      sessionContext.username !== prevUsername)
  ) {
    socket.emit('auth_sync', token ? { token } : undefined);
  }
}

export function getSocketSessionContext() {
  return { ...sessionContext };
}

export function emitDiceRoll(payload = {}) {
  const isDM = sessionContext.role === 'DM';
  const targetGroup = payload.group || sessionContext.group || 'Grupo Principal';
  const token = getCurrentAuthToken();
  socket.emit('dice_roll', {
    ...payload,
    rollerRole: isDM ? 'DM' : 'PLAYER',
    isHidden: isDM ? !sessionContext.dmRollsPublic : false,
    group: targetGroup,
    ...(token ? { _token: token } : {})
  });
}

export function emitMusicControl(payload = {}) {
  const token = getCurrentAuthToken();
  socket.emit('music_control', {
    ...payload,
    ...(token ? { _token: token } : {})
  });
}

export function emitPlayerEmote(payload = {}) {
  const token = getCurrentAuthToken();
  const targetGroup = payload.group || sessionContext.group || 'Grupo Principal';
  socket.emit('player_emote', {
    ...payload,
    group: targetGroup,
    ...(token ? { _token: token } : {})
  });
}

export function subscribeQuickDiceRoll(listener) {
  quickRollListeners.add(listener);
  return () => {
    quickRollListeners.delete(listener);
  };
}

export function triggerQuickDiceRoll(payload = {}) {
  if (quickRollListeners.size === 0) {
    emitDiceRoll(payload);
    return;
  }
  quickRollListeners.forEach((listener) => {
    try {
      listener(payload);
    } catch {
      // Ignore individual subscriber errors
    }
  });
}

export function extractSignedInt(val, fallback = 0) {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? Math.trunc(val) : fallback;
  }
  const match = String(val ?? '').match(/[+-]?\d+/);
  if (!match) return fallback;
  const parsed = parseInt(match[0], 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}
