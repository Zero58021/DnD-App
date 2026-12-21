export function getViewerId(loginRole, selectedProfileId) {
  if (loginRole === 'DM') return 'DM';
  return selectedProfileId || '';
}

export function isNotificationForViewer(notif, { loginRole, selectedProfileId, loginUser }) {
  if (!notif) return false;
  const viewerId = getViewerId(loginRole, selectedProfileId);
  if (viewerId && Array.isArray(notif.dismissedBy) && notif.dismissedBy.includes(viewerId)) {
    return false;
  }

  const targets = Array.isArray(notif.targetPlayerIds) ? notif.targetPlayerIds : [];
  if (loginRole === 'DM') {
    return targets.includes('DM') || targets.includes('ALL');
  }

  if (targets.includes('ALL')) return true;
  if (selectedProfileId && targets.includes(selectedProfileId)) return true;
  if (
    !selectedProfileId &&
    loginUser &&
    Array.isArray(notif.targetOwners) &&
    notif.targetOwners.includes(String(loginUser).toLowerCase())
  ) {
    return true;
  }
  return false;
}

export function isNotificationUnread(notif, viewerId) {
  if (!notif || !viewerId) return false;
  return !(Array.isArray(notif.readBy) && notif.readBy.includes(viewerId));
}

export async function safeJsonFetch(res, defaultError = 'Error en la petición') {
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    if (!res.ok) {
      if (res.status === 404) {
        throw new Error('El servidor no tiene cargadas las nuevas rutas (404). Por favor, reinicia la terminal de Node (start.js o server.js).');
      }
      throw new Error(`Error en el servidor (${res.status}). Por favor, reinicia el servidor backend.`);
    }
    throw new Error('Respuesta inesperada del servidor (no es JSON).');
  }

  if (!res.ok) {
    throw new Error(data?.error || defaultError);
  }
  return data;
}

