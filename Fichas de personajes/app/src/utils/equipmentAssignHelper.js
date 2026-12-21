// equipmentAssignHelper.js
// Pure logic for assigning D&D 5e equipment catalog items to character sheets (DM tool).

export const COIN_TO_PC = {
  ppt: 1000,
  po: 100,
  pe: 50,
  pp: 10,
  pc: 1
};

export function formatCopperToCoins(totalPC) {
  if (!totalPC || totalPC <= 0) return '0 po';
  let rem = Math.round(totalPC);
  const parts = [];
  if (rem >= 100) {
    const po = Math.floor(rem / 100);
    rem %= 100;
    parts.push(`${po} po`);
  }
  if (rem >= 10) {
    const pp = Math.floor(rem / 10);
    rem %= 10;
    parts.push(`${pp} pp`);
  }
  if (rem > 0) {
    parts.push(`${rem} pc`);
  }
  return parts.join(', ') || `${totalPC} pc`;
}

export function getPlayerTotalPC(moneyObj) {
  if (!moneyObj || typeof moneyObj !== 'object') return 0;
  return (
    (Number(moneyObj.ppt) || 0) * COIN_TO_PC.ppt +
    (Number(moneyObj.po) || 0) * COIN_TO_PC.po +
    (Number(moneyObj.pe) || 0) * COIN_TO_PC.pe +
    (Number(moneyObj.pp) || 0) * COIN_TO_PC.pp +
    (Number(moneyObj.pc) || 0) * COIN_TO_PC.pc
  );
}

export function deductCopperFromMoney(moneyObj, totalCostPC) {
  const next = {
    ppt: Number(moneyObj?.ppt) || 0,
    po: Number(moneyObj?.po) || 0,
    pe: Number(moneyObj?.pe) || 0,
    pp: Number(moneyObj?.pp) || 0,
    pc: Number(moneyObj?.pc) || 0
  };
  if (!totalCostPC || totalCostPC <= 0) return next;

  const coinsArr = [
    { name: 'pc', val: 1 },
    { name: 'pp', val: 10 },
    { name: 'pe', val: 50 },
    { name: 'po', val: 100 },
    { name: 'ppt', val: 1000 }
  ];

  let remainingCost = Math.round(totalCostPC);
  let changeToGive = 0;

  for (const coin of coinsArr) {
    if (remainingCost <= 0) break;
    const availableCoins = next[coin.name] || 0;
    const availablePC = availableCoins * coin.val;

    if (availablePC <= remainingCost) {
      remainingCost -= availablePC;
      next[coin.name] = 0;
    } else {
      const coinsNeeded = Math.ceil(remainingCost / coin.val);
      next[coin.name] -= coinsNeeded;
      changeToGive = coinsNeeded * coin.val - remainingCost;
      break;
    }
  }

  if (changeToGive > 0) {
    for (const coin of [...coinsArr].reverse()) {
      if (changeToGive <= 0) break;
      const amount = Math.floor(changeToGive / coin.val);
      if (amount > 0) {
        next[coin.name] = (next[coin.name] || 0) + amount;
        changeToGive -= amount * coin.val;
      }
    }
  }

  return next;
}

function getAttrMod(player, attrKey) {
  const rawScore = player?.atributos?.[attrKey]?.score;
  const parsed = parseInt(rawScore, 10);
  const score = Number.isFinite(parsed) ? parsed : 10;
  return Math.floor((score - 10) / 2);
}

function formatSigned(n) {
  return n >= 0 ? `+${n}` : String(n);
}

export function computeWeaponAttackEntry(player, weaponItem) {
  const profNum = parseInt(String(player?.prof_bonus || '+2').replace(/[^0-9-]/g, ''), 10) || 2;
  const strMod = getAttrMod(player, 'fuerza');
  const dexMod = getAttrMod(player, 'destreza');
  const categoryLow = String(weaponItem.category || '').toLowerCase();
  const propsLow = String(weaponItem.details?.properties || '').toLowerCase();

  let abilityMod = strMod;
  if (propsLow.includes('sutil')) {
    abilityMod = Math.max(strMod, dexMod);
  } else if (categoryLow.includes('distancia')) {
    abilityMod = dexMod;
  }

  const attackBonus = formatSigned(abilityMod + profNum);
  const rawDamage = String(weaponItem.details?.damage || '').trim();
  let damageStr = '';

  if (rawDamage && rawDamage !== '—' && rawDamage !== '-') {
    const diceMatch = rawDamage.match(/^(\d+d\d+)(.*)$/i);
    if (diceMatch) {
      const dicePart = diceMatch[1];
      const rest = diceMatch[2].trim();
      const modPart = abilityMod > 0 ? `+${abilityMod}` : abilityMod < 0 ? `${abilityMod}` : '';
      damageStr = `${dicePart}${modPart}${rest ? ` ${rest}` : ''}`;
    } else {
      const flatMatch = rawDamage.match(/^(\d+)(.*)$/);
      if (flatMatch) {
        const baseFlat = parseInt(flatMatch[1], 10);
        const rest = flatMatch[2].trim();
        const totalFlat = Math.max(1, baseFlat + abilityMod);
        damageStr = `${totalFlat}${rest ? ` ${rest}` : ''}`;
      } else {
        damageStr = rawDamage;
      }
    }
  }

  return {
    nombre: weaponItem.name,
    name: weaponItem.name,
    bono: attackBonus,
    bonus: attackBonus,
    dano: damageStr,
    damage: damageStr,
    type: weaponItem.category || 'Arma 5e'
  };
}

function mergeInventoryItem(inventory, { name, qty, desc, image = null }) {
  const cleanName = String(name || '').trim();
  if (!cleanName) return;
  const addQty = Math.max(1, parseInt(qty, 10) || 1);
  const key = cleanName.toLowerCase();

  const existing = inventory.find(
    (entry) => String(typeof entry === 'string' ? entry : entry?.name || '').trim().toLowerCase() === key
  );

  if (existing && typeof existing === 'object') {
    existing.qty = (Number(existing.qty) || 1) + addQty;
    if (desc && !existing.desc) existing.desc = desc;
    if (image && !existing.image) existing.image = image;
  } else {
    inventory.push({
      name: cleanName,
      qty: addQty,
      desc: desc || '',
      image
    });
  }
}

export function assignEquipmentToPlayer(player, requestItems, catalogItems, options = {}) {
  const {
    addToInventory = true,
    addWeaponsToAttacks = true,
    autoEquipSlots = false,
    unpackPacks = true,
    chargePlayers = false
  } = options;

  const byId = new Map();
  const byName = new Map();
  for (const catItem of catalogItems || []) {
    byId.set(catItem.id, catItem);
    if (catItem.name) byName.set(catItem.name.trim().toLowerCase(), catItem);
    if (catItem.rawName && !byName.has(catItem.rawName.trim().toLowerCase())) {
      byName.set(catItem.rawName.trim().toLowerCase(), catItem);
    }
  }

  const resolved = [];
  for (const reqItem of requestItems || []) {
    if (!reqItem || !reqItem.itemId) continue;
    const catItem = byId.get(reqItem.itemId);
    if (!catItem) continue;
    const qty = Math.max(1, Math.min(999, parseInt(reqItem.qty, 10) || 1));
    const shouldUnpack = reqItem.unpack !== undefined ? Boolean(reqItem.unpack) : Boolean(unpackPacks);
    resolved.push({ item: catItem, qty, shouldUnpack });
  }

  if (resolved.length === 0) {
    return { ok: false, error: 'No se seleccionó ningún objeto válido del catálogo.' };
  }

  let totalCostPC = 0;
  for (const { item, qty } of resolved) {
    if (typeof item.costPC === 'number' && Number.isFinite(item.costPC) && item.costPC > 0) {
      totalCostPC += item.costPC * qty;
    }
  }

  let nextMoney = {
    ppt: Number(player?.money?.ppt) || 0,
    po: Number(player?.money?.po) || 0,
    pe: Number(player?.money?.pe) || 0,
    pp: Number(player?.money?.pp) || 0,
    pc: Number(player?.money?.pc) || 0
  };

  if (chargePlayers && totalCostPC > 0) {
    const currentWealthPC = getPlayerTotalPC(nextMoney);
    if (currentWealthPC < totalCostPC) {
      return {
        ok: false,
        insufficientFunds: true,
        error: `${player.name} no tiene suficientes fondos (necesita ${formatCopperToCoins(totalCostPC)}, dispone de ${formatCopperToCoins(currentWealthPC)}).`
      };
    }
    nextMoney = deductCopperFromMoney(nextMoney, totalCostPC);
  }

  const nextInventory = Array.isArray(player?.inventory)
    ? player.inventory.map((entry) =>
        typeof entry === 'string' ? { name: entry, qty: 1, desc: '', image: null } : { ...entry }
      )
    : [];

  const nextAtaques = Array.isArray(player?.ataques)
    ? player.ataques.map((a) => ({ ...a }))
    : [];

  const nextSlots = { ...(player?.equipamiento_slots || {}) };

  let addedInventoryCount = 0;
  let addedAttacksCount = 0;
  let equippedSlotsCount = 0;
  const summaryItems = [];

  for (const { item, qty, shouldUnpack } of resolved) {
    summaryItems.push(qty > 1 ? `${qty}x ${item.name}` : item.name);

    if (addToInventory) {
      if (
        item.sheetId === 'paquetes' &&
        shouldUnpack &&
        Array.isArray(item.details?.packItems) &&
        item.details.packItems.length > 0
      ) {
        for (const packSub of item.details.packItems) {
          const subQty = (Number(packSub.qty) || 1) * qty;
          const matchedCatalog = byName.get(String(packSub.name || '').trim().toLowerCase());
          const subDesc = matchedCatalog?.description || `Incluido en ${item.name}`;
          mergeInventoryItem(nextInventory, {
            name: packSub.name,
            qty: subQty,
            desc: subDesc
          });
          addedInventoryCount += subQty;
        }
      } else {
        mergeInventoryItem(nextInventory, {
          name: item.name,
          qty,
          desc: item.description || ''
        });
        addedInventoryCount += qty;
      }
    }

    if (addWeaponsToAttacks && item.sheetId === 'armas') {
      const targetNameLow = item.name.trim().toLowerCase();
      const exists = nextAtaques.some(
        (a) => String(a.nombre || a.name || '').trim().toLowerCase() === targetNameLow
      );
      if (!exists) {
        nextAtaques.push(computeWeaponAttackEntry(player, item));
        addedAttacksCount += 1;
      }
    }

    if (autoEquipSlots && item.suggestedSlot) {
      const slotId = item.suggestedSlot;
      const currentVal = String(nextSlots[slotId] || '').trim();
      const existingLines = currentVal
        .split('\n')
        .map((l) => l.replace(/^[•\-*]\s*/, '').trim().toLowerCase())
        .filter(Boolean);
      if (!existingLines.includes(item.name.trim().toLowerCase())) {
        nextSlots[slotId] = currentVal ? `${currentVal}\n• ${item.name}` : item.name;
        equippedSlotsCount += 1;
      }
    }
  }

  return {
    ok: true,
    player: {
      ...player,
      money: nextMoney,
      inventory: nextInventory,
      ataques: nextAtaques,
      equipamiento_slots: nextSlots
    },
    summaryItems,
    totalCostPC: chargePlayers ? totalCostPC : 0,
    estimatedValuePC: totalCostPC,
    addedInventoryCount,
    addedAttacksCount,
    equippedSlotsCount
  };
}

export default {
  COIN_TO_PC,
  formatCopperToCoins,
  getPlayerTotalPC,
  deductCopperFromMoney,
  computeWeaponAttackEntry,
  assignEquipmentToPlayer
};
