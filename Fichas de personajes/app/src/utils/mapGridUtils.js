// mapGridUtils.js
// Utilidades compartidas (frontend y backend) para calibración de cuadrícula,
// conversión de coordenadas porcentuales <-> casillas y cálculo de alcance de movimiento.

export const DEFAULT_MAP_CONFIGS = {
  'mapa_cesped.png': {
    cols: 20,
    rows: 20,
    offsetX: 0,
    offsetY: 0,
    gridW: 100,
    gridH: 100,
    showGrid: false
  },
  'mapa_base.jpg': {
    cols: 22,
    rows: 22,
    offsetX: 4.86,
    offsetY: 4.86,
    gridW: 90.14,
    gridH: 90.14,
    showGrid: false
  },
  'mapa_taberna.webp': {
    cols: 16,
    rows: 12,
    offsetX: 0,
    offsetY: 0,
    gridW: 100,
    gridH: 100,
    showGrid: false
  },
  'mapa_mercado.webp': {
    cols: 32,
    rows: 24,
    offsetX: 0,
    offsetY: 0,
    gridW: 100,
    gridH: 100,
    showGrid: false
  },
  'mapa_astronomico.jpg': {
    cols: 32,
    rows: 32,
    offsetX: 0,
    offsetY: 0,
    gridW: 100,
    gridH: 100,
    showGrid: false
  },
  'mapa_tienda_campaña.jpg': {
    cols: 25,
    rows: 25,
    offsetX: 0,
    offsetY: 0,
    gridW: 100,
    gridH: 100,
    showGrid: false
  },
  'mapa_campamento.jpg': {
    cols: 50,
    rows: 60,
    offsetX: 0,
    offsetY: 0,
    gridW: 100,
    gridH: 100,
    showGrid: false
  },
  'mapa_camino.jpg': {
    cols: 17,
    rows: 23,
    offsetX: 0,
    offsetY: 0,
    gridW: 100,
    gridH: 99.2,
    showGrid: false
  },
  'mapa_callejon1.jpg': {
    cols: 15,
    rows: 20,
    offsetX: 0,
    offsetY: 0,
    gridW: 100,
    gridH: 100,
    showGrid: true
  },
  'mapa_tienda1.webp': {
    cols: 16,
    rows: 16,
    offsetX: 0,
    offsetY: 0,
    gridW: 100,
    gridH: 100,
    showGrid: true
  },
  'Episodio_07_-_210.webp': {
    cols: 24,
    rows: 14,
    offsetX: 0,
    offsetY: 0,
    gridW: 100,
    gridH: 100,
    showGrid: false
  }
};

const BASE_FALLBACK = {
  cols: 20,
  rows: 20,
  offsetX: 0,
  offsetY: 0,
  gridW: 100,
  gridH: 100,
  showGrid: false,
  snapToGrid: true,
  enforceMovement: true,
  feetPerCell: 5,
  blockedCells: []
};

function clampNumber(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeBlockedCells(rawList, cols, rows) {
  if (!Array.isArray(rawList)) return [];
  const unique = new Set();
  for (const item of rawList) {
    if (typeof item !== 'string') continue;
    const parts = item.split(',');
    if (parts.length !== 2) continue;
    const c = parseInt(parts[0], 10);
    const r = parseInt(parts[1], 10);
    if (Number.isInteger(c) && Number.isInteger(r) && c >= 0 && c < cols && r >= 0 && r < rows) {
      unique.add(`${c},${r}`);
    }
  }
  return Array.from(unique);
}

export function getEffectiveGridConfig(mapData, mapImageOverride = null) {
  const mapName = mapImageOverride || mapData?.mapImage || 'mapa_base.jpg';
  const preset = DEFAULT_MAP_CONFIGS[mapName] || {};
  const userCfg = (mapData?.mapConfigs && typeof mapData.mapConfigs === 'object' && mapData.mapConfigs[mapName])
    ? mapData.mapConfigs[mapName]
    : {};

  const merged = {
    ...BASE_FALLBACK,
    ...preset,
    ...userCfg
  };

  const cols = Math.round(clampNumber(merged.cols, 4, 100, BASE_FALLBACK.cols));
  const rows = Math.round(clampNumber(merged.rows, 4, 100, BASE_FALLBACK.rows));
  const offsetX = clampNumber(merged.offsetX, 0, 45, 0);
  const offsetY = clampNumber(merged.offsetY, 0, 45, 0);
  const maxGridW = Math.max(10, 100 - offsetX);
  const maxGridH = Math.max(10, 100 - offsetY);
  const gridW = clampNumber(merged.gridW, 10, maxGridW, Math.min(100 - offsetX, BASE_FALLBACK.gridW));
  const gridH = clampNumber(merged.gridH, 10, maxGridH, Math.min(100 - offsetY, BASE_FALLBACK.gridH));
  const feetPerCell = Math.round(clampNumber(merged.feetPerCell, 1, 30, 5));

  return {
    cols,
    rows,
    offsetX,
    offsetY,
    gridW,
    gridH,
    showGrid: Boolean(merged.showGrid),
    snapToGrid: merged.snapToGrid !== false,
    enforceMovement: merged.enforceMovement !== false,
    feetPerCell,
    blockedCells: sanitizeBlockedCells(merged.blockedCells, cols, rows)
  };
}

export function percentToCell(x, y, grid) {
  const cols = Math.max(1, grid?.cols || 20);
  const rows = Math.max(1, grid?.rows || 20);
  const offsetX = Number(grid?.offsetX) || 0;
  const offsetY = Number(grid?.offsetY) || 0;
  const gridW = Number(grid?.gridW) || 100;
  const gridH = Number(grid?.gridH) || 100;

  const cellW = gridW / cols;
  const cellH = gridH / rows;

  const parseCoord = (v, fallback) => {
    if (v === null || v === undefined || v === '' || typeof v === 'boolean') return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  };

  const safeX = parseCoord(x, offsetX + gridW / 2);
  const safeY = parseCoord(y, offsetY + gridH / 2);

  const rawCol = Math.floor((safeX - offsetX) / cellW);
  const rawRow = Math.floor((safeY - offsetY) / cellH);

  const col = Math.max(0, Math.min(cols - 1, rawCol));
  const row = Math.max(0, Math.min(rows - 1, rawRow));

  return { col, row, cellW, cellH };
}

export function cellToPercent(col, row, grid) {
  const cols = Math.max(1, grid?.cols || 20);
  const rows = Math.max(1, grid?.rows || 20);
  const offsetX = Number(grid?.offsetX) || 0;
  const offsetY = Number(grid?.offsetY) || 0;
  const gridW = Number(grid?.gridW) || 100;
  const gridH = Number(grid?.gridH) || 100;

  const cellW = gridW / cols;
  const cellH = gridH / rows;

  const clampedCol = Math.max(0, Math.min(cols - 1, Math.round(col)));
  const clampedRow = Math.max(0, Math.min(rows - 1, Math.round(row)));

  return {
    x: offsetX + (clampedCol + 0.5) * cellW,
    y: offsetY + (clampedRow + 0.5) * cellH,
    cellW,
    cellH
  };
}

export function snapPercentToGrid(x, y, grid) {
  const { col, row } = percentToCell(x, y, grid);
  if (grid && grid.snapToGrid === false) {
    const parseCoord = (v, fallback) => {
      if (v === null || v === undefined || v === '' || typeof v === 'boolean') return fallback;
      const n = Number(v);
      return Number.isFinite(n) ? n : fallback;
    };
    const safeX = Math.max(0, Math.min(100, parseCoord(x, 50)));
    const safeY = Math.max(0, Math.min(100, parseCoord(y, 50)));
    return { x: safeX, y: safeY, col, row };
  }
  const center = cellToPercent(col, row, grid);
  return { x: center.x, y: center.y, col, row };
}

const ZERO_SPEED_STATUSES = [
  'agarrado',
  'aturdido',
  'inconsciente',
  'paralizado',
  'petrificado',
  'restringido'
];

export function getEffectiveSpeedFeet(entity, statuses = {}) {
  const parsedBase = parseInt(entity?.velocidad ?? entity?.speed, 10);
  const baseSpeed = Number.isFinite(parsedBase) ? Math.max(0, parsedBase) : 30;
  const safeStatuses = statuses && typeof statuses === 'object' ? statuses : {};

  for (const key of ZERO_SPEED_STATUSES) {
    if (safeStatuses[key]) return 0;
  }

  const exhaustion = Number(safeStatuses.agotamiento) || 0;
  if (exhaustion >= 5) return 0;
  if (exhaustion >= 2) return Math.floor(baseSpeed / 2);

  return baseSpeed;
}

export function getMaxMoveCells(entity, statuses, grid) {
  const feetPerCell = Math.max(1, Number(grid?.feetPerCell) || 5);
  const effectiveFeet = getEffectiveSpeedFeet(entity, statuses);
  return Math.max(0, Math.floor(effectiveFeet / feetPerCell));
}

export function computeReachableCells(startCol, startRow, maxCells, grid) {
  const cols = Math.max(1, grid?.cols || 20);
  const rows = Math.max(1, grid?.rows || 20);
  const limit = Math.max(0, Math.floor(Number(maxCells) || 0));
  const blockedSet = new Set(Array.isArray(grid?.blockedCells) ? grid.blockedCells : []);

  const reachable = new Map();
  const sCol = Math.max(0, Math.min(cols - 1, Math.round(startCol)));
  const sRow = Math.max(0, Math.min(rows - 1, Math.round(startRow)));
  const startKey = `${sCol},${sRow}`;

  reachable.set(startKey, 0);
  if (limit === 0) return reachable;

  const queue = [{ col: sCol, row: sRow, dist: 0 }];
  let head = 0;

  const dirs = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [1, -1], [-1, 1], [-1, -1]
  ];

  while (head < queue.length) {
    const { col, row, dist } = queue[head++];
    if (dist >= limit) continue;

    for (const [dc, dr] of dirs) {
      const nc = col + dc;
      const nr = row + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;

      const nextKey = `${nc},${nr}`;
      if (blockedSet.has(nextKey)) continue;

      // Evitar cruzar esquinas diagonales cerradas por dos muros adyacentes
      if (dc !== 0 && dr !== 0) {
        const adj1Blocked = blockedSet.has(`${col + dc},${row}`);
        const adj2Blocked = blockedSet.has(`${col},${row + dr}`);
        if (adj1Blocked && adj2Blocked) continue;
      }

      const nextDist = dist + 1;
      const prevDist = reachable.get(nextKey);
      if (prevDist === undefined || nextDist < prevDist) {
        reachable.set(nextKey, nextDist);
        queue.push({ col: nc, row: nr, dist: nextDist });
      }
    }
  }

  return reachable;
}

export default {
  DEFAULT_MAP_CONFIGS,
  getEffectiveGridConfig,
  percentToCell,
  cellToPercent,
  snapPercentToGrid,
  getEffectiveSpeedFeet,
  getMaxMoveCells,
  computeReachableCells
};
