import { parseAutoVariantsFromItem } from '../../utils/shopVariantsHelper';

const TOKEN_KEY = 'authToken';

export function getStoredDmToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function storeDmToken(token) {
  if (!token) return;
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem('loginRole', 'DM');
  } catch {
    // Ignore storage errors
  }
  document.cookie = `dm_token=${token}; path=/; SameSite=Lax`;
}

export function clearStoredDmToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    if (localStorage.getItem('loginRole') === 'DM') {
      localStorage.removeItem('loginRole');
    }
  } catch {
    // Ignore storage errors
  }
  document.cookie = 'dm_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
}

export async function dmFetch(url, options = {}) {
  const token = getStoredDmToken();
  const headers = new Headers(options.headers || {});
  if (token && !headers.has('x-auth-token')) {
    headers.set('x-auth-token', token);
  }
  if (options.body && typeof options.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    credentials: 'include',
    ...options,
    headers
  });

  const text = await res.text();
  let data = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Error HTTP ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export function verifyDmSession() {
  return dmFetch('/api/dm/verify');
}

export async function loginDm({ username = '', password }) {
  const data = await dmFetch('/api/dm/login', {
    method: 'POST',
    body: JSON.stringify({ username: username.trim(), password })
  });
  if (data.success && data.token) {
    storeDmToken(data.token);
  }
  return data;
}

export async function logoutDm() {
  try {
    await dmFetch('/api/dm/logout', { method: 'POST' });
  } finally {
    clearStoredDmToken();
  }
}

export function fetchPlayers() {
  return dmFetch('/api/players');
}

export function fetchGroups() {
  return dmFetch('/api/groups');
}

export function updatePlayerRemote(id, payload) {
  return dmFetch(`/api/players/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
}

export function createPlayerRemote(payload) {
  return dmFetch('/api/players', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function deletePlayerRemote(id) {
  return dmFetch(`/api/players/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export function triggerGroupRest(type, group) {
  const endpoint = type === 'short' ? '/api/short-rest' : '/api/long-rest';
  return dmFetch(endpoint, {
    method: 'POST',
    body: JSON.stringify({ group })
  });
}

function normalizeLegacyShopImageUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || /^https?:\/\//i.test(trimmed) || trimmed.startsWith('/tienda/')) {
    return trimmed;
  }
  return `/tienda/${trimmed.replace(/^[\\/]+/, '')}`;
}

function buildFallbackVendorSummary(vendorKey, v) {
  return {
    key: vendorKey,
    name: v?.name || vendorKey,
    title: v?.title || '',
    isBlocked: Boolean(v?.isBlocked),
    itemCount: Array.isArray(v?.items) ? v.items.length : 0,
    hasImage: Boolean(v?.image),
    imageUrl: normalizeLegacyShopImageUrl(v?.image || '')
  };
}

function buildFallbackItemSummary(item) {
  return {
    id: item.id,
    name: item.name || '',
    priceNum: Number(item.priceNum) || 0,
    priceCoin: item.priceCoin || 'po',
    rarity: item.rarity || 'Común',
    category: item.category || 'Equipamiento',
    desc: item.desc || '',
    variants: parseAutoVariantsFromItem(item),
    hasImage: Boolean(item.image),
    imageUrl: normalizeLegacyShopImageUrl(item.image || '')
  };
}

export async function fetchShopVendors() {
  try {
    return await dmFetch('/api/dm/shop/vendors');
  } catch (err) {
    if (err?.status !== 404) throw err;
    const [shop, haggleRes] = await Promise.all([
      dmFetch('/api/shop'),
      dmFetch('/api/shop/haggle').catch(() => ({ modifier: 0 }))
    ]);
    return {
      vendors: Object.entries(shop || {}).map(([k, v]) => buildFallbackVendorSummary(k, v)),
      haggleModifier: Number(haggleRes?.modifier) || 0
    };
  }
}

export async function mutateShopVendor(payload) {
  try {
    return await dmFetch('/api/dm/shop/vendors', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  } catch (err) {
    if (err?.status !== 404) throw err;
    const { action = 'update', vendorKey, name, title, image, isBlocked } = payload || {};
    const shop = await dmFetch('/api/shop');

    if (action === 'create') {
      const cleanName = String(name || '').trim();
      if (!cleanName) throw new Error('El nombre del vendedor es obligatorio.', { cause: err });
      const baseKey = String(vendorKey || cleanName)
        .toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '') || 'vendedor';
      let finalKey = baseKey;
      let idx = 2;
      while (shop[finalKey]) finalKey = `${baseKey}_${idx++}`;
      shop[finalKey] = {
        name: cleanName,
        title: String(title || '').trim(),
        image: image || '',
        isBlocked: Boolean(isBlocked),
        items: []
      };
      await dmFetch('/api/shop', { method: 'POST', body: JSON.stringify(shop) });
      return { success: true, vendor: buildFallbackVendorSummary(finalKey, shop[finalKey]) };
    }

    if (!vendorKey || !shop[vendorKey]) throw new Error('Vendedor no encontrado.', { cause: err });
    if (action === 'delete') {
      delete shop[vendorKey];
      await dmFetch('/api/shop', { method: 'POST', body: JSON.stringify(shop) });
      return { success: true };
    }
    if (action === 'toggleBlock') {
      shop[vendorKey].isBlocked = !shop[vendorKey].isBlocked;
    } else {
      if (name !== undefined) shop[vendorKey].name = String(name).trim() || shop[vendorKey].name;
      if (title !== undefined) shop[vendorKey].title = String(title).trim();
      if (isBlocked !== undefined) shop[vendorKey].isBlocked = Boolean(isBlocked);
      if (image !== undefined) shop[vendorKey].image = image;
    }
    await dmFetch('/api/shop', { method: 'POST', body: JSON.stringify(shop) });
    return { success: true, vendor: buildFallbackVendorSummary(vendorKey, shop[vendorKey]) };
  }
}

export async function fetchShopItems(vendorKey, q = '') {
  try {
    const qs = new URLSearchParams({ vendor: vendorKey, ...(q ? { q } : {}) });
    return await dmFetch(`/api/dm/shop/items?${qs.toString()}`);
  } catch (err) {
    if (err?.status !== 404) throw err;
    const shop = await dmFetch('/api/shop');
    const vendor = shop?.[vendorKey];
    if (!vendor) throw new Error('Vendedor no encontrado.', { cause: err });
    const lowQ = String(q || '').trim().toLowerCase();
    const rawItems = Array.isArray(vendor.items) ? vendor.items : [];
    const filtered = lowQ
      ? rawItems.filter((it) =>
          String(it.name || '').toLowerCase().includes(lowQ) ||
          String(it.category || '').toLowerCase().includes(lowQ) ||
          String(it.desc || '').toLowerCase().includes(lowQ) ||
          String(it.rarity || '').toLowerCase().includes(lowQ)
        )
      : rawItems;
    return {
      vendor: buildFallbackVendorSummary(vendorKey, vendor),
      items: filtered.map(buildFallbackItemSummary)
    };
  }
}

export async function mutateShopItem(payload) {
  try {
    return await dmFetch('/api/dm/shop/items', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  } catch (err) {
    if (err?.status !== 404) throw err;
    const { action = 'update', vendorKey, item = {} } = payload || {};
    const shop = await dmFetch('/api/shop');
    const vendor = shop?.[vendorKey];
    if (!vendor) throw new Error('Vendedor no encontrado.', { cause: err });
    if (!Array.isArray(vendor.items)) vendor.items = [];

    if (action === 'create') {
      const cleanName = String(item.name || '').trim();
      if (!cleanName) throw new Error('El nombre del objeto es obligatorio.', { cause: err });
      const newItem = {
        id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        priceNum: Number(item.priceNum) || 0,
        priceCoin: String(item.priceCoin || 'po').toLowerCase(),
        rarity: String(item.rarity || 'Común'),
        category: String(item.category || 'Equipamiento'),
        image: item.image || '',
        desc: String(item.desc || '')
      };
      vendor.items.push(newItem);
      await dmFetch('/api/shop', { method: 'POST', body: JSON.stringify(shop) });
      return { success: true, item: buildFallbackItemSummary(newItem) };
    }

    const idx = vendor.items.findIndex((i) => String(i.id) === String(item.id));
    if (idx === -1) throw new Error('Objeto no encontrado en el vendedor.', { cause: err });
    if (action === 'delete') {
      vendor.items.splice(idx, 1);
      await dmFetch('/api/shop', { method: 'POST', body: JSON.stringify(shop) });
      return { success: true };
    }
    const updated = {
      ...vendor.items[idx],
      ...(item.name !== undefined ? { name: String(item.name).trim() || vendor.items[idx].name } : {}),
      ...(item.priceNum !== undefined ? { priceNum: Number(item.priceNum) || 0 } : {}),
      ...(item.priceCoin !== undefined ? { priceCoin: String(item.priceCoin || 'po').toLowerCase() } : {}),
      ...(item.rarity !== undefined ? { rarity: String(item.rarity || 'Común') } : {}),
      ...(item.category !== undefined ? { category: String(item.category || 'Equipamiento') } : {}),
      ...(item.desc !== undefined ? { desc: String(item.desc || '') } : {}),
      ...(item.image !== undefined ? { image: item.image } : {}),
      ...(Array.isArray(item.variants) ? { variants: item.variants } : {})
    };
    vendor.items[idx] = updated;
    await dmFetch('/api/shop', { method: 'POST', body: JSON.stringify(shop) });
    return { success: true, item: buildFallbackItemSummary(updated) };
  }
}

export async function transferShopItems({ action = 'move', vendorKey, targetVendorKey, itemIds = [] }) {
  try {
    return await dmFetch('/api/dm/shop/items', {
      method: 'POST',
      body: JSON.stringify({ action, vendorKey, targetVendorKey, itemIds })
    });
  } catch (err) {
    if (err?.status !== 404) throw err;
    const shop = await dmFetch('/api/shop');
    const sourceVendor = shop?.[vendorKey];
    const targetVendor = shop?.[targetVendorKey];
    if (!sourceVendor) throw new Error('Vendedor de origen no encontrado.', { cause: err });
    if (!targetVendor) throw new Error('Vendedor de destino no encontrado.', { cause: err });
    if (action === 'move' && vendorKey === targetVendorKey) {
      throw new Error('El vendedor de origen y destino son el mismo.', { cause: err });
    }
    if (!Array.isArray(sourceVendor.items)) sourceVendor.items = [];
    if (!Array.isArray(targetVendor.items)) targetVendor.items = [];

    const idSet = new Set((Array.isArray(itemIds) ? itemIds : []).map(String).filter(Boolean));
    const matched = sourceVendor.items.filter((i) => i && idSet.has(String(i.id)));
    if (matched.length === 0) throw new Error('Objeto no encontrado en el vendedor de origen.', { cause: err });

    const existingIds = new Set();
    Object.values(shop).forEach((v) => {
      (Array.isArray(v?.items) ? v.items : []).forEach((it) => {
        if (it && it.id) existingIds.add(String(it.id));
      });
    });
    const makeUniqueItemId = () => {
      let candidate;
      do {
        candidate = `i_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      } while (existingIds.has(candidate));
      existingIds.add(candidate);
      return candidate;
    };

    const transferred = [];
    if (action === 'move') {
      sourceVendor.items = sourceVendor.items.filter((i) => !i || !idSet.has(String(i.id)));
      const targetIds = new Set(targetVendor.items.map((i) => String(i?.id)));
      matched.forEach((src) => {
        const cloned = { ...src };
        if (!cloned.id || targetIds.has(String(cloned.id))) {
          cloned.id = makeUniqueItemId();
        }
        targetIds.add(String(cloned.id));
        targetVendor.items.push(cloned);
        transferred.push(cloned);
      });
    } else {
      matched.forEach((src) => {
        const cloned = { ...src, id: makeUniqueItemId() };
        targetVendor.items.push(cloned);
        transferred.push(cloned);
      });
    }

    await dmFetch('/api/shop', { method: 'POST', body: JSON.stringify(shop) });
    return {
      success: true,
      action,
      count: transferred.length,
      sourceVendor: buildFallbackVendorSummary(vendorKey, sourceVendor),
      targetVendor: buildFallbackVendorSummary(targetVendorKey, targetVendor),
      items: transferred.map(buildFallbackItemSummary)
    };
  }
}

export async function giveShopItem(payload) {
  try {
    return await dmFetch('/api/dm/shop/give-item', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  } catch (err) {
    if (err?.status !== 404) throw err;
    const { vendorKey, itemId, playerIds = [], quantity = 1, chargePlayer = false } = payload || {};
    const qty = Math.max(1, Math.min(99, parseInt(quantity, 10) || 1));
    const [shop, haggleRes, players] = await Promise.all([
      dmFetch('/api/shop'),
      dmFetch('/api/shop/haggle').catch(() => ({ modifier: 0 })),
      fetchPlayers()
    ]);
    const shopItem = shop?.[vendorKey]?.items?.find((i) => String(i.id) === String(itemId));
    if (!shopItem) throw new Error('Objeto no encontrado en la tienda.', { cause: err });

    const conversion = { ppt: 1000, po: 100, pe: 50, pp: 10, pc: 1 };
    const basePC = Math.round((Number(shopItem.priceNum) || 0) * (conversion[String(shopItem.priceCoin || 'po').toLowerCase()] || 100));
    const haggleFactor = Math.max(0.1, 1 + (Number(haggleRes?.modifier) || 0) / 100);
    const pricePC = Math.round(basePC * haggleFactor);

    const updatedPlayers = [];
    for (const pid of playerIds) {
      if (chargePlayer) {
        const res = await dmFetch(`/api/players/${encodeURIComponent(pid)}/checkout`, {
          method: 'POST',
          body: JSON.stringify({
            cart: [{ name: shopItem.name, qty, desc: shopItem.desc || '', image: shopItem.image || null, pricePC }]
          })
        });
        updatedPlayers.push(res.player || res);
      } else {
        const target = players.find((p) => p.id === pid);
        if (!target) continue;
        const inv = Array.isArray(target.inventory) ? [...target.inventory] : [];
        const existing = inv.find((i) => i && i.name === shopItem.name);
        if (existing) {
          existing.qty = (parseInt(existing.qty, 10) || 1) + qty;
        } else {
          inv.push({ name: shopItem.name, qty, desc: shopItem.desc || '', image: shopItem.image || null });
        }
        const res = await updatePlayerRemote(pid, { inventory: inv });
        if (res.player) updatedPlayers.push(res.player);
      }
    }
    return { success: true, updatedPlayers, itemName: shopItem.name, qty };
  }
}

export function setShopHaggle(modifier) {
  return dmFetch('/api/shop/haggle', {
    method: 'POST',
    body: JSON.stringify({ modifier: Number(modifier) || 0 })
  });
}

export function fetchSellRequests(status = '') {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return dmFetch(`/api/shop/sell-requests${qs}`);
}

export function approveSellRequest(id, payload = {}) {
  return dmFetch(`/api/shop/sell-requests/${encodeURIComponent(id)}/approve`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function rejectSellRequest(id, reason = '') {
  return dmFetch(`/api/shop/sell-requests/${encodeURIComponent(id)}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason })
  });
}

export function fetchBank(group) {
  return dmFetch(`/api/bank?group=${encodeURIComponent(group || 'Grupo Principal')}`);
}

export function setBankVault({ group, vault, note }) {
  return dmFetch('/api/bank/set', {
    method: 'POST',
    body: JSON.stringify({ group, vault, note })
  });
}

export function fetchDmRolls() {
  return dmFetch('/api/dm/rolls');
}

export function revealDmRoll(rollId) {
  return dmFetch(`/api/dm/rolls/${encodeURIComponent(rollId)}/reveal`, {
    method: 'POST'
  });
}

export function clearDmRolls() {
  return dmFetch('/api/dm/rolls/clear', { method: 'POST' });
}

export function fetchNotifications() {
  return dmFetch('/api/notifications');
}

export function sendDmNotification(payload) {
  return dmFetch('/api/notifications/message', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function fetchMusicList() {
  return dmFetch('/api/music-list');
}

export function fetchMusicState() {
  return dmFetch('/api/music-state');
}

export function fileToCompressedDataUrl(file, maxSize = 720, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Archivo de imagen no válido.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadTiendaImage(file, folder = 'Fotos') {
  const dataUrl = await fileToCompressedDataUrl(file, 720, 0.82);
  const extSafeName = `${Date.now()}_${String(file.name || 'img').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_')}.jpg`;
  const res = await dmFetch('/api/tienda/upload', {
    method: 'POST',
    body: JSON.stringify({
      folder,
      filename: extSafeName,
      data: dataUrl
    })
  });
  return res.path;
}
