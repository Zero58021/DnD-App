import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import http from 'http';
import os from 'os';
import { Server } from 'socket.io';
import dndRouter from './dnd-engine/routes/dndRoutes.js';
import { dndDb } from './dnd-engine/db/dndDatabase.js';
import { normalizeCharacter } from './src/utils/characterSchema.js';
import { assignEquipmentToPlayer, formatCopperToCoins } from './src/utils/equipmentAssignHelper.js';
import {
    parseAutoVariantsFromItem,
    resolveShopItemVariant
} from './src/utils/shopVariantsHelper.js';
import {
    buildEquipmentCatalogContext,
    reconcileEquipmentPassives,
    revertClientEquipmentDeltasForPlayerRole
} from './src/utils/equipmentPassivesHelper.js';
import {
    getEffectiveGridConfig,
    percentToCell,
    cellToPercent,
    getMaxMoveCells,
    computeReachableCells
} from './src/utils/mapGridUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveExternalDir(folderName) {
    const candidates = [
        path.resolve(__dirname, '../../', folderName),
        path.resolve(__dirname, '../', folderName),
        path.resolve(process.cwd(), '../', folderName),
        path.resolve(process.cwd(), folderName)
    ];
    for (const candidate of candidates) {
        try {
            if (fs.existsSync(candidate)) {
                return candidate;
            }
        } catch {
            // Try next candidate
        }
    }
    return candidates[0];
}

const TIENDAS_ROOT = resolveExternalDir('Tiendas');
const MUSIKA_ROOT = resolveExternalDir('Musika');
const FONDOS_FICHAS_ROOT = resolveExternalDir('Fondos fichas');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST", "PUT", "DELETE"]
    }
});
const PORT = process.env.PORT || 3002;

// Servir archivos estáticos del frontend de React
app.use(express.static(path.join(__dirname, 'dist')));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/Dados pa jugar', express.static(path.join(__dirname, 'public/Dados pa jugar')));
app.use('/Manos', express.static(path.join(__dirname, 'public/Manos')));
app.use('/Dados', express.static(path.join(__dirname, 'public/Dados')));

// Servir la carpeta de Uploads para fotos y avatares
const uploadsDir = path.join(__dirname, 'public/Uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/Uploads', express.static(uploadsDir));
app.use('/uploads', express.static(uploadsDir));

// Servir el proyecto de Tiendas
app.use('/tienda', (req, res, next) => {
    const pathname = req.originalUrl.split('?')[0];
    if (pathname.toLowerCase() === '/tienda') {
        const query = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
        return res.redirect(302, `/tienda/${query}`);
    }
    next();
});
app.use('/tienda', express.static(TIENDAS_ROOT));

// Servir la carpeta de Música con soporte completo de HTTP Range (seeking)
app.use('/music', express.static(MUSIKA_ROOT, { acceptRanges: true }));
app.get(/^\/music\/(.+)$/, (req, res) => {
    try {
        const relDecoded = decodeURIComponent(req.params[0] || '').replace(/^[\\/]+/, '');
        const resolved = path.resolve(MUSIKA_ROOT, relDecoded);
        if (!resolved.startsWith(MUSIKA_ROOT + path.sep) && resolved !== MUSIKA_ROOT) {
            return res.status(403).end();
        }
        if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
            return res.status(404).end();
        }
        const stat = fs.statSync(resolved);
        const fileSize = stat.size;
        const range = req.headers.range;
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader('Content-Type', 'audio/mpeg');
        if (range) {
            const match = String(range).match(/bytes=(\d*)-(\d*)/);
            if (!match) {
                return res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
            }
            const start = match[1] ? parseInt(match[1], 10) : 0;
            const end = match[2] ? Math.min(fileSize - 1, parseInt(match[2], 10)) : fileSize - 1;
            if (start >= fileSize || start > end || Number.isNaN(start) || Number.isNaN(end)) {
                return res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
            }
            res.status(206);
            res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
            res.setHeader('Content-Length', end - start + 1);
            return fs.createReadStream(resolved, { start, end }).pipe(res);
        }
        res.setHeader('Content-Length', fileSize);
        return fs.createReadStream(resolved).pipe(res);
    } catch {
        return res.status(400).end();
    }
});

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

const dataJsPath = path.join(TIENDAS_ROOT, 'data.js');
const mapDataPath = path.resolve(__dirname, 'mapData.json');
const sheetPresetsPath = path.resolve(__dirname, 'sheetLayoutPresets.json');
const sessionTokensPath = path.resolve(__dirname, 'sessionTokens.json');

let cachedPlayers = null;
let cachedShop = null;
let cachedPlayersRawStr = null;
let cachedShopRawStr = null;
let dataJsFlushTimer = null;
let dataJsDirty = false;
let dataJsWriting = false;

function safeRenameWithRetrySync(tempPath, filePath) {
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt++) {
        try {
            fs.renameSync(tempPath, filePath);
            return;
        } catch (err) {
            lastErr = err;
            if (err && (err.code === 'EPERM' || err.code === 'EBUSY')) {
                try {
                    fs.copyFileSync(tempPath, filePath);
                    try { fs.unlinkSync(tempPath); } catch {}
                    return;
                } catch (copyErr) {
                    lastErr = copyErr;
                }
            }
        }
    }
    try { if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath); } catch {}
    throw lastErr;
}

function safeAtomicWrite(filePath, data) {
    const tempPath = `${filePath}.tmp_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    if (Buffer.isBuffer(data)) {
        fs.writeFileSync(tempPath, data);
    } else {
        fs.writeFileSync(tempPath, data, 'utf8');
    }
    safeRenameWithRetrySync(tempPath, filePath);
}

async function safeAtomicWriteAsync(filePath, data) {
    const tempPath = `${filePath}.tmp_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    if (Buffer.isBuffer(data)) {
        await fs.promises.writeFile(tempPath, data);
    } else {
        await fs.promises.writeFile(tempPath, data, 'utf8');
    }
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt++) {
        try {
            await fs.promises.rename(tempPath, filePath);
            return;
        } catch (err) {
            lastErr = err;
            if (err && (err.code === 'EPERM' || err.code === 'EBUSY')) {
                await new Promise(resolve => setTimeout(resolve, 40));
                try {
                    await fs.promises.copyFile(tempPath, filePath);
                    try { await fs.promises.unlink(tempPath); } catch {}
                    return;
                } catch (copyErr) {
                    lastErr = copyErr;
                }
            } else {
                break;
            }
        }
    }
    try { await fs.promises.unlink(tempPath); } catch {}
    throw lastErr;
}

function buildDataJsContent() {
    if (cachedPlayersRawStr === null) {
        const players = cachedPlayers || readPlayers();
        cachedPlayersRawStr = JSON.stringify(players, null, 4);
    }
    if (cachedShopRawStr === null) {
        const shop = cachedShop || readShop();
        cachedShopRawStr = JSON.stringify(shop, null, 4);
    }
    return `const defaultPlayers = ${cachedPlayersRawStr};\nlet shopData = ${cachedShopRawStr};\n`;
}

async function flushDataJsAsync() {
    if (dataJsWriting || !dataJsDirty) return;
    dataJsWriting = true;
    try {
        while (dataJsDirty) {
            dataJsDirty = false;
            const content = buildDataJsContent();
            await safeAtomicWriteAsync(dataJsPath, content);
        }
    } catch (e) {
        console.error('Error flushing data.js asynchronously:', e);
    } finally {
        dataJsWriting = false;
        if (dataJsDirty) {
            scheduleDataJsFlush();
        }
    }
}

function scheduleDataJsFlush() {
    dataJsDirty = true;
    if (dataJsFlushTimer) clearTimeout(dataJsFlushTimer);
    dataJsFlushTimer = setTimeout(() => {
        dataJsFlushTimer = null;
        flushDataJsAsync();
    }, 80);
}

function flushDataJsSync() {
    if (dataJsFlushTimer) {
        clearTimeout(dataJsFlushTimer);
        dataJsFlushTimer = null;
    }
    if (!dataJsDirty) return;
    try {
        dataJsDirty = false;
        const content = buildDataJsContent();
        safeAtomicWrite(dataJsPath, content);
    } catch (e) {
        console.error('Error flushing data.js synchronously on exit:', e);
    }
}

process.on('SIGINT', () => {
    flushDataJsSync();
    process.exit(0);
});
process.on('SIGTERM', () => {
    flushDataJsSync();
    process.exit(0);
});
process.on('exit', () => {
    flushDataJsSync();
});

function getServerEquipmentContext() {
    try {
        const shopData = readShop();
        const eqCatalog = dndDb.getEquipment5eCatalog();
        return buildEquipmentCatalogContext({
            shopData,
            equipment5eItems: eqCatalog?.items || []
        });
    } catch {
        return buildEquipmentCatalogContext({});
    }
}

function readPlayers() {
    if (cachedPlayers) return cachedPlayers;
    try {
        const content = fs.readFileSync(dataJsPath, 'utf8');
        // Extract defaultPlayers JSON part
        const match = content.match(/const defaultPlayers = (\[[\s\S]*?\]);\s*let shopData/);
        if (match) {
            const parsed = JSON.parse(match[1]);
            if (cachedShopRawStr === null) {
                const shopMatch = content.match(/let shopData = (\{[\s\S]*\});?\s*$/);
                if (shopMatch) {
                    cachedShopRawStr = shopMatch[1];
                }
            }
            const eqCtx = getServerEquipmentContext();
            const normalized = parsed.map((p, idx) =>
                reconcileEquipmentPassives(
                    normalizeCharacter(p, { keepId: true, generateId: true, idx }),
                    eqCtx
                )
            );
            cachedPlayers = normalized;
            cachedPlayersRawStr = JSON.stringify(normalized, null, 4);
            if (JSON.stringify(parsed) !== JSON.stringify(normalized)) {
                writePlayers(normalized);
            }
            return cachedPlayers;
        }
    } catch (e) {
        console.error('Error reading/parsing defaultPlayers', e);
    }
    return [];
}

function writePlayers(players) {
    try {
        const normalized = (Array.isArray(players) ? players : []).map((p, idx) =>
            normalizeCharacter(p, { keepId: true, generateId: true, idx })
        );
        cachedPlayers = normalized;
        cachedPlayersRawStr = JSON.stringify(normalized, null, 4);
        if (cachedShopRawStr === null) {
            const shop = readShop();
            cachedShopRawStr = JSON.stringify(shop, null, 4);
        }
        scheduleDataJsFlush();
        return true;
    } catch (e) {
        console.error('Error writing defaultPlayers', e);
    }
    return false;
}

function readShop() {
    if (cachedShop) return cachedShop;
    try {
        const content = fs.readFileSync(dataJsPath, 'utf8');
        const match = content.match(/let shopData = (\{[\s\S]*\});?\s*$/);
        if (match) {
            cachedShopRawStr = match[1];
            cachedShop = JSON.parse(match[1]);
            return cachedShop;
        }
    } catch (e) {
        console.error('Error reading/parsing shopData', e);
    }
    return {};
}

function writeShop(shop) {
    try {
        cachedShop = shop;
        cachedShopRawStr = JSON.stringify(shop, null, 4);
        if (cachedPlayersRawStr === null) {
            const players = readPlayers();
            cachedPlayersRawStr = JSON.stringify(players, null, 4);
        }
        scheduleDataJsFlush();
        return true;
    } catch (e) {
        console.error('Error writing shopData', e);
    }
    return false;
}

function readMap() {
    try {
        if (fs.existsSync(mapDataPath)) {
            const content = fs.readFileSync(mapDataPath, 'utf8');
            return JSON.parse(content);
        }
    } catch (e) {
        console.error('Error reading/parsing mapData.json', e);
    }
    return { playerPositions: {}, npcTokens: [] };
}

function writeMap(mapData) {
    try {
        safeAtomicWrite(mapDataPath, JSON.stringify(mapData, null, 4));
        return true;
    } catch (e) {
        console.error('Error writing mapData.json', e);
        return false;
    }
}

const groupsDataPath = path.resolve(__dirname, 'groupsData.json');
const bankDataPath = path.resolve(__dirname, 'bankData.json');
const pendingSalesDataPath = path.resolve(__dirname, 'pendingSalesData.json');
const usersDataPath = path.resolve(__dirname, 'usersData.json');
let currentHaggleModifier = 0;

function readUsers() {
    try {
        if (fs.existsSync(usersDataPath)) {
            return JSON.parse(fs.readFileSync(usersDataPath, 'utf8'));
        }
    } catch (e) {
        console.error('Error reading usersData.json', e);
    }
    return {};
}

function writeUsers(users) {
    try {
        safeAtomicWrite(usersDataPath, JSON.stringify(users, null, 4));
        return true;
    } catch (e) {
        console.error('Error writing usersData.json', e);
        return false;
    }
}

function hashPassword(pw) {
    return crypto.createHash('sha256').update(String(pw || '')).digest('hex');
}

function verifyPassword(stored, input) {
    if (!stored || !input) return false;
    const inputStr = String(input);
    return stored === hashPassword(inputStr) || stored === inputStr;
}

function readBankData() {
    try {
        if (fs.existsSync(bankDataPath)) {
            return JSON.parse(fs.readFileSync(bankDataPath, 'utf8'));
        }
    } catch (e) {
        console.error('Error reading bankData.json', e);
    }
    return { vaults: {}, transactions: [] };
}

function writeBankData(bank) {
    try {
        safeAtomicWrite(bankDataPath, JSON.stringify(bank, null, 4));
        return true;
    } catch (e) {
        console.error('Error writing bankData.json', e);
        return false;
    }
}

function readPendingSales() {
    try {
        if (fs.existsSync(pendingSalesDataPath)) {
            const parsed = JSON.parse(fs.readFileSync(pendingSalesDataPath, 'utf8'));
            return Array.isArray(parsed) ? parsed : [];
        }
    } catch (e) {
        console.error('Error reading pendingSalesData.json', e);
    }
    return [];
}

function writePendingSales(list) {
    try {
        const arr = Array.isArray(list) ? list : [];
        const pending = arr.filter(item => item && item.status === 'pending');
        const resolved = arr
            .filter(item => item && item.status !== 'pending')
            .sort((a, b) => (b.resolvedAt || b.createdAt || 0) - (a.resolvedAt || a.createdAt || 0))
            .slice(0, 100);
        const trimmed = [...pending.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)), ...resolved];
        safeAtomicWrite(pendingSalesDataPath, JSON.stringify(trimmed, null, 4));
        return true;
    } catch (e) {
        console.error('Error writing pendingSalesData.json', e);
        return false;
    }
}

function readGroups() {
    try {
        if (fs.existsSync(groupsDataPath)) {
            return JSON.parse(fs.readFileSync(groupsDataPath, 'utf8'));
        }
    } catch (e) {
        console.error('Error reading groupsData.json', e);
    }
    return {};
}

function writeGroups(groups) {
    try {
        safeAtomicWrite(groupsDataPath, JSON.stringify(groups, null, 4));
        return true;
    } catch (e) {
        console.error('Error writing groupsData.json', e);
        return false;
    }
}

function readSheetPresets() {
    try {
        if (fs.existsSync(sheetPresetsPath)) {
            const parsed = JSON.parse(fs.readFileSync(sheetPresetsPath, 'utf8'));
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                return parsed;
            }
        }
    } catch (e) {
        console.error('Error reading sheetLayoutPresets.json', e);
    }
    return {};
}

function writeSheetPresets(presets) {
    try {
        safeAtomicWrite(sheetPresetsPath, JSON.stringify(presets || {}, null, 2));
        return true;
    } catch (e) {
        console.error('Error writing sheetLayoutPresets.json', e);
        return false;
    }
}

// Las sesiones solo duran en memoria mientras el servidor esté encendido.
// Al cerrar o reiniciar el servidor, se pierden todos los tokens/sesiones activas sin afectar los datos de usuarios ni personajes.
const validDMTokens = new Map();
const validPlayerTokens = new Map();

try {
    if (fs.existsSync(sessionTokensPath)) {
        fs.unlinkSync(sessionTokensPath);
    }
} catch (e) {
    console.error('Error al limpiar archivo legacy de tokens:', e);
}

const DM_PASSWORD = process.env.DM_PASSWORD || '695802';

function parseTokenAuth(token = '') {
    const clean = String(token || '').trim();
    if (!clean) return { role: 'NONE' };
    if (validDMTokens.has(clean)) {
        const session = validDMTokens.get(clean);
        return { role: 'DM', username: session?.username || null };
    }
    if (validPlayerTokens.has(clean)) {
        const session = validPlayerTokens.get(clean);
        if (typeof session === 'string') {
            return { role: 'PLAYER', group: session, username: null };
        }
        return {
            role: 'PLAYER',
            group: session?.group || 'Grupo Principal',
            username: session?.username || null
        };
    }
    return { role: 'NONE' };
}

function parseCookieAuth(cookies = '') {
    const dmMatch = cookies.match(/dm_token=([^;]+)/);
    if (dmMatch) {
        const auth = parseTokenAuth(dmMatch[1]);
        if (auth.role === 'DM') return auth;
    }
    const match = cookies.match(/player_token=([^;]+)/);
    if (match) {
        const auth = parseTokenAuth(match[1]);
        if (auth.role === 'PLAYER') return auth;
    }
    return { role: 'NONE' };
}

function extractRequestToken(req) {
    if (!req) return '';
    const headerToken = req.headers?.['x-auth-token'];
    if (headerToken) return String(headerToken).trim();
    const authHeader = String(req.headers?.authorization || '');
    if (authHeader.toLowerCase().startsWith('bearer ')) {
        return authHeader.slice(7).trim();
    }
    if (req.query?.token) return String(req.query.token).trim();
    return '';
}

function getAuth(req) {
    const cookieAuth = parseCookieAuth(req?.headers?.cookie || '');
    if (cookieAuth.role !== 'NONE') return cookieAuth;
    const reqToken = extractRequestToken(req);
    if (reqToken) {
        return parseTokenAuth(reqToken);
    }
    return { role: 'NONE' };
}

function isDM(req) {
    return getAuth(req).role === 'DM';
}

function getSocketAuth(socket, fallbackToken = '') {
    const cookieAuth = parseCookieAuth(socket?.handshake?.headers?.cookie || '');
    if (cookieAuth.role !== 'NONE') return cookieAuth;
    const hsToken = socket?.handshake?.auth?.token || socket?.handshake?.headers?.['x-auth-token'] || fallbackToken;
    if (hsToken) {
        const tokenAuth = parseTokenAuth(hsToken);
        if (tokenAuth.role !== 'NONE') return tokenAuth;
    }
    if (socket?.data?.auth && socket.data.auth.role !== 'NONE') {
        return socket.data.auth;
    }
    return { role: 'NONE' };
}

function notifyClients() {
    io.emit('update');
}

function broadcastMapUpdate() {
    io.emit('map_updated');
}

function triggerHallucination() {
    io.emit('hallucination');
}

const rollHistory = [];
const notificationsList = [];
const activeGames = new Map();
let currentMusicState = {
    action: 'stop',
    track: null,
    isPlaying: false,
    currentTime: 0,
    timestamp: Date.now()
};

const VALID_COINS = new Set(['ppt', 'po', 'pe', 'pp', 'pc']);
const ALLOWED_IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif']);
const ALLOWED_IMAGE_MIME_RE = /^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,(.+)$/i;

function canAuthSeeNotification(notif, auth, players = []) {
    if (!notif || !auth || auth.role === 'NONE') return false;
    if (auth.role === 'DM') return true;
    const targets = Array.isArray(notif.targetPlayerIds) ? notif.targetPlayerIds : [];
    if (targets.includes('ALL')) return true;
    if (auth.username && notif.senderRole === 'PLAYER' && String(notif.senderName || '').toLowerCase() === auth.username.toLowerCase()) {
        return true;
    }
    const targetOwners = Array.isArray(notif.targetOwners)
        ? notif.targetOwners.map(o => String(o || '').trim().toLowerCase()).filter(Boolean)
        : [];
    const targetPlayers = players.filter(p => targets.includes(p.id));
    const inSameGroup = targetPlayers.some(p => (p.group || 'Grupo Principal') === auth.group);
    if (notif.senderPlayerId) {
        const senderPlayer = players.find(p => p.id === notif.senderPlayerId);
        if (senderPlayer && (senderPlayer.group || 'Grupo Principal') === auth.group && notif.type === 'player_reply') {
            return true;
        }
    }
    if (!inSameGroup && !(auth.username && targetOwners.includes(auth.username.toLowerCase()))) {
        return false;
    }
    if (notif.type === 'dm_message' && targetOwners.length > 0) {
        return Boolean(auth.username && targetOwners.includes(auth.username.toLowerCase()));
    }
    return true;
}

function emitNotificationNew(notif) {
    const players = readPlayers();
    for (const [, clientSocket] of io.sockets.sockets) {
        const clientAuth = getSocketAuth(clientSocket);
        if (canAuthSeeNotification(notif, clientAuth, players)) {
            clientSocket.emit('notification_new', notif);
        }
    }
}

function emitNotificationsUpdated() {
    const players = readPlayers();
    for (const [, clientSocket] of io.sockets.sockets) {
        const clientAuth = getSocketAuth(clientSocket);
        if (clientAuth.role === 'NONE') continue;
        const filtered = notificationsList.filter(n => canAuthSeeNotification(n, clientAuth, players));
        clientSocket.emit('notifications_updated', filtered);
    }
}

function canAuthSeeSellRequest(reqItem, auth) {
    if (!reqItem || !auth || auth.role === 'NONE') return false;
    if (auth.role === 'DM') return true;
    const reqGroup = reqItem.group || 'Grupo Principal';
    if (reqGroup === auth.group) return true;
    if (auth.username && reqItem.playerOwner && String(reqItem.playerOwner).toLowerCase() === String(auth.username).toLowerCase()) {
        return true;
    }
    return false;
}

function emitSellRequestsUpdated() {
    const sales = readPendingSales();
    for (const [, clientSocket] of io.sockets.sockets) {
        const clientAuth = getSocketAuth(clientSocket);
        if (clientAuth.role === 'NONE') continue;
        const filtered = sales.filter(r => canAuthSeeSellRequest(r, clientAuth));
        clientSocket.emit('sell_requests_updated', filtered);
    }
}

function emitSellRequestCreated(sellRequest) {
    for (const [, clientSocket] of io.sockets.sockets) {
        const clientAuth = getSocketAuth(clientSocket);
        if (clientAuth.role === 'DM') {
            clientSocket.emit('sell_request_created', sellRequest);
        }
    }
}

function emitSellRequestResolved(action, sellRequest) {
    for (const [, clientSocket] of io.sockets.sockets) {
        const clientAuth = getSocketAuth(clientSocket);
        if (clientAuth.role === 'DM' || canAuthSeeSellRequest(sellRequest, clientAuth)) {
            clientSocket.emit('sell_request_resolved', { action, request: sellRequest });
        }
    }
}

function syncSellNotificationStatus(sellRequestId, status, extra = {}) {
    let changed = false;
    notificationsList.forEach(n => {
        if (n && n.type === 'sell_request' && n.sellRequestId === sellRequestId) {
            n.sellRequestStatus = status;
            if (!Array.isArray(n.readBy)) n.readBy = [];
            if (!n.readBy.includes('DM')) n.readBy.push('DM');
            if (extra.resolvedPriceFormatted !== undefined) {
                n.resolvedPriceFormatted = extra.resolvedPriceFormatted;
            }
            if (extra.rejectReason !== undefined) {
                n.rejectReason = extra.rejectReason;
            }
            changed = true;
        }
    });
    if (changed) emitNotificationsUpdated();
}

io.on('connection', (socket) => {
    socket.data.auth = getSocketAuth(socket);
    if (socket.data.auth.role !== 'NONE') {
        const sales = readPendingSales();
        socket.emit('sell_requests_updated', sales.filter(r => canAuthSeeSellRequest(r, socket.data.auth)));
    }

    socket.on('auth_sync', (syncPayload) => {
        socket.data.auth = getSocketAuth(socket, syncPayload?.token);
        if (socket.data.auth.role !== 'NONE') {
            const sales = readPendingSales();
            socket.emit('sell_requests_updated', sales.filter(r => canAuthSeeSellRequest(r, socket.data.auth)));
        }
    });

    // Sync current music state to newly connected client
    socket.emit('music_sync', currentMusicState);

    socket.on('dice_roll', (data = {}) => {
        const auth = getSocketAuth(socket, data?._token);
        socket.data.auth = auth;

        let rollerRole;
        let isHidden;
        let group;

        if (auth.role === 'DM') {
            rollerRole = 'DM';
            isHidden = Boolean(data?.isHidden);
            group = String(data?.group || 'Grupo Principal');
        } else if (auth.role === 'PLAYER') {
            rollerRole = 'PLAYER';
            isHidden = false;
            group = auth.group || 'Grupo Principal';
        } else {
            return;
        }

        const safeData = { ...data };
        delete safeData._token;

        const rollData = {
            ...safeData,
            id: `roll_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
            rollerRole,
            isHidden,
            revealed: false,
            group,
            timestamp: Date.now()
        };

        rollHistory.push(rollData);
        if (rollHistory.length > 200) rollHistory.shift(); // keep last 200 rolls

        for (const [, clientSocket] of io.sockets.sockets) {
            const clientAuth = getSocketAuth(clientSocket);
            if (clientAuth.role === 'DM') {
                clientSocket.emit('dice_roll_result', rollData);
            } else if (clientAuth.role === 'PLAYER' && !rollData.isHidden) {
                if (!rollData.group || rollData.group === 'ALL' || clientAuth.group === rollData.group) {
                    clientSocket.emit('dice_roll_result', rollData);
                }
            }
        }
    });

    socket.on('music_control', (data = {}) => {
        if (getSocketAuth(socket, data?._token).role !== 'DM') return;
        const safeData = { ...data };
        delete safeData._token;

        const now = Date.now();
        if (safeData.action === 'play') {
            currentMusicState = {
                action: 'play',
                track: safeData.track,
                isPlaying: true,
                currentTime: typeof safeData.time === 'number' ? Math.max(0, safeData.time) : 0,
                timestamp: now
            };
        } else if (safeData.action === 'pause') {
            const elapsed = currentMusicState.isPlaying
                ? (now - (currentMusicState.timestamp || now)) / 1000
                : 0;
            currentMusicState.currentTime = typeof safeData.time === 'number'
                ? Math.max(0, safeData.time)
                : Math.max(0, (currentMusicState.currentTime || 0) + Math.max(0, elapsed));
            currentMusicState.isPlaying = false;
            currentMusicState.timestamp = now;
        } else if (safeData.action === 'resume') {
            currentMusicState.isPlaying = true;
            if (typeof safeData.time === 'number') {
                currentMusicState.currentTime = Math.max(0, safeData.time);
            }
            currentMusicState.timestamp = now;
        } else if (safeData.action === 'seek') {
            currentMusicState.currentTime = typeof safeData.time === 'number' ? Math.max(0, safeData.time) : 0;
            currentMusicState.timestamp = now;
        } else if (safeData.action === 'stop') {
            currentMusicState = {
                action: 'stop',
                track: null,
                isPlaying: false,
                currentTime: 0,
                timestamp: now
            };
        }
        io.emit('music_control', { ...safeData, senderSocketId: socket.id, state: currentMusicState });
    });

    socket.emit('shop_haggle_sync', { modifier: currentHaggleModifier });

    socket.on('shop_haggle', (data = {}) => {
        if (getSocketAuth(socket, data?._token).role !== 'DM') return;
        currentHaggleModifier = typeof data.modifier === 'number' ? data.modifier : 0;
        io.emit('shop_haggle', { modifier: currentHaggleModifier });
    });

    socket.on('player_emote', (data = {}) => {
        const auth = getSocketAuth(socket, data?._token);
        socket.data.auth = auth;
        if (auth.role === 'NONE') return;

        const now = Date.now();
        if (socket.data.lastEmoteAt && now - socket.data.lastEmoteAt < 900) {
            return;
        }
        socket.data.lastEmoteAt = now;

        const emoji = String(data?.emoji || '').trim().slice(0, 12);
        if (!emoji) return;

        const emotePayload = {
            id: `emote_${now}_${crypto.randomBytes(3).toString('hex')}`,
            emoji,
            label: String(data?.label || '').trim().slice(0, 32),
            style: String(data?.style || 'default').trim().slice(0, 20),
            playerId: data?.playerId ? String(data.playerId) : null,
            playerName: String(data?.playerName || auth.username || (auth.role === 'DM' ? 'DM' : 'Jugador')).trim().slice(0, 48),
            avatar: (typeof data?.avatar === 'string' && data.avatar.length < 500000) ? data.avatar : null,
            group: auth.role === 'DM' ? String(data?.group || 'Grupo Principal') : (auth.group || 'Grupo Principal'),
            senderRole: auth.role,
            timestamp: now
        };

        for (const [, clientSocket] of io.sockets.sockets) {
            const clientAuth = getSocketAuth(clientSocket);
            if (clientAuth.role === 'DM') {
                clientSocket.emit('player_emote', emotePayload);
            } else if (clientAuth.role === 'PLAYER' && clientAuth.group === emotePayload.group) {
                clientSocket.emit('player_emote', emotePayload);
            }
        }
    });

    socket.on('disconnect', () => {
        // Disconnected
    });
});

// D&D 5e / 5.5e Rules & Compendium API
app.use('/api/dnd', dndRouter);

app.get('/api/status', (req, res) => {
    res.json({ isReadOnly: !isDM(req) });
});

app.post('/api/dm/verify-master', (req, res) => {
    const { password } = req.body;
    if (String(password || '') === DM_PASSWORD) {
        res.json({ success: true });
    } else {
        res.status(401).json({ success: false, error: 'Contraseña maestra incorrecta.' });
    }
});

app.post('/api/dm/register', (req, res) => {
    const { masterPassword, username, password } = req.body;
    if (String(masterPassword || '') !== DM_PASSWORD) {
        return res.status(401).json({ success: false, error: 'La contraseña maestra es incorrecta.' });
    }

    const cleanUsername = String(username || '').trim();
    if (cleanUsername.length < 2) {
        return res.status(400).json({ success: false, error: 'El nombre de usuario debe tener al menos 2 caracteres.' });
    }
    if (!password || String(password).length === 0) {
        return res.status(400).json({ success: false, error: 'Debes escribir una contraseña.' });
    }

    const users = readUsers();
    const userKey = cleanUsername.toLowerCase();
    if (users[userKey]) {
        return res.status(409).json({ success: false, error: 'Ese nombre de usuario ya está registrado.' });
    }

    users[userKey] = {
        username: cleanUsername,
        passwordHash: hashPassword(password),
        role: 'DM',
        group: 'TODOS',
        createdAt: Date.now()
    };

    if (!writeUsers(users)) {
        return res.status(500).json({ success: false, error: 'No se pudo guardar la cuenta de DM.' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    validDMTokens.set(token, { username: cleanUsername });
    res.json({ success: true, token, username: cleanUsername, role: 'DM' });
});

app.post('/api/dm/login', (req, res) => {
    const { username, password } = req.body;
    const cleanUsername = String(username || '').trim();

    if (cleanUsername) {
        if (!password) {
            return res.status(400).json({ success: false, error: 'Introduce tu contraseña de DM.' });
        }
        const users = readUsers();
        const user = users[cleanUsername.toLowerCase()];
        if (!user || user.role !== 'DM' || !verifyPassword(user.passwordHash || user.password, password)) {
            return res.status(401).json({ success: false, error: 'Usuario de DM o contraseña incorrectos.' });
        }
        const token = crypto.randomBytes(32).toString('hex');
        validDMTokens.set(token, { username: user.username });
        return res.json({ success: true, token, username: user.username, role: 'DM' });
    }

    if (password === DM_PASSWORD) {
        const token = crypto.randomBytes(32).toString('hex');
        validDMTokens.set(token, { username: 'DM' });
        res.json({ success: true, token, username: 'DM', role: 'DM' });
    } else {
        res.status(401).json({ success: false, error: 'El conjuro falló: Contraseña de DM incorrecta.' });
    }
});

app.post('/api/dm/logout', (req, res) => {
    const cookies = req.headers.cookie || '';
    const match = cookies.match(/dm_token=([^;]+)/);
    if (match) {
        validDMTokens.delete(match[1]);
    }
    const headerTok = extractRequestToken(req);
    if (headerTok) validDMTokens.delete(headerTok);
    res.json({ success: true });
});

app.get('/api/dm/verify', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'DM') {
        res.json({ success: true, username: auth.username || null });
    } else {
        res.status(401).json({ success: false, error: 'No autorizado' });
    }
});

app.get('/api/dm/rolls', (req, res) => {
    if (isDM(req)) {
        res.json(rollHistory);
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
});

app.delete('/api/dm/rolls', (req, res) => {
    if (isDM(req)) {
        rollHistory.length = 0;
        io.emit('rolls_cleared');
        res.json({ success: true, message: 'Registro de tiradas limpiado' });
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
});

app.post('/api/dm/rolls/:id/reveal', (req, res) => {
    if (!isDM(req)) {
        return res.status(403).json({ error: 'Unauthorized' });
    }
    const roll = rollHistory.find(r => r.id === req.params.id);
    if (!roll) {
        return res.status(404).json({ error: 'Tirada no encontrada' });
    }

    roll.isHidden = false;
    roll.revealed = true;
    roll.revealedAt = Date.now();

    const targetGroup = req.body?.targetGroup ? String(req.body.targetGroup) : null;
    if (targetGroup) {
        roll.group = targetGroup;
    }
    const allowedGroups = new Set([roll.group, targetGroup].filter(Boolean));
    for (const [, clientSocket] of io.sockets.sockets) {
        const clientAuth = getSocketAuth(clientSocket);
        if (clientAuth.role === 'DM') {
            clientSocket.emit('roll_updated', roll);
        } else if (clientAuth.role === 'PLAYER') {
            if (allowedGroups.size === 0 || allowedGroups.has('ALL') || allowedGroups.has(clientAuth.group)) {
                clientSocket.emit('dice_roll_result', roll);
            }
        }
    }

    res.json({ success: true, roll });
});

app.post('/api/dm/rolls/clear', (req, res) => {
    if (isDM(req)) {
        rollHistory.length = 0;
        io.emit('rolls_cleared');
        res.json({ success: true, message: 'Registro de tiradas limpiado' });
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
});

app.post('/api/events/hallucination', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Unauthorized' });
    triggerHallucination();
    res.json({ success: true });
});

// Get all players
app.get('/api/players', (req, res) => {
    const players = readPlayers();
    const auth = getAuth(req);
    if (auth.role === 'DM') {
        res.json(players);
    } else if (auth.role === 'PLAYER') {
        res.json(players.filter(p => {
            const inSameGroup = (p.group || 'Grupo Principal') === auth.group;
            if (!inSameGroup) return false;
            if (!p.inBench) return true;
            if (!p.owner) return true;
            return Boolean(auth.username && p.owner.toLowerCase() === auth.username.toLowerCase());
        }));
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
});

// Update all players in bulk (DM or trusted store sync)
app.put('/api/players', (req, res) => {
    const auth = getAuth(req);
    if (auth.role !== 'DM') {
        return res.status(403).json({ error: 'Unauthorized: Solo el DM puede actualizar la lista completa' });
    }
    const newPlayers = req.body;
    if (!Array.isArray(newPlayers)) {
        return res.status(400).json({ error: 'Expected array of players' });
    }
    const existingPlayers = readPlayers();
    const existingById = new Map(existingPlayers.map(p => [p.id, p]));
    const eqCtx = getServerEquipmentContext();
    const mergedPlayers = newPlayers.map((p, idx) => {
        const prev = (p && p.id) ? existingById.get(p.id) : null;
        const merged = prev ? { ...prev, ...p } : p;
        return reconcileEquipmentPassives(
            normalizeCharacter(merged, { keepId: true, generateId: true, idx }),
            eqCtx
        );
    });
    if (writePlayers(mergedPlayers)) {
        notifyClients();
        res.json({ success: true, count: mergedPlayers.length });
    } else {
        res.status(500).json({ error: 'Failed to write data' });
    }
});

// Update a single player
app.put('/api/players/:id', (req, res) => {
    const auth = getAuth(req);
    const players = readPlayers();
    const index = players.findIndex(p => p.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Player not found' });

    const player = players[index];
    const groupName = player.group || 'Grupo Principal';

    if (auth.role === 'NONE') {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    // Filter changes if the user is a remote player (not DM)
    let updates = req.body;
    if (auth.role === 'PLAYER') {
        if (groupName !== auth.group) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        if (player.inBench === true && player.owner && (!auth.username || player.owner.toLowerCase() !== auth.username.toLowerCase())) {
            return res.status(403).json({ error: 'No puedes editar un personaje en el banquillo de otro jugador' });
        }
        const allowedFields = [
            'hp_current', 'hp_temp', 'hp_temp_max', 'ataques', 'ataques_notas', 'theme', 
            'sheet_background', 'sheet_layouts', 'death_saves', 'condiciones', 'iniciativa_offset', 'idiomas',
            'equipamiento', 'equipamiento_slots', 'equipamiento_stickers', 'equipped_situational_active', 'inventory', 'armas', 'rasgos', 
            'rasgos_stickers', 'competencias_idiomas', 'relaciones', 'magic', 'avatar', 'money', 'velocidad', 'velocidad_base',
            'inspiracion', 'reputacion', 'historia', 'story_details', 'story_image', 'story_images', 'story_stickers', 'principal_stickers', 
            'spellbook_stickers', 'personal_notes', 'personal_notes_stickers', 'cart', 
            'warlock_slots', 'ki_points', 'ki_current', 'ki_max', 'hit_die', 'hit_dice_current'
        ];
        const isOwnBench = auth.role === 'PLAYER' && player.inBench === true && (!player.owner || (auth.username && player.owner.toLowerCase() === auth.username.toLowerCase()));
        if (isOwnBench) {
            allowedFields.push(
                'name', 'clase', 'subclase', 'nivel', 'xp', 'raza', 'origen',
                'ca', 'hp_max', 'prof_bonus', 'velocidad', 'atributos', 'salvaciones', 'habilidades',
                'equipment_passive_state', 'passive_perception_offset'
            );
        }
        updates = {};
        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }
        // Revert client-applied equipment deltas on allowed fields so server reconciliation applies them exactly once
        if (!isOwnBench && req.body.equipment_passive_state) {
            updates = revertClientEquipmentDeltasForPlayerRole(
                players[index],
                updates,
                req.body.equipment_passive_state
            );
        }
    }

    // Merge existing data with new data, normalize, and reconcile equipped item passives
    const mergedPlayer = normalizeCharacter({ ...players[index], ...updates }, { keepId: true });
    players[index] = reconcileEquipmentPassives(mergedPlayer, getServerEquipmentContext());
    
    if (writePlayers(players)) {
        io.emit('player_updated', players[index]);
        res.json({ success: true, player: players[index] });
    } else {
        res.status(500).json({ error: 'Failed to write data' });
    }
});

app.get('/api/maps-list', (req, res) => {
    try {
        const mapasDir = path.join(__dirname, 'public', 'Mapas');
        if (!fs.existsSync(mapasDir)) {
            return res.json([]);
        }
        const files = fs.readdirSync(mapasDir);
        const images = files.filter(f => f.match(/\.(jpg|jpeg|png|gif|webp)$/i));
        res.json(images);
    } catch (err) {
        console.error('Error reading maps:', err);
        res.status(500).json({ error: 'Error reading maps directory' });
    }
});

app.get('/api/stickers-list', (req, res) => {
    try {
        const stickersDir = path.join(__dirname, 'public', 'Stickers');
        if (!fs.existsSync(stickersDir)) {
            fs.mkdirSync(stickersDir, { recursive: true });
            return res.json([]);
        }
        const files = fs.readdirSync(stickersDir);
        const images = files.filter(f => f.match(/\.(jpg|jpeg|png|gif|webp)$/i));
        res.json(images);
    } catch (err) {
        console.error('Error reading stickers:', err);
        res.status(500).json({ error: 'Error reading stickers directory' });
    }
});

app.get('/api/jefes-list', (req, res) => {
    try {
        const jefesDir = path.join(__dirname, 'public', 'Jefes');
        if (!fs.existsSync(jefesDir)) {
            fs.mkdirSync(jefesDir, { recursive: true });
            return res.json([]);
        }
        const files = fs.readdirSync(jefesDir);
        const images = files.filter(f => f.match(/\.(jpg|jpeg|png|gif|webp)$/i) && !f.toLowerCase().startsWith('barra_'));
        res.json(images);
    } catch (err) {
        console.error('Error reading jefes:', err);
        res.status(500).json({ error: 'Error reading jefes directory' });
    }
});

app.get('/api/mundo', (req, res) => {
    try {
        const mundoDir = path.join(__dirname, 'public', 'Mundo');
        if (!fs.existsSync(mundoDir)) {
            return res.json([]);
        }
        const files = fs.readdirSync(mundoDir);
        const images = files.filter(f => f.match(/\.(jpg|jpeg|png|gif|webp)$/i));
        res.json(images);
    } catch (err) {
        console.error('Error reading mundo directory:', err);
        res.status(500).json({ error: 'Error reading mundo directory' });
    }
});

// Fondos de fichas ilustrados (lectura dinámica + plantillas compartidas)
app.get('/api/sheet-backgrounds', (req, res) => {
    try {
        if (!fs.existsSync(FONDOS_FICHAS_ROOT)) {
            return res.json({ backgrounds: [], customPresets: readSheetPresets() });
        }
        const files = fs.readdirSync(FONDOS_FICHAS_ROOT)
            .filter(f => /\.(jpe|jpg|jpeg|png|gif|webp|avif)$/i.test(f))
            .filter(f => {
                try {
                    return !fs.statSync(path.join(FONDOS_FICHAS_ROOT, f)).isDirectory();
                } catch {
                    return false;
                }
            })
            .sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));

        const backgrounds = files.map(filename => ({
            id: filename,
            filename,
            url: `/api/sheet-backgrounds/image/${encodeURIComponent(filename)}`
        }));

        res.json({
            backgrounds,
            customPresets: readSheetPresets()
        });
    } catch (err) {
        console.error('Error reading Fondos fichas directory:', err);
        res.status(500).json({ error: 'Error reading sheet backgrounds directory' });
    }
});

app.get('/api/sheet-backgrounds/image/:filename', (req, res) => {
    try {
        const rawName = path.basename(String(req.params.filename || ''));
        if (!rawName) return res.status(400).end();
        const resolved = path.resolve(FONDOS_FICHAS_ROOT, rawName);
        if (!resolved.startsWith(FONDOS_FICHAS_ROOT + path.sep)) {
            return res.status(403).end();
        }
        if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
            return res.status(404).end();
        }
        const ext = path.extname(rawName).toLowerCase();
        const mimeMap = {
            '.jpe': 'image/jpeg',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.webp': 'image/webp',
            '.gif': 'image/gif',
            '.avif': 'image/avif'
        };
        res.setHeader('Content-Type', mimeMap[ext] || 'application/octet-stream');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        return fs.createReadStream(resolved).pipe(res);
    } catch (err) {
        console.error('Error serving sheet background image:', err);
        return res.status(500).end();
    }
});

app.post('/api/sheet-backgrounds/presets', (req, res) => {
    try {
        if (!isDM(req)) {
            return res.status(403).json({ error: 'Solo el DM puede modificar las plantillas globales.' });
        }

        const { filename, preset } = req.body || {};
        if (!filename || typeof filename !== 'string') {
            return res.status(400).json({ error: 'Invalid filename' });
        }
        const cleanFilename = path.basename(filename);
        const presets = readSheetPresets();
        if (preset === null) {
            delete presets[cleanFilename];
        } else if (preset && typeof preset === 'object' && !Array.isArray(preset)) {
            presets[cleanFilename] = preset;
        } else {
            return res.status(400).json({ error: 'Invalid preset payload' });
        }

        if (!writeSheetPresets(presets)) {
            return res.status(500).json({ error: 'Failed to save preset' });
        }
        io.emit('sheet_presets_updated', presets);
        return res.json({ success: true, customPresets: presets });
    } catch (err) {
        console.error('Error saving sheet background preset:', err);
        return res.status(500).json({ error: 'Failed to save preset' });
    }
});

// Map endpoints
app.get('/api/map', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });
    const mapData = readMap();
    if (auth.role === 'PLAYER') {
        // Hide HP from NPCs for players
        if (mapData.npcTokens) {
            mapData.npcTokens = mapData.npcTokens.map(npc => {
                const { hp, maxHp: _maxHp, ...rest } = npc;
                return { ...rest, isDead: hp <= 0 };
            });
        }
    }
    res.json(mapData);
});

app.post('/api/map', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });

    const mapData = req.body && typeof req.body === 'object' ? req.body : {};
    const currentMap = readMap();
    const bodyKeys = Object.keys(mapData);

    const isOnlyGroupNotesUpdate =
        bodyKeys.length > 0 &&
        bodyKeys.every(k => k === 'groupNotes' || k === 'groupNotesStickers');

    const applyGroupNotesUpdate = (targetMap, incoming, restrictToGroup = null) => {
        if (incoming.groupNotes && typeof incoming.groupNotes === 'object') {
            if (!targetMap.groupNotes) targetMap.groupNotes = {};
            if (restrictToGroup) {
                if (Object.prototype.hasOwnProperty.call(incoming.groupNotes, restrictToGroup)) {
                    targetMap.groupNotes[restrictToGroup] = incoming.groupNotes[restrictToGroup];
                }
            } else {
                targetMap.groupNotes = { ...targetMap.groupNotes, ...incoming.groupNotes };
            }
        }
        if (incoming.groupNotesStickers && typeof incoming.groupNotesStickers === 'object') {
            if (!targetMap.groupNotesStickers) targetMap.groupNotesStickers = {};
            if (restrictToGroup) {
                if (Object.prototype.hasOwnProperty.call(incoming.groupNotesStickers, restrictToGroup)) {
                    targetMap.groupNotesStickers[restrictToGroup] = incoming.groupNotesStickers[restrictToGroup];
                }
            } else {
                targetMap.groupNotesStickers = { ...targetMap.groupNotesStickers, ...incoming.groupNotesStickers };
            }
        }
    };

    if (auth.role === 'PLAYER') {
        // 1. Player can update a character's position within their own group
        if (mapData.playerId && mapData.x !== undefined && mapData.y !== undefined) {
            if (typeof mapData.x !== 'number' || !Number.isFinite(mapData.x) || typeof mapData.y !== 'number' || !Number.isFinite(mapData.y)) {
                return res.status(400).json({ error: 'Coordenadas inválidas' });
            }
            const players = readPlayers();
            const movingPlayer = players.find(p => p.id === mapData.playerId);
            if (!movingPlayer || (movingPlayer.group || 'Grupo Principal') !== auth.group) {
                return res.status(403).json({ error: 'Forbidden: No puedes mover a este personaje' });
            }
            if (movingPlayer.owner && auth.username && movingPlayer.owner.toLowerCase() !== auth.username.toLowerCase()) {
                return res.status(403).json({ error: 'Forbidden: Solo puedes mover a tu propio personaje' });
            }

            const grid = getEffectiveGridConfig(currentMap);
            const targetCell = percentToCell(mapData.x, mapData.y, grid);
            const targetKey = `${targetCell.col},${targetCell.row}`;
            if ((grid.blockedCells || []).includes(targetKey)) {
                return res.status(403).json({ error: 'Esa casilla está bloqueada.' });
            }

            const prevPos = currentMap.playerPositions?.[mapData.playerId];
            if (grid.enforceMovement !== false && prevPos && typeof prevPos.x === 'number' && typeof prevPos.y === 'number') {
                const startCell = percentToCell(prevPos.x, prevPos.y, grid);
                const maxCells = getMaxMoveCells(movingPlayer, prevPos.statuses, grid);
                const reachable = computeReachableCells(startCell.col, startCell.row, maxCells, grid);
                if (!reachable.has(targetKey)) {
                    return res.status(403).json({ error: `Movimiento fuera de alcance (máximo ${maxCells} casillas).` });
                }
            }

            const finalCoords = grid.snapToGrid !== false
                ? cellToPercent(targetCell.col, targetCell.row, grid)
                : { x: Math.max(0, Math.min(100, mapData.x)), y: Math.max(0, Math.min(100, mapData.y)) };

            if (!currentMap.playerPositions) currentMap.playerPositions = {};
            currentMap.playerPositions[mapData.playerId] = {
                ...currentMap.playerPositions[mapData.playerId],
                x: finalCoords.x,
                y: finalCoords.y
            };
            if (writeMap(currentMap)) {
                broadcastMapUpdate();
                return res.json({ success: true, x: finalCoords.x, y: finalCoords.y });
            }
            return res.status(500).json({ error: 'Failed to write player position' });
        }

        // 2. Player can move or rotate ruler stickers (sticker_ruler)
        if (mapData.rulerUpdate && typeof mapData.rulerUpdate === 'object' && mapData.rulerUpdate.id) {
            const { id, x, y, rotate } = mapData.rulerUpdate;
            const stk = Array.isArray(currentMap.stickers)
                ? currentMap.stickers.find(s => s.id === id && s.type === 'sticker_ruler')
                : null;
            if (!stk) {
                return res.status(404).json({ error: 'Ruler sticker not found' });
            }
            if (typeof x === 'number' && !Number.isNaN(x)) stk.x = x;
            if (typeof y === 'number' && !Number.isNaN(y)) stk.y = y;
            if (typeof rotate === 'number' && !Number.isNaN(rotate)) stk.rotate = rotate;
            if (writeMap(currentMap)) {
                broadcastMapUpdate();
                return res.json({ success: true });
            }
            return res.status(500).json({ error: 'Failed to update ruler' });
        }

        // 3. Player can edit their own group's notes and note stickers
        if (mapData.groupNotes || mapData.groupNotesStickers) {
            applyGroupNotesUpdate(currentMap, mapData, auth.group || null);
            if (writeMap(currentMap)) {
                broadcastMapUpdate();
                return res.json({ success: true });
            }
            return res.status(500).json({ error: 'Failed to write group notes' });
        }

        return res.status(403).json({ error: 'Forbidden or invalid data' });
    }

    // DM partial update for group notes / stickers only
    if (isOnlyGroupNotesUpdate) {
        applyGroupNotesUpdate(currentMap, mapData, null);
        if (writeMap(currentMap)) {
            broadcastMapUpdate();
            return res.json({ success: true });
        }
        return res.status(500).json({ error: 'Failed to write group notes' });
    }

    // DM full/map update: preserve existing groupNotes & groupNotesStickers unless explicitly merged
    const nextMap = { ...currentMap, ...mapData };
    if (mapData.groupNotes && typeof mapData.groupNotes === 'object') {
        nextMap.groupNotes = { ...(currentMap.groupNotes || {}), ...mapData.groupNotes };
    } else if (currentMap.groupNotes) {
        nextMap.groupNotes = currentMap.groupNotes;
    }
    if (mapData.groupNotesStickers && typeof mapData.groupNotesStickers === 'object') {
        nextMap.groupNotesStickers = { ...(currentMap.groupNotesStickers || {}), ...mapData.groupNotesStickers };
    } else if (currentMap.groupNotesStickers) {
        nextMap.groupNotesStickers = currentMap.groupNotesStickers;
    }

    if (writeMap(nextMap)) {
        broadcastMapUpdate();
        return res.json({ success: true });
    }
    res.status(500).json({ error: 'Failed to write map data' });
});

// Shop endpoints
app.get('/api/shop', (req, res) => {
    res.json(readShop());
});

app.post('/api/shop', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Read Only' });
    
    if (writeShop(req.body)) {
        notifyClients();
        res.json({ success: true });
    } else {
        res.status(500).json({ error: 'Failed to write shop data' });
    }
});

function formatCoinsHelper(totalPC) {
    if (!totalPC || totalPC <= 0) return '0 PO';
    let rem = Math.round(totalPC);
    const parts = [];
    if (rem >= 1000) {
        const ppt = Math.floor(rem / 1000);
        rem %= 1000;
        parts.push(`${ppt} PPT`);
    }
    if (rem >= 100) {
        const po = Math.floor(rem / 100);
        rem %= 100;
        parts.push(`${po} PO`);
    }
    if (rem >= 10) {
        const pp = Math.floor(rem / 10);
        rem %= 10;
        parts.push(`${pp} PP`);
    }
    if (rem > 0) {
        parts.push(`${rem} PC`);
    }
    return parts.join(', ') || `${totalPC} PC`;
}

function deductPCFromObject(moneyObj, totalCostPC) {
    const coinsArr = [
        { name: 'pc', val: 1 },
        { name: 'pp', val: 10 },
        { name: 'pe', val: 50 },
        { name: 'po', val: 100 },
        { name: 'ppt', val: 1000 }
    ];

    let remainingCost = totalCostPC;
    let changeToGive = 0;

    for (let coin of coinsArr) {
        if (remainingCost <= 0) break;
        
        let coinVal = coin.val;
        let availableCoins = moneyObj[coin.name] || 0;
        let availablePC = availableCoins * coinVal;

        if (availablePC <= remainingCost) {
            remainingCost -= availablePC;
            moneyObj[coin.name] = 0;
        } else {
            let coinsNeeded = Math.ceil(remainingCost / coinVal);
            moneyObj[coin.name] -= coinsNeeded;
            
            let amountPaid = coinsNeeded * coinVal;
            changeToGive = amountPaid - remainingCost;
            break;
        }
    }

    if (changeToGive > 0) {
        const reverseCoins = [...coinsArr].reverse();
        for (let coin of reverseCoins) {
            if (changeToGive <= 0) break;
            let amount = Math.floor(changeToGive / coin.val);
            if (amount > 0) {
                moneyObj[coin.name] = (moneyObj[coin.name] || 0) + amount;
                changeToGive -= amount * coin.val;
            }
        }
    }
}

// Secure Checkout Endpoint for Store purchases (Monedero o Cofre Común)
app.post('/api/players/:id/checkout', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });
    
    const players = readPlayers();
    const index = players.findIndex(p => p.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Player not found' });
    
    const player = players[index];
    if (auth.role === 'PLAYER' && (player.group || 'Grupo Principal') !== auth.group) {
        return res.status(403).json({ error: 'Forbidden' });
    }
    
    const cart = req.body.cart || [];
    if (cart.length === 0) return res.json(player);

    const payWithVault = req.body.payWithVault === true;
    const group = req.body.group || player.group || 'Grupo Principal';

    const conversion = {
        ppt: 1000,
        po: 100,
        pe: 50,
        pp: 10,
        pc: 1
    };

    let totalCostPC = 0;
    for (const item of cart) {
        const qty = Number(item?.qty ?? 1);
        if (!Number.isInteger(qty) || qty < 1) {
            return res.status(400).json({ error: 'Cantidad inválida en el carrito.' });
        }
        let unitCostPC;
        if (item.pricePC !== undefined && item.pricePC !== null) {
            unitCostPC = Number(item.pricePC);
        } else {
            const pNum = Number(item.priceNum) || 0;
            const coin = String(item.priceCoin || 'po').toLowerCase();
            if (!VALID_COINS.has(coin)) {
                return res.status(400).json({ error: 'Moneda inválida en el carrito.' });
            }
            unitCostPC = pNum * conversion[coin];
        }
        if (!Number.isFinite(unitCostPC) || unitCostPC < 0) {
            return res.status(400).json({ error: 'Precio inválido en el carrito.' });
        }
        totalCostPC += unitCostPC * qty;
    }

    let bank = null;
    if (payWithVault) {
        bank = readBankData();
        if (!bank.vaults) bank.vaults = {};
        if (!bank.vaults[group]) bank.vaults[group] = { ppt: 0, po: 0, pe: 0, pp: 0, pc: 0 };
        const vault = bank.vaults[group];

        let totalVaultPC = 0;
        ['ppt', 'po', 'pe', 'pp', 'pc'].forEach(c => {
            totalVaultPC += (Number(vault[c]) || 0) * conversion[c];
        });

        if (totalVaultPC < totalCostPC) {
            return res.status(400).json({ error: 'Fondos insuficientes en el Cofre Común.' });
        }

        deductPCFromObject(vault, totalCostPC);

        const tx = {
            id: 'tx_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
            type: 'purchase_vault',
            playerName: player.name,
            playerId: player.id,
            itemsSummary: cart.map(i => `${i.qty > 1 ? i.qty + 'x ' : ''}${i.name}`).join(', '),
            amount: totalCostPC,
            costFormatted: formatCoinsHelper(totalCostPC),
            group,
            timestamp: Date.now()
        };
        if (!bank.transactions) bank.transactions = [];
        bank.transactions.unshift(tx);
        if (bank.transactions.length > 50) bank.transactions.pop();
        writeBankData(bank);
    } else {
        if (!player.money) player.money = { ppt: 0, po: 0, pe: 0, pp: 0, pc: 0 };
        let totalWealthPC = 0;
        ['ppt', 'po', 'pe', 'pp', 'pc'].forEach(c => {
            totalWealthPC += (Number(player.money[c]) || 0) * conversion[c];
        });

        if (totalWealthPC < totalCostPC) {
            return res.status(400).json({ error: 'Fondos insuficientes en tu monedero.' });
        }

        deductPCFromObject(player.money, totalCostPC);
    }

    cart.forEach(cartItem => {
        const existing = player.inventory.find(i => i.name === cartItem.name);
        if (existing) {
            existing.qty = (existing.qty || 1) + (cartItem.qty || 1);
            if (cartItem.desc && !existing.desc) existing.desc = cartItem.desc;
            if (cartItem.image && !existing.image) existing.image = cartItem.image;
            if (cartItem.rarity && !existing.rarity) existing.rarity = cartItem.rarity;
            if (cartItem.category && !existing.category) existing.category = cartItem.category;
            if (cartItem.priceNum !== undefined && !existing.priceNum) existing.priceNum = Number(cartItem.priceNum) || 0;
            if (cartItem.priceCoin && !existing.priceCoin) existing.priceCoin = cartItem.priceCoin;
        } else {
            player.inventory.push({
                name: cartItem.name,
                qty: cartItem.qty || 1,
                desc: cartItem.desc || '',
                image: cartItem.image || null,
                ...(cartItem.rarity ? { rarity: cartItem.rarity } : {}),
                ...(cartItem.category ? { category: cartItem.category } : {}),
                ...(cartItem.priceNum !== undefined ? { priceNum: Number(cartItem.priceNum) || 0 } : {}),
                ...(cartItem.priceCoin ? { priceCoin: cartItem.priceCoin } : {})
            });
        }
    });

    player.cart = [];

    if (writePlayers(players)) {
        notifyClients();
        io.emit('shop_alert', {
            type: 'buy',
            playerName: player.name,
            itemsSummary: cart.map(i => `${i.qty > 1 ? i.qty + 'x ' : ''}${i.name}`).join(', '),
            costFormatted: formatCoinsHelper(totalCostPC),
            payWithVault: !!payWithVault,
            group
        });
        res.json({ success: true, player, vault: bank ? bank.vaults[group] : null });
    } else {
        res.status(500).json({ error: 'Failed to write data' });
    }
});

function findPlayerSellItem(player, itemName, preferredList = 'inventory') {
    if (!player || !itemName) return null;
    if (!Array.isArray(player.inventory)) player.inventory = [];
    const cleanSearchName = String(itemName).trim().toLowerCase();
    const candidateLists = [];

    if (preferredList && Array.isArray(player[preferredList])) {
        candidateLists.push({ listName: preferredList, arr: player[preferredList] });
    }
    if (preferredList !== 'equipamiento' && Array.isArray(player.equipamiento)) {
        candidateLists.push({ listName: 'equipamiento', arr: player.equipamiento });
    }
    if (preferredList !== 'inventory' && Array.isArray(player.inventory)) {
        candidateLists.push({ listName: 'inventory', arr: player.inventory });
    }

    for (const cand of candidateLists) {
        const itemIndex = cand.arr.findIndex(i => {
            const n = typeof i === 'string' ? i : (i?.name || '');
            return n.trim().toLowerCase() === cleanSearchName;
        });
        if (itemIndex !== -1) {
            const item = cand.arr[itemIndex];
            const isObj = item && typeof item === 'object';
            return {
                listName: cand.listName,
                targetList: cand.arr,
                itemIndex,
                item,
                currentQty: isObj ? Math.max(1, parseInt(item.qty, 10) || 1) : 1,
                matchedName: isObj ? (item.name || itemName) : String(item),
                itemImage: isObj ? (item.image || null) : null,
                itemDesc: isObj ? (item.desc || '') : ''
            };
        }
    }
    return null;
}

function getPendingQtyForPlayerItem(salesList, playerId, itemName) {
    const cleanName = String(itemName || '').trim().toLowerCase();
    return (Array.isArray(salesList) ? salesList : []).reduce((sum, reqItem) => {
        if (
            reqItem &&
            reqItem.status === 'pending' &&
            reqItem.playerId === playerId &&
            String(reqItem.itemName || '').trim().toLowerCase() === cleanName
        ) {
            return sum + (parseInt(reqItem.itemQty, 10) || 1);
        }
        return sum;
    }, 0);
}

function executeSellOnPlayer(player, { itemName, itemQty = 1, priceNum = 0, priceCoin = 'po', pricePC, list = 'inventory', isTotalPrice = false }) {
    const parsedQty = Number(itemQty);
    if (!Number.isInteger(parsedQty) || parsedQty < 1) {
        return { error: 'Cantidad de venta inválida.', status: 400 };
    }
    const coinKey = String(priceCoin || 'po').toLowerCase();
    if (!VALID_COINS.has(coinKey)) {
        return { error: 'Tipo de moneda inválido.', status: 400 };
    }
    const found = findPlayerSellItem(player, itemName, list);
    if (!found) {
        return { error: `Objeto "${itemName}" no encontrado en el inventario`, status: 404 };
    }
    if (found.currentQty < parsedQty) {
        return { error: `El jugador solo tiene ${found.currentQty}x "${found.matchedName}" disponible(s).`, status: 400 };
    }

    if (found.item && typeof found.item === 'object') {
        if (found.currentQty <= parsedQty) {
            found.targetList.splice(found.itemIndex, 1);
        } else {
            found.item.qty = found.currentQty - parsedQty;
        }
    } else {
        found.targetList.splice(found.itemIndex, 1);
    }

    if (!player.money) player.money = { ppt: 0, po: 0, pe: 0, pp: 0, pc: 0 };
    const conversion = { ppt: 1000, po: 100, pe: 50, pp: 10, pc: 1 };
    const rate = conversion[coinKey] || 100;
    const numericPrice = Number(priceNum) || 0;

    let earnedPC;
    if (isTotalPrice) {
        earnedPC = (pricePC !== undefined && pricePC !== null)
            ? Math.round(Number(pricePC))
            : Math.round(numericPrice * rate);
    } else {
        earnedPC = (pricePC !== undefined && pricePC !== null)
            ? Math.round(Number(pricePC) * parsedQty)
            : Math.round(numericPrice * parsedQty * rate);
    }

    if (earnedPC > 0) {
        if (isTotalPrice && Number.isInteger(numericPrice) && numericPrice * rate === earnedPC) {
            player.money[coinKey] = (Number(player.money[coinKey]) || 0) + numericPrice;
        } else {
            const numUnits = numericPrice * parsedQty;
            if (!isTotalPrice && Number.isInteger(numUnits) && numUnits * rate === earnedPC) {
                player.money[coinKey] = (Number(player.money[coinKey]) || 0) + numUnits;
            } else {
                const earnedPo = Math.floor(earnedPC / 100);
                const remPC = earnedPC % 100;
                const earnedPp = Math.floor(remPC / 10);
                const earnedPc = remPC % 10;
                if (earnedPo > 0) player.money.po = (Number(player.money.po) || 0) + earnedPo;
                if (earnedPp > 0) player.money.pp = (Number(player.money.pp) || 0) + earnedPp;
                if (earnedPc > 0) player.money.pc = (Number(player.money.pc) || 0) + earnedPc;
            }
        }
    }

    return {
        earnedPC,
        earnedFormatted: formatCoinsHelper(earnedPC),
        matchedName: found.matchedName,
        listName: found.listName
    };
}

// Sell item from player's inventory to store (DM direct, PLAYER creates approval request)
app.post('/api/players/:id/sell', (req, res) => {
    const auth = getAuth(req);
    const players = readPlayers();
    const index = players.findIndex(p => p.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Player not found' });

    const player = players[index];
    const groupName = player.group || 'Grupo Principal';

    if (auth.role === 'NONE') {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    if (auth.role === 'PLAYER' && groupName !== auth.group) {
        return res.status(403).json({ error: 'Forbidden' });
    }

    const {
        itemName,
        itemQty = 1,
        priceNum = 0,
        priceCoin = 'po',
        pricePC,
        list = 'inventory',
        vendorKey = '',
        vendorName = 'Comerciante',
        isTotalPrice = false
    } = req.body || {};

    if (!itemName) return res.status(400).json({ error: 'Nombre de objeto no especificado' });

    const parsedQty = Number(itemQty);
    if (!Number.isInteger(parsedQty) || parsedQty < 1) {
        return res.status(400).json({ error: 'Cantidad de venta inválida.' });
    }
    const coinKey = String(priceCoin || 'po').toLowerCase();
    if (!VALID_COINS.has(coinKey)) {
        return res.status(400).json({ error: 'Tipo de moneda inválido.' });
    }
    if (pricePC !== undefined && pricePC !== null && (!Number.isFinite(Number(pricePC)) || Number(pricePC) < 0)) {
        return res.status(400).json({ error: 'Precio de venta inválido.' });
    }
    const numericPrice = Number(priceNum);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        return res.status(400).json({ error: 'Precio de venta inválido.' });
    }

    // DM sells immediately without approval queue
    if (auth.role === 'DM') {
        const result = executeSellOnPlayer(player, {
            itemName,
            itemQty: parsedQty,
            priceNum: numericPrice,
            priceCoin: coinKey,
            pricePC,
            list,
            isTotalPrice: Boolean(isTotalPrice)
        });
        if (result.error) {
            return res.status(result.status || 400).json({ error: result.error });
        }

        if (writePlayers(players)) {
            notifyClients();
            io.emit('shop_alert', {
                type: 'sell',
                playerName: player.name,
                itemName: result.matchedName,
                qty: parsedQty,
                earnedFormatted: result.earnedFormatted,
                group: groupName
            });
            return res.json({
                success: true,
                pending: false,
                player,
                earnedPC: result.earnedPC,
                earnedFormatted: result.earnedFormatted
            });
        }
        return res.status(500).json({ error: 'Failed to update player' });
    }

    // PLAYER: always create a pending sell request for DM approval
    const found = findPlayerSellItem(player, itemName, list);
    if (!found) {
        return res.status(404).json({ error: `Objeto "${itemName}" no encontrado en el inventario` });
    }

    const sales = readPendingSales();
    const alreadyPending = getPendingQtyForPlayerItem(sales, player.id, found.matchedName);
    if (found.currentQty - alreadyPending < parsedQty) {
        return res.status(400).json({
            error: 'No tienes suficientes unidades disponibles para vender (ya tienes unidades pendientes de aprobación).'
        });
    }

    const conversion = { ppt: 1000, po: 100, pe: 50, pp: 10, pc: 1 };
    const rate = conversion[coinKey] || 100;
    const totalPricePC = isTotalPrice
        ? ((pricePC !== undefined && pricePC !== null) ? Math.round(Number(pricePC)) : Math.round(numericPrice * rate))
        : ((pricePC !== undefined && pricePC !== null) ? Math.round(Number(pricePC) * parsedQty) : Math.round(numericPrice * parsedQty * rate));
    const totalPriceNum = isTotalPrice ? numericPrice : numericPrice * parsedQty;
    const cleanVendorName = String(vendorName || 'Comerciante').trim() || 'Comerciante';

    const sellRequest = {
        id: `sell_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        status: 'pending',
        playerId: player.id,
        playerName: player.name,
        playerOwner: player.owner || auth.username || null,
        group: groupName,
        vendorKey: String(vendorKey || ''),
        vendorName: cleanVendorName,
        list: found.listName,
        itemName: found.matchedName,
        itemImage: found.itemImage || null,
        itemDesc: found.itemDesc || '',
        itemQty: parsedQty,
        priceNum: totalPriceNum,
        priceCoin: coinKey,
        pricePC: totalPricePC,
        priceFormatted: formatCoinsHelper(totalPricePC),
        createdAt: Date.now(),
        resolvedAt: null,
        resolvedBy: null,
        finalPriceNum: null,
        finalPriceCoin: null,
        finalPricePC: null,
        finalPriceFormatted: null,
        rejectReason: ''
    };

    sales.unshift(sellRequest);
    if (!writePendingSales(sales)) {
        return res.status(500).json({ error: 'No se pudo guardar la solicitud de venta.' });
    }

    const notif = pushNotification({
        id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type: 'sell_request',
        sellRequestId: sellRequest.id,
        sellRequestStatus: 'pending',
        sellRequestData: {
            playerId: sellRequest.playerId,
            playerName: sellRequest.playerName,
            itemName: sellRequest.itemName,
            itemQty: sellRequest.itemQty,
            priceNum: sellRequest.priceNum,
            priceCoin: sellRequest.priceCoin,
            priceFormatted: sellRequest.priceFormatted,
            vendorName: sellRequest.vendorName,
            itemImage: sellRequest.itemImage
        },
        targetPlayerIds: ['DM'],
        targetOwners: [],
        senderName: player.name,
        senderRole: 'PLAYER',
        senderPlayerId: player.id,
        tag: '⚖️ Solicitud de Venta',
        title: `${player.name} quiere vender ${parsedQty}x ${found.matchedName}`,
        message: `Propone vender ${parsedQty}x ${found.matchedName} en ${cleanVendorName} por ${sellRequest.priceFormatted}.`,
        gameId: null,
        gameType: null,
        createdAt: Date.now(),
        readBy: [],
        dismissedBy: []
    });

    emitNotificationNew(notif);
    emitSellRequestsUpdated();
    emitSellRequestCreated(sellRequest);

    return res.status(202).json({ success: true, pending: true, request: sellRequest });
});

// List sell approval requests
app.get('/api/shop/sell-requests', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });

    const statusFilter = String(req.query?.status || '').trim().toLowerCase();
    const sales = readPendingSales();
    const filtered = sales.filter(r => {
        if (!canAuthSeeSellRequest(r, auth)) return false;
        if (statusFilter && String(r.status || '').toLowerCase() !== statusFilter) return false;
        return true;
    });
    res.json(filtered);
});

// DM approves a pending sell request (with optional counter-offer price override)
app.post('/api/shop/sell-requests/:id/approve', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Solo el DM puede aceptar ventas.' });
    const auth = getAuth(req);

    const sales = readPendingSales();
    const reqIdx = sales.findIndex(r => r.id === req.params.id);
    if (reqIdx === -1) return res.status(404).json({ error: 'Solicitud de venta no encontrada.' });

    const sellReq = sales[reqIdx];
    if (sellReq.status !== 'pending') {
        return res.status(409).json({ error: 'Esta solicitud de venta ya fue procesada.' });
    }

    const conversion = { ppt: 1000, po: 100, pe: 50, pp: 10, pc: 1 };
    let finalNum = Number(sellReq.priceNum) || 0;
    let finalCoin = String(sellReq.priceCoin || 'po').toLowerCase();
    let finalPC = sellReq.pricePC;

    if (req.body && req.body.priceNum !== undefined && req.body.priceNum !== null && req.body.priceNum !== '') {
        const overrideNum = Number(req.body.priceNum);
        if (!Number.isFinite(overrideNum) || overrideNum < 0) {
            return res.status(400).json({ error: 'El precio ajustado no es válido.' });
        }
        const overrideCoin = String(req.body.priceCoin || finalCoin).toLowerCase();
        if (!VALID_COINS.has(overrideCoin)) {
            return res.status(400).json({ error: 'La moneda ajustada no es válida.' });
        }
        finalNum = overrideNum;
        finalCoin = overrideCoin;
        finalPC = Math.round(overrideNum * (conversion[overrideCoin] || 100));
    }

    const players = readPlayers();
    const player = players.find(p => p.id === sellReq.playerId);
    if (!player) return res.status(404).json({ error: 'Jugador no encontrado.' });

    const result = executeSellOnPlayer(player, {
        itemName: sellReq.itemName,
        itemQty: sellReq.itemQty,
        priceNum: finalNum,
        priceCoin: finalCoin,
        pricePC: finalPC,
        list: sellReq.list || 'inventory',
        isTotalPrice: true
    });
    if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
    }

    if (!writePlayers(players)) {
        return res.status(500).json({ error: 'No se pudo actualizar el inventario del jugador.' });
    }

    sellReq.status = 'approved';
    sellReq.resolvedAt = Date.now();
    sellReq.resolvedBy = auth.username || 'DM';
    sellReq.finalPriceNum = finalNum;
    sellReq.finalPriceCoin = finalCoin;
    sellReq.finalPricePC = result.earnedPC;
    sellReq.finalPriceFormatted = result.earnedFormatted;

    if (!writePendingSales(sales)) {
        return res.status(500).json({ error: 'No se pudo actualizar el estado de la solicitud.' });
    }

    syncSellNotificationStatus(sellReq.id, 'approved', { resolvedPriceFormatted: result.earnedFormatted });

    const targetOwners = player.owner ? [String(player.owner).toLowerCase()] : [];
    const notif = pushNotification({
        id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type: 'sell_request_result',
        sellRequestId: sellReq.id,
        targetPlayerIds: [player.id],
        targetOwners,
        senderName: auth.username || 'DM',
        senderRole: 'DM',
        senderPlayerId: null,
        tag: '✅ Venta Aceptada',
        title: `Venta aceptada: ${sellReq.itemQty}x ${sellReq.itemName}`,
        message: `El DM ha aceptado tu venta en ${sellReq.vendorName}. Recibes +${result.earnedFormatted}.`,
        gameId: null,
        gameType: null,
        createdAt: Date.now(),
        readBy: ['DM'],
        dismissedBy: []
    });
    emitNotificationNew(notif);
    notifyClients();
    emitSellRequestsUpdated();
    emitSellRequestResolved('approved', sellReq);
    io.emit('shop_alert', {
        type: 'sell',
        playerName: player.name,
        itemName: sellReq.itemName,
        qty: sellReq.itemQty,
        earnedFormatted: result.earnedFormatted,
        group: sellReq.group || 'Grupo Principal'
    });

    res.json({
        success: true,
        request: sellReq,
        player,
        earnedPC: result.earnedPC,
        earnedFormatted: result.earnedFormatted
    });
});

// DM rejects a pending sell request
app.post('/api/shop/sell-requests/:id/reject', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Solo el DM puede rechazar ventas.' });
    const auth = getAuth(req);

    const sales = readPendingSales();
    const reqIdx = sales.findIndex(r => r.id === req.params.id);
    if (reqIdx === -1) return res.status(404).json({ error: 'Solicitud de venta no encontrada.' });

    const sellReq = sales[reqIdx];
    if (sellReq.status !== 'pending') {
        return res.status(409).json({ error: 'Esta solicitud de venta ya fue procesada.' });
    }

    const reason = String(req.body?.reason || '').trim();
    sellReq.status = 'rejected';
    sellReq.resolvedAt = Date.now();
    sellReq.resolvedBy = auth.username || 'DM';
    sellReq.rejectReason = reason;

    if (!writePendingSales(sales)) {
        return res.status(500).json({ error: 'No se pudo actualizar el estado de la solicitud.' });
    }

    syncSellNotificationStatus(sellReq.id, 'rejected', { rejectReason: reason });

    const players = readPlayers();
    const player = players.find(p => p.id === sellReq.playerId);
    const targetOwners = (player && player.owner)
        ? [String(player.owner).toLowerCase()]
        : (sellReq.playerOwner ? [String(sellReq.playerOwner).toLowerCase()] : []);

    const notif = pushNotification({
        id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type: 'sell_request_result',
        sellRequestId: sellReq.id,
        targetPlayerIds: [sellReq.playerId],
        targetOwners,
        senderName: auth.username || 'DM',
        senderRole: 'DM',
        senderPlayerId: null,
        tag: '❌ Venta Rechazada',
        title: `Venta rechazada: ${sellReq.itemQty}x ${sellReq.itemName}`,
        message: reason
            ? `El DM rechazó tu venta en ${sellReq.vendorName}. Motivo: ${reason}`
            : `El DM rechazó tu venta de ${sellReq.itemQty}x ${sellReq.itemName} en ${sellReq.vendorName}.`,
        gameId: null,
        gameType: null,
        createdAt: Date.now(),
        readBy: ['DM'],
        dismissedBy: []
    });
    emitNotificationNew(notif);
    emitSellRequestsUpdated();
    emitSellRequestResolved('rejected', sellReq);

    res.json({ success: true, request: sellReq });
});

// Player (same group) or DM cancels a pending sell request
app.delete('/api/shop/sell-requests/:id', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });

    const sales = readPendingSales();
    const reqIdx = sales.findIndex(r => r.id === req.params.id);
    if (reqIdx === -1) return res.status(404).json({ error: 'Solicitud de venta no encontrada.' });

    const sellReq = sales[reqIdx];
    if (sellReq.status !== 'pending') {
        return res.status(409).json({ error: 'Esta solicitud de venta ya fue procesada.' });
    }
    if (auth.role === 'PLAYER' && !canAuthSeeSellRequest(sellReq, auth)) {
        return res.status(403).json({ error: 'Forbidden' });
    }

    sellReq.status = 'cancelled';
    sellReq.resolvedAt = Date.now();
    sellReq.resolvedBy = auth.username || auth.role;

    if (!writePendingSales(sales)) {
        return res.status(500).json({ error: 'No se pudo cancelar la solicitud.' });
    }

    syncSellNotificationStatus(sellReq.id, 'cancelled');
    emitSellRequestsUpdated();
    emitSellRequestResolved('cancelled', sellReq);

    res.json({ success: true, request: sellReq });
});

// Bank Vault (Bote Común) and Transactions
app.get('/api/bank', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });
    const bank = readBankData();
    const group = req.query.group || (auth.role === 'PLAYER' ? auth.group : 'Grupo Principal');
    if (auth.role === 'PLAYER' && group !== auth.group) {
        return res.status(403).json({ error: 'Forbidden' });
    }
    const vault = (bank.vaults && bank.vaults[group]) ? bank.vaults[group] : { ppt: 0, po: 0, pe: 0, pp: 0, pc: 0 };
    const transactions = (bank.transactions || []).filter(t => !t.group || t.group === group);
    res.json({ vault, transactions });
});

app.post('/api/bank/deposit', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });
    const { playerId, amount = 0, coin = 'po', group = 'Grupo Principal' } = req.body;
    if (auth.role === 'PLAYER' && group !== auth.group) {
        return res.status(403).json({ error: 'Forbidden' });
    }
    const num = Math.floor(Number(amount));
    if (!Number.isFinite(num) || num <= 0) return res.status(400).json({ error: 'Cantidad inválida' });

    const c = String(coin || '').toLowerCase();
    if (!VALID_COINS.has(c)) return res.status(400).json({ error: 'Tipo de moneda inválido' });

    const players = readPlayers();
    const player = players.find(p => p.id === playerId);
    if (!player) return res.status(404).json({ error: 'Jugador no encontrado' });
    if (auth.role === 'PLAYER' && (player.group || 'Grupo Principal') !== auth.group) {
        return res.status(403).json({ error: 'Forbidden' });
    }

    if (!player.money || (player.money[c] || 0) < num) {
        return res.status(400).json({ error: 'Fondos insuficientes en el jugador' });
    }

    player.money[c] -= num;

    const bank = readBankData();
    if (!bank.vaults) bank.vaults = {};
    if (!bank.vaults[group]) bank.vaults[group] = { ppt: 0, po: 0, pe: 0, pp: 0, pc: 0 };
    bank.vaults[group][c] = (bank.vaults[group][c] || 0) + num;

    const tx = {
        id: 'tx_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        type: 'deposit',
        playerName: player.name,
        playerId: player.id,
        amount: num,
        coin: c,
        group,
        timestamp: Date.now()
    };
    if (!bank.transactions) bank.transactions = [];
    bank.transactions.unshift(tx);
    if (bank.transactions.length > 50) bank.transactions.pop();

    writeBankData(bank);
    writePlayers(players);
    notifyClients();
    res.json({ success: true, vault: bank.vaults[group], transaction: tx });
});

app.post('/api/bank/withdraw', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });
    const { playerId, amount = 0, coin = 'po', group = 'Grupo Principal' } = req.body;
    if (auth.role === 'PLAYER' && group !== auth.group) {
        return res.status(403).json({ error: 'Forbidden' });
    }
    const num = Math.floor(Number(amount));
    if (!Number.isFinite(num) || num <= 0) return res.status(400).json({ error: 'Cantidad inválida' });

    const c = String(coin || '').toLowerCase();
    if (!VALID_COINS.has(c)) return res.status(400).json({ error: 'Tipo de moneda inválido' });

    const bank = readBankData();
    if (!bank.vaults) bank.vaults = {};
    if (!bank.vaults[group]) bank.vaults[group] = { ppt: 0, po: 0, pe: 0, pp: 0, pc: 0 };

    if ((bank.vaults[group][c] || 0) < num) {
        return res.status(400).json({ error: 'El Bote Común no tiene suficientes fondos' });
    }

    const players = readPlayers();
    const player = players.find(p => p.id === playerId);
    if (!player) return res.status(404).json({ error: 'Jugador no encontrado' });
    if (auth.role === 'PLAYER' && (player.group || 'Grupo Principal') !== auth.group) {
        return res.status(403).json({ error: 'Forbidden' });
    }

    bank.vaults[group][c] -= num;
    if (!player.money) player.money = { ppt: 0, po: 0, pe: 0, pp: 0, pc: 0 };
    player.money[c] = (player.money[c] || 0) + num;

    const tx = {
        id: 'tx_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        type: 'withdraw',
        playerName: player.name,
        playerId: player.id,
        amount: num,
        coin: c,
        group,
        timestamp: Date.now()
    };
    if (!bank.transactions) bank.transactions = [];
    bank.transactions.unshift(tx);
    if (bank.transactions.length > 50) bank.transactions.pop();

    writeBankData(bank);
    writePlayers(players);
    notifyClients();
    res.json({ success: true, vault: bank.vaults[group], transaction: tx });
});

app.post('/api/bank/transaction', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });
    const { type, text, group = 'Grupo Principal', details } = req.body;
    if (auth.role === 'PLAYER' && group !== auth.group) {
        return res.status(403).json({ error: 'Forbidden' });
    }
    const bank = readBankData();
    const tx = {
        id: 'tx_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        type: type || 'general',
        text,
        details,
        group,
        timestamp: Date.now()
    };
    if (!bank.transactions) bank.transactions = [];
    bank.transactions.unshift(tx);
    if (bank.transactions.length > 50) bank.transactions.pop();
    writeBankData(bank);
    notifyClients();
    res.json({ success: true, transaction: tx });
});

// Haggle modifier endpoints
app.get('/api/shop/haggle', (req, res) => {
    res.json({ modifier: currentHaggleModifier });
});

app.post('/api/shop/haggle', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Unauthorized' });
    const { modifier = 0 } = req.body;
    currentHaggleModifier = Number(modifier) || 0;
    io.emit('shop_haggle', { modifier: currentHaggleModifier });
    res.json({ success: true, modifier: currentHaggleModifier });
});

// Manage Groups
app.get('/api/groups', (req, res) => {
    const players = readPlayers();
    const groups = readGroups();
    const users = readUsers();
    const userGroups = Object.values(users)
        .filter(u => u && u.role !== 'DM' && u.group)
        .map(u => u.group);
    const groupsSet = new Set([
        ...players.map(p => p.group || 'Grupo Principal'),
        ...Object.keys(groups),
        ...userGroups
    ]);
    res.json(Array.from(groupsSet));
});

app.get('/api/groups/details', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Unauthorized' });

    const players = readPlayers();
    const groups = readGroups();
    const users = readUsers();
    const bank = readBankData();

    const userGroups = Object.values(users)
        .filter(u => u && u.role !== 'DM' && u.group)
        .map(u => u.group);

    const groupsSet = new Set([
        ...players.map(p => p.group || 'Grupo Principal'),
        ...Object.keys(groups),
        ...userGroups
    ]);

    const groupDetails = Array.from(groupsSet).map(groupName => {
        const groupPlayers = players.filter(p => (p.group || 'Grupo Principal') === groupName);
        const password = Object.prototype.hasOwnProperty.call(groups, groupName) ? (groups[groupName] ?? '') : '';

        const registeredUsers = Object.values(users)
            .filter(u => u && u.role !== 'DM' && (u.group || 'Grupo Principal') === groupName)
            .map(u => ({
                username: u.username,
                password: u.passwordPlain ?? u.password ?? null,
                createdAt: u.createdAt || null,
                characters: groupPlayers
                    .filter(p => p.owner && p.owner.toLowerCase() === u.username.toLowerCase())
                    .map(p => ({ id: p.id, name: p.name, inBench: Boolean(p.inBench) }))
            }));

        const mapCharSummary = (p) => ({
            id: p.id,
            name: p.name,
            clase: p.clase || '',
            subclase: p.subclase || '',
            raza: p.raza || '',
            nivel: p.nivel || 1,
            hp_current: p.hp_current ?? 0,
            hp_max: p.hp_max ?? 10,
            owner: p.owner || null,
            avatar: p.avatar || null,
            ...(p.inBench ? { benchStatus: p.benchStatus || 'reserve' } : {})
        });

        const activeCharacters = groupPlayers.filter(p => !p.inBench).map(mapCharSummary);
        const benchCharacters = groupPlayers.filter(p => p.inBench).map(mapCharSummary);
        const vault = (bank.vaults && bank.vaults[groupName])
            ? bank.vaults[groupName]
            : { ppt: 0, po: 0, pe: 0, pp: 0, pc: 0 };

        return {
            name: groupName,
            password,
            hasPassword: Boolean(password && String(password).length > 0),
            registeredUsers,
            activeCharacters,
            benchCharacters,
            vault
        };
    });

    const dms = Object.values(users)
        .filter(u => u && u.role === 'DM')
        .map(u => ({
            username: u.username,
            createdAt: u.createdAt || null,
            characters: players
                .filter(p => p.owner && p.owner.toLowerCase() === u.username.toLowerCase())
                .map(p => ({
                    id: p.id,
                    name: p.name,
                    group: p.group || 'Grupo Principal',
                    inBench: Boolean(p.inBench)
                }))
        }));

    res.json({ groups: groupDetails, dms });
});

app.post('/api/groups/rename', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Read Only' });
    const { oldName, newName } = req.body;
    if (!oldName || !newName) return res.status(400).json({ error: 'Missing names' });

    const players = readPlayers();
    players.forEach(p => {
        if ((p.group || 'Grupo Principal') === oldName) {
            p.group = newName;
        }
    });

    const groups = readGroups();
    if (Object.prototype.hasOwnProperty.call(groups, oldName)) {
        groups[newName] = groups[oldName];
        delete groups[oldName];
        writeGroups(groups);
    }

    const users = readUsers();
    let usersUpdated = false;
    Object.keys(users).forEach(k => {
        if (users[k] && users[k].role !== 'DM' && (users[k].group || 'Grupo Principal') === oldName) {
            users[k].group = newName;
            usersUpdated = true;
        }
    });
    if (usersUpdated) {
        writeUsers(users);
    }

    const bank = readBankData();
    let bankChanged = false;
    if (bank.vaults && Object.prototype.hasOwnProperty.call(bank.vaults, oldName)) {
        if (!bank.vaults[newName]) {
            bank.vaults[newName] = bank.vaults[oldName];
        }
        delete bank.vaults[oldName];
        bankChanged = true;
    }
    if (Array.isArray(bank.transactions)) {
        bank.transactions.forEach(tx => {
            if (tx && tx.group === oldName) {
                tx.group = newName;
                bankChanged = true;
            }
        });
    }
    if (bankChanged) {
        writeBankData(bank);
    }

    for (const [tok, session] of validPlayerTokens.entries()) {
        if (typeof session === 'string' && session === oldName) {
            validPlayerTokens.set(tok, newName);
        } else if (session && typeof session === 'object' && session.group === oldName) {
            validPlayerTokens.set(tok, { ...session, group: newName });
        }
    }

    const currentMap = readMap();
    let mapChanged = false;
    if (currentMap.groupNotes && Object.prototype.hasOwnProperty.call(currentMap.groupNotes, oldName)) {
        if (!currentMap.groupNotes[newName]) {
            currentMap.groupNotes[newName] = currentMap.groupNotes[oldName];
        }
        delete currentMap.groupNotes[oldName];
        mapChanged = true;
    }
    if (currentMap.groupNotesStickers && Object.prototype.hasOwnProperty.call(currentMap.groupNotesStickers, oldName)) {
        if (!currentMap.groupNotesStickers[newName]) {
            currentMap.groupNotesStickers[newName] = currentMap.groupNotesStickers[oldName];
        }
        delete currentMap.groupNotesStickers[oldName];
        mapChanged = true;
    }
    if (mapChanged) {
        writeMap(currentMap);
        broadcastMapUpdate();
    }

    if (writePlayers(players)) {
        notifyClients();
        res.json({ success: true });
    } else {
        res.status(500).json({ error: 'Failed to save' });
    }
});

app.post('/api/groups/delete', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Read Only' });
    const { group } = req.body;
    if (!group) return res.status(400).json({ error: 'Missing group name' });

    let players = readPlayers();
    players = players.filter(p => (p.group || 'Grupo Principal') !== group);

    const groups = readGroups();
    if (Object.prototype.hasOwnProperty.call(groups, group)) {
        delete groups[group];
        writeGroups(groups);
    }

    const users = readUsers();
    let usersChanged = false;
    Object.keys(users).forEach(k => {
        if (users[k] && users[k].role !== 'DM' && (users[k].group || 'Grupo Principal') === group) {
            delete users[k];
            usersChanged = true;
        }
    });
    if (usersChanged) {
        writeUsers(users);
    }

    const bank = readBankData();
    if (bank.vaults && Object.prototype.hasOwnProperty.call(bank.vaults, group)) {
        delete bank.vaults[group];
        writeBankData(bank);
    }

    const currentMap = readMap();
    let mapChanged = false;
    if (currentMap.groupNotes && Object.prototype.hasOwnProperty.call(currentMap.groupNotes, group)) {
        delete currentMap.groupNotes[group];
        mapChanged = true;
    }
    if (currentMap.groupNotesStickers && Object.prototype.hasOwnProperty.call(currentMap.groupNotesStickers, group)) {
        delete currentMap.groupNotesStickers[group];
        mapChanged = true;
    }
    if (mapChanged) {
        writeMap(currentMap);
        broadcastMapUpdate();
    }

    if (writePlayers(players)) {
        notifyClients();
        res.json({ success: true });
    } else {
        res.status(500).json({ error: 'Failed to save' });
    }
});

app.post('/api/groups/verify', (req, res) => {
    const { group, password } = req.body;
    const players = readPlayers();
    const groups = readGroups();
    const knownGroups = new Set([
        'Grupo Principal',
        ...players.map(p => p.group || 'Grupo Principal'),
        ...Object.keys(groups)
    ]);
    if (!group || !knownGroups.has(group)) {
        return res.status(404).json({ success: false, error: 'El grupo seleccionado no existe' });
    }
    if ((groups[group] ?? '') === String(password ?? '')) {
        const token = crypto.randomBytes(32).toString('hex');
        validPlayerTokens.set(token, group);
        res.json({ success: true, token });
    } else {
        res.status(401).json({ success: false, error: 'Contraseña incorrecta' });
    }
});

app.post('/api/groups/logout', (req, res) => {
    const cookies = req.headers.cookie || '';
    const match = cookies.match(/player_token=([^;]+)/);
    if (match) {
        validPlayerTokens.delete(match[1]);
    }
    const headerTok = extractRequestToken(req);
    if (headerTok) validPlayerTokens.delete(headerTok);
    res.json({ success: true });
});

app.get('/api/groups/verify-session', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'PLAYER') {
        res.json({ success: true, group: auth.group, username: auth.username || null });
    } else {
        res.status(401).json({ success: false });
    }
});

// User registration and login with direct group assignment
app.post('/api/users/register', (req, res) => {
    const { username, password, group, groupPassword = '' } = req.body;
    const cleanUsername = String(username || '').trim();
    if (cleanUsername.length < 2) {
        return res.status(400).json({ success: false, error: 'El nombre de usuario debe tener al menos 2 caracteres.' });
    }
    if (!password || String(password).length === 0) {
        return res.status(400).json({ success: false, error: 'Debes escribir una contraseña.' });
    }

    const targetGroup = String(group || '').trim() || 'Grupo Principal';
    const players = readPlayers();
    const groups = readGroups();
    const knownGroups = new Set([
        'Grupo Principal',
        ...players.map(p => p.group || 'Grupo Principal'),
        ...Object.keys(groups)
    ]);

    if (!knownGroups.has(targetGroup)) {
        return res.status(400).json({ success: false, error: 'El grupo seleccionado no existe.' });
    }

    if (groups[targetGroup] && groups[targetGroup] !== String(groupPassword || '')) {
        return res.status(401).json({ success: false, error: 'La palabra de paso del grupo es incorrecta.' });
    }

    const users = readUsers();
    const userKey = cleanUsername.toLowerCase();
    if (users[userKey]) {
        return res.status(409).json({ success: false, error: 'Ese nombre de usuario ya está registrado.' });
    }

    users[userKey] = {
        username: cleanUsername,
        passwordHash: hashPassword(password),
        passwordPlain: String(password),
        group: targetGroup,
        createdAt: Date.now()
    };

    if (!writeUsers(users)) {
        return res.status(500).json({ success: false, error: 'No se pudo guardar el usuario.' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    validPlayerTokens.set(token, { group: targetGroup, username: cleanUsername });
    res.json({ success: true, token, username: cleanUsername, group: targetGroup });
});

app.post('/api/users/login', (req, res) => {
    const { username, password } = req.body;
    const cleanUsername = String(username || '').trim();
    if (!cleanUsername || !password) {
        return res.status(400).json({ success: false, error: 'Introduce usuario y contraseña.' });
    }

    const users = readUsers();
    const userKey = cleanUsername.toLowerCase();
    const user = users[userKey];
    if (!user || !verifyPassword(user.passwordHash || user.password, password)) {
        return res.status(401).json({ success: false, error: 'Usuario o contraseña incorrectos.' });
    }

    if (user.role === 'DM') {
        const token = crypto.randomBytes(32).toString('hex');
        validDMTokens.set(token, { username: user.username });
        return res.json({ success: true, token, username: user.username, role: 'DM' });
    }

    if (!user.passwordPlain) {
        users[userKey] = { ...user, passwordPlain: String(password) };
        writeUsers(users);
    }

    const targetGroup = user.group || 'Grupo Principal';
    const token = crypto.randomBytes(32).toString('hex');
    validPlayerTokens.set(token, { group: targetGroup, username: user.username });
    res.json({ success: true, token, username: user.username, group: targetGroup, role: 'PLAYER' });
});

app.post('/api/users/reset-password', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Solo el DM puede cambiar contraseñas de jugadores.' });
    const { username, newPassword } = req.body || {};
    const cleanUsername = String(username || '').trim();
    const cleanPw = String(newPassword ?? '');
    if (!cleanUsername || cleanPw.length === 0) {
        return res.status(400).json({ error: 'Debes indicar usuario y nueva contraseña.' });
    }
    const users = readUsers();
    const userKey = cleanUsername.toLowerCase();
    const user = users[userKey];
    if (!user) {
        return res.status(404).json({ error: 'Usuario no encontrado.' });
    }
    users[userKey] = {
        ...user,
        passwordHash: hashPassword(cleanPw),
        passwordPlain: cleanPw
    };
    if (!writeUsers(users)) {
        return res.status(500).json({ error: 'No se pudo guardar la nueva contraseña.' });
    }
    res.json({ success: true, username: user.username, password: cleanPw });
});

app.post('/api/groups/password', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Read Only' });
    const { group, password } = req.body;
    const cleanGroup = String(group || '').trim();
    if (!cleanGroup) return res.status(400).json({ error: 'Nombre de grupo inválido' });
    const groups = readGroups();
    groups[cleanGroup] = password ?? '';
    if (writeGroups(groups)) {
        notifyClients();
        res.json({ success: true });
    } else {
        res.status(500).json({ error: 'Failed to save password' });
    }
});

// Realizar Descanso Largo (Dormir) para un grupo o para todos
app.post('/api/long-rest', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Read Only' });

    const players = readPlayers();
    const targetGroup = req.body.group;
    
    players.forEach(p => {
        // Filtrar por grupo si se ha especificado
        if (targetGroup && (p.group || 'Grupo Principal') !== targetGroup) return;
        // Restaurar vida y dados de golpe
        const maxHp = (p.hp_max !== undefined && p.hp_max !== "") ? parseInt(p.hp_max) : 10;
        p.hp_current = maxHp;
        p.hp_temp = 0;
        p.hit_dice_current = parseInt(p.nivel) || 1;
        p.death_saves = { successes: 0, failures: 0 };

        // Restaurar espacios de conjuros, usos diarios innatos y recursos de clase
        if (p.magic) {
            if (p.magic.spells) {
                Object.keys(p.magic.spells).forEach(level => {
                    const lvlObj = p.magic.spells[level];
                    if (lvlObj && lvlObj.slots_expended !== undefined) {
                        lvlObj.slots_expended = 0;
                    }
                    if (Array.isArray(lvlObj?.list)) {
                        lvlObj.list.forEach(sp => {
                            if (sp && sp.free_casts_expended) {
                                sp.free_casts_expended = 0;
                            }
                        });
                    } else if (Array.isArray(lvlObj)) {
                        lvlObj.forEach(sp => {
                            if (sp && sp.free_casts_expended) {
                                sp.free_casts_expended = 0;
                            }
                        });
                    }
                });
            }
            if (p.magic.pact_slots_expended !== undefined) {
                p.magic.pact_slots_expended = 0;
            }
            const isMonk = p.clase && /monje|monk/i.test(p.clase);
            if (isMonk) {
                const maxKi = Number(p.magic.ki_max) > 0 ? Number(p.magic.ki_max) : (parseInt(p.nivel, 10) || 1);
                p.magic.ki_current = maxKi;
                p.ki_current = maxKi;
            }
        }
    });

    if (writePlayers(players)) {
        notifyClients();
        res.json({ success: true });
    } else {
        res.status(500).json({ error: 'Failed to write data' });
    }
});

// Realizar Descanso Corto (Short Rest) para un grupo o para todos
app.post('/api/short-rest', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Read Only' });

    const players = readPlayers();
    const targetGroup = req.body.group;
    
    players.forEach(p => {
        if (targetGroup && (p.group || 'Grupo Principal') !== targetGroup) return;

        // Recuperar recursos de descanso corto (ej. clases Warlock/Brujo recargan slots de pacto, Monje recarga Ki)
        const isWarlock = p.clase && (p.clase.toLowerCase().includes('brujo') || p.clase.toLowerCase().includes('warlock'));
        if (isWarlock && p.magic) {
            p.magic.pact_slots_expended = 0;
            if (p.magic.spells) {
                Object.keys(p.magic.spells).forEach(level => {
                    const lvlNum = parseInt(level);
                    if (lvlNum >= 1 && lvlNum <= 5 && p.magic.spells[level]) {
                        p.magic.spells[level].slots_expended = 0;
                    }
                });
            }
        }
        const isMonk = p.clase && (p.clase.toLowerCase().includes('monje') || p.clase.toLowerCase().includes('monk'));
        if (isMonk && p.magic) {
            const maxKi = Number(p.magic.ki_max) > 0 ? Number(p.magic.ki_max) : (parseInt(p.nivel, 10) || 1);
            p.magic.ki_current = maxKi;
            p.ki_current = maxKi;
        }
    });

    if (writePlayers(players)) {
        notifyClients();
        res.json({ success: true });
    } else {
        res.status(500).json({ error: 'Failed to write data' });
    }
});

// Descargar copia de seguridad completa (JSON)
app.get('/api/backup', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Unauthorized' });
    const backupData = {
        version: '1.0',
        timestamp: Date.now(),
        date: new Date().toISOString(),
        players: readPlayers(),
        shop: readShop(),
        map: readMap(),
        groups: readGroups(),
        bank: readBankData(),
        users: readUsers()
    };
    res.setHeader('Content-Disposition', `attachment; filename=dnd_backup_${Date.now()}.json`);
    res.setHeader('Content-Type', 'application/json');
    res.json(backupData);
});

// Restaurar copia de seguridad completa desde JSON
app.post('/api/restore', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Unauthorized' });
    const { players, shop, map, groups, bank, users } = req.body;
    if (!players || !Array.isArray(players)) {
        return res.status(400).json({ error: 'Datos de backup inválidos: falta lista de personajes' });
    }

    try {
        writePlayers(players);
        if (shop && typeof shop === 'object') writeShop(shop);
        if (map && typeof map === 'object') writeMap(map);
        if (groups && typeof groups === 'object') writeGroups(groups);
        if (bank && typeof bank === 'object') writeBankData(bank);
        if (users && typeof users === 'object') writeUsers(users);

        notifyClients();
        res.json({ success: true, message: 'Copia de seguridad restaurada correctamente' });
    } catch (e) {
        console.error('Error restaurando backup:', e);
        res.status(500).json({ error: 'Error al restaurar los datos' });
    }
});

function normalizeImportedPlayer(raw = {}, idx = 0, targetGroup = null, overrideBench = undefined) {
    const { id: _ignoredId, ...rawWithoutId } = (raw && typeof raw === 'object') ? raw : {};
    return normalizeCharacter(rawWithoutId, {
        keepId: true,
        generateId: true,
        idx,
        targetGroup,
        overrideBench,
        defaultName: 'Personaje Importado',
        defaultClase: 'Aventurero'
    });
}

// Importar uno o varios personajes desde JSON (Solo DM)
app.post('/api/players/import', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Solo el DM puede importar fichas JSON' });

    const payload = req.body?.data !== undefined ? req.body.data : req.body;
    const targetGroup = req.body?.group || null;
    const overrideBench = req.body?.inBench;

    let rawList = [];
    if (Array.isArray(payload)) {
        rawList = payload;
    } else if (payload && Array.isArray(payload.players)) {
        rawList = payload.players;
    } else if (payload && typeof payload === 'object') {
        rawList = [payload];
    }

    if (rawList.length === 0) {
        return res.status(400).json({ error: 'El JSON no contiene ningún personaje válido.' });
    }

    const players = readPlayers();
    const imported = rawList.map((item, idx) => normalizeImportedPlayer(item, idx, targetGroup, overrideBench));
    players.push(...imported);

    if (writePlayers(players)) {
        notifyClients();
        res.json({ success: true, count: imported.length, players: imported });
    } else {
        res.status(500).json({ error: 'Error al guardar los personajes importados' });
    }
});

// Add a new player (DM o Jugador al Banquillo)
app.post('/api/players', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });

    const players = readPlayers();
    let newPlayer;

    if (auth.role === 'DM') {
        const isBench = Boolean(req.body.inBench);
        newPlayer = normalizeCharacter({
            id: `p${Date.now()}`,
            name: 'Nuevo Personaje',
            theme: 'dark',
            group: 'Grupo Principal',
            ...req.body,
            inBench: isBench,
            benchStatus: req.body.benchStatus || (isBench ? 'reserve' : 'approved')
        }, { keepId: true, generateId: true });
    } else {
        newPlayer = {
            ...normalizeImportedPlayer(req.body, 0, auth.group, true),
            id: `p${Date.now()}`,
            name: String(req.body.name || 'Nuevo Personaje').trim() || 'Nuevo Personaje',
            theme: req.body.theme || 'dark',
            group: auth.group,
            owner: auth.username || req.body.owner || null,
            inBench: true,
            benchStatus: 'pending'
        };
    }
    
    players.push(newPlayer);
    
    if (writePlayers(players)) {
        if (auth.role === 'PLAYER') {
            io.emit('bench_request', {
                id: newPlayer.id,
                playerName: newPlayer.name,
                owner: newPlayer.owner,
                group: newPlayer.group
            });
        }
        notifyClients();
        res.json({ success: true, player: newPlayer });
    } else {
        res.status(500).json({ error: 'Failed to write data' });
    }
});

// Mover personaje entre grupo activo y banquillo (Solo DM)
app.post('/api/players/:id/bench', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Solo el DM puede gestionar el banquillo' });

    const players = readPlayers();
    const index = players.findIndex(p => p.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Player not found' });

    const inBench = Boolean(req.body.inBench);
    players[index] = {
        ...players[index],
        inBench,
        benchStatus: req.body.benchStatus || (inBench ? 'reserve' : 'approved')
    };

    if (writePlayers(players)) {
        notifyClients();
        res.json({ success: true, player: players[index] });
    } else {
        res.status(500).json({ error: 'Failed to write data' });
    }
});

// Vincular personaje a un usuario (Jugador o DM)
app.post('/api/players/:id/claim', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });

    const players = readPlayers();
    const index = players.findIndex(p => p.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Player not found' });

    const player = players[index];
    if (auth.role === 'PLAYER') {
        if ((player.group || 'Grupo Principal') !== auth.group) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        if (!auth.username) {
            return res.status(400).json({ error: 'Debes iniciar sesión con un usuario para vincular un personaje.' });
        }
        if (player.owner && player.owner.toLowerCase() !== auth.username.toLowerCase()) {
            return res.status(403).json({ error: 'Este personaje ya está vinculado a otro jugador.' });
        }
        players[index] = { ...player, owner: auth.username };
    } else {
        const nextOwner = req.body?.owner !== undefined
            ? (req.body.owner || null)
            : (auth.username || 'DM');
        players[index] = {
            ...player,
            owner: nextOwner
        };
    }

    if (writePlayers(players)) {
        io.emit('player_updated', players[index]);
        res.json({ success: true, player: players[index] });
    } else {
        res.status(500).json({ error: 'Failed to write data' });
    }
});

app.delete('/api/players/:id', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Read Only' });

    let players = readPlayers();
    const initialLength = players.length;
    players = players.filter(p => p.id !== req.params.id);

    if (players.length === initialLength) {
        return res.status(404).json({ error: 'Player not found' });
    }

    const currentMap = readMap();
    let mapChanged = false;
    if (currentMap.playerPositions && Object.prototype.hasOwnProperty.call(currentMap.playerPositions, req.params.id)) {
        delete currentMap.playerPositions[req.params.id];
        mapChanged = true;
    }
    if (currentMap.initiatives && Object.prototype.hasOwnProperty.call(currentMap.initiatives, req.params.id)) {
        delete currentMap.initiatives[req.params.id];
        mapChanged = true;
    }
    if (mapChanged) {
        writeMap(currentMap);
        broadcastMapUpdate();
    }

    if (writePlayers(players)) {
        notifyClients();
        res.json({ success: true });
    } else {
        res.status(500).json({ error: 'Failed to write data' });
    }
});

function getAllMp3Files(dir, baseDir = dir) {
    let results = [];
    try {
        const list = fs.readdirSync(dir);
        for (const file of list) {
            const fullPath = path.join(dir, file);
            const stat = fs.statSync(fullPath);
            if (stat && stat.isDirectory()) {
                results = results.concat(getAllMp3Files(fullPath, baseDir));
            } else if (file.toLowerCase().endsWith('.mp3')) {
                const rel = path.relative(baseDir, fullPath).replace(/\\/g, '/');
                results.push(rel);
            }
        }
    } catch (e) {
        console.error('Error scanning music dir:', e);
    }
    return results;
}

app.get('/api/music-list', (req, res) => {
    try {
        if (!fs.existsSync(MUSIKA_ROOT)) {
            return res.json([]);
        }
        const mp3Files = getAllMp3Files(MUSIKA_ROOT);
        res.json(mp3Files);
    } catch (err) {
        console.error('Error reading music directory:', err);
        res.status(500).json({ error: 'Error reading music directory' });
    }
});

app.get('/api/music-state', (req, res) => {
    const elapsed = currentMusicState.isPlaying
        ? Math.max(0, (Date.now() - (currentMusicState.timestamp || Date.now())) / 1000)
        : 0;
    const effectiveTime = Math.max(0, (currentMusicState.currentTime || 0) + elapsed);
    res.json({ ...currentMusicState, effectiveTime });
});

// Universal image upload endpoint (avatars, stories, maps, tokens)
app.post('/api/upload', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });

    const { folder = 'Uploads', filename, data } = req.body;
    if (!filename || !data) return res.status(400).json({ error: 'Faltan datos' });

    // Sanitize folder to prevent traversal
    const allowedFolders = auth.role === 'DM'
        ? ['Uploads', 'Mapas', 'Stickers', 'Jefes', 'Mundo']
        : ['Uploads'];
    if (folder && !allowedFolders.includes(folder)) {
        return res.status(403).json({ error: 'No tienes permiso para subir archivos a esta carpeta.' });
    }
    const safeFolder = allowedFolders.includes(folder) ? folder : 'Uploads';

    // Sanitize filename and enforce image extension whitelist
    const safeFilename = path.basename(String(filename)).replace(/[^a-zA-Z0-9._-]/g, '_');
    const ext = path.extname(safeFilename).toLowerCase();
    if (!ALLOWED_IMAGE_EXTS.has(ext)) {
        return res.status(400).json({ error: 'Formato de archivo no permitido. Usa PNG, JPG, WEBP, GIF o AVIF.' });
    }

    try {
        const matches = String(data).match(ALLOWED_IMAGE_MIME_RE);
        if (!matches || matches.length !== 3) {
            return res.status(400).json({ error: 'Formato base64 de imagen inválido' });
        }

        const imageBuffer = Buffer.from(matches[2], 'base64');
        const targetDir = path.join(__dirname, 'public', safeFolder);

        if (!fs.existsSync(targetDir)) {
            fs.mkdirSync(targetDir, { recursive: true });
        }

        const targetPath = path.join(targetDir, safeFilename);
        safeAtomicWrite(targetPath, imageBuffer);

        const relativeUrl = `/${safeFolder}/${safeFilename}`;
        res.json({ success: true, url: relativeUrl, path: `${safeFolder}/${safeFilename}` });
    } catch (e) {
        console.error("Error al subir imagen:", e);
        res.status(500).json({ error: 'Error al guardar la imagen' });
    }
});

app.post('/api/tienda/upload', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Solo el DM puede subir imágenes de la tienda.' });

    const { folder, filename, data } = req.body;
    if (!folder || !filename || !data) return res.status(400).json({ error: 'Faltan datos' });

    // Sanitize folder & filename
    const safeFolder = path.basename(String(folder));
    if (!safeFolder || safeFolder === '.' || safeFolder === '..') {
        return res.status(400).json({ error: 'Carpeta inválida' });
    }
    const safeFilename = path.basename(String(filename)).replace(/[^a-zA-Z0-9._-]/g, '_');
    const ext = path.extname(safeFilename).toLowerCase();
    if (!ALLOWED_IMAGE_EXTS.has(ext)) {
        return res.status(400).json({ error: 'Formato de imagen no permitido. Usa PNG, JPG, WEBP, GIF o AVIF.' });
    }

    try {
        const matches = String(data).match(ALLOWED_IMAGE_MIME_RE);
        if (!matches || matches.length !== 3) {
            return res.status(400).json({ error: 'Formato base64 inválido' });
        }

        const imageBuffer = Buffer.from(matches[2], 'base64');
        const targetDir = path.resolve(TIENDAS_ROOT, safeFolder);
        if (!targetDir.startsWith(TIENDAS_ROOT + path.sep)) {
            return res.status(403).json({ error: 'Ruta de destino no permitida' });
        }

        if (!fs.existsSync(targetDir)) {
            fs.mkdirSync(targetDir, { recursive: true });
        }

        const targetPath = path.resolve(targetDir, safeFilename);
        if (!targetPath.startsWith(targetDir + path.sep)) {
            return res.status(403).json({ error: 'Ruta de archivo no permitida' });
        }
        safeAtomicWrite(targetPath, imageBuffer);

        res.json({ success: true, path: `${safeFolder}/${safeFilename}` });
    } catch (e) {
        console.error("Error al subir imagen:", e);
        res.status(500).json({ error: 'Error al guardar la imagen' });
    }
});

// ============================================================================
// SISTEMA DE NOTIFICACIONES (CAMPANITA / MENSAJES DM) Y JUEGOS MULTIJUGADOR
// ============================================================================

const GAME_NAMES_ES = {
    tictactoe: '3 en Raya',
    connect4: 'Conecta 4',
    rps: 'Piedra, Papel o Tijera',
    deathroll: 'Dado de la Muerte',
    memory: 'Parejas Arcanas'
};

const TICTACTOE_SYMBOLS = ['❌', '⭕', '🔺', '🔷', '⭐', '🟣'];
const MEMORY_ICONS = ['🐉', '⚔️', '🛡️', '🧪', '📜', '💎', '👑', '💀'];

function pushNotification(notif) {
    notificationsList.unshift(notif);
    if (notificationsList.length > 300) {
        notificationsList.length = 300;
    }
    return notif;
}

function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function findWinningLine(board, rows, cols, winLength, participantId) {
    const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (board[r * cols + c] !== participantId) continue;
            for (const [dr, dc] of dirs) {
                const cells = [r * cols + c];
                for (let k = 1; k < winLength; k++) {
                    const nr = r + dr * k;
                    const nc = c + dc * k;
                    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr * cols + nc] === participantId) {
                        cells.push(nr * cols + nc);
                    } else {
                        break;
                    }
                }
                if (cells.length === winLength) {
                    return cells;
                }
            }
        }
    }
    return null;
}

function initGameState(gameType, participants, options = {}) {
    const count = participants.length;
    if (gameType === 'tictactoe') {
        const size = count <= 2 ? 3 : count === 3 ? 4 : 5;
        return {
            size,
            winLength: 3,
            board: Array(size * size).fill(null),
            winningCells: [],
            isDraw: false
        };
    }
    if (gameType === 'connect4') {
        const cols = count <= 2 ? 7 : 8;
        const rows = count <= 2 ? 6 : 7;
        return {
            rows,
            cols,
            winLength: 4,
            board: Array(rows * cols).fill(null),
            lastMove: null,
            winningCells: [],
            isDraw: false
        };
    }
    if (gameType === 'rps') {
        const targetScore = Math.max(1, Math.min(10, parseInt(options.targetScore, 10) || 3));
        return {
            round: 1,
            targetScore,
            scores: Object.fromEntries(participants.map(p => [p.id, 0])),
            choices: Object.fromEntries(participants.map(p => [p.id, null])),
            roundsHistory: []
        };
    }
    if (gameType === 'deathroll') {
        const initialMax = Math.max(2, Math.min(10000, parseInt(options.initialMax, 10) || 100));
        return {
            initialMax,
            currentMax: initialMax,
            rolls: [],
            loserId: null
        };
    }
    if (gameType === 'memory') {
        const deck = shuffleArray([...MEMORY_ICONS, ...MEMORY_ICONS]);
        return {
            cards: deck.map((icon, index) => ({ index, icon, matchedBy: null })),
            flipped: [],
            scores: Object.fromEntries(participants.map(p => [p.id, 0])),
            lastMismatch: null,
            isDraw: false
        };
    }
    return null;
}

function serializeGame(game) {
    if (!game) return null;
    if (game.gameType === 'rps') {
        const chosenBy = {};
        Object.keys(game.state.choices || {}).forEach(pid => {
            chosenBy[pid] = Boolean(game.state.choices[pid]);
        });
        return {
            ...game,
            state: {
                ...game.state,
                choices: undefined,
                chosenBy
            }
        };
    }
    if (game.gameType === 'memory') {
        const flippedSet = new Set(game.state.flipped || []);
        const mismatchSet = new Set(game.state.lastMismatch || []);
        return {
            ...game,
            state: {
                ...game.state,
                cards: game.state.cards.map(card => {
                    const isVisible = game.status === 'finished' || flippedSet.has(card.index) || card.matchedBy !== null || mismatchSet.has(card.index);
                    return {
                        index: card.index,
                        icon: isVisible ? card.icon : null,
                        matchedBy: card.matchedBy
                    };
                })
            }
        };
    }
    return game;
}

function rpsBeats(a, b) {
    return (a === 'rock' && b === 'scissors') ||
           (a === 'scissors' && b === 'paper') ||
           (a === 'paper' && b === 'rock');
}

function processGameAction(game, participantId, payload = {}) {
    if (game.status !== 'active') {
        return { error: 'La partida ya ha terminado.' };
    }
    const isParticipant = game.participants.some(p => p.id === participantId);
    if (!isParticipant) {
        return { error: 'No formas parte de esta partida.' };
    }

    if (game.gameType === 'tictactoe') {
        const current = game.participants[game.turnIndex];
        if (!current || current.id !== participantId) {
            return { error: 'No es tu turno.' };
        }
        const index = Number(payload.index);
        const { size, winLength, board } = game.state;
        if (!Number.isInteger(index) || index < 0 || index >= board.length) {
            return { error: 'Casilla inválida.' };
        }
        if (board[index] !== null) {
            return { error: 'Esa casilla ya está ocupada.' };
        }
        board[index] = participantId;
        const winCells = findWinningLine(board, size, size, winLength, participantId);
        if (winCells) {
            game.state.winningCells = winCells;
            game.status = 'finished';
            game.winnerIds = [participantId];
        } else if (board.every(cell => cell !== null)) {
            game.state.isDraw = true;
            game.status = 'finished';
            game.winnerIds = [];
        } else {
            game.turnIndex = (game.turnIndex + 1) % game.participants.length;
        }
        return { ok: true };
    }

    if (game.gameType === 'connect4') {
        const current = game.participants[game.turnIndex];
        if (!current || current.id !== participantId) {
            return { error: 'No es tu turno.' };
        }
        const col = Number(payload.col);
        const { rows, cols, winLength, board } = game.state;
        if (!Number.isInteger(col) || col < 0 || col >= cols) {
            return { error: 'Columna inválida.' };
        }
        let targetRow = -1;
        for (let r = rows - 1; r >= 0; r--) {
            if (board[r * cols + col] === null) {
                targetRow = r;
                break;
            }
        }
        if (targetRow === -1) {
            return { error: 'Esa columna está llena.' };
        }
        board[targetRow * cols + col] = participantId;
        game.state.lastMove = { row: targetRow, col, participantId };
        const winCells = findWinningLine(board, rows, cols, winLength, participantId);
        if (winCells) {
            game.state.winningCells = winCells;
            game.status = 'finished';
            game.winnerIds = [participantId];
        } else if (board.every(cell => cell !== null)) {
            game.state.isDraw = true;
            game.status = 'finished';
            game.winnerIds = [];
        } else {
            game.turnIndex = (game.turnIndex + 1) % game.participants.length;
        }
        return { ok: true };
    }

    if (game.gameType === 'rps') {
        const choice = payload.choice;
        if (!['rock', 'paper', 'scissors'].includes(choice)) {
            return { error: 'Jugada inválida.' };
        }
        if (game.state.choices[participantId]) {
            return { error: 'Ya elegiste tu jugada en esta ronda.' };
        }
        game.state.choices[participantId] = choice;

        const allChosen = game.participants.every(p => Boolean(game.state.choices[p.id]));
        if (allChosen) {
            const roundPoints = Object.fromEntries(game.participants.map(p => [p.id, 0]));
            for (let i = 0; i < game.participants.length; i++) {
                for (let j = 0; j < game.participants.length; j++) {
                    if (i === j) continue;
                    const pA = game.participants[i];
                    const pB = game.participants[j];
                    if (rpsBeats(game.state.choices[pA.id], game.state.choices[pB.id])) {
                        roundPoints[pA.id] += 1;
                    }
                }
            }
            game.participants.forEach(p => {
                game.state.scores[p.id] = (game.state.scores[p.id] || 0) + roundPoints[p.id];
            });
            const maxRoundPt = Math.max(...Object.values(roundPoints));
            const roundWinners = maxRoundPt > 0
                ? game.participants.filter(p => roundPoints[p.id] === maxRoundPt).map(p => p.id)
                : [];

            game.state.roundsHistory.push({
                round: game.state.round,
                choices: { ...game.state.choices },
                roundPoints,
                roundWinners
            });

            const maxScore = Math.max(...Object.values(game.state.scores));
            const topLeaders = game.participants.filter(p => (game.state.scores[p.id] || 0) === maxScore);
            if (maxScore >= game.state.targetScore && topLeaders.length === 1) {
                game.status = 'finished';
                game.winnerIds = [topLeaders[0].id];
            } else {
                game.state.round += 1;
                game.state.choices = Object.fromEntries(game.participants.map(p => [p.id, null]));
            }
        }
        return { ok: true, myChoice: choice };
    }

    if (game.gameType === 'deathroll') {
        const current = game.participants[game.turnIndex];
        if (!current || current.id !== participantId) {
            return { error: 'No es tu turno.' };
        }
        const fromMax = game.state.currentMax;
        const rolled = Math.floor(Math.random() * fromMax) + 1;
        game.state.rolls.push({
            participantId,
            participantName: current.name,
            fromMax,
            rolled,
            timestamp: Date.now()
        });
        if (rolled === 1) {
            game.status = 'finished';
            game.state.loserId = participantId;
            game.winnerIds = game.participants.filter(p => p.id !== participantId).map(p => p.id);
        } else {
            game.state.currentMax = rolled;
            game.turnIndex = (game.turnIndex + 1) % game.participants.length;
        }
        return { ok: true };
    }

    if (game.gameType === 'memory') {
        const current = game.participants[game.turnIndex];
        if (!current || current.id !== participantId) {
            return { error: 'No es tu turno.' };
        }
        const cardIndex = Number(payload.cardIndex);
        const { cards, flipped } = game.state;
        if (!Number.isInteger(cardIndex) || cardIndex < 0 || cardIndex >= cards.length) {
            return { error: 'Carta inválida.' };
        }
        if (cards[cardIndex].matchedBy !== null || flipped.includes(cardIndex)) {
            return { error: 'Esa carta ya está descubierta.' };
        }

        if (flipped.length === 0) {
            game.state.lastMismatch = null;
            game.state.flipped = [cardIndex];
            return { ok: true };
        }

        if (flipped.length === 1) {
            const firstIdx = flipped[0];
            if (cards[firstIdx].icon === cards[cardIndex].icon) {
                cards[firstIdx].matchedBy = participantId;
                cards[cardIndex].matchedBy = participantId;
                game.state.scores[participantId] = (game.state.scores[participantId] || 0) + 1;
                game.state.flipped = [];
                game.state.lastMismatch = null;

                if (cards.every(c => c.matchedBy !== null)) {
                    game.status = 'finished';
                    const maxScore = Math.max(...Object.values(game.state.scores));
                    const leaders = game.participants
                        .filter(p => (game.state.scores[p.id] || 0) === maxScore)
                        .map(p => p.id);
                    game.winnerIds = leaders;
                    game.state.isDraw = leaders.length > 1;
                }
            } else {
                game.state.lastMismatch = [firstIdx, cardIndex];
                game.state.flipped = [];
                game.turnIndex = (game.turnIndex + 1) % game.participants.length;
            }
            return { ok: true };
        }
        return { error: 'Turno en resolución.' };
    }

    return { error: 'Tipo de juego desconocido.' };
}

// Notificaciones (Campanita y Mensajes de DM)
app.get('/api/notifications', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });
    if (auth.role === 'DM') return res.json(notificationsList);
    const players = readPlayers();
    res.json(notificationsList.filter(n => canAuthSeeNotification(n, auth, players)));
});

app.post('/api/notifications/message', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });

    const {
        targetPlayerIds,
        targetOwners = [],
        tag,
        title,
        message,
        senderName,
        senderPlayerId = null
    } = req.body || {};

    const cleanMsg = String(message || '').trim();
    if (!cleanMsg) {
        return res.status(400).json({ error: 'El mensaje no puede estar vacío.' });
    }

    const isDmSender = auth.role === 'DM';
    const targets = isDmSender
        ? (Array.isArray(targetPlayerIds) && targetPlayerIds.length > 0 ? targetPlayerIds : ['ALL'])
        : ['DM'];

    const players = readPlayers();
    const resolvedOwners = new Set(
        (Array.isArray(targetOwners) ? targetOwners : [])
            .map(o => String(o || '').trim().toLowerCase())
            .filter(Boolean)
    );
    if (isDmSender && !targets.includes('ALL')) {
        targets.forEach(pid => {
            const found = players.find(p => p.id === pid);
            if (found && found.owner) {
                resolvedOwners.add(found.owner.toLowerCase());
            }
        });
    }

    const notif = pushNotification({
        id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type: isDmSender ? 'dm_message' : 'player_reply',
        targetPlayerIds: targets,
        targetOwners: Array.from(resolvedOwners),
        senderName: isDmSender ? (auth.username || 'DM') : (String(senderName || auth.username || 'Jugador').trim()),
        senderRole: auth.role,
        senderPlayerId: isDmSender ? null : senderPlayerId,
        tag: String(tag || (isDmSender ? '📩 Mensaje del DM' : '💬 Respuesta de Jugador')),
        title: String(title || '').trim() || (isDmSender ? 'Mensaje del Dungeon Master' : 'Mensaje para el DM'),
        message: cleanMsg,
        gameId: null,
        gameType: null,
        createdAt: Date.now(),
        readBy: [isDmSender ? 'DM' : (senderPlayerId || 'PLAYER')],
        dismissedBy: []
    });

    emitNotificationNew(notif);
    res.json({ success: true, notification: notif });
});

app.post('/api/notifications/read', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });

    const { viewerId, notificationId } = req.body || {};
    const actorId = auth.role === 'DM' ? 'DM' : String(viewerId || '');
    if (!actorId) return res.status(400).json({ error: 'Falta viewerId' });

    notificationsList.forEach(n => {
        if (notificationId === 'ALL' || n.id === notificationId) {
            if (!Array.isArray(n.readBy)) n.readBy = [];
            if (!n.readBy.includes(actorId)) {
                n.readBy.push(actorId);
            }
        }
    });

    emitNotificationsUpdated();
    res.json({ success: true });
});

app.delete('/api/notifications/:id', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });

    const idx = notificationsList.findIndex(n => n.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Notificación no encontrada' });

    const viewerId = auth.role === 'DM' ? 'DM' : String(req.body?.viewerId || req.query?.viewerId || '');
    if (auth.role === 'DM' && req.query?.scope !== 'self') {
        notificationsList.splice(idx, 1);
    } else if (viewerId) {
        const notif = notificationsList[idx];
        if (!Array.isArray(notif.dismissedBy)) notif.dismissedBy = [];
        if (!notif.dismissedBy.includes(viewerId)) notif.dismissedBy.push(viewerId);
    }

    emitNotificationsUpdated();
    res.json({ success: true });
});

// Juegos Multijugador (2 o más jugadores)
app.get('/api/games', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });
    const list = Array.from(activeGames.values())
        .sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt))
        .map(serializeGame);
    res.json(list);
});

app.post('/api/games', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });

    const { gameType, participants, createdBy, options = {} } = req.body || {};
    if (!GAME_NAMES_ES[gameType]) {
        return res.status(400).json({ error: 'Tipo de juego no válido.' });
    }
    if (!Array.isArray(participants) || participants.length < 2) {
        return res.status(400).json({ error: 'Debes elegir al menos 2 participantes.' });
    }

    const cleanParticipants = participants.map((p, idx) => ({
        id: String(p.id),
        name: String(p.name || `Jugador ${idx + 1}`),
        avatar: p.avatar || null,
        owner: p.owner || null,
        isDM: Boolean(p.isDM || p.id === 'DM'),
        symbol: TICTACTOE_SYMBOLS[idx % TICTACTOE_SYMBOLS.length],
        colorIndex: idx
    }));

    const state = initGameState(gameType, cleanParticipants, options);
    const game = {
        id: `game_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        gameType,
        gameTitle: GAME_NAMES_ES[gameType],
        participants: cleanParticipants,
        createdBy: createdBy || (auth.role === 'DM' ? (auth.username || 'DM') : (auth.username || 'Jugador')),
        createdByRole: auth.role,
        creatorId: auth.role === 'DM' ? 'DM' : String(req.body?.creatorId || cleanParticipants[0]?.id || ''),
        options,
        startTurnOffset: 0,
        turnIndex: 0,
        status: 'active',
        winnerIds: [],
        state,
        createdAt: Date.now(),
        updatedAt: Date.now()
    };

    activeGames.set(game.id, game);

    const inviteTargets = cleanParticipants.map(p => p.id);
    const inviteOwners = cleanParticipants
        .map(p => (p.owner ? String(p.owner).toLowerCase() : null))
        .filter(Boolean);

    const inviteNotif = pushNotification({
        id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type: 'game_invite',
        targetPlayerIds: inviteTargets,
        targetOwners: inviteOwners,
        senderName: game.createdBy,
        senderRole: auth.role,
        senderPlayerId: auth.role === 'DM' ? null : game.creatorId,
        tag: '🎮 Invitación a Juego',
        title: `¡Partida de ${game.gameTitle}!`,
        message: `${game.createdBy} ha iniciado una mesa de ${game.gameTitle} con: ${cleanParticipants.map(p => p.name).join(', ')}.`,
        gameId: game.id,
        gameType: game.gameType,
        createdAt: Date.now(),
        readBy: game.creatorId ? [game.creatorId] : [],
        dismissedBy: []
    });

    const serialized = serializeGame(game);
    io.emit('game_created', serialized);
    emitNotificationNew(inviteNotif);
    res.json({ success: true, game: serialized });
});

app.post('/api/games/:id/action', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });

    const game = activeGames.get(req.params.id);
    if (!game) return res.status(404).json({ error: 'Partida no encontrada.' });

    const { participantId, payload = {} } = req.body || {};
    if (auth.role === 'PLAYER' && participantId === 'DM') {
        return res.status(403).json({ error: 'Solo el DM puede jugar como DM.' });
    }

    const result = processGameAction(game, String(participantId || ''), payload);
    if (result.error) {
        return res.status(400).json({ error: result.error });
    }

    game.updatedAt = Date.now();
    const serialized = serializeGame(game);
    io.emit('game_updated', serialized);
    res.json({ success: true, game: serialized, myChoice: result.myChoice || null });
});

app.post('/api/games/:id/rematch', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });

    const game = activeGames.get(req.params.id);
    if (!game) return res.status(404).json({ error: 'Partida no encontrada.' });

    if (auth.role === 'PLAYER') {
        const players = readPlayers();
        const isGroupGame = game.participants.some(pt => {
            const found = players.find(pl => pl.id === pt.id);
            return found && (found.group || 'Grupo Principal') === auth.group;
        });
        if (!isGroupGame) return res.status(403).json({ error: 'No tienes permiso para reiniciar esta partida.' });
    }

    game.startTurnOffset = ((game.startTurnOffset || 0) + 1) % game.participants.length;
    game.turnIndex = game.startTurnOffset;
    game.status = 'active';
    game.winnerIds = [];
    game.state = initGameState(game.gameType, game.participants, game.options || {});
    game.updatedAt = Date.now();

    const serialized = serializeGame(game);
    io.emit('game_updated', serialized);
    res.json({ success: true, game: serialized });
});

app.delete('/api/games/:id', (req, res) => {
    const auth = getAuth(req);
    if (auth.role === 'NONE') return res.status(401).json({ error: 'Unauthorized' });

    const game = activeGames.get(req.params.id);
    if (!game) {
        return res.status(404).json({ error: 'Partida no encontrada.' });
    }
    if (auth.role === 'PLAYER') {
        const players = readPlayers();
        const isGroupGame = game.participants.some(pt => {
            const found = players.find(pl => pl.id === pt.id);
            return found && (found.group || 'Grupo Principal') === auth.group;
        });
        if (!isGroupGame) return res.status(403).json({ error: 'No tienes permiso para eliminar esta partida.' });
    }
    activeGames.delete(req.params.id);
    io.emit('game_deleted', { gameId: req.params.id });
    res.json({ success: true });
});

// Asignar equipamiento del catálogo D&D 5e a uno o varios jugadores (Solo DM)
app.post('/api/dm/assign-equipment', (req, res) => {
    const auth = getAuth(req);
    if (auth.role !== 'DM') {
        return res.status(403).json({ error: 'Solo el DM puede asignar equipamiento a los jugadores.' });
    }

    const { playerIds, items, options = {} } = req.body || {};
    if (!Array.isArray(playerIds) || playerIds.length === 0) {
        return res.status(400).json({ error: 'Selecciona al menos un jugador destinatario.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'Selecciona al menos un objeto para asignar.' });
    }

    const catalog = dndDb.getEquipment5eCatalog();
    const catalogItems = catalog.items || [];
    const players = readPlayers();
    const uniquePlayerIds = Array.from(new Set(playerIds.map(id => String(id))));

    const targetIndices = [];
    for (const pid of uniquePlayerIds) {
        const idx = players.findIndex(p => p.id === pid);
        if (idx === -1) {
            return res.status(404).json({ error: `Personaje no encontrado (${pid}).` });
        }
        targetIndices.push(idx);
    }

    // Validate & compute atomically for all players before persisting
    const results = [];
    for (const idx of targetIndices) {
        const result = assignEquipmentToPlayer(players[idx], items, catalogItems, options);
        if (!result.ok) {
            return res.status(400).json({ error: result.error || 'No se pudo asignar el equipamiento.' });
        }
        results.push({ idx, result });
    }

    const eqCtx = getServerEquipmentContext();
    const updatedPlayers = [];
    for (const { idx, result } of results) {
        players[idx] = reconcileEquipmentPassives(normalizeCharacter(result.player, { keepId: true }), eqCtx);
        updatedPlayers.push(players[idx]);
    }

    if (!writePlayers(players)) {
        return res.status(500).json({ error: 'Error al guardar los personajes.' });
    }

    updatedPlayers.forEach(p => {
        io.emit('player_updated', p);
    });

    const summaryItems = results[0]?.result?.summaryItems || [];
    const itemsText = summaryItems.join(', ');
    const dmNote = String(options.note || '').trim();
    const chargedPC = results[0]?.result?.totalCostPC || 0;

    if (options.sendNotification !== false) {
        const resolvedOwners = new Set();
        updatedPlayers.forEach(p => {
            if (p.owner) resolvedOwners.add(String(p.owner).trim().toLowerCase());
        });

        const msgParts = [`El DM te ha asignado: ${itemsText}.`];
        if (options.chargePlayers && chargedPC > 0) {
            msgParts.push(`Coste descontado: ${formatCopperToCoins(chargedPC)}.`);
        }
        if (dmNote) {
            msgParts.push(`Nota del DM: "${dmNote}"`);
        }

        const notif = pushNotification({
            id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            type: 'dm_equipment',
            targetPlayerIds: uniquePlayerIds,
            targetOwners: Array.from(resolvedOwners),
            senderName: auth.username || 'DM',
            senderRole: 'DM',
            senderPlayerId: null,
            tag: '🎒 Equipamiento del DM',
            title: updatedPlayers.length === 1
                ? `Nuevo equipamiento para ${updatedPlayers[0].name}`
                : '¡Nuevo equipamiento recibido!',
            message: msgParts.join('\n'),
            gameId: null,
            gameType: null,
            createdAt: Date.now(),
            readBy: ['DM'],
            dismissedBy: []
        });
        emitNotificationNew(notif);
    }

    res.json({
        success: true,
        updatedPlayers,
        summary: {
            playerCount: updatedPlayers.length,
            playerNames: updatedPlayers.map(p => p.name),
            itemsSummary: itemsText,
            chargedPC: options.chargePlayers ? chargedPC : 0,
            addedAttacksTotal: results.reduce((acc, r) => acc + (r.result.addedAttacksCount || 0), 0),
            equippedSlotsTotal: results.reduce((acc, r) => acc + (r.result.equippedSlotsCount || 0), 0)
        }
    });
});

// ========================
// DM MOBILE & LAN ADMIN API
// ========================

function getLanUrls(req) {
    const ifaces = os.networkInterfaces();
    const ips = [];
    for (const [ifaceName, addrs] of Object.entries(ifaces)) {
        if (!Array.isArray(addrs)) continue;
        for (const addr of addrs) {
            if (addr && addr.family === 'IPv4' && !addr.internal) {
                ips.push({ iface: ifaceName, ip: addr.address });
            }
        }
    }
    ips.sort((a, b) => {
        const rank = (entry) => {
            const name = entry.iface.toLowerCase();
            if (name.includes('vethernet') || name.includes('vmware') || name.includes('virtualbox') || name.includes('wsl') || name.includes('docker')) return 3;
            if (entry.ip.startsWith('192.168.')) return 0;
            if (entry.ip.startsWith('10.')) return 1;
            return 2;
        };
        return rank(a) - rank(b);
    });
    const reqHost = String(req?.headers?.host || '');
    const viteActive = req?.headers?.['x-forwarded-port'] === '5174' || reqHost.endsWith(':5174');
    return {
        ips: ips.map((x) => x.ip),
        port: Number(PORT),
        vitePort: 5174,
        viteActive,
        urls: ips.map((x) => ({
            iface: x.iface,
            ip: x.ip,
            serverUrl: `http://${x.ip}:${PORT}/dm-mobile`,
            devUrl: `http://${x.ip}:5174/dm-mobile`
        }))
    };
}

function buildVendorSummary(vendorKey, v) {
    const rawImg = String(v?.image || '');
    return {
        key: vendorKey,
        name: v?.name || vendorKey,
        title: v?.title || '',
        isBlocked: Boolean(v?.isBlocked),
        itemCount: Array.isArray(v?.items) ? v.items.length : 0,
        hasImage: Boolean(rawImg),
        imageUrl: rawImg
            ? `/api/dm/shop/vendor-image/${encodeURIComponent(vendorKey)}?v=${rawImg.length}`
            : ''
    };
}

function buildItemSummary(vendorKey, item) {
    const rawImg = String(item?.image || '');
    const variants = parseAutoVariantsFromItem(item);
    return {
        id: item.id,
        name: item.name || '',
        priceNum: Number(item.priceNum) || 0,
        priceCoin: item.priceCoin || 'po',
        rarity: item.rarity || 'Común',
        category: item.category || 'Equipamiento',
        desc: item.desc || '',
        variants,
        hasImage: Boolean(rawImg),
        imageUrl: rawImg
            ? `/api/dm/shop/item-image/${encodeURIComponent(vendorKey)}/${encodeURIComponent(item.id)}?v=${rawImg.length}`
            : ''
    };
}

function sendShopImage(rawImage, res) {
    if (!rawImage || typeof rawImage !== 'string') {
        return res.status(404).end();
    }
    const trimmed = rawImage.trim();
    if (trimmed.startsWith('data:')) {
        const match = trimmed.match(/^data:([^;]+);base64,(.+)$/);
        if (!match) return res.status(400).end();
        const buf = Buffer.from(match[2], 'base64');
        res.setHeader('Content-Type', match[1] || 'image/png');
        res.setHeader('Cache-Control', 'public, max-age=300');
        return res.send(buf);
    }
    if (/^https?:\/\//i.test(trimmed)) {
        return res.redirect(trimmed);
    }
    let cleaned = trimmed.split(/[?#]/)[0].replace(/^\/?tienda\//i, '').replace(/^[\\/]+/, '');
    try {
        cleaned = decodeURIComponent(cleaned);
    } catch {
        // Ignore malformed URI sequences and try literal path
    }
    const resolved = path.resolve(TIENDAS_ROOT, cleaned);
    if (!resolved.startsWith(TIENDAS_ROOT + path.sep) && resolved !== TIENDAS_ROOT) {
        return res.status(403).end();
    }
    if (!fs.existsSync(resolved)) {
        return res.status(404).end();
    }
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.sendFile(resolved);
}

app.get('/api/dm/lan-info', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Solo el DM puede ver la información de red.' });
    res.json(getLanUrls(req));
});

app.get('/api/dm/shop/vendor-image/:vendorKey', (req, res) => {
    const shop = readShop();
    const vendor = shop?.[req.params.vendorKey];
    return sendShopImage(vendor?.image, res);
});

app.get('/api/dm/shop/item-image/:vendorKey/:itemId', (req, res) => {
    const shop = readShop();
    const vendor = shop?.[req.params.vendorKey];
    const items = Array.isArray(vendor?.items) ? vendor.items : [];
    const item = items.find((i) => String(i.id) === String(req.params.itemId));
    return sendShopImage(item?.image, res);
});

app.get('/api/dm/shop/vendors', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Unauthorized' });
    const shop = readShop();
    const vendors = Object.entries(shop || {}).map(([key, v]) => buildVendorSummary(key, v));
    res.json({ vendors, haggleModifier: currentHaggleModifier });
});

app.post('/api/dm/shop/vendors', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Unauthorized' });
    const { action = 'update', vendorKey, name, title, image, isBlocked } = req.body || {};
    const shop = readShop();

    if (action === 'create') {
        const cleanName = String(name || '').trim();
        if (!cleanName) return res.status(400).json({ error: 'El nombre del vendedor es obligatorio.' });
        const baseKey = String(vendorKey || cleanName)
            .toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_|_$/g, '') || 'vendedor';
        let finalKey = baseKey;
        let counter = 2;
        while (shop[finalKey]) {
            finalKey = `${baseKey}_${counter++}`;
        }
        shop[finalKey] = {
            name: cleanName,
            title: String(title || '').trim(),
            image: image || '',
            isBlocked: Boolean(isBlocked),
            items: []
        };
        if (!writeShop(shop)) return res.status(500).json({ error: 'Error al guardar tienda.' });
        notifyClients();
        return res.json({ success: true, vendor: buildVendorSummary(finalKey, shop[finalKey]) });
    }

    if (!vendorKey || !shop[vendorKey]) {
        return res.status(404).json({ error: 'Vendedor no encontrado.' });
    }

    if (action === 'delete') {
        delete shop[vendorKey];
        if (!writeShop(shop)) return res.status(500).json({ error: 'Error al guardar tienda.' });
        notifyClients();
        return res.json({ success: true });
    }

    if (action === 'toggleBlock') {
        shop[vendorKey].isBlocked = !shop[vendorKey].isBlocked;
        if (!writeShop(shop)) return res.status(500).json({ error: 'Error al guardar tienda.' });
        notifyClients();
        return res.json({ success: true, vendor: buildVendorSummary(vendorKey, shop[vendorKey]) });
    }

    if (name !== undefined) shop[vendorKey].name = String(name).trim() || shop[vendorKey].name;
    if (title !== undefined) shop[vendorKey].title = String(title).trim();
    if (isBlocked !== undefined) shop[vendorKey].isBlocked = Boolean(isBlocked);
    if (image !== undefined) shop[vendorKey].image = image;

    if (!writeShop(shop)) return res.status(500).json({ error: 'Error al guardar tienda.' });
    notifyClients();
    return res.json({ success: true, vendor: buildVendorSummary(vendorKey, shop[vendorKey]) });
});

app.get('/api/dm/shop/items', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Unauthorized' });
    const shop = readShop();
    const vendorKey = String(req.query.vendor || '').trim();
    if (!vendorKey || !shop[vendorKey]) {
        return res.status(404).json({ error: 'Vendedor no encontrado.' });
    }
    const q = String(req.query.q || '').trim().toLowerCase();
    const rawItems = Array.isArray(shop[vendorKey].items) ? shop[vendorKey].items : [];
    const filtered = q
        ? rawItems.filter((it) =>
            String(it.name || '').toLowerCase().includes(q) ||
            String(it.category || '').toLowerCase().includes(q) ||
            String(it.desc || '').toLowerCase().includes(q) ||
            String(it.rarity || '').toLowerCase().includes(q)
        )
        : rawItems;
    res.json({
        vendor: buildVendorSummary(vendorKey, shop[vendorKey]),
        items: filtered.map((it) => buildItemSummary(vendorKey, it))
    });
});

app.post('/api/dm/shop/items', (req, res) => {
    if (!isDM(req)) return res.status(403).json({ error: 'Unauthorized' });
    const { action = 'update', vendorKey, targetVendorKey, itemIds, item = {}, syncPlayers = true } = req.body || {};
    const shop = readShop();
    if (!vendorKey || !shop[vendorKey]) {
        return res.status(404).json({ error: 'Vendedor no encontrado.' });
    }
    if (!Array.isArray(shop[vendorKey].items)) shop[vendorKey].items = [];
    const items = shop[vendorKey].items;

    if (action === 'create') {
        const cleanName = String(item.name || '').trim();
        if (!cleanName) return res.status(400).json({ error: 'El nombre del objeto es obligatorio.' });
        const newItem = {
            id: `item_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
            name: cleanName,
            priceNum: Number(item.priceNum) || 0,
            priceCoin: String(item.priceCoin || 'po').toLowerCase(),
            rarity: String(item.rarity || 'Común'),
            category: String(item.category || 'Equipamiento'),
            image: item.image || '',
            desc: String(item.desc || '')
        };
        items.push(newItem);
        if (!writeShop(shop)) return res.status(500).json({ error: 'Error al guardar objeto.' });
        notifyClients();
        return res.json({ success: true, item: buildItemSummary(vendorKey, newItem) });
    }

    if (action === 'move' || action === 'copy') {
        if (!targetVendorKey || !shop[targetVendorKey]) {
            return res.status(404).json({ error: 'Vendedor de destino no encontrado.' });
        }
        if (action === 'move' && targetVendorKey === vendorKey) {
            return res.status(400).json({ error: 'El vendedor de origen y destino son el mismo.' });
        }
        const rawIds = Array.isArray(itemIds) && itemIds.length > 0 ? itemIds : (item?.id ? [item.id] : []);
        const idSet = new Set(rawIds.map((id) => String(id)).filter(Boolean));
        if (idSet.size === 0) {
            return res.status(400).json({ error: 'Debes indicar al menos un objeto para transferir.' });
        }
        const matched = items.filter((i) => i && idSet.has(String(i.id)));
        if (matched.length === 0) {
            return res.status(404).json({ error: 'Objeto no encontrado en el vendedor de origen.' });
        }
        if (!Array.isArray(shop[targetVendorKey].items)) shop[targetVendorKey].items = [];

        const existingIds = new Set();
        Object.values(shop).forEach((v) => {
            (Array.isArray(v?.items) ? v.items : []).forEach((it) => {
                if (it && it.id) existingIds.add(String(it.id));
            });
        });
        const makeUniqueItemId = () => {
            let candidate;
            do {
                candidate = `i_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
            } while (existingIds.has(candidate));
            existingIds.add(candidate);
            return candidate;
        };

        const transferred = [];
        if (action === 'move') {
            shop[vendorKey].items = items.filter((i) => !i || !idSet.has(String(i.id)));
            const targetIds = new Set(shop[targetVendorKey].items.map((i) => String(i?.id)));
            matched.forEach((src) => {
                const cloned = { ...src };
                if (!cloned.id || targetIds.has(String(cloned.id))) {
                    cloned.id = makeUniqueItemId();
                }
                targetIds.add(String(cloned.id));
                shop[targetVendorKey].items.push(cloned);
                transferred.push(cloned);
            });
        } else {
            matched.forEach((src) => {
                const cloned = { ...src, id: makeUniqueItemId() };
                shop[targetVendorKey].items.push(cloned);
                transferred.push(cloned);
            });
        }

        if (!writeShop(shop)) return res.status(500).json({ error: 'Error al guardar la transferencia.' });
        notifyClients();
        return res.json({
            success: true,
            action,
            count: transferred.length,
            sourceVendor: buildVendorSummary(vendorKey, shop[vendorKey]),
            targetVendor: buildVendorSummary(targetVendorKey, shop[targetVendorKey]),
            items: transferred.map((it) => buildItemSummary(targetVendorKey, it))
        });
    }

    const idx = items.findIndex((i) => String(i.id) === String(item.id));
    if (idx === -1) return res.status(404).json({ error: 'Objeto no encontrado en el vendedor.' });

    if (action === 'delete') {
        items.splice(idx, 1);
        if (!writeShop(shop)) return res.status(500).json({ error: 'Error al eliminar objeto.' });
        notifyClients();
        return res.json({ success: true });
    }

    const prevName = items[idx].name;
    const updated = {
        ...items[idx],
        ...(item.name !== undefined ? { name: String(item.name).trim() || prevName } : {}),
        ...(item.priceNum !== undefined ? { priceNum: Number(item.priceNum) || 0 } : {}),
        ...(item.priceCoin !== undefined ? { priceCoin: String(item.priceCoin || 'po').toLowerCase() } : {}),
        ...(item.rarity !== undefined ? { rarity: String(item.rarity || 'Común') } : {}),
        ...(item.category !== undefined ? { category: String(item.category || 'Equipamiento') } : {}),
        ...(item.desc !== undefined ? { desc: String(item.desc || '') } : {}),
        ...(item.image !== undefined ? { image: item.image } : {}),
        ...(Array.isArray(item.variants) ? { variants: item.variants } : {})
    };
    items[idx] = updated;

    if (!writeShop(shop)) return res.status(500).json({ error: 'Error al actualizar objeto.' });

    if (syncPlayers) {
        const players = readPlayers();
        let anyPlayerUpdated = false;
        players.forEach((p, pIdx) => {
            if (!Array.isArray(p.inventory)) return;
            let touched = false;
            const nextInv = p.inventory.map((invItem) => {
                if (invItem && invItem.name === prevName) {
                    touched = true;
                    return {
                        ...invItem,
                        name: updated.name,
                        desc: updated.desc || invItem.desc,
                        ...(item.image !== undefined ? { image: updated.image || null } : {})
                    };
                }
                return invItem;
            });
            if (touched) {
                anyPlayerUpdated = true;
                players[pIdx] = normalizeCharacter({ ...p, inventory: nextInv }, { keepId: true });
            }
        });
        if (anyPlayerUpdated && writePlayers(players)) {
            players.forEach((p) => io.emit('player_updated', p));
        }
    }

    notifyClients();
    return res.json({ success: true, item: buildItemSummary(vendorKey, updated) });
});

app.post('/api/dm/shop/give-item', (req, res) => {
    const auth = getAuth(req);
    if (auth.role !== 'DM') return res.status(403).json({ error: 'Unauthorized' });

    const { vendorKey, itemId, playerIds = [], quantity = 1, chargePlayer = false, variantKey = null, variantIndex = null } = req.body || {};
    const qty = Math.max(1, Math.min(99, parseInt(quantity, 10) || 1));
    const shop = readShop();
    const vendor = shop?.[vendorKey];
    const shopItem = Array.isArray(vendor?.items)
        ? vendor.items.find((i) => String(i.id) === String(itemId))
        : null;
    if (!shopItem) return res.status(404).json({ error: 'Objeto no encontrado en la tienda.' });

    const resolvedItem = resolveShopItemVariant(shopItem, variantKey ?? variantIndex);
    const uniqueIds = Array.from(new Set((Array.isArray(playerIds) ? playerIds : []).map(String)));
    if (uniqueIds.length === 0) return res.status(400).json({ error: 'Selecciona al menos un personaje.' });

    const players = readPlayers();
    const conversion = { ppt: 1000, po: 100, pe: 50, pp: 10, pc: 1 };
    const baseUnitPC = Math.round((Number(resolvedItem.priceNum) || 0) * (conversion[String(resolvedItem.priceCoin || 'po').toLowerCase()] || 100));
    const haggleFactor = Math.max(0.1, 1 + (Number(currentHaggleModifier) || 0) / 100);
    const totalCostPC = chargePlayer ? Math.round(baseUnitPC * haggleFactor) * qty : 0;

    const targetIndices = [];
    for (const pid of uniqueIds) {
        const idx = players.findIndex((p) => p.id === pid);
        if (idx === -1) return res.status(404).json({ error: `Personaje no encontrado (${pid}).` });
        if (chargePlayer && totalCostPC > 0) {
            const m = players[idx].money || { ppt: 0, po: 0, pe: 0, pp: 0, pc: 0 };
            let totalWealthPC = 0;
            ['ppt', 'po', 'pe', 'pp', 'pc'].forEach((c) => {
                totalWealthPC += (Number(m[c]) || 0) * conversion[c];
            });
            if (totalWealthPC < totalCostPC) {
                return res.status(400).json({
                    error: `${players[idx].name} no tiene suficientes monedas (${formatCoinsHelper(totalCostPC)}).`
                });
            }
        }
        targetIndices.push(idx);
    }

    const updatedPlayers = [];
    for (const idx of targetIndices) {
        const copy = JSON.parse(JSON.stringify(players[idx]));
        if (!Array.isArray(copy.inventory)) copy.inventory = [];
        if (chargePlayer && totalCostPC > 0) {
            if (!copy.money) copy.money = { ppt: 0, po: 0, pe: 0, pp: 0, pc: 0 };
            deductPCFromObject(copy.money, totalCostPC);
        }
        const existing = copy.inventory.find((i) => i && i.name === resolvedItem.name);
        if (existing) {
            existing.qty = (parseInt(existing.qty, 10) || 1) + qty;
            if (resolvedItem.desc && !existing.desc) existing.desc = resolvedItem.desc;
            if (resolvedItem.image && !existing.image) existing.image = resolvedItem.image;
            if (resolvedItem.rarity && !existing.rarity) existing.rarity = resolvedItem.rarity;
            if (resolvedItem.category && !existing.category) existing.category = resolvedItem.category;
            if (!existing.priceNum) existing.priceNum = resolvedItem.priceNum;
            if (!existing.priceCoin) existing.priceCoin = resolvedItem.priceCoin;
        } else {
            copy.inventory.push({
                name: resolvedItem.name,
                qty,
                desc: resolvedItem.desc || '',
                image: resolvedItem.image || null,
                rarity: resolvedItem.rarity || '',
                category: resolvedItem.category || '',
                priceNum: resolvedItem.priceNum || 0,
                priceCoin: resolvedItem.priceCoin || 'po'
            });
        }
        players[idx] = normalizeCharacter(copy, { keepId: true });
        updatedPlayers.push(players[idx]);
    }

    if (!writePlayers(players)) return res.status(500).json({ error: 'Error al guardar inventario.' });
    updatedPlayers.forEach((p) => io.emit('player_updated', p));

    const resolvedOwners = new Set();
    updatedPlayers.forEach((p) => {
        if (p.owner) resolvedOwners.add(String(p.owner).trim().toLowerCase());
    });
    const notif = pushNotification({
        id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type: 'dm_equipment',
        targetPlayerIds: uniqueIds,
        targetOwners: Array.from(resolvedOwners),
        senderName: auth.username || 'DM',
        senderRole: 'DM',
        senderPlayerId: null,
        tag: chargePlayer ? '🛒 Compra en Tienda (DM)' : '🎁 Objeto de Tienda (DM)',
        title: `${qty > 1 ? `${qty}x ` : ''}${resolvedItem.name}`,
        message: chargePlayer && totalCostPC > 0
            ? `El DM entregó ${qty}x ${resolvedItem.name} de ${vendor.name} (${formatCoinsHelper(totalCostPC)} descontados).`
            : `El DM te ha entregado ${qty}x ${resolvedItem.name} de ${vendor.name}.`,
        gameId: null,
        gameType: null,
        createdAt: Date.now(),
        readBy: ['DM'],
        dismissedBy: []
    });
    emitNotificationNew(notif);

    res.json({ success: true, updatedPlayers, itemName: resolvedItem.name, rarity: resolvedItem.rarity, qty, chargedPC: totalCostPC });
});

app.post('/api/bank/set', (req, res) => {
    const auth = getAuth(req);
    if (auth.role !== 'DM') return res.status(403).json({ error: 'Solo el DM puede fijar el bote común.' });
    const { group = 'Grupo Principal', vault = {}, note = '' } = req.body || {};
    const bank = readBankData();
    if (!bank.vaults) bank.vaults = {};
    const sanitized = {
        ppt: Math.max(0, Math.floor(Number(vault.ppt) || 0)),
        po: Math.max(0, Math.floor(Number(vault.po) || 0)),
        pe: Math.max(0, Math.floor(Number(vault.pe) || 0)),
        pp: Math.max(0, Math.floor(Number(vault.pp) || 0)),
        pc: Math.max(0, Math.floor(Number(vault.pc) || 0))
    };
    bank.vaults[group] = sanitized;
    const tx = {
        id: 'tx_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        type: 'dm_adjust',
        text: String(note || '').trim() || `DM ajustó el Bote Común (${group})`,
        group,
        timestamp: Date.now()
    };
    if (!bank.transactions) bank.transactions = [];
    bank.transactions.unshift(tx);
    if (bank.transactions.length > 50) bank.transactions.pop();
    writeBankData(bank);
    notifyClients();
    res.json({ success: true, vault: sanitized, transaction: tx });
});

// SPA fallback para /dm-mobile en producción (cuando dist/index.html existe)
app.get(/^\/dm-mobile(\/.*)?$/, (req, res) => {
    const distIndex = path.join(__dirname, 'dist', 'index.html');
    if (fs.existsSync(distIndex)) {
        return res.sendFile(distIndex);
    }
    return res.status(404).send('Build dist/index.html no encontrado. Ejecuta npm run build o usa el puerto Vite 5174.');
});

server.listen(PORT, '0.0.0.0', () => {
    const lan = getLanUrls();
    console.log(`Server running on http://localhost:${PORT} (0.0.0.0) with WebSockets`);
    lan.urls.slice(0, 3).forEach((u) => {
        console.log(`  DM Mobile LAN (${u.iface}): ${u.serverUrl}`);
    });
});
