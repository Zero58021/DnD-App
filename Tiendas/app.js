// Referencias a elementos

const hubView = document.getElementById('hub-view');

const shopView = document.getElementById('shop-view');

const btnBack = document.getElementById('btn-back');

const shopNameEl = document.getElementById('shop-name');

const shopDescEl = document.getElementById('shop-desc');

const itemsContainer = document.getElementById('items-container');

const playersContainer = document.getElementById('players-container');

const btnReset = document.getElementById('reset-data');





const globalFilterCategory = document.getElementById('global-filter-category');

const globalFilterRarity = document.getElementById('global-filter-rarity');

const localFilterCategory = document.getElementById('local-filter-category');

const localFilterRarity = document.getElementById('local-filter-rarity');



const globalSearchInput = document.getElementById('global-search-input');

const globalSearchResults = document.getElementById('global-search-results');

const vendorsContainer = document.getElementById('vendors-container');

const localSearchInput = document.getElementById('local-search-input');

// Nuevas referencias UI: Ordenación, Filtros, Regateo, Venta y Carrito Flotante
const globalSort = document.getElementById('global-sort');
const btnAffordableGlobal = document.getElementById('btn-affordable-global');
const localSort = document.getElementById('local-sort');
const btnAffordableLocal = document.getElementById('btn-affordable-local');
const dmHaggleBar = document.getElementById('dm-haggle-bar');
const haggleIndicator = document.getElementById('haggle-indicator');
const tabModeBuy = document.getElementById('tab-mode-buy');
const tabModeSell = document.getElementById('tab-mode-sell');
const sellContainer = document.getElementById('sell-container');
const btnFloatingCart = document.getElementById('btn-floating-cart');
const floatingCartBadge = document.getElementById('floating-cart-badge');
const cartDrawerOverlay = document.getElementById('cart-drawer-overlay');
const cartDrawerContent = document.getElementById('cart-drawer-content');
const cartDrawerFooter = document.getElementById('cart-drawer-footer');
const btnCloseCartDrawer = document.getElementById('btn-close-cart-drawer');

let currentHaggleModifier = 0;
let filterOnlyAffordableGlobal = false;
let filterOnlyAffordableLocal = false;
let currentShopMode = 'buy'; // 'buy' o 'sell'
let sellRequestsData = [];
const sellRequestBusyIds = new Set();
const selectedVariantByItemId = {};

function stripAccentsShop(str) {
    return String(str || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

function normalizeRarityTier(rarityStr) {
    const norm = stripAccentsShop(rarityStr);
    if (!norm) return '';
    if (norm.includes('artefacto') || norm.includes('unico')) return 'único';
    if (norm.includes('legendari')) return 'legendario';
    if (norm.includes('muy rar')) return 'muy raro';
    if (norm.includes('poco comun') || norm.includes('inusual') || norm.includes('infrecuente')) return 'inusual';
    if (norm.includes('raro') || norm.includes('rara')) return 'raro';
    if (norm.includes('comun')) return 'común';
    return norm;
}

function getRarityCssClassShop(rarityStr) {
    switch (normalizeRarityTier(rarityStr)) {
        case 'común': return 'rarity-comun';
        case 'inusual': return 'rarity-inusual';
        case 'raro': return 'rarity-raro';
        case 'muy raro': return 'rarity-muy-raro';
        case 'legendario': return 'rarity-legendario';
        case 'único': return 'rarity-unico';
        default: return 'rarity-comun';
    }
}

function getItemVariants(item) {
    if (!item || typeof item !== 'object') return [];
    if (Array.isArray(item.variants) && item.variants.length > 1) {
        return item.variants;
    }
    const rarityStr = String(item.rarity || '').trim();
    if (!rarityStr || /escalando\s+a/i.test(rarityStr)) return [];
    const tierRegex = /(poco\s+com[uú]n|inusual|infrecuente|muy\s+rar[oa]|rar[oa]|legendari[oa]|com[uú]n|[uú]nic[oa])\s*\(\s*(\+\d+)\s*\)/gi;
    const matches = Array.from(rarityStr.matchAll(tierRegex));
    if (matches.length < 2) return [];
    const basePrice = Number(item.priceNum) || 0;
    const baseCoin = String(item.priceCoin || 'po').toLowerCase();
    const mults = [1, 2.2, 4.5, 8];
    const cleanBaseName = String(item.name || '').replace(/\s*\+\d+(?:,\s*\+\d+)*\s+o\s+\+\d+\s*$/i, '').trim();
    return matches.map((m, idx) => {
        const rawTier = m[1].trim();
        const rarityLabel = rawTier.charAt(0).toUpperCase() + rawTier.slice(1).toLowerCase();
        const bonusNum = parseInt(m[2], 10);
        const mult = mults[idx] ?? Math.pow(2, idx);
        const scaledRaw = basePrice * mult;
        const scaledPrice = idx === 0
            ? basePrice
            : (scaledRaw < 10 ? Math.round(scaledRaw) : (scaledRaw < 100 ? Math.max(5, Math.round(scaledRaw / 5) * 5) : Math.max(10, Math.round(scaledRaw / 10) * 10)));
        const suffix = `+${bonusNum}`;
        const desc = String(item.desc || '')
            .replace(/El bono es determinado por su rareza\.?/gi, `Bono por rareza: ${suffix}.`)
            .replace(/El bonificador depende de la rareza(?: de la \w+)?\.?/gi, `Bonificador: ${suffix}.`)
            .replace(/Este bonificador viene determinado por la rareza(?: del \w+)?\.?/gi, `Bonificador: ${suffix}.`)
            .replace(/\bBR\b/g, suffix);
        return {
            key: stripAccentsShop(`${rarityLabel}_${bonusNum}`).replace(/[^a-z0-9]+/g, '_'),
            label: `${rarityLabel} (${suffix})`,
            itemName: cleanBaseName.includes(suffix) ? cleanBaseName : `${cleanBaseName} (${suffix})`,
            rarity: rarityLabel,
            bonus: bonusNum,
            priceNum: scaledPrice,
            priceCoin: baseCoin,
            desc
        };
    });
}

function getActiveItemVariantIndex(item) {
    const variants = getItemVariants(item);
    if (variants.length <= 1) return -1;
    const raw = selectedVariantByItemId[item.id];
    const idx = Number.isInteger(raw) ? raw : 0;
    return idx >= 0 && idx < variants.length ? idx : 0;
}

function getActiveItemVariant(item) {
    const variants = getItemVariants(item);
    const idx = getActiveItemVariantIndex(item);
    return idx >= 0 ? variants[idx] : null;
}

function getDisplayPriceParts(item) {
    const activeVar = getActiveItemVariant(item);
    return {
        priceNum: activeVar ? (Number(activeVar.priceNum) || 0) : (Number(item.priceNum) || 0),
        priceCoin: activeVar ? (activeVar.priceCoin || item.priceCoin || 'po') : (item.priceCoin || 'po'),
        rarity: activeVar ? (activeVar.rarity || item.rarity || 'Común') : (item.rarity || 'Común'),
        name: activeVar ? (activeVar.itemName || item.name || '') : (item.name || ''),
        desc: activeVar ? (activeVar.desc !== undefined ? activeVar.desc : (item.desc || '')) : (item.desc || ''),
        category: item.category || '',
        image: item.image || null
    };
}

function buildCartPayloadFromItem(item) {
    const parts = getDisplayPriceParts(item);
    const effPC = getItemEffectivePC(item);
    return {
        name: parts.name,
        priceNum: parts.priceNum,
        priceCoin: parts.priceCoin,
        pricePC: effPC,
        priceFormatted: getItemEffectivePriceFormatted(item),
        rarity: parts.rarity,
        category: parts.category,
        desc: parts.desc,
        image: parts.image
    };
}

window.selectItemVariant = function(itemId, variantIdxStr, context = 'local') {
    const idx = Math.max(0, parseInt(variantIdxStr, 10) || 0);
    selectedVariantByItemId[itemId] = idx;
    if (context === 'global' && typeof window.performGlobalSearch === 'function') {
        window.performGlobalSearch();
    } else if (typeof window.rerenderCurrentVendorItems === 'function') {
        window.rerenderCurrentVendorItems();
    }
};

function getShopAuthHeaders(extra = {}) {
    const authToken = localStorage.getItem('authToken') || '';
    const headers = { ...extra };
    if (authToken) headers['x-auth-token'] = authToken;
    return headers;
}

const COIN_RATES = {
    ppt: 1000,
    po: 100,
    pe: 50,
    pp: 10,
    pc: 1
};

function getActivePlayer() {
    if (!isDM && selectedProfileId) {
        return playersData.find(p => p.id === selectedProfileId);
    }
    const filtered = (isDM && selectedGroupDM !== 'Todos') 
        ? playersData.filter(p => (p.group || 'Grupo Principal') === selectedGroupDM)
        : playersData;
    return filtered[0] || playersData[0] || null;
}

let currentVaultData = { ppt: 0, po: 0, pe: 0, pp: 0, pc: 0 };

function calculateVaultWealthPC() {
    return (Number(currentVaultData.ppt) || 0) * 1000 +
           (Number(currentVaultData.po) || 0) * 100 +
           (Number(currentVaultData.pe) || 0) * 50 +
           (Number(currentVaultData.pp) || 0) * 10 +
           (Number(currentVaultData.pc) || 0) * 1;
}

function calculatePlayerWealthPC(player) {
    if (!player || !player.money) return 0;
    return (Number(player.money.ppt) || 0) * 1000 +
           (Number(player.money.po) || 0) * 100 +
           (Number(player.money.pe) || 0) * 50 +
           (Number(player.money.pp) || 0) * 10 +
           (Number(player.money.pc) || 0) * 1;
}

function getItemEffectivePC(item) {
    const activeVar = getActiveItemVariant(item);
    const baseNum = Number(activeVar ? activeVar.priceNum : item.priceNum) || 0;
    const coinKey = (activeVar ? activeVar.priceCoin : item.priceCoin) || 'po';
    const rate = COIN_RATES[coinKey] || 100;
    const basePC = baseNum * rate;
    if (currentHaggleModifier === 0) return basePC;
    const modifiedPC = Math.round(basePC * (1 + currentHaggleModifier / 100));
    return Math.max(1, modifiedPC);
}

function breakdownPC(totalPC, preferredCoin = 'po') {
    if (totalPC <= 0) return [{ coin: preferredCoin || 'po', qty: 0 }];
    
    let rem = Math.round(totalPC);
    const result = [];
    
    // Platino (1000 pc)
    if (preferredCoin === 'ppt') {
        const ppt = Math.floor(rem / 1000);
        if (ppt > 0) {
            result.push({ coin: 'ppt', qty: ppt });
            rem %= 1000;
        }
    }
    
    // Oro (100 pc)
    if (preferredCoin === 'po' || preferredCoin === 'ppt' || rem >= 100) {
        const po = Math.floor(rem / 100);
        if (po > 0) {
            result.push({ coin: 'po', qty: po });
            rem %= 100;
        }
    } else if (preferredCoin === 'pe') {
        const pe = Math.floor(rem / 50);
        if (pe > 0) {
            result.push({ coin: 'pe', qty: pe });
            rem %= 50;
        }
    }
    
    // Plata (10 pc)
    if (preferredCoin !== 'pc' && rem >= 10) {
        const pp = Math.floor(rem / 10);
        if (pp > 0) {
            result.push({ coin: 'pp', qty: pp });
            rem %= 10;
        }
    }
    
    // Cobre restante
    if (rem > 0 || result.length === 0) {
        result.push({ coin: 'pc', qty: rem });
    }
    
    return result;
}

function formatPriceFromPC(totalPC, preferredCoin = 'po') {
    const list = breakdownPC(totalPC, preferredCoin);
    return list.map(c => `${c.qty} ${c.coin.toUpperCase()}`).join(', ');
}

function getItemEffectivePriceFormatted(item) {
    const activeVar = getActiveItemVariant(item);
    const pNum = activeVar ? activeVar.priceNum : item.priceNum;
    const pCoin = (activeVar ? activeVar.priceCoin : item.priceCoin) || 'po';
    if (currentHaggleModifier === 0) {
        return `${pNum} ${pCoin.toUpperCase()}`;
    }
    const effPC = getItemEffectivePC(item);
    return formatPriceFromPC(effPC, pCoin);
}

function getItemEffectivePrice(item) {
    return getItemEffectivePC(item);
}

function sortItems(itemsList, sortType) {
    const list = [...itemsList];
    if (sortType === 'price-asc') {
        list.sort((a, b) => getItemEffectivePC(a) - getItemEffectivePC(b));
    } else if (sortType === 'price-desc') {
        list.sort((a, b) => getItemEffectivePC(b) - getItemEffectivePC(a));
    } else if (sortType === 'name-asc') {
        list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    } else if (sortType === 'name-desc') {
        list.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
    }
    return list;
}

function filterAffordable(itemsList, isAffordableOnly) {
    if (!isAffordableOnly) return itemsList;
    const activePlayer = getActivePlayer();
    if (!activePlayer) return itemsList;
    const wealthPC = calculatePlayerWealthPC(activePlayer);
    return itemsList.filter(item => getItemEffectivePC(item) <= wealthPC);
}



// Formularios

const btnAddPlayer = document.getElementById('btn-add-player');

const formAddPlayer = document.getElementById('add-player-form');

const btnSaveNewPlayer = document.getElementById('save-new-player');

const btnCancelNewPlayer = document.getElementById('cancel-new-player');



const btnAddItem = document.getElementById('btn-add-item');

const formAddItem = document.getElementById('add-item-form');

const btnSaveNewItem = document.getElementById('save-new-item');

const btnCancelNewItem = document.getElementById('cancel-new-item');



// Import / Export

const btnExportPlayers = document.getElementById('btn-export-players');

const btnImportPlayers = document.getElementById('btn-import-players');

const fileImportPlayers = document.getElementById('file-import-players');



const btnExportShop = document.getElementById('btn-export-shop');

const btnImportShop = document.getElementById('btn-import-shop');

const fileImportShop = document.getElementById('file-import-shop');



let playersData = [];

let currentVendorKey = null;

let draggedVendorKey = null;



const isDM = localStorage.getItem('loginRole') === 'DM';
if (isDM && document.body) {
    document.body.classList.add('is-dm');
}

let selectedProfileId = localStorage.getItem('selectedProfileId') || localStorage.getItem('tienda_profile_id') || null;

let selectedGroupDM = 'Todos';



// -------------------------------------------------------------

// INICIALIZACIÓN Y CARGA DE DATOS

// -------------------------------------------------------------

async function init() {

    if (isDM) {
        document.body.classList.add('is-dm');
    } else {
        document.body.classList.remove('is-dm');
    }

    // Cargar modificador de regateo/descuento antes de renderizar para aplicar precios correctos desde el primer instante
    try {
        const hRes = await fetchWithTimeout(`/api/shop/haggle?t=${Date.now()}`, { credentials: 'include', timeout: 3000 });
        if (hRes.ok) {
            const hData = await hRes.json();
            if (hData && typeof hData.modifier === 'number') {
                currentHaggleModifier = hData.modifier;
            }
        }
    } catch(e) {}

    await loadPlayers();



    if (!isDM) {

        const addP = document.getElementById('btn-add-player');
        if (addP) addP.style.display = 'none';

        const expP = document.getElementById('btn-export-players');
        if (expP) expP.style.display = 'none';

        const impP = document.getElementById('btn-import-players');
        if (impP) impP.style.display = 'none';

        const rData = document.getElementById('reset-data');
        if (rData) rData.style.display = 'none';

        const addI = document.getElementById('btn-add-item');
        if (addI) addI.style.display = 'none';

        const hubActions = document.querySelector('.hub-actions');
        if(hubActions) hubActions.style.display = 'none';

        const haggleBar = document.getElementById('dm-haggle-bar');
        if(haggleBar) haggleBar.style.display = 'none';

        // Change subtitle for players

        const subtitle = document.querySelector('.subtitle');

        if(subtitle) subtitle.textContent = 'Bienvenido Aventurero, elige sabiamente';

        

        // Hide "Fichas de Jugadores" title in sidebar

        const sidebarTitle = document.querySelector('.sidebar h2');

        if(sidebarTitle) sidebarTitle.textContent = 'Tu Cesta Mágica';

        

        if (!selectedProfileId) {

            showProfileSelector();

        }

    }

    await loadShop();

    renderVendors();

    setupVendorNavigation();

    setupAddPlayerForm();

    setupAddItemForm();

    setupImportExport();

    setupSellRequestsUI();

    btnReset.addEventListener('click', resetAllData);

    await loadSellRequests();



    // Conectar WebSockets para actualizaciones en tiempo real

    const socketAuthToken = localStorage.getItem('authToken') || '';
    const socket = io({ auth: { token: socketAuthToken } });

    socket.on('connect', () => {
        if (socketAuthToken) {
            socket.emit('auth_sync', { token: socketAuthToken });
        }
        loadSellRequests();
    });

    let updateTimeout;

    socket.on('update', () => {

        clearTimeout(updateTimeout);

        updateTimeout = setTimeout(() => {

            loadPlayers();

            loadShop(); // Recargar la tienda si hay cambios

        }, 300);

    });

    socket.on('sell_requests_updated', (list) => {
        if (Array.isArray(list)) {
            sellRequestsData = list;
            renderDmSellRequestsBar();
            const overlay = document.getElementById('sell-requests-overlay');
            if (overlay && overlay.classList.contains('active') && !isFocusInsideElement('sell-requests-modal-body')) {
                renderSellRequestsModal();
            }
            if (currentShopMode === 'sell' && !isFocusInsideElement('sell-container')) {
                renderSellInventory();
            }
        }
    });

    socket.on('sell_request_created', (reqItem) => {
        if (isDM && reqItem) {
            showNotification(`⚖️ ${reqItem.playerName} solicita vender ${reqItem.itemQty}x ${reqItem.itemName} por ${reqItem.priceFormatted}`);
        }
    });

    socket.on('sell_request_resolved', (payload) => {
        if (!payload || !payload.request) return;
        const reqItem = payload.request;
        const activePlayer = getActivePlayer();
        if (!isDM && activePlayer && reqItem.playerId === activePlayer.id) {
            if (payload.action === 'approved') {
                loadPlayers();
                showNotification(`✅ ¡Venta aceptada! Recibes +${reqItem.finalPriceFormatted || reqItem.priceFormatted}`);
                if (audioCoin) {
                    audioCoin.currentTime = 0;
                    audioCoin.volume = 0.5;
                    audioCoin.play().catch(() => {});
                }
                if (window.confetti) {
                    confetti({
                        particleCount: 80,
                        spread: 60,
                        origin: { y: 0.7 },
                        colors: ['#2ecc71', '#f1c40f', '#d4af37']
                    });
                }
            } else if (payload.action === 'rejected') {
                const reasonSuffix = reqItem.rejectReason ? `: ${reqItem.rejectReason}` : '';
                showNotification(`❌ El DM rechazó la venta de ${reqItem.itemName}${reasonSuffix}`);
            }
        }
    });



    function performGlobalSearch() {

        const term = globalSearchInput ? globalSearchInput.value.toLowerCase().trim() : '';

        const catFilter = globalFilterCategory ? globalFilterCategory.value.toLowerCase() : '';

        const rarityFilter = globalFilterRarity ? globalFilterRarity.value.toLowerCase() : '';

        

        if (term === '' && catFilter === '' && rarityFilter === '') {

            vendorsContainer.style.display = ''; 

            globalSearchResults.style.display = 'none';

            globalSearchResults.innerHTML = '';

            return;

        }



        vendorsContainer.style.display = 'none';

        globalSearchResults.style.display = 'grid';



        let matchedItems = [];

        for (const vKey in shopData) {

            const vendor = shopData[vKey];

            vendor.items.forEach(item => {

                const cat = (item.category || '').toLowerCase();

                const name = (item.name || '').toLowerCase();

                const desc = (item.desc || '').toLowerCase();
                const variants = getItemVariants(item);
                const matchesTerm = term === '' || cat.includes(term) || name.includes(term) || desc.includes(term) ||
                    variants.some(v => (v.itemName || '').toLowerCase().includes(term) || (v.desc || '').toLowerCase().includes(term));

                const matchesCat = catFilter === '' || cat === catFilter;

                const targetRarityTier = normalizeRarityTier(rarityFilter);
                let matchesRarity = targetRarityTier === '';
                if (!matchesRarity) {
                    if (variants.length > 1) {
                        const matchVarIdx = variants.findIndex(v => normalizeRarityTier(v.rarity) === targetRarityTier);
                        if (matchVarIdx !== -1) {
                            matchesRarity = true;
                            selectedVariantByItemId[item.id] = matchVarIdx;
                        }
                    } else {
                        matchesRarity = normalizeRarityTier(item.rarity || 'común') === targetRarityTier;
                    }
                }

                if (matchesTerm && matchesCat && matchesRarity) {

                    matchedItems.push({ ...item, vendorKey: vKey, vendorName: vendor.name });

                }

            });

        }

        matchedItems = filterAffordable(matchedItems, filterOnlyAffordableGlobal);
        matchedItems = sortItems(matchedItems, globalSort ? globalSort.value : 'default');
        renderGlobalItems(matchedItems);

    }

    window.performGlobalSearch = performGlobalSearch;

    if (globalSearchInput) {

        globalSearchInput.addEventListener('input', performGlobalSearch);

    }

    if (globalFilterCategory) {

        globalFilterCategory.addEventListener('change', performGlobalSearch);

    }

    if (globalFilterRarity) {

        globalFilterRarity.addEventListener('change', performGlobalSearch);

    }

    if (globalSort) {
        globalSort.addEventListener('change', performGlobalSearch);
    }

    if (btnAffordableGlobal) {
        btnAffordableGlobal.addEventListener('click', () => {
            filterOnlyAffordableGlobal = !filterOnlyAffordableGlobal;
            btnAffordableGlobal.classList.toggle('filter-active', filterOnlyAffordableGlobal);
            performGlobalSearch();
        });
    }

    function performLocalSearch() {

        if(!currentVendorKey || !shopData[currentVendorKey]) return;

        

        const term = localSearchInput ? localSearchInput.value.toLowerCase().trim() : '';

        const catFilter = localFilterCategory ? localFilterCategory.value.toLowerCase() : '';

        const rarityFilter = localFilterRarity ? localFilterRarity.value.toLowerCase() : '';

        

        const items = shopData[currentVendorKey].items;

        

        if(term === '' && catFilter === '' && rarityFilter === '') {

            let res = filterAffordable(items, filterOnlyAffordableLocal);
            res = sortItems(res, localSort ? localSort.value : 'default');
            renderItems(res);

            return;

        }

        

        let filtered = items.filter(item => {

            const cat = (item.category || '').toLowerCase();

            const name = (item.name || '').toLowerCase();

            const desc = (item.desc || '').toLowerCase();

            const variants = getItemVariants(item);
            const matchesTerm = term === '' || cat.includes(term) || name.includes(term) || desc.includes(term) ||
                variants.some(v => (v.itemName || '').toLowerCase().includes(term) || (v.desc || '').toLowerCase().includes(term));

            const matchesCat = catFilter === '' || cat === catFilter;

            const targetRarityTier = normalizeRarityTier(rarityFilter);
            let matchesRarity = targetRarityTier === '';
            if (!matchesRarity) {
                if (variants.length > 1) {
                    const matchVarIdx = variants.findIndex(v => normalizeRarityTier(v.rarity) === targetRarityTier);
                    if (matchVarIdx !== -1) {
                        matchesRarity = true;
                        selectedVariantByItemId[item.id] = matchVarIdx;
                    }
                } else {
                    matchesRarity = normalizeRarityTier(item.rarity || 'común') === targetRarityTier;
                }
            }

            return matchesTerm && matchesCat && matchesRarity;

        });

        filtered = filterAffordable(filtered, filterOnlyAffordableLocal);
        filtered = sortItems(filtered, localSort ? localSort.value : 'default');
        renderItems(filtered);

    }

    window.performLocalSearch = performLocalSearch;

    if (localSearchInput) {

        localSearchInput.addEventListener('input', performLocalSearch);

    }

    if (localFilterCategory) {

        localFilterCategory.addEventListener('change', performLocalSearch);

    }

    if (localFilterRarity) {

        localFilterRarity.addEventListener('change', performLocalSearch);

    }

    if (localSort) {
        localSort.addEventListener('change', performLocalSearch);
    }

    if (btnAffordableLocal) {
        btnAffordableLocal.addEventListener('click', () => {
            filterOnlyAffordableLocal = !filterOnlyAffordableLocal;
            btnAffordableLocal.classList.toggle('filter-active', filterOnlyAffordableLocal);
            performLocalSearch();
        });
    }

        socket.on('shop_alert', (data) => {
        if (isDM && data) {
            if (data.type === 'buy') {
                showNotification(`🛒 ${data.playerName} compró: ${data.itemsSummary} (${data.costFormatted})${data.payWithVault ? ' [Cofre Común]' : ''}`);
            } else if (data.type === 'sell') {
                showNotification(`💰 ${data.playerName} vendió: ${data.qty}x ${data.itemName} (+${data.earnedFormatted})`);
            }
        }
    });

setupHaggleBar();

    socket.on('shop_haggle_sync', (data) => {
        if (data && typeof data.modifier === 'number') {
            currentHaggleModifier = data.modifier;
            updateHaggleButtonsUI();
            refreshShopPrices();
        }
    });

    socket.on('shop_haggle', (data) => {
        if (data && typeof data.modifier === 'number') {
            currentHaggleModifier = data.modifier;
            updateHaggleButtonsUI();
            refreshShopPrices();
            showNotification(`Precios modificados por el DM: ${data.modifier > 0 ? '+' : ''}${data.modifier}%`);
        }
    });

    fetch('/api/shop/haggle').then(r => r.json()).then(d => {
        if (d && typeof d.modifier === 'number') {
            currentHaggleModifier = d.modifier;
            updateHaggleButtonsUI();
            refreshShopPrices();
        }
    }).catch(e => {});

}



// Old exchange logic removed. Bank logic will be added below.



async function fetchWithTimeout(url, options = {}) {

    const { timeout = 3000 } = options;

    const controller = new AbortController();

    const id = setTimeout(() => controller.abort(), timeout);

    const fetchOptions = { cache: 'no-store', ...options, signal: controller.signal };

    const response = await fetch(url, fetchOptions);

    clearTimeout(id);

    return response;

}



async function loadPlayers() {

    try {

        const response = await fetchWithTimeout(`/api/players?t=${Date.now()}`, { credentials: 'include', timeout: 3000 });

        if (response.ok) {

            playersData = await response.json();

            // Guardamos un caché local por si acaso

            try { await localforage.setItem('dnd_players_data', playersData); } catch(e) { console.warn("Error saving cache", e); }

        } else {

            throw new Error("Backend not responding");

        }

    } catch (error) {

        console.warn("Backend no disponible. Cargando datos locales...", error);

        // Si el backend no está (o da error), usamos la lógica anterior:

        // Priorizamos defaultPlayers (archivo) y combinamos la cesta de cache

        let basePlayers = JSON.parse(JSON.stringify(defaultPlayers));

        const saved = await localforage.getItem('dnd_players_data');

        if (saved) {

            try { 

                const cachedPlayers = typeof saved === 'string' ? JSON.parse(saved) : saved;

                basePlayers = basePlayers.map(bp => {

                    const cached = cachedPlayers.find(cp => cp.id === bp.id);

                    if (cached) bp.cart = cached.cart || [];

                    return bp;

                });

            } catch(e) {}

        }

        playersData = basePlayers;

    }

    

    playersData.forEach(p => {

        if(!p.raza) p.raza = "";

        if(!p.clase) p.clase = "";

        if(!p.ca) p.ca = 10;

        if(!p.armas) p.armas = [];

        if(!p.equipamiento) p.equipamiento = [];

        if(!p.inventory) p.inventory = [];

        if(!p.cart) p.cart = [];

        if(!p.money) p.money = { ppt: 0, po: 0, pe: 0, pp: 0, pc: 0 };



        // Migración de strings a {name, qty}

        ['armas', 'equipamiento', 'inventory'].forEach(list => {

            if(p[list].length > 0 && typeof p[list][0] === 'string') {

                const newList = [];

                p[list].forEach(itemName => {

                    const existing = newList.find(i => i.name === itemName);

                    if(existing) existing.qty++;

                    else newList.push({name: itemName, qty: 1});

                });

                p[list] = newList;

            }

        });

    });

    renderPlayers();

    if (currentShopMode === 'sell' && !isFocusInsideElement('sell-container')) {
        renderSellInventory();
    }

}



async function savePlayers() {
    // Intentar guardar en backend de forma atómica
    try {
        const res = await fetch('/api/players', {
            method: 'PUT',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(playersData)
        });
        if (res.status === 401 || res.status === 403) {
            // Si no es DM, guardar solo el perfil seleccionado individualmente
            if (selectedProfileId) {
                const currentPlayer = playersData.find(p => p.id === selectedProfileId);
                if (currentPlayer) {
                    await fetch(`/api/players/${currentPlayer.id}`, {
                        method: 'PUT',
                        credentials: 'include',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(currentPlayer)
                    });
                }
            }
        }
    } catch (e) {
        console.warn("No se pudo guardar en el backend. Guardando localmente...", e);
    }
    try { await localforage.setItem('dnd_players_data', playersData); } catch(e) { console.warn("Error saving cache", e); }

}



async function loadShop() {

    try {

        const response = await fetchWithTimeout(`/api/shop?t=${Date.now()}`, { credentials: 'include', timeout: 3000 });

        if (response.ok) {

            const backendShop = await response.json();

            if (Object.keys(backendShop).length > 0) {

                shopData = backendShop;

                

                // --- INICIO RECUPERACIÓN ---

                try {

                    const savedShop = await localforage.getItem('dnd_shop_data');

                    if (savedShop) {

                        let parsed = typeof savedShop === 'string' ? JSON.parse(savedShop) : savedShop; 

                        let recovered = false;

                        for (let vKey in shopData) {

                            if (parsed[vKey] && parsed[vKey].name) {

                                if (shopData[vKey].name !== parsed[vKey].name || shopData[vKey].title !== parsed[vKey].title) {

                                    shopData[vKey].name = parsed[vKey].name;

                                    shopData[vKey].title = parsed[vKey].title;

                                    if (parsed[vKey].image) shopData[vKey].image = parsed[vKey].image;

                                    recovered = true;

                                }

                            }

                        }

                        if (recovered) {

                            console.log("Recuperados nombres de vendedores desde la cach local.");

                            saveShop();

                        }

                    }

                } catch(e) { console.error("Error en recuperacin", e); }

                // --- FIN RECUPERACIÓN ---

            }

        }

    } catch (e) {

        console.warn("Backend de tienda no disponible. Cargando de local...", e);

        // Clón de seguridad del data.js

        let freshShop = JSON.parse(JSON.stringify(shopData));



        const savedShop = await localforage.getItem('dnd_shop_data');

        if (savedShop) {

            try { 

                let parsed = typeof savedShop === 'string' ? JSON.parse(savedShop) : savedShop; 

                // Sincronización dinámica: integrar nuevos vendedores y actualizar objetos/precios desde data.js (Excel)

                for (let vKey in freshShop) {

                    if (!parsed[vKey]) {

                        parsed[vKey] = freshShop[vKey];

                    } else {

                        freshShop[vKey].items.forEach(freshItem => {

                            const exists = parsed[vKey].items.find(i => i.id === freshItem.id || i.name === freshItem.name);

                            const movedElsewhere = !exists && freshItem.id && Object.keys(parsed).some(otherKey =>
                                otherKey !== vKey && Array.isArray(parsed[otherKey]?.items) && parsed[otherKey].items.some(i => i.id === freshItem.id)
                            );

                            if (!exists) {

                                if (!movedElsewhere) {

                                    parsed[vKey].items.push(freshItem);

                                }

                            } else {

                                // Actualizar propiedades para reflejar los cambios hechos en el Excel (precios, descripción, etc)

                                exists.priceNum = freshItem.priceNum;

                                exists.priceCoin = freshItem.priceCoin;

                                exists.rarity = freshItem.rarity;

                                exists.desc = freshItem.desc;

                                if (Array.isArray(freshItem.variants) && freshItem.variants.length > 0) {
                                    exists.variants = freshItem.variants;
                                }

                                if (freshItem.image) exists.image = freshItem.image;

                            }

                        });

                    }

                }

                shopData = parsed;

            } 

            catch(err) { console.warn("Error cargando shop data", err); }

        }

    }

    

    // Migración de tienda a sistema multi-divisa

    for(const key in shopData) {

        shopData[key].items.forEach(item => {

            if(item.price !== undefined && item.priceNum === undefined) {

                item.priceNum = parseInt(item.price) || 0;

                item.priceCoin = "po";

                delete item.price;

            }

        });

    }

    

    renderVendors();

    populateCategoryFilters();

    if (currentVendorKey && shopData[currentVendorKey]) {

        openShop(currentVendorKey, true);

    } else if (!currentVendorKey && typeof window.performGlobalSearch === 'function') {

        const hasGlobalFilter = (globalSearchInput && globalSearchInput.value.trim() !== '') ||

            (globalFilterCategory && globalFilterCategory.value !== '') ||

            (globalFilterRarity && globalFilterRarity.value !== '');

        if (hasGlobalFilter) window.performGlobalSearch();

    }

}



async function saveShop() {

    try { await localforage.setItem('dnd_shop_data', shopData); } catch(e) { console.warn("Error saving shop cache", e); }

    

    if (isDM) {

        try {

            const res = await fetch(`/api/shop`, {

                method: 'POST',

                credentials: 'include',

                headers: { 'Content-Type': 'application/json' },

                body: JSON.stringify(shopData)

            });

            if (res.status === 401 || res.status === 403) {

                alert("Tu sesin de DM ha caducado. Vuelve a iniciar sesin en la app de fichas para guardar los cambios.");

            } else if (!res.ok) {

                alert("Error al guardar la tienda en el servidor.");

            }

        } catch (e) {

            console.warn("No se pudo sincronizar la tienda con el backend.");

        }

    }

}



async function resetAllData() {

    if(confirm("¿Estás seguro de que quieres reiniciar TODO? (Perderás personajes creados y objetos nuevos)")) {

        await localforage.removeItem('dnd_players_data');

        await localforage.removeItem('dnd_shop_data');

        location.reload();

    }

}



// -------------------------------------------------------------

// SUBIDA DE IMGENES AL SERVIDOR

// -------------------------------------------------------------

function uploadImage(file, folder, callback) {

    const reader = new FileReader();

    reader.onload = async (e) => {

        const base64data = e.target.result;

        try {

            const authToken = localStorage.getItem('authToken') || '';
            const uploadHeaders = { 'Content-Type': 'application/json' };
            if (authToken) uploadHeaders['x-auth-token'] = authToken;
            const response = await fetch('/api/tienda/upload', {

                method: 'POST',

                credentials: 'include',

                headers: uploadHeaders,

                body: JSON.stringify({

                    folder: folder,

                    filename: file.name,

                    data: base64data

                })

            });

            if (response.ok) {

                const result = await response.json();

                if (result.success) {

                    callback(result.path);

                    return;

                }

            }

            // Fallback si falla

            callback(folder + '/' + file.name);

        } catch (err) {

            console.error("Upload error", err);

            // Fallback

            callback(folder + '/' + file.name);

        }

    };

    reader.readAsDataURL(file);

}



// -------------------------------------------------------------

// IMPORTACIÓN / EXPORTACIN DE JSON

// -------------------------------------------------------------

function setupImportExport() {

    btnExportPlayers.addEventListener('click', () => downloadJSON(playersData, 'players.json'));

    btnImportPlayers.addEventListener('click', () => fileImportPlayers.click());

    fileImportPlayers.addEventListener('change', (e) => {

        handleJSONImport(e, (data) => {

            playersData = data;

            savePlayers();

            renderPlayers();

            alert("Jugadores importados con éxito.");

            location.reload(); // Para forzar migración

        });

    });



    btnExportShop.addEventListener('click', () => downloadJSON(shopData, 'tienda.json'));

    btnImportShop.addEventListener('click', () => fileImportShop.click());

    fileImportShop.addEventListener('change', (e) => {

        handleJSONImport(e, (data) => {

            shopData = data;

            saveShop();

            if(currentVendorKey) openShop(currentVendorKey);

            alert("Tienda importada con éxito.");

            location.reload();

        });

    });

}



function downloadJSON(data, filename) {

    const blob = new Blob([JSON.stringify(data, null, 4)], { type: 'application/json' });

    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');

    a.href = url;

    a.download = filename;

    document.body.appendChild(a);

    a.click();

    document.body.removeChild(a);

    URL.revokeObjectURL(url);

}



function handleJSONImport(event, callback) {

    const file = event.target.files[0];

    if (!file) return;



    const reader = new FileReader();

    reader.onload = (e) => {

        try {

            const data = JSON.parse(e.target.result);

            callback(data);

        } catch (err) {

            alert("El archivo no es un JSON válido.");

        }

    };

    reader.readAsText(file);

    event.target.value = '';

}



// -------------------------------------------------------------

// NAVEGACIÓN Y AADIR OBJETOS (TIENDA)

// -------------------------------------------------------------

function setupVendorNavigation() {

    btnBack.addEventListener('click', () => {

        currentVendorKey = null;

        activeRenderedVendorKey = null;

        exitBulkSelectMode(false);

        shopView.classList.remove('active');

        hubView.classList.add('active');

        formAddItem.classList.add('hidden');

        if (localSearchInput) localSearchInput.value = '';

        if (localFilterCategory) localFilterCategory.value = '';

        if (localFilterRarity) localFilterRarity.value = '';

        renderVendors(); // Refrescar por si cambiamos nombre

    });



    const btnAddVendor = document.getElementById('btn-add-vendor');

    if (btnAddVendor) {

        btnAddVendor.addEventListener('click', () => {

            const newKey = 'v_' + Date.now();

            shopData[newKey] = {

                name: "Nuevo Vendedor",

                title: "Especialidad",

                image: "",

                items: []

            };

            saveShop();

            renderVendors();

            

            setTimeout(() => {

                window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });

            }, 100);

        });

    }

}





function populateCategoryFilters() {

    const categories = new Set();

    Object.values(shopData).forEach(vendor => {

        vendor.items.forEach(item => {

            if (item.category) categories.add(item.category);

        });

    });

    const catArray = Array.from(categories).sort();

    

    const optionsHtml = '<option value="">Todas las Categoras</option>' + catArray.map(c => `<option value="${c}">${c}</option>`).join('');

    

    if (globalFilterCategory) {

        const currentGlobal = globalFilterCategory.value;

        globalFilterCategory.innerHTML = optionsHtml;

        globalFilterCategory.value = currentGlobal;

    }

}



function renderVendors() {

    const vendorsContainer = document.getElementById('vendors-container');

    if (!vendorsContainer) return;

    vendorsContainer.innerHTML = '';



    const sortedKeys = Object.keys(shopData).sort((a, b) => {

        const aBlocked = shopData[a].isBlocked ? 1 : 0;

        const bBlocked = shopData[b].isBlocked ? 1 : 0;

        return aBlocked - bBlocked;

    });



    sortedKeys.forEach(key => {

        const vendor = shopData[key];

        const card = document.createElement('div');

        card.className = 'vendor-card';

        card.dataset.vendor = key;

        

        let imageUrl = vendor.image;

        if (!imageUrl) {

            imageUrl = `Fotos vendedores/${vendor.name}.png`;
        }

        let isBlocked = vendor.isBlocked;
        let blockedStyle = isBlocked ? 'filter: grayscale(100%); opacity: 0.6;' : '';
        let blockedLabel = isBlocked ? '<div style="position:absolute; top:50%; left:50%; transform:translate(-50%, -50%); background:rgba(0,0,0,0.8); color:#e74c3c; padding:10px 20px; font-weight:bold; font-family:Cinzel; font-size:1.5em; border:2px solid #e74c3c; border-radius:5px; z-index:5; text-align:center; white-space:nowrap; pointer-events:none;">Cerrado</div>' : '';

        if (!isDM && isBlocked) {
            card.style.pointerEvents = 'none';
        }

        let editImgBtn = isDM ? `
            <button class="btn-edit-img" onclick="event.stopPropagation(); promptVendorImage('${key}')" title="Cambiar foto">📷</button>
            <button class="btn-edit-img" style="right: 35px;" onclick="event.stopPropagation(); removeVendorImage('${key}', event)" title="Quitar foto">🗑️</button>
        ` : '';
        let deleteBtn = isDM ? `<button class="btn-delete-vendor" onclick="event.stopPropagation(); deleteVendor('${key}')" title="Eliminar Vendedor">🗑️</button>` : '';
        let blockBtn = isDM ? `<button class="btn-block-vendor" onclick="event.stopPropagation(); toggleVendorBlock('${key}')" title="${isBlocked ? 'Desbloquear Vendedor' : 'Bloquear Vendedor'}">${isBlocked ? '🔓' : '🔒'}</button>` : '';

        card.innerHTML = `
            <div style="position:relative;">
                <div style="position:relative; transition: all 0.3s; ${blockedStyle}">
                    <img src="${imageUrl}" alt="${vendor.name}" draggable="false" onerror="this.src='https://via.placeholder.com/300x400?text=Sin+Imagen'">
                    ${blockedLabel}
                </div>
                ${editImgBtn}
                ${deleteBtn}
                ${blockBtn}
            </div>
            <div class="vendor-info" style="${blockedStyle}">
                <h3 ${isDM ? 'contenteditable="true"' : ''} onblur="updateVendorField('${key}', 'name', this)" onclick="if(this.isContentEditable) event.stopPropagation();">${vendor.name}</h3>
                <p ${isDM ? 'contenteditable="true"' : ''} onblur="updateVendorField('${key}', 'title', this)" onclick="if(this.isContentEditable) event.stopPropagation();">${vendor.title}</p>
            </div>
        `;

        if (isDM) {
            card.draggable = true;
            card.addEventListener('dragstart', (e) => {
                if (document.activeElement && document.activeElement.getAttribute('contenteditable') === 'true') {
                    e.preventDefault();
                    return;
                }
                draggedVendorKey = key;
                e.dataTransfer.effectAllowed = 'move';
                setTimeout(() => card.classList.add('dragging-vendor'), 0);
            });
            card.addEventListener('dragend', () => {
                card.classList.remove('dragging-vendor');
                draggedVendorKey = null;
                document.querySelectorAll('.vendor-card').forEach(c => c.classList.remove('drag-over-vendor'));
            });
            card.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (draggedVendorKey && draggedVendorKey !== key) {
                    card.classList.add('drag-over-vendor');
                }
            });
            card.addEventListener('dragleave', () => {
                card.classList.remove('drag-over-vendor');
            });
            card.addEventListener('drop', (e) => {
                e.preventDefault();
                card.classList.remove('drag-over-vendor');
                if (draggedVendorKey && draggedVendorKey !== key) {
                    reorderVendors(draggedVendorKey, key);
                }
            });
        }

        card.addEventListener('click', (e) => {
            if (e.target.tagName === 'H3' || e.target.tagName === 'P' || e.target.tagName === 'BUTTON') return;
            currentVendorKey = key;
            openShop(currentVendorKey);
        });

        vendorsContainer.appendChild(card);
    });
}

// Botón Volver Arriba
const btnScrollTop = document.getElementById('btn-scroll-top');
if (btnScrollTop) {
    window.addEventListener('scroll', () => {
        if (window.scrollY > 300) {
            btnScrollTop.style.display = 'flex';
        } else {
            btnScrollTop.style.display = 'none';
        }
    });

    btnScrollTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}
function reorderVendors(draggedKey, targetKey) {
    const keys = Object.keys(shopData);
    const draggedIndex = keys.indexOf(draggedKey);
    const targetIndex = keys.indexOf(targetKey);
    
    if (draggedIndex === -1 || targetIndex === -1) return;

    keys.splice(draggedIndex, 1);
    
    // Splice draggedKey before the current index of targetKey
    const newTargetIndex = keys.indexOf(targetKey);
    
    // Si queremos que se coloque *después* si arrastramos hacia la derecha, o *antes* si hacia la izquierda:
    // Por simplicidad de UX, splice lo inserta *antes* del target.
    keys.splice(newTargetIndex, 0, draggedKey);

    const newShopData = {};
    keys.forEach(k => {
        newShopData[k] = shopData[k];
    });

    shopData = newShopData;
    saveShop();
    renderVendors();
}

window.promptVendorImage = function(key) {
    if(!isDM) return;
    
    let input = document.getElementById('global-image-picker');
    if (!input) {
        input = document.createElement('input');
        input.type = 'file';
        input.id = 'global-image-picker';
        input.accept = 'image/*';
        input.style.display = 'none';
        document.body.appendChild(input);
    }
    
    input.value = '';
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (file) {
            uploadImage(file, 'Fotos vendedores', (path) => {
                const finalPath = prompt("Confirma la ruta de la imagen del vendedor:", path);
                if (finalPath !== null) {
                    let cleanPath = finalPath.trim().split('?')[0];
                    shopData[key].image = cleanPath + "?v=" + Date.now();
                    saveShop();
                    renderVendors();
                    if (currentVendorKey === key) openShop(key);
                }
            });
        }
    };
    
    input.click();
};

window.removeVendorImage = function(key, event) {
    if(event) event.stopPropagation();
    if(!isDM) return;
    if(confirm("¿Quitar esta imagen del vendedor?")) {
        shopData[key].image = '';
        saveShop();
        renderVendors();
        if (currentVendorKey === key) openShop(key);
    }
};

window.deleteVendor = function(key) {
    if(!isDM) return;
    if(confirm(`¿Estás seguro de que quieres eliminar a ${shopData[key].name} y toda su tienda permanentemente?`)) {
        delete shopData[key];
        saveShop();
        renderVendors();
    }
};

window.toggleVendorBlock = function(key) {
    if(!isDM) return;
    shopData[key].isBlocked = !shopData[key].isBlocked;
    saveShop();
    renderVendors();
};

window.updateVendorField = function(key, field, element) {
    if(!isDM) return;
    const val = element.innerText.trim();
    shopData[key][field] = val;
    saveShop();
    
    if (field === 'name' && !shopData[key].image) {
        renderVendors();
    }
};

function openShop(vendorKey, preserveFilters = false) {
    const vendor = shopData[vendorKey];
    if(!vendor) return;

    const keepState = Boolean(preserveFilters && activeRenderedVendorKey === vendorKey);
    activeRenderedVendorKey = vendorKey;

    shopNameEl.textContent = vendor.name;
    if (isDM) {
        shopNameEl.setAttribute('contenteditable', 'true');
        shopNameEl.onblur = () => { updateVendorField(vendorKey, 'name', shopNameEl); };
    } else {
        shopNameEl.removeAttribute('contenteditable');
        shopNameEl.onblur = null;
    }

    shopDescEl.textContent = vendor.title;
    if (isDM) {
        shopDescEl.setAttribute('contenteditable', 'true');
        shopDescEl.onblur = () => { updateVendorField(vendorKey, 'title', shopDescEl); };
    } else {
        shopDescEl.removeAttribute('contenteditable');
        shopDescEl.onblur = null;
    }

    let imageUrl = vendor.image;
    if (!imageUrl) {
        imageUrl = `Fotos vendedores/${vendor.name}.png`;
    }
    const imgContainer = document.getElementById('shop-img-container');
    if (imgContainer) {
        imgContainer.innerHTML = `
            <div style="position:relative; width: 60px; height: 60px; border-radius: 50%; overflow: hidden; border: 2px solid var(--gold);">
                <img src="${imageUrl}" alt="${vendor.name}" title="Haz clic para ver retrato completo" style="width: 100%; height: 100%; object-fit: cover; object-position: center top; cursor: zoom-in;" onerror="this.dataset.broken='1'; this.src='https://via.placeholder.com/60x60?text=?'">
                ${isDM ? `<button class="btn-edit-img" style="position:absolute; bottom:0; right:0; padding:2px; font-size:10px;" onclick="event.stopPropagation(); promptVendorImage('${vendorKey}')" title="Cambiar foto">📷</button>
                          <button class="btn-edit-img" style="position:absolute; bottom:0; right:20px; padding:2px; font-size:10px;" onclick="removeVendorImage('${vendorKey}', event)" title="Quitar foto">🗑️</button>` : ''}
            </div>
        `;
        const headerVendorImg = imgContainer.querySelector('img');
        if (headerVendorImg) {
            headerVendorImg.addEventListener('click', (e) => {
                if (headerVendorImg.dataset.broken === '1') return;
                e.stopPropagation();
                openImageLightbox(imageUrl, vendor.name, vendor.title);
            });
        }
    }

    const prevLocalSearch = keepState && localSearchInput ? localSearchInput.value : '';
    const prevLocalCat = keepState && localFilterCategory ? localFilterCategory.value : '';
    const prevLocalRarity = keepState && localFilterRarity ? localFilterRarity.value : '';

    if (localSearchInput) localSearchInput.value = prevLocalSearch;

    let hasCategory = false;
    if (vendor.items && vendor.items.length > 0) {
        hasCategory = vendor.items.some(item => item.category && item.category.trim() !== '');
    }

    if (localFilterCategory) {
        if (hasCategory) {
            const vendorCategories = new Set();
            vendor.items.forEach(item => {
                if (item.category && item.category.trim() !== '') vendorCategories.add(item.category);
            });
            const catArray = Array.from(vendorCategories).sort();
            localFilterCategory.innerHTML = '<option value="">Todas las Categoras</option>' + catArray.map(c => `<option value="${c}">${c}</option>`).join('');
            localFilterCategory.value = (keepState && vendorCategories.has(prevLocalCat)) ? prevLocalCat : '';
        } else {
            localFilterCategory.value = '';
        }
        localFilterCategory.style.display = hasCategory ? '' : 'none';
    }
    if (localFilterRarity) {
        localFilterRarity.value = (keepState && hasCategory) ? prevLocalRarity : '';
        localFilterRarity.style.display = hasCategory ? '' : 'none';
    }

    if (keepState) {
        const validIds = new Set((vendor.items || []).map(it => it.id));
        Array.from(selectedBulkItemIds).forEach(id => {
            if (!validIds.has(id)) selectedBulkItemIds.delete(id);
        });
        updateBulkTransferBar();
        if (typeof window.performLocalSearch === 'function') window.performLocalSearch();
        else renderItems(vendor.items);
    } else {
        exitBulkSelectMode(false);
        renderItems(vendor.items);
    }

    hubView.classList.remove('active');
    shopView.classList.add('active');
    if (!keepState) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

function openShopAndScroll(vendorKey, itemId) {
    currentVendorKey = vendorKey;
    if (globalSearchInput) globalSearchInput.value = '';
    vendorsContainer.style.display = '';
    globalSearchResults.style.display = 'none';
    
    openShop(currentVendorKey);
    setTimeout(() => {
        const el = document.getElementById('item-' + itemId);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el.style.boxShadow = '0 0 15px var(--gold)';
            setTimeout(() => { el.style.boxShadow = ''; }, 3000);
        }
    }, 100);
}

function setupAddItemForm() {
    btnAddItem.addEventListener('click', () => formAddItem.classList.remove('hidden'));
    btnCancelNewItem.addEventListener('click', () => formAddItem.classList.add('hidden'));

    const btnBrowse = document.getElementById('btn-browse-new-item-image');
    const fileInput = document.getElementById('file-new-item-image');
    const imageInput = document.getElementById('new-item-image');
    
    if (btnBrowse && fileInput && imageInput) {
        btnBrowse.addEventListener('click', () => fileInput.click());

        fileInput.addEventListener('change', (e) => {

            if (e.target.files && e.target.files[0]) {

                uploadImage(e.target.files[0], 'Fotos', (path) => {

                    imageInput.value = path + '?v=' + Date.now();

                });

            }

            fileInput.value = '';

        });

    }



    btnSaveNewItem.addEventListener('click', () => {

        const name = document.getElementById('new-item-name').value;

        const priceNum = document.getElementById('new-item-price').value;

        const priceCoin = document.getElementById('new-item-coin').value || 'po';

        const rarity = document.getElementById('new-item-rarity').value;

        const categoryEl = document.getElementById('new-item-category');

        const category = categoryEl ? categoryEl.value : '';

        const image = document.getElementById('new-item-image').value;

        const desc = document.getElementById('new-item-desc').value;



        if(!name.trim()) { alert("El nombre es obligatorio"); return; }

        if(!currentVendorKey) return;



        const newItem = {

            id: "i_" + Date.now(),

            name: name,

            priceNum: parseInt(priceNum) || 0,

            priceCoin: priceCoin,

            rarity: rarity,

            category: category,

            image: image || null,

            desc: desc

        };



        shopData[currentVendorKey].items.push(newItem);

        saveShop();

        renderItems(shopData[currentVendorKey].items);



        // Limpiar form

        document.getElementById('new-item-name').value = '';

        document.getElementById('new-item-price').value = '';

        if (categoryEl) categoryEl.value = '';

        document.getElementById('new-item-image').value = '';

        document.getElementById('new-item-desc').value = '';

        formAddItem.classList.add('hidden');

    });

}



window.syncItemWithPlayers = function(itemName, updatedItem) {

    let updated = false;

    playersData.forEach(player => {

        ['inventory', 'cart', 'equipamiento', 'armas'].forEach(listName => {

            if (player[listName]) {

                player[listName].forEach(item => {

                    if (item.name === itemName) {

                        if (updatedItem.image !== undefined) item.image = updatedItem.image;

                        if (updatedItem.desc !== undefined) item.desc = updatedItem.desc;

                        if (updatedItem.priceNum !== undefined) item.priceNum = updatedItem.priceNum;

                        if (updatedItem.priceCoin !== undefined) item.priceCoin = updatedItem.priceCoin;

                        if (updatedItem.rarity !== undefined) item.rarity = updatedItem.rarity;

                        if (updatedItem.category !== undefined) item.category = updatedItem.category;

                        updated = true;

                    }

                });

            }

        });

    });

    if (updated) {

        savePlayers();

        renderPlayers();

    }

};



window.updateItemField = function(itemId, field, element) {

    if(!currentVendorKey) return;

    const vendorItems = shopData[currentVendorKey].items;

    const itemIndex = vendorItems.findIndex(i => i.id === itemId);

    if(itemIndex === -1) return;



    let val = element; 

    if(element && element.innerText !== undefined) {

        val = element.innerText.trim();

    }



    if(field === 'priceNum') val = parseInt(val) || 0;

    const item = vendorItems[itemIndex];
    const activeVarIdx = getActiveItemVariantIndex(item);
    const hasVariants = activeVarIdx >= 0 && Array.isArray(item.variants) && item.variants[activeVarIdx];

    if (hasVariants && (field === 'priceNum' || field === 'priceCoin')) {
        item.variants[activeVarIdx][field] = val;
        if (activeVarIdx === 0) item[field] = val;
    } else if (hasVariants && field === 'desc') {
        item.variants[activeVarIdx].desc = val;
        if (activeVarIdx === 0) item.desc = val;
    } else {
        item[field] = val;
    }

    saveShop();

    syncItemWithPlayers(item.name, item);

    if(field === 'rarity' || field === 'priceCoin') {

        renderItems(vendorItems);

    }

};



window.deleteItem = function(itemId) {

    if(!currentVendorKey) return;

    if(confirm("¿Seguro que quieres eliminar este objeto de la tienda?")) {

        shopData[currentVendorKey].items = shopData[currentVendorKey].items.filter(i => i.id !== itemId);

        saveShop();

        renderItems(shopData[currentVendorKey].items);

    }

};



window.promptImage = function(itemId) {

    if(!currentVendorKey) return;

    

    let input = document.getElementById('global-image-picker');

    if (!input) {

        input = document.createElement('input');

        input.type = 'file';

        input.id = 'global-image-picker';

        input.accept = 'image/*';

        input.style.display = 'none';

        document.body.appendChild(input);

    }

    

    input.value = '';

    input.onchange = (e) => {

        const file = e.target.files[0];

        if (file) {

            uploadImage(file, 'Fotos', (path) => {

                const vendorItems = shopData[currentVendorKey].items;

                const item = vendorItems.find(i => i.id === itemId);

                if(item) {

                    const finalPath = prompt("Confirma la ruta de la imagen:\\n(Puedes editarla si usas otra carpeta)", path);

                    if (finalPath !== null) {

                        let cleanPath = finalPath.trim().split('?')[0];

                        item.image = cleanPath + "?v=" + Date.now();

                        saveShop();

                        syncItemWithPlayers(item.name, item);

                        renderItems(vendorItems);

                    }

                }

            });

        }

    };

    

    input.click();

};



window.removeImage = function(itemId) {

    if(!currentVendorKey) return;

    if(confirm("¿Quitar esta imagen?")) {

        const vendorItems = shopData[currentVendorKey].items;

        const item = vendorItems.find(i => i.id === itemId);

        if(item) {

            item.image = null;

            saveShop();

            syncItemWithPlayers(item.name, item);

            renderItems(vendorItems);

        }

    }

};



function renderItems(items) {

    itemsContainer.innerHTML = '';

    currentlyRenderedItems = Array.isArray(items) ? items : [];

    const isBulk = Boolean(isDM && bulkSelectMode);

    const editableAttr = (isDM && !isBulk) ? 'contenteditable="true"' : '';



    items.forEach(item => {

        if(!item.id) item.id = "i_" + Math.random().toString(36).substr(2, 9);

        const variants = getItemVariants(item);
        const activeVarIdx = getActiveItemVariantIndex(item);
        const activeVar = activeVarIdx >= 0 ? variants[activeVarIdx] : null;
        const effRarity = activeVar ? activeVar.rarity : (item.rarity || 'Común');
        const effPriceNum = activeVar ? activeVar.priceNum : item.priceNum;
        const effPriceCoin = activeVar ? (activeVar.priceCoin || item.priceCoin || 'po') : (item.priceCoin || 'po');
        const effDesc = activeVar ? (activeVar.desc !== undefined ? activeVar.desc : (item.desc || '')) : (item.desc || '');
        const effItemName = activeVar ? (activeVar.itemName || item.name) : item.name;
        const rarityClass = getRarityCssClassShop(effRarity);

        const isSelected = isBulk && selectedBulkItemIds.has(item.id);

        const card = document.createElement('div');

        card.id = `item-${item.id}`;

        card.className = `item-card ${rarityClass} ${item.outOfStock ? 'is-out-of-stock' : ''} ${isBulk ? 'bulk-selectable' : ''} ${isSelected ? 'bulk-selected' : ''}`;

        card.draggable = !isBulk;



        let imgHtml = '';

        if(item.image) {

            imgHtml = `

            <div class="item-image-wrapper">

                <img src="${item.image}" alt="${escapeHtml(item.name)}" class="item-image zoomable-item-image" title="Haz clic para ampliar imagen" onerror="this.dataset.broken='1'; this.src='https://via.placeholder.com/300x150?text=Error+de+Imagen'">

                ${isDM ? `<button class="btn-edit-img" onclick="event.stopPropagation(); promptImage('${item.id}')" title="Cambiar foto">📷</button>

                          <button class="btn-edit-img" style="right: 35px;" onclick="event.stopPropagation(); removeImage('${item.id}')" title="Quitar foto">🗑️</button>` : ''}

            </div>`;

        } else {

            imgHtml = isDM ? `

            <div class="item-image-placeholder" onclick="promptImage('${item.id}')" title="Añadir foto">

                <span>+ Añadir foto</span>

            </div>` : '';

        }



        const bulkBadgeHtml = isBulk
            ? `<div class="bulk-check-badge">${isSelected ? '☑️ Seleccionado' : '⬜ Seleccionar'}</div>`
            : '';

        // Divisa Select HTML

        const coins = ['ppt', 'po', 'pe', 'pp', 'pc'];

        const selectOptions = coins.map(c => `<option value="${c}" ${effPriceCoin === c ? 'selected' : ''}>${c}</option>`).join('');

        const variantSelectorHtml = variants.length > 1 ? `
            <div class="item-variant-selector-box" onclick="event.stopPropagation()">
                <label class="item-variant-label">✨ Rareza / Variante (${variants.length})</label>
                <select class="item-variant-select" onchange="event.stopPropagation(); selectItemVariant('${escapeHtml(item.id)}', this.value, 'local')">
                    ${variants.map((v, vIdx) => `<option value="${vIdx}" ${vIdx === activeVarIdx ? 'selected' : ''}>${escapeHtml(v.label)} — ${v.priceNum} ${(v.priceCoin || 'po').toUpperCase()}</option>`).join('')}
                </select>
                <div class="item-variant-name-hint">Al añadir: <strong>${escapeHtml(effItemName)}</strong></div>
            </div>
        ` : '';

        const buyBtnLabel = variants.length > 1 ? `🛒 Añadir (${escapeHtml(effRarity)})` : '🛒 Añadir a Cesta';



        card.innerHTML = `

            ${bulkBadgeHtml}

            ${imgHtml}

            <div class="item-header">

                <h3 class="item-name" ${editableAttr} onblur="updateItemField('${item.id}', 'name', this)">${item.name}</h3>

                <div style="display:flex; align-items:center;">

                    <span class="item-price">

                        ${currentHaggleModifier !== 0 ? `
                            <span style="text-decoration:line-through; font-size:0.85em; opacity:0.5; margin-right:6px;">${effPriceNum} ${effPriceCoin.toUpperCase()}</span>
                            <span style="color:${currentHaggleModifier < 0 ? '#2ecc71' : '#e74c3c'}; font-weight:bold; font-family:'Cinzel',serif;">${getItemEffectivePriceFormatted(item)}</span>
                        ` : `
                            <span ${editableAttr} onblur="updateItemField('${item.id}', 'priceNum', this)">${effPriceNum}</span>
                            <select onchange="updateItemField('${item.id}', 'priceCoin', this.value)" class="coin-select" ${!isDM ? 'disabled' : ''}>
                                ${selectOptions}
                            </select>
                        `}

                    </span>

                    ${isDM ? `<button class="btn-icon" onclick="deleteItem('${item.id}')" title="Eliminar Objeto"></button>` : ''}

                </div>

            </div>

            <div class="item-rarity ${rarityClass}" ${(!activeVar && editableAttr) ? editableAttr : ''} onblur="updateItemField('${item.id}', 'rarity', this)">${escapeHtml(effRarity)}</div>

            ${variantSelectorHtml}

            <div class="item-category" style="font-size: 0.85em; color: #aaa; font-style: italic; margin-top: 5px;" ${editableAttr} onblur="updateItemField('${item.id}', 'category', this)">${item.category || ''}</div>

            <p class="item-desc" ${editableAttr} onblur="updateItemField('${item.id}', 'desc', this)">${effDesc}</p>

            <div style="display:flex; gap:6px; margin-top:10px; flex-wrap:wrap;">
                ${item.outOfStock ? `<button class="btn" disabled style="font-size:0.9em; padding:5px; flex:1; opacity:0.5; cursor:not-allowed;">🚫 Agotado</button>` : `<button type="button" class="btn-success btn-add-to-cart-fallback" style="font-size:0.9em; padding:5px; flex:1;">${buyBtnLabel}</button>`}
                ${isDM ? `<button type="button" class="btn-action" style="padding:5px 8px; font-size:0.82em;" onclick="event.stopPropagation(); openTransferModal('${currentVendorKey}', ['${item.id}'])" title="Mover o copiar este objeto a otro vendedor">⇄ Mover</button>` : ''}
                ${isDM ? `<button class="btn-action" style="padding:5px 8px; font-size:0.82em;" onclick="toggleStock('${item.id}')" title="Alternar disponibilidad">${item.outOfStock ? '📦 Reponer' : '🚫 Agotar'}</button>` : ''}
            </div>

        `;

        const addCartBtnEl = card.querySelector('.btn-add-to-cart-fallback');
        if (addCartBtnEl && !item.outOfStock) {
            addCartBtnEl.addEventListener('click', (e) => {
                fallbackAddToCart(e, buildCartPayloadFromItem(item));
            });
        }

        const itemImgEl = card.querySelector('.zoomable-item-image');
        if (itemImgEl && item.image) {
            itemImgEl.addEventListener('click', (e) => {
                if (bulkSelectMode && isDM) return;
                if (itemImgEl.dataset.broken === '1') return;
                e.stopPropagation();
                openImageLightbox(
                    item.image,
                    effItemName,
                    `${effRarity} • ${getItemEffectivePriceFormatted(item)}`,
                    effDesc
                );
            });
        }
        const itemDescEl = card.querySelector('.item-desc');
        if (itemDescEl && !isDM) {
            itemDescEl.style.cursor = 'pointer';
            itemDescEl.title = 'Haz clic para ampliar la vista y descripción';
            itemDescEl.addEventListener('click', (e) => {
                if (bulkSelectMode && isDM) return;
                e.stopPropagation();
                openImageLightbox(
                    item.image || '',
                    effItemName,
                    `${effRarity} • ${getItemEffectivePriceFormatted(item)}`,
                    effDesc
                );
            });
        }

        if (isBulk) {
            card.addEventListener('click', (e) => {
                if (e.target.closest('button, select, input')) return;
                if (selectedBulkItemIds.has(item.id)) {
                    selectedBulkItemIds.delete(item.id);
                    card.classList.remove('bulk-selected');
                    const badge = card.querySelector('.bulk-check-badge');
                    if (badge) badge.textContent = '⬜ Seleccionar';
                } else {
                    selectedBulkItemIds.add(item.id);
                    card.classList.add('bulk-selected');
                    const badge = card.querySelector('.bulk-check-badge');
                    if (badge) badge.textContent = '☑️ Seleccionado';
                }
                updateBulkTransferBar();
            });
        }



        card.addEventListener('dragstart', (e) => {

            if (isBulk) {
                e.preventDefault(); return;
            }

            if(document.activeElement && document.activeElement.getAttribute('contenteditable') === 'true') {

                e.preventDefault(); return;

            }

            if(document.activeElement && document.activeElement.tagName === 'SELECT') {

                e.preventDefault(); return;

            }

            if(e.target.tagName === 'BUTTON' || e.target.closest('button')) {

                e.preventDefault(); return;

            }

            e.dataTransfer.setData('application/json', JSON.stringify(buildCartPayloadFromItem(item)));

            card.classList.add('dragging');

        });

        card.addEventListener('dragend', () => card.classList.remove('dragging'));



        itemsContainer.appendChild(card);

    });

}



window.fallbackAddToCart = function(e, itemData) {

    e.stopPropagation();

    

    let targetPlayerIndex = -1;

    

    // Si no es DM y tiene perfil seleccionado, usar ese

    if (!isDM && selectedProfileId) {

        targetPlayerIndex = playersData.findIndex(p => p.id === selectedProfileId);

    } 

    // Si es DM, o no hay perfil, preguntar a quién añadir

    else {

        const activePlayers = (isDM && selectedGroupDM !== 'Todos') 

            ? playersData.filter(p => (p.group || 'Grupo Principal') === selectedGroupDM)

            : playersData;

            

        if (activePlayers.length === 0) {

            alert("No hay jugadores disponibles para añadir a la cesta.");

            return;

        }

        

        if (activePlayers.length === 1) {

            targetPlayerIndex = playersData.findIndex(p => p.id === activePlayers[0].id);

        } else {

            let promptText = "Elige el número del jugador para la cesta:\\n";

            activePlayers.forEach((p, i) => {

                promptText += `${i + 1}. ${p.name}\\n`;

            });

            const answer = prompt(promptText);

            if (!answer) return;

            const idx = parseInt(answer) - 1;

            if (isNaN(idx) || idx < 0 || idx >= activePlayers.length) {

                alert("Selección inválida.");

                return;

            }

            targetPlayerIndex = playersData.findIndex(p => p.id === activePlayers[idx].id);

        }

    }

    

    if (targetPlayerIndex !== -1) {

        addToCart(targetPlayerIndex, itemData);

        // Pequeña animación visual en el botón

        const btn = e.target;

        const originalText = btn.innerHTML;

        btn.innerHTML = "✅ Añadido";

        btn.style.background = "#27ae60";

        setTimeout(() => {

            btn.innerHTML = originalText;

            btn.style.background = "";

        }, 1000);

    }

};



// -------------------------------------------------------------

// RENDERIZADO DE JUGADORES Y CESTA

// -------------------------------------------------------------

function setupAddPlayerForm() {

    btnAddPlayer.addEventListener('click', () => {

        formAddPlayer.classList.remove('hidden');

        btnAddPlayer.classList.add('hidden');

    });

    btnCancelNewPlayer.addEventListener('click', () => {

        formAddPlayer.classList.add('hidden');

        btnAddPlayer.classList.remove('hidden');

    });

    btnSaveNewPlayer.addEventListener('click', () => {

        const name = document.getElementById('new-player-name').value;

        if(!name.trim()) return alert("El nombre es obligatorio");



        playersData.push({

            id: "p_" + Date.now(), name: name, raza: document.getElementById('new-player-raza').value, 

            clase: document.getElementById('new-player-clase').value, 

            ca: parseInt(document.getElementById('new-player-ca').value) || 10,

            money: { ppt: 0, po: 0, pe: 0, pp: 0, pc: 0 }, 

            armas: [], equipamiento: [], inventory: [], cart: []

        });

        savePlayers(); renderPlayers(); if (typeof updateFloatingCart === 'function') updateFloatingCart();



        document.getElementById('new-player-name').value = '';

        formAddPlayer.classList.add('hidden');

        btnAddPlayer.classList.remove('hidden');

    });

}



window.updatePlayerField = function(index, field, element) {

    let val = element.innerText.trim();

    if (field === 'ca') val = parseInt(val) || 10;

    playersData[index][field] = val;

    savePlayers();

};



window.deletePlayer = function(index) {

    if(confirm(`¿Seguro que quieres eliminar a ${playersData[index].name}?`)) {

        playersData.splice(index, 1); savePlayers(); renderPlayers(); if (typeof updateFloatingCart === 'function') updateFloatingCart();

    }

};



window.removeFromCart = function(playerIndex, cartIndex) {

    const cart = playersData[playerIndex].cart;

    if(cart[cartIndex].qty > 1) {

        cart[cartIndex].qty--;

    } else {

        cart.splice(cartIndex, 1);

    }

    savePlayers(); renderPlayers(); if (typeof updateFloatingCart === 'function') updateFloatingCart();

};

window.incrementCartItem = function(playerIndex, cartIndex) {
    const item = playersData[playerIndex]?.cart?.[cartIndex];
    if (!item) return;
    item.qty = (item.qty || 1) + 1;
    savePlayers();
    renderPlayers();
    if (typeof updateFloatingCart === 'function') updateFloatingCart();
};



window.addToCart = function(playerIndex, itemData) {

    const cart = playersData[playerIndex].cart;

    const existing = cart.find(i => i.name === itemData.name && (
        (itemData.pricePC !== undefined && i.pricePC === itemData.pricePC) ||
        (i.priceCoin === itemData.priceCoin && i.priceNum === itemData.priceNum)
    ));

    if(existing) {

        existing.qty++;

        if(itemData.image && !existing.image) existing.image = itemData.image;

    }

    else cart.push({ ...itemData, qty: 1 });

    savePlayers(); renderPlayers(); if (typeof updateFloatingCart === 'function') updateFloatingCart();

};



window.checkoutCart = async function(playerIndex, payWithVault = false) {
    const player = playersData[playerIndex];
    if(!player.cart || player.cart.length === 0) return;

    const group = player.group || 'Grupo Principal';
    const methodText = payWithVault ? "del Cofre Común del grupo" : `del monedero de ${player.name}`;
    if (!confirm(`¿Confirmar compra ${methodText}?`)) return;

    try {
        const response = await fetch(`/api/players/${player.id}/checkout`, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cart: player.cart, payWithVault: !!payWithVault, group })
        });
        
        if (!response.ok) {
            const err = await response.json();
            alert(err.error || "Error al procesar la compra");
            return;
        }

        await loadPlayers();
        if (typeof loadBankData === 'function') await loadBankData();
        if (typeof updateFloatingCart === 'function') updateFloatingCart();
        alert(`¡Compra realizada con éxito pagada ${payWithVault ? 'con el Cofre Común' : 'con tu monedero'}!`);
    } catch(e) {
        console.error("Error en checkout:", e);
        alert("Error de conexión");
    }
};



window.removePlayerItem = function(playerIndex, listName, itemIndex) {

    const list = playersData[playerIndex][listName];

    if(list[itemIndex].qty > 1) list[itemIndex].qty--;

    else list.splice(itemIndex, 1);

    savePlayers(); renderPlayers(); if (typeof updateFloatingCart === 'function') updateFloatingCart();

};



window.promptAddItem = function(playerIndex, listName) {

    const itemName = prompt("Escribe el nombre del nuevo item:");

    if(itemName && itemName.trim()) {

        const list = playersData[playerIndex][listName];

        const existing = list.find(i => i.name === itemName.trim());

        if(existing) existing.qty++;

        else list.push({name: itemName.trim(), qty: 1});

        savePlayers(); renderPlayers(); if (typeof updateFloatingCart === 'function') updateFloatingCart();

    }

};



function showProfileSelector() {

    const overlay = document.createElement('div');

    overlay.style.position = 'fixed';

    overlay.style.inset = '0';

    overlay.style.backgroundColor = 'rgba(0,0,0,0.95)';

    overlay.style.zIndex = '9999';

    overlay.style.display = 'flex';

    overlay.style.flexDirection = 'column';

    overlay.style.alignItems = 'center';

    overlay.style.justifyContent = 'center';

    

    let html = '<h1 style="color:var(--gold); margin-bottom: 30px; font-family:Cinzel; font-size: 3rem;">¿Quién Eres?</h1><div style="display:flex; gap:20px; flex-wrap:wrap; justify-content:center; max-width:800px">';

    playersData.forEach(p => {

        html += `<button class="btn" style="padding: 15px 30px; font-size: 1.2rem;" onclick="selectProfile('${p.id}')">${p.name}</button>`;

    });

    html += '</div>';

    

    overlay.innerHTML = html;

    document.body.appendChild(overlay);

    

    window.selectProfile = function(id) {

        selectedProfileId = id;

        localStorage.setItem('tienda_profile_id', id);

        overlay.remove();

        renderPlayers();

    };

}



function renderPlayers() {

    // ---- Filtro de Grupos ----

    const groupFilter = document.getElementById('group-filter');

    if (isDM && groupFilter) {

        groupFilter.style.display = 'block';

        const allGroups = Array.from(new Set(playersData.map(p => p.group || 'Grupo Principal')));

        

        if (!allGroups.includes(selectedGroupDM) && selectedGroupDM !== 'Todos') {

            selectedGroupDM = 'Todos';

        }



        let optionsHtml = `<option value="Todos" ${selectedGroupDM === 'Todos' ? 'selected' : ''}>Todos los Grupos</option>`;

        allGroups.forEach(g => {

            optionsHtml += `<option value="${g}" ${selectedGroupDM === g ? 'selected' : ''}>${g}</option>`;

        });

        groupFilter.innerHTML = optionsHtml;

        

        groupFilter.onchange = (e) => {

            selectedGroupDM = e.target.value;

            renderPlayers();

        };

    } else if (groupFilter) {

        groupFilter.style.display = 'none';

    }



    playersContainer.innerHTML = '';



    let playersToRender = playersData;

    if (!isDM && selectedProfileId) {

        playersToRender = playersData.filter(p => p.id === selectedProfileId);

    } else if (isDM && selectedGroupDM !== 'Todos') {

        playersToRender = playersData.filter(p => (p.group || 'Grupo Principal') === selectedGroupDM);

    }



    playersToRender.forEach((player) => {

        const index = playersData.findIndex(p => p.id === player.id);

        const card = document.createElement('div');

        card.className = 'player-card';



        const renderList = (listName) => {

            return player[listName].map((item, i) => `

                <li>

                    <span>${item.name} ${item.qty > 1 ? `<span class="badge-qty">x${item.qty}</span>` : ''}</span> 

                    ${isDM ? `<button class="btn-remove" onclick="removePlayerItem(${index}, '${listName}', ${i})">✖</button>` : ''}

                </li>

            `).join('');

        };



        const renderCart = () => {

            if(!player.cart || player.cart.length === 0) return `<li style="color:#777; font-style:italic;">Cesta vacía</li>`;

            let totalPC = 0;
            let html = player.cart.map((item, i) => {
                const itemUnitPC = (item.pricePC !== undefined && item.pricePC !== null)
                    ? Number(item.pricePC)
                    : ((Number(item.priceNum) || 0) * (COIN_RATES[item.priceCoin || 'po'] || 100));
                const itemTotalPC = itemUnitPC * (item.qty || 1);
                totalPC += itemTotalPC;

                const costStr = formatPriceFromPC(itemTotalPC, item.priceCoin || 'po');

                return `
                <li>
                    <span>${item.name} ${item.qty > 1 ? `<span class="badge-qty">x${item.qty}</span>` : ''} 
                    <span style="color:var(--gold); font-size:0.9em; font-family:'Cinzel',serif;">(${costStr})</span></span> 
                    <button class="btn-remove" onclick="removeFromCart(${index}, ${i})">✖</button>
                </li>`;
            }).join('');

            const totalsStr = formatPriceFromPC(totalPC, 'po');
            html += `<li style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed rgba(212, 175, 55, 0.4); text-align: right; color: var(--gold); font-weight: bold; font-size: 1.05em; font-family:'Cinzel',serif;">
                Total: ${totalsStr}
            </li>`;

            return html;
        };



        card.innerHTML = `

            <div class="player-header">

                <div class="player-name" ${isDM ? 'contenteditable="true"' : ''} onblur="updatePlayerField(${index}, 'name', this)">${player.name}</div>

                <div style="display:flex; align-items:center; gap:10px;">

                    <div class="player-ca" title="Clase de Armadura">CA: <span ${isDM ? 'contenteditable="true"' : ''} onblur="updatePlayerField(${index}, 'ca', this)">${player.ca || 10}</span></div>

                    ${isDM ? `<button class="btn-icon" onclick="deletePlayer(${index})" title="Eliminar Personaje">🗑️</button>` : `<button class="btn-action" style="font-size: 0.7em; padding: 3px 8px; border-radius: 4px;" onclick="changeTiendaProfile()">Cambiar</button>`}

                </div>

            </div>

            <div class="player-subinfo">

                <span ${isDM ? 'contenteditable="true"' : ''} onblur="updatePlayerField(${index}, 'raza', this)">${player.raza || 'Desconocido'}</span> | 

                <span ${isDM ? 'contenteditable="true"' : ''} onblur="updatePlayerField(${index}, 'clase', this)">${player.clase || 'Aventurero'}</span>

            </div>

            <div class="money-grid">

                <div class="money-item" title="Platino"><span class="coin-icon coin-ppt">ppt</span> <input type="number" data-coin="ppt" value="${player.money.ppt || 0}" min="0" ${!isDM ? 'readonly' : ''}></div>

                <div class="money-item" title="Oro"><span class="coin-icon coin-po">po</span> <input type="number" data-coin="po" value="${player.money.po || 0}" min="0" ${!isDM ? 'readonly' : ''}></div>

                <div class="money-item" title="Electrum"><span class="coin-icon coin-pe">pe</span> <input type="number" data-coin="pe" value="${player.money.pe || 0}" min="0" ${!isDM ? 'readonly' : ''}></div>

                <div class="money-item" title="Plata"><span class="coin-icon coin-pp">pp</span> <input type="number" data-coin="pp" value="${player.money.pp || 0}" min="0" ${!isDM ? 'readonly' : ''}></div>

                <div class="money-item" title="Cobre"><span class="coin-icon coin-pc">pc</span> <input type="number" data-coin="pc" value="${player.money.pc || 0}" min="0" ${!isDM ? 'readonly' : ''}></div>

            </div>







            <!-- CESTA DE LA COMPRA -->

            <div class="cart-section drop-target">

                <strong> Cesta de Compra</strong>

                <ul class="inventory-list">

                    ${renderCart()}

                </ul>

                ${player.cart && player.cart.length > 0 ? `
                    <div style="display:flex; gap:6px; margin-top:8px;">
                        <button class="btn-checkout" style="flex:1;" onclick="checkoutCart(${index}, false)" title="Pagar con tu monedero">💳 Comprar</button>
                        <button class="btn-action" style="padding:6px 10px; font-family:'Cinzel',serif; font-size:0.85em; color:var(--gold); border:1px solid var(--gold); border-radius:4px; font-weight:bold;" onclick="checkoutCart(${index}, true)" title="Pagar con el Cofre Común del grupo">🐖 Cofre</button>
                    </div>
                ` : ''}

            </div>

        `;



        const inputs = card.querySelectorAll('input[type="number"]');

        inputs.forEach(input => {

            input.addEventListener('change', (e) => {

                const coin = e.target.dataset.coin;

                let val = parseInt(e.target.value) || 0;

                if(val < 0) val = 0;

                playersData[index].money[coin] = val;

                savePlayers();

            });

        });



        // Eventos Drop (ahora añaden a la cesta)

        card.addEventListener('dragenter', e => { e.preventDefault(); card.classList.add('drag-over'); });

        card.addEventListener('dragover', e => { e.preventDefault(); card.classList.add('drag-over'); });

        card.addEventListener('dragleave', e => { 

            // Only remove if we are actually leaving the card, not moving to a child

            if (!card.contains(e.relatedTarget)) {

                card.classList.remove('drag-over'); 

            }

        });

        card.addEventListener('drop', e => {

            e.preventDefault();

            e.stopPropagation();

            card.classList.remove('drag-over');

            const dataStr = e.dataTransfer.getData('application/json');

            if(!dataStr) return;

            try {

                const data = JSON.parse(dataStr);

                addToCart(index, data);

            } catch(err) { console.error(err); }

        });



        playersContainer.appendChild(card);

    });

}



window.changeTiendaProfile = function() {

    selectedProfileId = null;

    localStorage.removeItem('tienda_profile_id');

    showProfileSelector();

};



document.addEventListener('DOMContentLoaded', init);



// -------------------------------------------------------------

// BANQUITO LOGIC

// -------------------------------------------------------------

const btnOpenBank = document.getElementById('btn-open-bank');

const btnBackFromBank = document.getElementById('btn-back-from-bank');

const bankView = document.getElementById('bank-view');



// Elements

const bankerImg = document.getElementById('banker-img');

const bankerImgContainer = document.getElementById('banker-img-container');

const bankerEditOverlay = document.getElementById('banker-edit-overlay');



const bankExchangePlayer = document.getElementById('bank-exchange-player');

const bankExcAmount = document.getElementById('bank-exc-amount');

const bankExcFrom = document.getElementById('bank-exc-from');

const bankExcTo = document.getElementById('bank-exc-to');

const bankExcResult = document.getElementById('bank-exc-result');

const btnBankExchange = document.getElementById('btn-bank-exchange');



const bizumFromPlayer = document.getElementById('bizum-from-player');

const bizumToPlayer = document.getElementById('bizum-to-player');

const bizumAmount = document.getElementById('bizum-amount');

const bizumCoin = document.getElementById('bizum-coin');

const btnBizumSend = document.getElementById('btn-bizum-send');

const audioCoin = document.getElementById('audio-coin');



// Initialize Banquito

if (btnOpenBank) {

    btnOpenBank.addEventListener('click', () => {

        hubView.classList.remove('active');

        bankView.classList.add('active');

        refreshBankUI();

    });

}



if (btnBackFromBank) {

    btnBackFromBank.addEventListener('click', () => {

        bankView.classList.remove('active');

        hubView.classList.add('active');

    });

}



let bankerAnimTimeout = null;

const preloadedBankerAnim = new Image();

preloadedBankerAnim.src = 'Fotos vendedores/banquera_accion.png';



function playBankerActionAnimation() {

    if (!bankerImg) return;

    console.log("Playing banker animation...");

    

    // Cambiar a la imagen de acción

    bankerImg.src = 'Fotos vendedores/banquera_accion.png';

    

    if (bankerAnimTimeout) clearTimeout(bankerAnimTimeout);

    // Restaurar a la imagen normal después de 7 segundos

    bankerAnimTimeout = setTimeout(() => {

        bankerImg.src = 'Fotos vendedores/banquera.png';

    }, 7000);

}



function showNotification(msg) {

    const notif = document.createElement('div');

    notif.textContent = msg;

    notif.style.position = 'fixed';

    notif.style.bottom = '20px';

    notif.style.right = '20px';

    notif.style.backgroundColor = 'rgba(0, 0, 0, 0.9)';

    notif.style.color = '#D4AF37'; // gold

    notif.style.padding = '15px 25px';

    notif.style.borderRadius = '8px';

    notif.style.border = '2px solid #D4AF37';

    notif.style.zIndex = '9999';

    notif.style.boxShadow = '0 0 15px rgba(212, 175, 55, 0.4)';

    notif.style.fontFamily = "'Cinzel', serif";

    notif.style.transition = 'opacity 0.5s';

    document.body.appendChild(notif);

    

    setTimeout(() => {

        notif.style.opacity = '0';

        setTimeout(() => notif.remove(), 500);

    }, 4000);

}



// Populate Selectors

function refreshBankUI() {

    if (!bankExchangePlayer) return;

    

    // Obtener la moneda actualmente seleccionada en Cambio

    const fromSelect = bankExcFrom.options[bankExcFrom.selectedIndex];

    const excCoin = fromSelect ? fromSelect.text.split(' ')[0].toLowerCase() : 'po';

    

    // Obtener la moneda seleccionada en Bizum

    const bzmCoin = bizumCoin ? bizumCoin.value.toLowerCase() : 'po';



    // Guardar selecciones

    const currentExcPlayer = bankExchangePlayer.value;

    const currentBizumFrom = bizumFromPlayer.value;

    const currentBizumTo = bizumToPlayer.value;

    

    bankExchangePlayer.innerHTML = '';

    bizumFromPlayer.innerHTML = '';

    bizumToPlayer.innerHTML = '';



    playersData.forEach(p => {

        const excAmount = p.money[excCoin] || 0;

        const bzmAmount = p.money[bzmCoin] || 0;



        const optExc = `<option value="${p.id}">${p.name} (${excAmount} ${excCoin.toUpperCase()})</option>`;

        const optBzm = `<option value="${p.id}">${p.name} (${bzmAmount} ${bzmCoin.toUpperCase()})</option>`;

        

        // DM can see all in 'From', Player only sees themselves

        if (isDM || p.id === selectedProfileId) {

            bankExchangePlayer.insertAdjacentHTML('beforeend', optExc);

            bizumFromPlayer.insertAdjacentHTML('beforeend', optBzm);

        }

        

        // Anyone can be a receiver

        bizumToPlayer.insertAdjacentHTML('beforeend', optBzm);

    });



    // Restaurar selecciones

    if (currentExcPlayer) bankExchangePlayer.value = currentExcPlayer;

    if (currentBizumFrom) bizumFromPlayer.value = currentBizumFrom;

    if (currentBizumTo) bizumToPlayer.value = currentBizumTo;



    updateBankExchangeResult();

    updateBizumToSelector();

    const vSelect = document.getElementById('vault-player-select');
    if (vSelect) {
        const curVal = vSelect.value;
        vSelect.innerHTML = '';
        playersData.forEach(p => {
            if (isDM || p.id === selectedProfileId) {
                vSelect.insertAdjacentHTML('beforeend', `<option value="${p.id}">${p.name}</option>`);
            }
        });
        if (curVal) vSelect.value = curVal;
    }
    if (typeof loadBankData === 'function') loadBankData();

}



// Bizum 'To' selector logic: prevent sending to yourself

if (bizumFromPlayer) {

    bizumFromPlayer.addEventListener('change', updateBizumToSelector);

}



function updateBizumToSelector() {

    if (!bizumFromPlayer || !bizumToPlayer) return;

    const senderId = bizumFromPlayer.value;

    for (let i = 0; i < bizumToPlayer.options.length; i++) {

        if (bizumToPlayer.options[i].value === senderId) {

            bizumToPlayer.options[i].disabled = true;

            if (bizumToPlayer.selectedIndex === i) {

                bizumToPlayer.selectedIndex = (i + 1) % bizumToPlayer.options.length;

            }

        } else {

            bizumToPlayer.options[i].disabled = false;

        }

    }

}



// Exchange Calculation

function updateBankExchangeResult() {

    if (!bankExcAmount || !bankExcFrom || !bankExcTo || !bankExcResult) return;

    const amount = parseFloat(bankExcAmount.value) || 0;

    const fromVal = parseInt(bankExcFrom.value);

    const toVal = parseInt(bankExcTo.value);



    const totalPC = amount * fromVal;

    let result = totalPC / toVal;

    

    bankExcResult.value = Number.isInteger(result) ? result : parseFloat(result.toFixed(2));

}



if (bankExcAmount) {

    bankExcAmount.addEventListener('input', updateBankExchangeResult);

    bankExcFrom.addEventListener('change', refreshBankUI);

    bankExcTo.addEventListener('change', updateBankExchangeResult);

}



if (bizumCoin) {

    bizumCoin.addEventListener('change', refreshBankUI);

}



// Apply Exchange

if (btnBankExchange) {

    btnBankExchange.addEventListener('click', () => {

        const playerId = bankExchangePlayer.value;

        if (!playerId) return alert("Selecciona un jugador primero.");

        

        const amount = parseFloat(bankExcAmount.value) || 0;

        const fromSelect = bankExcFrom.options[bankExcFrom.selectedIndex];

        const toSelect = bankExcTo.options[bankExcTo.selectedIndex];

        

        const fromCoin = fromSelect.text.split(' ')[0].toLowerCase();

        const toCoin = toSelect.text.split(' ')[0].toLowerCase();

        

        const fromVal = parseInt(bankExcFrom.value);

        const toVal = parseInt(bankExcTo.value);



        const result = (amount * fromVal) / toVal;

        

        if (amount <= 0) return alert("Introduce una cantidad válida mayor a 0.");

        if (!Number.isInteger(result)) return alert(`El cambio debe resultar en monedas enteras. (Resultado: ${result})`);

        

        const player = playersData.find(p => p.id === playerId);

        if (!player) return alert("Jugador no encontrado.");

        

        if ((player.money[fromCoin] || 0) < amount) {

            return alert(`${player.name} no tiene suficientes monedas de ${fromCoin.toUpperCase()} (${player.money[fromCoin] || 0}).`);

        }

        

        player.money[fromCoin] -= amount;

        player.money[toCoin] = (player.money[toCoin] || 0) + result;

        

        savePlayers();

        renderPlayers();

        refreshBankUI(); // update amounts in selects

        playBankerActionAnimation(); // Animación de banquera

        showNotification(`Cambio exitoso: -${amount} ${fromCoin.toUpperCase()} / +${result} ${toCoin.toUpperCase()}`);

    });

}



// Apply Bizum

if (btnBizumSend) {

    btnBizumSend.addEventListener('click', () => {

        const fromId = bizumFromPlayer.value;

        const toId = bizumToPlayer.value;

        const amount = parseFloat(bizumAmount.value) || 0;

        const coin = bizumCoin.value; // 'po', 'pp', etc.

        

        if (!fromId || !toId) return alert("Selecciona remitente y destinatario.");

        if (fromId === toId) return alert("No puedes enviarte monedas a ti mismo.");

        if (amount <= 0) return alert("La cantidad debe ser mayor a 0.");



        const sender = playersData.find(p => p.id === fromId);

        const receiver = playersData.find(p => p.id === toId);



        if (!sender || !receiver) return alert("Error al encontrar a los jugadores.");



        if ((sender.money[coin] || 0) < amount) {

            return alert(`${sender.name} no tiene suficientes monedas de ${coin.toUpperCase()} (${sender.money[coin] || 0}).`);

        }



        // Process transfer

        sender.money[coin] -= amount;

        receiver.money[coin] = (receiver.money[coin] || 0) + amount;



        savePlayers();

        renderPlayers();

        refreshBankUI();

        playBankerActionAnimation(); // Animación de banquera

        showNotification(`Transferencia Bizum exitosa de ${amount} ${coin.toUpperCase()}`);



        // Sound and Confetti

        if (audioCoin) {

            audioCoin.currentTime = 0;

            audioCoin.volume = 0.5; // No muy fuerte

            audioCoin.play().catch(e => console.log("Audio play blocked", e));

        }



        if (window.confetti) {

            confetti({

                particleCount: 150,

                spread: 80,

                origin: { y: 0.6 },

                colors: ['#f1c40f', '#d4af37', '#e67e22'] // Gold colors

            });

        }



        alert(`¡Bizum mgico enviado!\n\n${sender.name} ha transferido ${amount} ${coin.toUpperCase()} a ${receiver.name}.`);

    });

}

function renderGlobalItems(items) {

    if (!globalSearchResults) return;

    globalSearchResults.innerHTML = '';

    

    if (items.length === 0) {

        globalSearchResults.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: #ccc;">No se encontraron objetos.</p>';

        return;

    }

    

    items.forEach(item => {

        const variants = getItemVariants(item);
        const activeVarIdx = getActiveItemVariantIndex(item);
        const activeVar = activeVarIdx >= 0 ? variants[activeVarIdx] : null;
        const effRarity = activeVar ? activeVar.rarity : (item.rarity || 'Común');
        const effPriceNum = activeVar ? activeVar.priceNum : (item.priceNum || 0);
        const effPriceCoin = activeVar ? (activeVar.priceCoin || item.priceCoin || 'po') : (item.priceCoin || 'po');
        const effDesc = activeVar ? (activeVar.desc !== undefined ? activeVar.desc : (item.desc || '')) : (item.desc || '');
        const effItemName = activeVar ? (activeVar.itemName || item.name) : item.name;
        const rarityClass = getRarityCssClassShop(effRarity);

        const card = document.createElement('div');

        card.className = 'item-card ' + rarityClass;

        card.style.cursor = 'pointer';

        card.onclick = () => openShopAndScroll(item.vendorKey, item.id);

        

        let imgHtml = '';

        if(item.image) {

            imgHtml = `<div class="item-image-wrapper"><img src="${item.image}" alt="${escapeHtml(item.name)}" class="item-image zoomable-item-image" title="Haz clic para ampliar imagen" onerror="this.dataset.broken='1'; this.src='https://via.placeholder.com/300x150?text=Error+de+Imagen'"></div>`;

        } else {

            imgHtml = `<div class="item-image-placeholder" style="cursor: pointer;"><span>Sin Foto</span></div>`;

        }



        const coins = ['ppt', 'po', 'pe', 'pp', 'pc'];

        const selectOptions = coins.map(c => `<option value="${c}" ${effPriceCoin === c ? 'selected' : ''}>${c}</option>`).join('');

        const variantSelectorHtml = variants.length > 1 ? `
            <div class="item-variant-selector-box" onclick="event.stopPropagation()">
                <label class="item-variant-label">✨ Rareza / Variante (${variants.length})</label>
                <select class="item-variant-select" onchange="event.stopPropagation(); selectItemVariant('${escapeHtml(item.id)}', this.value, 'global')">
                    ${variants.map((v, vIdx) => `<option value="${vIdx}" ${vIdx === activeVarIdx ? 'selected' : ''}>${escapeHtml(v.label)} — ${v.priceNum} ${(v.priceCoin || 'po').toUpperCase()}</option>`).join('')}
                </select>
                <div class="item-variant-name-hint">Al añadir: <strong>${escapeHtml(effItemName)}</strong></div>
            </div>
        ` : '';



        card.innerHTML = `

            ${imgHtml}

            <div class="item-header">

                <h3 class="item-name">${escapeHtml(item.name)}</h3>

                <div style="display:flex; align-items:center;">

                    <span class="item-price">

                        ${currentHaggleModifier !== 0 ? `
                            <span style="text-decoration:line-through; font-size:0.85em; opacity:0.5; margin-right:6px;">${effPriceNum} ${effPriceCoin.toUpperCase()}</span>
                            <span style="color:${currentHaggleModifier < 0 ? '#2ecc71' : '#e74c3c'}; font-weight:bold; font-family:'Cinzel',serif;">${getItemEffectivePriceFormatted(item)}</span>
                        ` : `
                            <span>${effPriceNum}</span>
                            <select class="coin-select" disabled>${selectOptions}</select>
                        `}

                    </span>

                </div>

            </div>

            <div class="item-rarity ${rarityClass}">${escapeHtml(effRarity)}</div>

            ${variantSelectorHtml}

            ${item.category ? `<div class="item-category" style="font-size: 0.85em; color: #aaa; font-style: italic; margin-top: 5px;">${escapeHtml(item.category)}</div>` : ''}

            <p class="item-desc">${escapeHtml(effDesc)}</p>

            <div style="margin-top: 10px; font-size: 0.85em; color: var(--gold); border-top: 1px solid rgba(212, 175, 55, 0.3); padding-top: 5px;">

                Vendido por: <strong>${escapeHtml(item.vendorName)}</strong>

            </div>

            <div style="display:flex; gap:6px; margin-top:10px; flex-wrap:wrap;">
                ${item.outOfStock ? '' : `<button type="button" class="btn-success btn-global-add-cart" style="font-size:0.88em; padding:5px; flex:1;">${variants.length > 1 ? `🛒 (${escapeHtml(effRarity)})` : '🛒 Añadir'}</button>`}
                <button class="btn" style="margin-right:0; font-size:0.88em; padding:5px; flex:1;">🔍 Ver en Tienda</button>
                ${isDM ? `<button type="button" class="btn-action" style="padding:5px 10px; font-size:0.85em;" onclick="event.stopPropagation(); openTransferModal('${item.vendorKey}', ['${item.id}'])" title="Mover o copiar este objeto a otro vendedor">⇄ Mover</button>` : ''}
            </div>

        `;

        const globalAddBtn = card.querySelector('.btn-global-add-cart');
        if (globalAddBtn && !item.outOfStock) {
            globalAddBtn.addEventListener('click', (e) => {
                fallbackAddToCart(e, buildCartPayloadFromItem(item));
            });
        }

        const globalImgEl = card.querySelector('.zoomable-item-image');
        if (globalImgEl && item.image) {
            globalImgEl.addEventListener('click', (e) => {
                e.stopPropagation();
                if (globalImgEl.dataset.broken === '1') return;
                openImageLightbox(
                    item.image,
                    effItemName,
                    `${effRarity} • ${getItemEffectivePriceFormatted(item)} • ${item.vendorName}`,
                    effDesc
                );
            });
        }
        const globalDescEl = card.querySelector('.item-desc');
        if (globalDescEl) {
            globalDescEl.style.cursor = 'pointer';
            globalDescEl.title = 'Haz clic para ampliar la vista y descripción';
            globalDescEl.addEventListener('click', (e) => {
                e.stopPropagation();
                openImageLightbox(
                    item.image || '',
                    effItemName,
                    `${effRarity} • ${getItemEffectivePriceFormatted(item)} • ${item.vendorName}`,
                    effDesc
                );
            });
        }

        globalSearchResults.appendChild(card);

    });

}



// =============================================================
// NUEVAS FUNCIONALIDADES: HAGGLE, STOCK, VENTA, BOTE Y CARRITO
// =============================================================

function setupHaggleBar() {
    const haggleBar = document.getElementById('dm-haggle-bar');
    if (!haggleBar) return;

    if (isDM) {
        haggleBar.style.display = 'flex';
    } else {
        haggleBar.style.display = 'none';
    }

    const slider = document.getElementById('haggle-slider');
    if (slider) {
        // En tiempo real mientras se arrastra la barra
        slider.addEventListener('input', () => {
            const mod = parseInt(slider.value) || 0;
            currentHaggleModifier = mod;
            updateHaggleButtonsUI();
            refreshShopPrices();
        });

        // Al soltar la barra, sincronizar con el backend
        slider.addEventListener('change', async () => {
            const mod = parseInt(slider.value) || 0;
            currentHaggleModifier = mod;
            await syncHaggleModifierToBackend(mod);
        });
    }

    const buttons = haggleBar.querySelectorAll('.btn-haggle');
    buttons.forEach(btn => {
        btn.addEventListener('click', async () => {
            const mod = parseInt(btn.getAttribute('data-mod')) || 0;
            currentHaggleModifier = mod;
            if (slider) slider.value = mod;
            updateHaggleButtonsUI();
            refreshShopPrices();
            await syncHaggleModifierToBackend(mod);
        });
    });

    updateHaggleButtonsUI();
}

async function syncHaggleModifierToBackend(mod) {
    try {
        await fetch('/api/shop/haggle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ modifier: mod })
        });
    } catch (e) {
        console.error("Error setting haggle modifier:", e);
    }
}

function refreshShopPrices() {
    if (currentVendorKey && shopData[currentVendorKey]) {
        if (typeof performLocalSearch === 'function') performLocalSearch();
        else renderItems(shopData[currentVendorKey].items);
    }
    if (globalSearchInput && globalSearchInput.value && typeof performGlobalSearch === 'function') {
        performGlobalSearch();
    }
}

function updateHaggleButtonsUI() {
    const haggleBar = document.getElementById('dm-haggle-bar');
    const haggleLabel = document.getElementById('haggle-indicator');
    const slider = document.getElementById('haggle-slider');
    if (!haggleBar) return;

    if (slider && Number(slider.value) !== currentHaggleModifier) {
        slider.value = currentHaggleModifier;
    }

    const buttons = haggleBar.querySelectorAll('.btn-haggle');
    buttons.forEach(btn => {
        const mod = parseInt(btn.getAttribute('data-mod')) || 0;
        btn.classList.toggle('active', mod === currentHaggleModifier);
    });

    if (haggleLabel) {
        if (currentHaggleModifier < 0) {
            haggleLabel.textContent = `Rebaja ${Math.abs(currentHaggleModifier)}%`;
            haggleLabel.style.color = '#2ecc71';
            haggleLabel.style.borderColor = '#2ecc71';
        } else if (currentHaggleModifier > 0) {
            haggleLabel.textContent = `Recargo +${currentHaggleModifier}%`;
            haggleLabel.style.color = '#e74c3c';
            haggleLabel.style.borderColor = '#e74c3c';
        } else {
            haggleLabel.textContent = 'Precio Normal (0%)';
            haggleLabel.style.color = 'var(--gold)';
            haggleLabel.style.borderColor = 'var(--gold)';
        }
    }
}

window.toggleStock = function(itemId) {
    if (!isDM) return;
    for (const vk in shopData) {
        const item = (shopData[vk].items || []).find(i => i.id === itemId);
        if (item) {
            item.outOfStock = !item.outOfStock;
            saveShop();
            if (currentVendorKey === vk) {
                if (typeof performLocalSearch === 'function') performLocalSearch();
                else renderItems(shopData[vk].items);
            }
            showNotification(`Stock: ${item.name} (${item.outOfStock ? 'Agotado' : 'En Stock'})`);
            break;
        }
    }
};

// --- MODO VENTA DE BOTÍN (EMPEÑO) ---
function switchShopMode(mode) {
    currentShopMode = mode;
    const tabBuy = document.getElementById('tab-mode-buy');
    const tabSell = document.getElementById('tab-mode-sell');
    const sContainer = document.getElementById('sell-container');
    const iContainer = document.getElementById('items-container');

    if (tabBuy) tabBuy.classList.toggle('active', mode === 'buy');
    if (tabSell) tabSell.classList.toggle('active', mode === 'sell');

    if (mode === 'buy') {
        if (iContainer) iContainer.style.display = 'grid';
        if (sContainer) sContainer.style.display = 'none';
        const searchBox = document.querySelector('.local-search-container');
        if (searchBox) searchBox.style.display = 'flex';
        const addBtn = document.getElementById('btn-add-item');
        if (addBtn && isDM) addBtn.classList.remove('hidden');
        const bulkBtn = document.getElementById('btn-bulk-select');
        if (bulkBtn && isDM) bulkBtn.classList.remove('hidden');
    } else {
        exitBulkSelectMode(false);
        if (iContainer) iContainer.style.display = 'none';
        if (sContainer) sContainer.style.display = 'grid';
        const searchBox = document.querySelector('.local-search-container');
        if (searchBox) searchBox.style.display = 'none';
        const addBtn = document.getElementById('btn-add-item');
        if (addBtn) addBtn.classList.add('hidden');
        const bulkBtn = document.getElementById('btn-bulk-select');
        if (bulkBtn) bulkBtn.classList.add('hidden');
        renderSellInventory();
    }
}

const tabBuyBtn = document.getElementById('tab-mode-buy');
const tabSellBtn = document.getElementById('tab-mode-sell');
if (tabBuyBtn) tabBuyBtn.addEventListener('click', () => switchShopMode('buy'));
if (tabSellBtn) tabSellBtn.addEventListener('click', () => switchShopMode('sell'));

function isFocusInsideElement(id) {
    const el = document.getElementById(id);
    if (!el || !document.activeElement) return false;
    return el.contains(document.activeElement);
}

function getPendingSellQtyForItem(playerId, itemName) {
    const clean = String(itemName || '').trim().toLowerCase();
    return sellRequestsData.reduce((sum, r) => {
        if (
            r &&
            r.status === 'pending' &&
            r.playerId === playerId &&
            String(r.itemName || '').trim().toLowerCase() === clean
        ) {
            return sum + (parseInt(r.itemQty, 10) || 1);
        }
        return sum;
    }, 0);
}

async function loadSellRequests() {
    try {
        const res = await fetchWithTimeout(`/api/shop/sell-requests?t=${Date.now()}`, {
            credentials: 'include',
            headers: getShopAuthHeaders(),
            timeout: 4000
        });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data)) {
            sellRequestsData = data;
            renderDmSellRequestsBar();
            const overlay = document.getElementById('sell-requests-overlay');
            if (overlay && overlay.classList.contains('active') && !isFocusInsideElement('sell-requests-modal-body')) {
                renderSellRequestsModal();
            }
            if (currentShopMode === 'sell' && !isFocusInsideElement('sell-container')) {
                renderSellInventory();
            }
        }
    } catch (e) {
        // Silencioso si no hay sesión aún
    }
}

function renderDmSellRequestsBar() {
    const bar = document.getElementById('dm-sell-requests-bar');
    if (!bar) return;
    if (!isDM) {
        bar.classList.add('hidden');
        return;
    }
    bar.classList.remove('hidden');

    const pending = sellRequestsData.filter(r => r && r.status === 'pending');
    const badge = document.getElementById('dm-sell-requests-badge');
    const summary = document.getElementById('dm-sell-requests-summary');

    if (badge) badge.textContent = String(pending.length);
    bar.classList.toggle('has-pending', pending.length > 0);

    if (summary) {
        if (pending.length === 0) {
            summary.textContent = 'Sin solicitudes de venta pendientes por aprobar.';
        } else if (pending.length === 1) {
            const r = pending[0];
            summary.innerHTML = `<strong>${escapeHtml(r.playerName)}</strong> propone vender <strong>${r.itemQty}x ${escapeHtml(r.itemName)}</strong> por <strong>${escapeHtml(r.priceFormatted)}</strong>`;
        } else {
            const r = pending[0];
            summary.innerHTML = `<strong>${pending.length} ventas esperan tu aprobación</strong> (última: ${escapeHtml(r.playerName)} — ${r.itemQty}x ${escapeHtml(r.itemName)})`;
        }
    }
}

function openSellRequestsModal() {
    if (!isDM) return;
    const overlay = document.getElementById('sell-requests-overlay');
    if (!overlay) return;
    renderSellRequestsModal();
    overlay.classList.add('active');
}

function closeSellRequestsModal() {
    const overlay = document.getElementById('sell-requests-overlay');
    if (overlay) overlay.classList.remove('active');
}

function setupSellRequestsUI() {
    const openBtn = document.getElementById('btn-open-sell-requests');
    const closeBtn = document.getElementById('btn-close-sell-requests');
    const overlay = document.getElementById('sell-requests-overlay');
    const modalBody = document.getElementById('sell-requests-modal-body');

    if (openBtn) openBtn.addEventListener('click', openSellRequestsModal);
    if (closeBtn) closeBtn.addEventListener('click', closeSellRequestsModal);
    if (overlay) {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeSellRequestsModal();
        });
    }
    if (modalBody) {
        modalBody.addEventListener('click', (e) => {
            const approveBtn = e.target.closest('[data-approve-sell-id]');
            if (approveBtn) {
                approveSellRequest(approveBtn.dataset.approveSellId);
                return;
            }
            const rejectBtn = e.target.closest('[data-reject-sell-id]');
            if (rejectBtn) {
                rejectSellRequest(rejectBtn.dataset.rejectSellId);
            }
        });
    }

    const sContainer = document.getElementById('sell-container');
    if (sContainer) {
        sContainer.addEventListener('click', (e) => {
            const cancelBtn = e.target.closest('[data-cancel-sell-id]');
            if (cancelBtn) {
                cancelSellRequest(cancelBtn.dataset.cancelSellId);
            }
        });
    }

    renderDmSellRequestsBar();
}

function renderSellRequestsModal() {
    const body = document.getElementById('sell-requests-modal-body');
    if (!body) return;

    const pending = sellRequestsData.filter(r => r && r.status === 'pending');
    const resolved = sellRequestsData.filter(r => r && r.status !== 'pending').slice(0, 12);

    let html = '';
    if (pending.length === 0) {
        html += `
            <div style="text-align: center; color: #aaa; padding: 28px 16px; background: rgba(0,0,0,0.25); border-radius: 10px; border: 1px dashed rgba(212,175,55,0.25);">
                <span style="font-size: 2.4em; display: block; margin-bottom: 8px;">⚖️</span>
                <p style="margin: 0; color: #ddd;">No hay ventas pendientes de aprobación ahora mismo.</p>
                <p style="margin: 4px 0 0 0; font-size: 0.85em; color: #888;">Cuando un jugador solicite vender un objeto, aparecerá aquí al instante.</p>
            </div>
        `;
    } else {
        html += pending.map((r) => {
            const busy = sellRequestBusyIds.has(r.id);
            const safeId = escapeHtml(r.id);
            const coin = String(r.priceCoin || 'po').toLowerCase();
            const safeImg = r.itemImage ? escapeHtml(r.itemImage) : '';
            const createdStr = r.createdAt ? new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
            return `
                <div class="sell-request-card" data-req-card="${safeId}">
                    <div class="sell-request-card-top">
                        ${safeImg
                            ? `<img src="${safeImg}" alt="${escapeHtml(r.itemName)}" class="sell-request-thumb" onerror="this.style.display='none'">`
                            : `<div class="sell-request-thumb-placeholder">🎒</div>`}
                        <div class="sell-request-meta">
                            <h4 class="sell-request-title">${r.itemQty}x ${escapeHtml(r.itemName)}</h4>
                            <div class="sell-request-sub">
                                Jugador: <strong style="color:#fff;">${escapeHtml(r.playerName)}</strong>
                                ${r.vendorName ? ` • Tienda: <strong style="color:#f1c40f;">${escapeHtml(r.vendorName)}</strong>` : ''}
                                ${createdStr ? ` • ${escapeHtml(createdStr)}` : ''}
                            </div>
                            <div class="sell-request-sub" style="margin-top: 2px;">
                                Oferta propuesta: <strong style="color:#2ecc71;">${escapeHtml(r.priceFormatted)}</strong>
                            </div>
                        </div>
                    </div>
                    <div class="sell-request-price-edit">
                        <span>Precio final (DM):</span>
                        <input type="number" id="dm-sell-price-${safeId}" value="${Number(r.priceNum) || 0}" min="0" step="0.5" class="input-field" style="width: 78px; margin-bottom: 0; padding: 5px 6px; text-align: center;">
                        <select id="dm-sell-coin-${safeId}" class="input-field" style="width: 74px; margin-bottom: 0; padding: 5px 6px;">
                            <option value="po" ${coin === 'po' ? 'selected' : ''}>PO</option>
                            <option value="pp" ${coin === 'pp' ? 'selected' : ''}>PP</option>
                            <option value="pe" ${coin === 'pe' ? 'selected' : ''}>PE</option>
                            <option value="pc" ${coin === 'pc' ? 'selected' : ''}>PC</option>
                            <option value="ppt" ${coin === 'ppt' ? 'selected' : ''}>PPT</option>
                        </select>
                        <input type="text" id="dm-sell-reason-${safeId}" placeholder="Motivo opcional si rechazas..." class="input-field sell-request-reason-input">
                    </div>
                    <div class="sell-request-actions">
                        <button type="button" class="btn-danger btn-small" data-reject-sell-id="${safeId}" ${busy ? 'disabled' : ''}>❌ Rechazar</button>
                        <button type="button" class="btn-success btn-small" data-approve-sell-id="${safeId}" ${busy ? 'disabled' : ''}>✅ Aceptar Venta</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    if (resolved.length > 0) {
        html += `<div class="sell-request-history-title">Historial reciente</div>`;
        html += resolved.map((r) => {
            const statusLabel = r.status === 'approved'
                ? 'Aceptada'
                : r.status === 'rejected'
                    ? 'Rechazada'
                    : 'Cancelada';
            const priceText = r.finalPriceFormatted || r.priceFormatted || '';
            return `
                <div class="sell-request-history-row">
                    <span>
                        <strong>${escapeHtml(r.playerName)}</strong> — ${r.itemQty}x ${escapeHtml(r.itemName)}
                        ${priceText ? `(${escapeHtml(priceText)})` : ''}
                        ${r.status === 'rejected' && r.rejectReason ? `<em style="color:#ff9b9b;"> — ${escapeHtml(r.rejectReason)}</em>` : ''}
                    </span>
                    <span class="sell-request-history-badge ${escapeHtml(r.status)}">${statusLabel}</span>
                </div>
            `;
        }).join('');
    }

    body.innerHTML = html;
}

window.approveSellRequest = async function(requestId) {
    if (!isDM || !requestId || sellRequestBusyIds.has(requestId)) return;
    sellRequestBusyIds.add(requestId);
    const priceInput = document.getElementById(`dm-sell-price-${requestId}`);
    const coinSelect = document.getElementById(`dm-sell-coin-${requestId}`);
    const payload = {};
    if (priceInput && priceInput.value !== '') {
        payload.priceNum = Number(priceInput.value);
    }
    if (coinSelect && coinSelect.value) {
        payload.priceCoin = coinSelect.value;
    }

    try {
        const res = await fetch(`/api/shop/sell-requests/${encodeURIComponent(requestId)}/approve`, {
            method: 'POST',
            credentials: 'include',
            headers: getShopAuthHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'No se pudo aceptar la venta.');

        await Promise.all([loadPlayers(), loadSellRequests()]);
        showNotification(`✅ Venta aceptada: ${data.request.playerName} recibe +${data.earnedFormatted}`);
        if (audioCoin) {
            audioCoin.currentTime = 0;
            audioCoin.volume = 0.5;
            audioCoin.play().catch(() => {});
        }
    } catch (e) {
        alert(e.message || 'Error al aceptar venta');
    } finally {
        sellRequestBusyIds.delete(requestId);
        renderSellRequestsModal();
    }
};

window.rejectSellRequest = async function(requestId) {
    if (!isDM || !requestId || sellRequestBusyIds.has(requestId)) return;
    sellRequestBusyIds.add(requestId);
    const reasonInput = document.getElementById(`dm-sell-reason-${requestId}`);
    const reason = reasonInput ? reasonInput.value.trim() : '';

    try {
        const res = await fetch(`/api/shop/sell-requests/${encodeURIComponent(requestId)}/reject`, {
            method: 'POST',
            credentials: 'include',
            headers: getShopAuthHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ reason })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'No se pudo rechazar la venta.');

        await loadSellRequests();
        showNotification(`❌ Venta rechazada: ${data.request.itemQty}x ${data.request.itemName}`);
    } catch (e) {
        alert(e.message || 'Error al rechazar venta');
    } finally {
        sellRequestBusyIds.delete(requestId);
        renderSellRequestsModal();
    }
};

window.cancelSellRequest = async function(requestId) {
    if (!requestId || sellRequestBusyIds.has(requestId)) return;
    if (!confirm('¿Cancelar esta solicitud de venta?')) return;
    sellRequestBusyIds.add(requestId);
    try {
        const res = await fetch(`/api/shop/sell-requests/${encodeURIComponent(requestId)}`, {
            method: 'DELETE',
            credentials: 'include',
            headers: getShopAuthHeaders()
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'No se pudo cancelar la solicitud.');

        await loadSellRequests();
        showNotification('Solicitud de venta cancelada.');
    } catch (e) {
        alert(e.message || 'Error al cancelar solicitud');
    } finally {
        sellRequestBusyIds.delete(requestId);
        if (currentShopMode === 'sell') renderSellInventory();
    }
};

window.renderSellInventory = function() {
    const sContainer = document.getElementById('sell-container');
    if (!sContainer) return;
    sContainer.innerHTML = '';

    const player = getActivePlayer();
    if (!player) {
        sContainer.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: #ccc; padding: 30px;">Selecciona un personaje en el lateral para ver sus objetos en venta.</p>';
        return;
    }

    if (!isDM) {
        const banner = document.createElement('div');
        banner.className = 'sell-info-banner';
        banner.innerHTML = '<span>⚖️</span><span>Todas las ventas requieren la <strong>aceptación del Dungeon Master</strong>. El objeto y las monedas se actualizarán cuando el DM acepte tu solicitud.</span>';
        sContainer.appendChild(banner);
    }

    const playerPending = sellRequestsData.filter(r => r && r.status === 'pending' && r.playerId === player.id);
    if (playerPending.length > 0) {
        const box = document.createElement('div');
        box.className = 'player-pending-sales-box';
        box.innerHTML = `
            <h4 class="player-pending-sales-title">⏳ Tus solicitudes de venta pendientes (${playerPending.length})</h4>
            ${playerPending.map(r => `
                <div class="player-pending-sale-row">
                    <span>
                        <strong>${r.itemQty}x ${escapeHtml(r.itemName)}</strong>
                        ${r.vendorName ? ` en ${escapeHtml(r.vendorName)}` : ''}
                        — <strong style="color:#f1c40f;">${escapeHtml(r.priceFormatted)}</strong>
                    </span>
                    <button type="button" class="btn-danger btn-small" style="flex:0 0 auto; padding: 4px 10px;" data-cancel-sell-id="${escapeHtml(r.id)}">✕ Cancelar</button>
                </div>
            `).join('')}
        `;
        sContainer.appendChild(box);
    }

    const items = player.inventory || [];
    if (items.length === 0) {
        const empty = document.createElement('div');
        empty.style.cssText = 'grid-column: 1/-1; text-align: center; color: #aaa; padding: 40px; background: rgba(0,0,0,0.25); border-radius: 12px; border: 1px dashed var(--border-color);';
        empty.innerHTML = `
            <span style="font-size: 3em; display: block; margin-bottom: 10px;">🎒</span>
            <h3 style="color: var(--gold); margin-bottom: 5px; font-family: 'Cinzel', serif;">La mochila de ${escapeHtml(player.name)} está vacía</h3>
            <p style="font-size: 0.9em; color: #888;">No tienes ningún objeto en tu inventario para empeñar o vender.</p>
        `;
        sContainer.appendChild(empty);
        return;
    }

    items.forEach((item, idx) => {
        const itemObj = typeof item === 'string' ? { name: item, qty: 1 } : item;
        const name = itemObj.name || 'Objeto';
        const qty = Math.max(1, parseInt(itemObj.qty, 10) || 1);
        const pendingQty = getPendingSellQtyForItem(player.id, name);
        const availableQty = Math.max(0, qty - pendingQty);
        const desc = itemObj.desc || '';
        const image = itemObj.image || null;

        let suggestedUnitPrice = 5;
        let suggestedCoin = 'po';
        if (itemObj.priceNum !== undefined && Number(itemObj.priceNum) > 0) {
            suggestedUnitPrice = Math.max(1, Math.floor(Number(itemObj.priceNum) * 0.5));
            suggestedCoin = itemObj.priceCoin || 'po';
        } else {
            const lowName = name.toLowerCase();
            let matched = false;
            for (const vk in shopData) {
                if (matched) break;
                const vItems = shopData[vk].items || [];
                for (const si of vItems) {
                    const variants = getItemVariants(si);
                    const matchedVar = variants.find(v => v.itemName && v.itemName.toLowerCase() === lowName);
                    if (matchedVar) {
                        suggestedUnitPrice = Math.max(1, Math.floor((Number(matchedVar.priceNum) || 10) * 0.5));
                        suggestedCoin = matchedVar.priceCoin || si.priceCoin || 'po';
                        matched = true;
                        break;
                    }
                    if (si.name && si.name.toLowerCase() === lowName) {
                        suggestedUnitPrice = Math.max(1, Math.floor((Number(si.priceNum) || 10) * 0.5));
                        suggestedCoin = si.priceCoin || 'po';
                        matched = true;
                        break;
                    }
                }
            }
        }

        const safeName = escapeHtml(name);
        const safeDesc = escapeHtml(desc);
        const safeImg = image ? escapeHtml(image) : '';

        const card = document.createElement('div');
        card.className = 'sell-item-card';
        card.innerHTML = `
            <div style="display: flex; gap: 14px; align-items: flex-start;">
                ${safeImg ? `<img src="${safeImg}" alt="${safeName}" class="zoomable-item-image" title="Haz clic para ampliar imagen" onerror="this.dataset.broken='1'; this.style.display='none'" style="width: 55px; height: 55px; object-fit: cover; border-radius: 8px; border: 1px solid var(--border-color);">` : `<div style="width: 55px; height: 55px; background: rgba(255,255,255,0.05); border: 1px solid var(--border-color); border-radius: 8px; display:flex; align-items:center; justify-content:center; font-size: 24px;">🎒</div>`}
                <div style="flex: 1; min-width: 0;">
                    <h4 style="color: var(--gold); margin: 0; font-size: 1.05em; font-family: 'Cinzel', serif;" class="truncate">${safeName}</h4>
                    <div>
                        <span style="font-size: 0.82em; color: #2ecc71; font-weight: bold; background: rgba(46,204,113,0.1); padding: 1px 6px; border-radius: 10px; display: inline-block; margin-top: 2px;">x${qty} en mochila</span>
                        ${pendingQty > 0 ? `<span class="sell-pending-badge">⏳ ${pendingQty} en espera</span>` : ''}
                    </div>
                    ${safeDesc ? `<p style="font-size: 0.82em; color: #bbb; margin-top: 4px; line-height: 1.3;" class="truncate">${safeDesc}</p>` : ''}
                </div>
            </div>
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 10px; margin-top: 5px;">
                <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                    ${availableQty > 1 ? `
                        <span style="font-size: 0.82em; color: #aaa;">Cant.:</span>
                        <input type="number" id="sell-qty-${idx}" value="1" min="1" max="${availableQty}" class="input-field" style="width: 54px; margin-bottom: 0; padding: 4px; text-align: center; border-radius: 6px;">
                    ` : ''}
                    <span style="font-size: 0.82em; color: #aaa;">Total:</span>
                    <input type="number" id="sell-price-${idx}" value="${suggestedUnitPrice}" min="0" step="0.5" class="input-field" style="width: 68px; margin-bottom: 0; padding: 4px; text-align: center; border-radius: 6px;">
                    <select id="sell-coin-${idx}" class="input-field" style="width: 68px; margin-bottom: 0; padding: 4px; border-radius: 6px;">
                        <option value="po" ${suggestedCoin === 'po' ? 'selected' : ''}>PO</option>
                        <option value="pp" ${suggestedCoin === 'pp' ? 'selected' : ''}>PP</option>
                        <option value="pe" ${suggestedCoin === 'pe' ? 'selected' : ''}>PE</option>
                        <option value="pc" ${suggestedCoin === 'pc' ? 'selected' : ''}>PC</option>
                        <option value="ppt" ${suggestedCoin === 'ppt' ? 'selected' : ''}>PPT</option>
                    </select>
                </div>
                <button type="button" class="btn-success sell-submit-btn" style="padding: 6px 14px; font-size: 0.86em; font-weight: bold; border-radius: 6px;" ${availableQty === 0 ? 'disabled' : ''}>
                    ${availableQty === 0 ? '⏳ En espera del DM' : (isDM ? '💸 Vender (Directo)' : '📨 Solicitar Venta')}
                </button>
            </div>
        `;

        const qtyInput = card.querySelector(`#sell-qty-${idx}`);
        const priceInput = card.querySelector(`#sell-price-${idx}`);
        if (qtyInput && priceInput) {
            qtyInput.addEventListener('input', () => {
                const clamped = Math.max(1, Math.min(availableQty, parseInt(qtyInput.value, 10) || 1));
                priceInput.value = String(suggestedUnitPrice * clamped);
            });
        }

        const submitBtn = card.querySelector('.sell-submit-btn');
        if (submitBtn && availableQty > 0) {
            submitBtn.addEventListener('click', () => sellItemToVendor(name, idx));
        }

        const sellImgEl = card.querySelector('.zoomable-item-image');
        if (sellImgEl && image) {
            sellImgEl.addEventListener('click', (e) => {
                if (sellImgEl.dataset.broken === '1') return;
                e.stopPropagation();
                openImageLightbox(image, name, `En mochila: x${qty}`, desc || '');
            });
        }
        sContainer.appendChild(card);
    });
};

window.sellItemToVendor = async function(itemName, idx) {
    const player = getActivePlayer();
    if (!player) return alert("Jugador no seleccionado");

    const qtyInput = document.getElementById(`sell-qty-${idx}`);
    const priceInput = document.getElementById(`sell-price-${idx}`);
    const coinSelect = document.getElementById(`sell-coin-${idx}`);
    const sellQty = Math.max(1, parseInt(qtyInput ? qtyInput.value : 1, 10) || 1);
    const priceNum = Number(priceInput ? priceInput.value : 5);
    const safePriceNum = Number.isFinite(priceNum) && priceNum >= 0 ? priceNum : 0;
    const priceCoin = coinSelect ? coinSelect.value : 'po';
    const vendorName = (currentVendorKey && shopData[currentVendorKey]?.name) ? shopData[currentVendorKey].name : 'Comerciante';

    const confirmMsg = isDM
        ? `¿Vender directamente ${sellQty}x "${itemName}" por ${safePriceNum} ${priceCoin.toUpperCase()}?`
        : `¿Enviar solicitud al DM para vender ${sellQty}x "${itemName}" por ${safePriceNum} ${priceCoin.toUpperCase()} en ${vendorName}?`;
    if (!confirm(confirmMsg)) return;

    try {
        const res = await fetch(`/api/players/${encodeURIComponent(player.id)}/sell`, {
            method: 'POST',
            credentials: 'include',
            headers: getShopAuthHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({
                itemName,
                itemQty: sellQty,
                priceNum: safePriceNum,
                priceCoin,
                pricePC: Math.round(safePriceNum * (COIN_RATES[priceCoin] || 100)),
                isTotalPrice: true,
                list: 'inventory',
                vendorKey: currentVendorKey || '',
                vendorName
            })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Error al vender objeto');

        if (data.pending) {
            await loadSellRequests();
            renderSellInventory();
            showNotification('📨 Solicitud enviada al DM. Esperando aprobación...');
            return;
        }

        if (data.player) {
            const pIdx = playersData.findIndex(p => p.id === player.id);
            if (pIdx !== -1) {
                playersData[pIdx] = data.player;
            }
        }

        await loadPlayers();
        renderPlayers();
        renderSellInventory();
        showNotification(`¡Vendido! +${data.earnedFormatted || `${safePriceNum} ${priceCoin.toUpperCase()}`}`);

        if (audioCoin) {
            audioCoin.currentTime = 0;
            audioCoin.volume = 0.5;
            audioCoin.play().catch(e => {});
        }
        if (window.confetti) {
            confetti({
                particleCount: 80,
                spread: 60,
                origin: { y: 0.7 },
                colors: ['#2ecc71', '#f1c40f', '#d4af37']
            });
        }
    } catch (e) {
        alert(e.message);
    }
};

// --- CARRITO FLOTANTE Y DRAWER ---
function updateFloatingCart() {
    const player = getActivePlayer();
    const badge = document.getElementById('floating-cart-badge');
    if (!player || !player.cart) {
        if (badge) badge.style.display = 'none';
        return;
    }

    const totalQty = player.cart.reduce((sum, item) => sum + (item.qty || 1), 0);
    if (badge) {
        if (totalQty > 0) {
            badge.textContent = totalQty;
            badge.style.display = 'inline-block';
        } else {
            badge.style.display = 'none';
        }
    }
}

function openCartDrawer() {
    const player = getActivePlayer();
    if (!player) return alert("Selecciona un jugador primero");
    const overlay = document.getElementById('cart-drawer-overlay');
    if (!overlay) return;

    renderCartDrawerContent(player);
    overlay.classList.add('active');
}

function closeCartDrawer() {
    const overlay = document.getElementById('cart-drawer-overlay');
    if (overlay) overlay.classList.remove('active');
}

const fCartBtn = document.getElementById('btn-floating-cart');
const fCloseCartBtn = document.getElementById('btn-close-cart-drawer');
const fCartOverlay = document.getElementById('cart-drawer-overlay');

if (fCartBtn) fCartBtn.addEventListener('click', openCartDrawer);
if (fCloseCartBtn) fCloseCartBtn.addEventListener('click', closeCartDrawer);
if (fCartOverlay) {
    fCartOverlay.addEventListener('click', (e) => {
        if (e.target === fCartOverlay) closeCartDrawer();
    });
}

function renderCartDrawerContent(player) {
    const cContent = document.getElementById('cart-drawer-content');
    const cFooter = document.getElementById('cart-drawer-footer');
    if (!cContent || !cFooter) return;

    const cart = player.cart || [];
    if (cart.length === 0) {
        cContent.innerHTML = `
            <div style="text-align: center; color: #888; padding: 35px 20px;">
                <span style="font-size: 2.8em; display: block; margin-bottom: 10px;">🛒</span>
                <p style="font-size: 1.05em; color: #ccc;">Tu cesta está vacía.<br/><span style="font-size: 0.85em; color: #888;">¡Añade objetos desde el catálogo!</span></p>
            </div>
        `;
        cFooter.innerHTML = '';
        return;
    }

    let totalPC = 0;
    const playerIndex = playersData.findIndex(p => p.id === player.id);

    cContent.innerHTML = cart.map((item, idx) => {
        const itemUnitPC = (item.pricePC !== undefined && item.pricePC !== null)
            ? Number(item.pricePC)
            : ((Number(item.priceNum) || 0) * (COIN_RATES[item.priceCoin || 'po'] || 100));
        const itemTotalPC = itemUnitPC * (item.qty || 1);
        totalPC += itemTotalPC;

        const unitDisplay = item.priceFormatted || `${item.priceNum} ${(item.priceCoin || 'po').toUpperCase()}`;

        return `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 12px; background: rgba(0,0,0,0.35); border-radius: 4px; margin-bottom: 8px; border: 1px solid var(--border-color);">
                <div style="flex: 1; min-width: 0; padding-right: 10px;">
                    <div style="font-weight: bold; color: var(--gold); font-family:'Cinzel',serif;" class="truncate">${escapeHtml(item.name)}</div>
                    <div style="font-size: 0.85em; color: #aaa;">${unitDisplay} c/u</div>
                </div>
                <div style="display: flex; align-items: center; gap: 8px;">
                    <button class="btn-action" style="padding: 2px 8px; border-radius: 4px;" onclick="removeFromCart(${playerIndex}, ${idx}); renderCartDrawerContent(playersData[${playerIndex}]); updateFloatingCart();">➖</button>
                    <span style="font-weight: bold; min-width: 20px; text-align: center;">${item.qty || 1}</span>
                    <button class="btn-action" style="padding: 2px 8px; border-radius: 4px;" onclick="incrementCartItem(${playerIndex}, ${idx}); renderCartDrawerContent(playersData[${playerIndex}]); updateFloatingCart();">➕</button>
                </div>
            </div>
        `;
    }).join('');

    const wealthPC = calculatePlayerWealthPC(player);
    const canAfford = wealthPC >= totalPC;

        const vaultPC = calculateVaultWealthPC();
    const canAffordPersonal = wealthPC >= totalPC;
    const canAffordVault = vaultPC >= totalPC;

    cFooter.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 1.05em;">
            <span style="color: #ccc;">Coste Total:</span>
            <span style="font-weight: bold; color: var(--gold); font-family:'Cinzel',serif;">${formatPCToDisplay(totalPC)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; font-size: 0.85em;">
            <span style="color: #888;">Tu riqueza personal:</span>
            <span style="color: ${canAffordPersonal ? '#2ecc71' : '#e74c3c'}; font-weight: bold; font-family:'Cinzel',serif;">${formatPCToDisplay(wealthPC)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; font-size: 0.85em;">
            <span style="color: #888;">Cofre Común (${player.group || 'Grupo'}):</span>
            <span style="color: ${canAffordVault ? '#2ecc71' : '#e74c3c'}; font-weight: bold; font-family:'Cinzel',serif;">${formatPCToDisplay(vaultPC)}</span>
        </div>
        <div style="display: flex; flex-direction: column; gap: 8px;">
            <button 
                class="btn-success" 
                style="width: 100%; padding: 10px; font-size: 0.95em; font-weight: bold; border-radius:4px; ${!canAffordPersonal ? 'opacity: 0.45; cursor: not-allowed;' : ''}" 
                onclick="${canAffordPersonal ? `checkoutCart(${playerIndex}, false); closeCartDrawer();` : 'alert("Fondos personales insuficientes")'}"
            >
                💳 Pagar con Monedero Propio
            </button>
            <button 
                class="btn-action" 
                style="width: 100%; padding: 10px; font-size: 0.95em; font-weight: bold; border-radius:4px; border:1px solid var(--gold); color:var(--gold); ${!canAffordVault ? 'opacity: 0.45; cursor: not-allowed;' : ''}" 
                onclick="${canAffordVault ? `checkoutCart(${playerIndex}, true); closeCartDrawer();` : 'alert("El Cofre Común no tiene fondos suficientes")'}"
            >
                🐖 Pagar con Cofre Común
            </button>
        </div>
    `;
}

function formatPCToDisplay(totalPC) {
    return formatPriceFromPC(totalPC, 'po');
}

// --- BOTE COMÚN DEL GRUPO E HISTORIAL ---
async function loadBankData() {
    try {
        const currentGroup = (isDM ? selectedGroupDM : (localStorage.getItem('loginGroup') || 'Grupo Principal'));
        const groupLabel = document.getElementById('vault-group-label');
        if (groupLabel) groupLabel.textContent = currentGroup;

        const authToken = localStorage.getItem('authToken') || '';
        const bankHeaders = authToken ? { 'x-auth-token': authToken } : undefined;
        const res = await fetch(`/api/bank?group=${encodeURIComponent(currentGroup)}&t=${Date.now()}`, {
            credentials: 'include',
            headers: bankHeaders
        });
        if (!res.ok) return;
        const data = await res.json();
        const vault = data.vault || { ppt: 0, po: 0, pe: 0, pp: 0, pc: 0 };
        currentVaultData = vault;
        ['ppt', 'po', 'pe', 'pp', 'pc'].forEach(coin => {
            const el = document.getElementById(`vault-coin-${coin}`);
            if (el) el.textContent = vault[coin] || 0;
        });

        const historyList = document.getElementById('bank-history-list');
        if (historyList) {
            const txs = data.transactions || [];
            if (txs.length === 0) {
                historyList.innerHTML = '<div style="text-align: center; color: #777; font-style: italic; padding: 15px;">No hay movimientos recientes registrados.</div>';
            } else {
                historyList.innerHTML = txs.map(tx => {
                    const d = new Date(tx.timestamp);
                    const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                    let icon = '🪙';
                    let desc = '';
                    if (tx.type === 'deposit') {
                        icon = '📥';
                        desc = `<strong>${tx.playerName}</strong> aportó <strong>${tx.amount} ${tx.coin.toUpperCase()}</strong> al Bote`;
                    } else if (tx.type === 'withdraw') {
                        icon = '📤';
                        desc = `<strong>${tx.playerName}</strong> retiró <strong>${tx.amount} ${tx.coin.toUpperCase()}</strong> del Bote`;
                    } else if (tx.type === 'bizum') {
                        icon = '💸';
                        desc = tx.text || `Bizum de <strong>${tx.details?.from || 'Jugador'}</strong> a <strong>${tx.details?.to || 'Jugador'}</strong> (${tx.details?.amount} ${tx.details?.coin?.toUpperCase()})`;
                    } else {
                        icon = '🔄';
                        desc = tx.text || 'Operación en el banco';
                    }
                    return `<div class="history-item">
                        <div style="display:flex; align-items:center; gap:8px;">
                            <span>${icon}</span>
                            <span>${desc}</span>
                        </div>
                        <span style="font-size:0.78em; color:#888; font-mono">${time}</span>
                    </div>`;
                }).join('');
            }
        }
    } catch (e) {
        console.error("Error loading bank data:", e);
    }
}

const vDepositBtn = document.getElementById('btn-vault-deposit');
const vWithdrawBtn = document.getElementById('btn-vault-withdraw');

if (vDepositBtn) {
    vDepositBtn.addEventListener('click', async () => {
        const vSelect = document.getElementById('vault-player-select');
        const vAmt = document.getElementById('vault-amount');
        const vCoin = document.getElementById('vault-coin-select');

        const playerId = vSelect ? vSelect.value : null;
        if (!playerId) return alert("Selecciona un jugador.");
        const amount = parseInt(vAmt.value) || 0;
        const coin = vCoin ? vCoin.value : 'po';
        if (amount <= 0) return alert("Introduce una cantidad válida mayor a 0.");

        const player = playersData.find(p => p.id === playerId);
        if (!player) return alert("Jugador no encontrado.");
        if ((player.money[coin] || 0) < amount) {
            return alert(`${player.name} no tiene suficientes monedas de ${coin.toUpperCase()} (${player.money[coin] || 0}).`);
        }

        try {
            const currentGroup = (isDM ? selectedGroupDM : (player.group || 'Grupo Principal'));
            const authToken = localStorage.getItem('authToken') || '';
            const depositHeaders = { 'Content-Type': 'application/json' };
            if (authToken) depositHeaders['x-auth-token'] = authToken;
            const res = await fetch('/api/bank/deposit', {
                method: 'POST',
                credentials: 'include',
                headers: depositHeaders,
                body: JSON.stringify({ playerId, amount, coin, group: currentGroup })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Error al depositar');
            
            await loadPlayers();
            renderPlayers();
            if (typeof refreshBankUI === 'function') refreshBankUI();
            loadBankData();
            if (typeof playBankerActionAnimation === 'function') playBankerActionAnimation();
            showNotification(`¡Aportación de ${amount} ${coin.toUpperCase()} al Bote Común!`);
            if (audioCoin) {
                audioCoin.currentTime = 0;
                audioCoin.volume = 0.5;
                audioCoin.play().catch(e => {});
            }
        } catch (e) {
            alert(e.message);
        }
    });
}

if (vWithdrawBtn) {
    vWithdrawBtn.addEventListener('click', async () => {
        const vSelect = document.getElementById('vault-player-select');
        const vAmt = document.getElementById('vault-amount');
        const vCoin = document.getElementById('vault-coin-select');

        const playerId = vSelect ? vSelect.value : null;
        if (!playerId) return alert("Selecciona un jugador.");
        const amount = parseInt(vAmt.value) || 0;
        const coin = vCoin ? vCoin.value : 'po';
        if (amount <= 0) return alert("Introduce una cantidad válida mayor a 0.");

        const player = playersData.find(p => p.id === playerId);
        if (!player) return alert("Jugador no encontrado.");

        try {
            const currentGroup = (isDM ? selectedGroupDM : (player.group || 'Grupo Principal'));
            const authToken = localStorage.getItem('authToken') || '';
            const withdrawHeaders = { 'Content-Type': 'application/json' };
            if (authToken) withdrawHeaders['x-auth-token'] = authToken;
            const res = await fetch('/api/bank/withdraw', {
                method: 'POST',
                credentials: 'include',
                headers: withdrawHeaders,
                body: JSON.stringify({ playerId, amount, coin, group: currentGroup })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Error al retirar');
            
            await loadPlayers();
            renderPlayers();
            if (typeof refreshBankUI === 'function') refreshBankUI();
            loadBankData();
            if (typeof playBankerActionAnimation === 'function') playBankerActionAnimation();
            showNotification(`¡Retirada de ${amount} ${coin.toUpperCase()} del Bote Común para ${player.name}!`);
            if (audioCoin) {
                audioCoin.currentTime = 0;
                audioCoin.volume = 0.5;
                audioCoin.play().catch(e => {});
            }
        } catch (e) {
            alert(e.message);
        }
    });
}

// =============================================================
// MOVER / COPIAR OBJETOS ENTRE VENDEDORES Y SELECCIÓN MÚLTIPLE
// =============================================================

let activeRenderedVendorKey = null;
let bulkSelectMode = false;
let selectedBulkItemIds = new Set();
let currentlyRenderedItems = [];
let transferModalState = { sourceVendorKey: null, itemIds: [], targetVendorKey: null };
let lastTransferTargetVendorKey = null;

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function updateBulkTransferBar() {
    const bar = document.getElementById('bulk-transfer-bar');
    const countEl = document.getElementById('bulk-selected-count');
    const openBtn = document.getElementById('btn-bulk-open-modal');
    const toggleBtn = document.getElementById('btn-bulk-select');

    if (toggleBtn) {
        toggleBtn.classList.toggle('active', bulkSelectMode);
        toggleBtn.textContent = bulkSelectMode ? '☑️ Selección activa' : '☑️ Mover varios';
    }

    if (!bar) return;

    if (!isDM || !bulkSelectMode) {
        bar.classList.add('hidden');
        return;
    }

    bar.classList.remove('hidden');
    const count = selectedBulkItemIds.size;
    if (countEl) {
        countEl.textContent = count === 1 ? '1 seleccionado' : `${count} seleccionados`;
    }
    if (openBtn) {
        openBtn.disabled = count === 0;
    }
}

function exitBulkSelectMode(shouldRerender = true) {
    const wasActive = bulkSelectMode || selectedBulkItemIds.size > 0;
    bulkSelectMode = false;
    selectedBulkItemIds.clear();
    updateBulkTransferBar();
    if (shouldRerender && wasActive && currentVendorKey && shopData[currentVendorKey]) {
        if (typeof window.performLocalSearch === 'function') window.performLocalSearch();
        else renderItems(shopData[currentVendorKey].items || []);
    }
}

function rerenderCurrentVendorItems() {
    if (!currentVendorKey || !shopData[currentVendorKey]) return;
    if (typeof window.performLocalSearch === 'function') window.performLocalSearch();
    else renderItems(shopData[currentVendorKey].items || []);
}

const btnBulkSelect = document.getElementById('btn-bulk-select');
const btnBulkSelectAll = document.getElementById('btn-bulk-select-all');
const btnBulkClear = document.getElementById('btn-bulk-clear');
const btnBulkOpenModal = document.getElementById('btn-bulk-open-modal');
const btnBulkCancel = document.getElementById('btn-bulk-cancel');

if (btnBulkSelect) {
    btnBulkSelect.addEventListener('click', () => {
        if (!isDM || !currentVendorKey) return;
        bulkSelectMode = !bulkSelectMode;
        if (!bulkSelectMode) selectedBulkItemIds.clear();
        updateBulkTransferBar();
        rerenderCurrentVendorItems();
    });
}

if (btnBulkSelectAll) {
    btnBulkSelectAll.addEventListener('click', () => {
        if (!isDM || !bulkSelectMode) return;
        currentlyRenderedItems.forEach((it) => {
            if (it && it.id) selectedBulkItemIds.add(it.id);
        });
        updateBulkTransferBar();
        rerenderCurrentVendorItems();
    });
}

if (btnBulkClear) {
    btnBulkClear.addEventListener('click', () => {
        selectedBulkItemIds.clear();
        updateBulkTransferBar();
        rerenderCurrentVendorItems();
    });
}

if (btnBulkOpenModal) {
    btnBulkOpenModal.addEventListener('click', () => {
        if (!isDM || !currentVendorKey || selectedBulkItemIds.size === 0) return;
        window.openTransferModal(currentVendorKey, Array.from(selectedBulkItemIds));
    });
}

if (btnBulkCancel) {
    btnBulkCancel.addEventListener('click', () => exitBulkSelectMode(true));
}

function closeTransferModal() {
    const overlay = document.getElementById('transfer-item-overlay');
    if (overlay) overlay.classList.remove('active');
    transferModalState = { sourceVendorKey: null, itemIds: [], targetVendorKey: null };
}

function updateTransferActionButtons() {
    const moveBtn = document.getElementById('btn-transfer-move');
    const copyBtn = document.getElementById('btn-transfer-copy');
    const disabled = !transferModalState.targetVendorKey;
    if (moveBtn) moveBtn.disabled = disabled;
    if (copyBtn) copyBtn.disabled = disabled;
}

function renderTransferVendorList(filterTerm = '') {
    const listEl = document.getElementById('transfer-vendors-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    const sourceKey = transferModalState.sourceVendorKey;
    const normTerm = String(filterTerm || '').toLowerCase().trim();
    const otherKeys = Object.keys(shopData).filter((k) => k !== sourceKey);
    const filteredKeys = otherKeys.filter((k) => {
        if (!normTerm) return true;
        const v = shopData[k] || {};
        return String(v.name || '').toLowerCase().includes(normTerm) ||
               String(v.title || '').toLowerCase().includes(normTerm);
    });

    if (filteredKeys.length === 0) {
        transferModalState.targetVendorKey = null;
        listEl.innerHTML = '<div style="text-align:center; color:#888; padding:18px; font-style:italic;">No se encontraron vendedores que coincidan.</div>';
        updateTransferActionButtons();
        return;
    }

    if (!transferModalState.targetVendorKey || !filteredKeys.includes(transferModalState.targetVendorKey)) {
        transferModalState.targetVendorKey = filteredKeys[0];
    }

    filteredKeys.forEach((vKey) => {
        const vendor = shopData[vKey] || {};
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `transfer-vendor-option${transferModalState.targetVendorKey === vKey ? ' selected' : ''}`;

        const imgUrl = vendor.image || `Fotos vendedores/${vendor.name}.png`;
        const img = document.createElement('img');
        img.src = imgUrl;
        img.alt = vendor.name || vKey;
        img.className = 'transfer-vendor-thumb';
        img.onerror = function() { this.src = 'https://via.placeholder.com/40x40?text=?'; };

        const meta = document.createElement('div');
        meta.className = 'transfer-vendor-meta';

        const nameEl = document.createElement('div');
        nameEl.className = 'transfer-vendor-name';
        nameEl.textContent = `${vendor.isBlocked ? '🔒 ' : ''}${vendor.name || vKey}`;

        const subEl = document.createElement('div');
        subEl.className = 'transfer-vendor-sub';
        subEl.textContent = vendor.title || 'Comerciante';

        meta.appendChild(nameEl);
        meta.appendChild(subEl);

        const countEl = document.createElement('span');
        countEl.className = 'transfer-vendor-count';
        const count = Array.isArray(vendor.items) ? vendor.items.length : 0;
        countEl.textContent = `${count} obj.`;

        btn.appendChild(img);
        btn.appendChild(meta);
        btn.appendChild(countEl);

        btn.addEventListener('click', () => {
            transferModalState.targetVendorKey = vKey;
            listEl.querySelectorAll('.transfer-vendor-option').forEach((el) => el.classList.remove('selected'));
            btn.classList.add('selected');
            updateTransferActionButtons();
        });

        listEl.appendChild(btn);
    });

    updateTransferActionButtons();
}

window.openTransferModal = function(sourceVendorKey, itemIds) {
    if (!isDM) return;
    const sourceVendor = shopData[sourceVendorKey];
    if (!sourceVendor) return;

    const cleanIds = Array.isArray(itemIds) ? itemIds.map(String).filter(Boolean) : [];
    const sourceItems = Array.isArray(sourceVendor.items) ? sourceVendor.items : [];
    const matched = sourceItems.filter((it) => it && cleanIds.includes(String(it.id)));
    if (matched.length === 0) return;

    const otherKeys = Object.keys(shopData).filter((k) => k !== sourceVendorKey);
    if (otherKeys.length === 0) {
        alert('Crea primero otro vendedor con "+ Nuevo Vendedor" para poder mover objetos.');
        return;
    }

    const preferredTarget = (lastTransferTargetVendorKey && otherKeys.includes(lastTransferTargetVendorKey))
        ? lastTransferTargetVendorKey
        : otherKeys[0];

    transferModalState = {
        sourceVendorKey,
        itemIds: matched.map((it) => String(it.id)),
        targetVendorKey: preferredTarget
    };

    const summaryEl = document.getElementById('transfer-items-summary');
    const titleEl = document.getElementById('transfer-modal-title');
    if (titleEl) {
        titleEl.textContent = matched.length === 1
            ? '⇄ Mover / Copiar Objeto'
            : `⇄ Mover / Copiar ${matched.length} Objetos`;
    }
    if (summaryEl) {
        const preview = matched.slice(0, 4).map((it) => escapeHtml(it.name)).join(', ');
        const extra = matched.length > 4 ? ` <em>y ${matched.length - 4} más...</em>` : '';
        summaryEl.innerHTML = matched.length === 1
            ? `Desde <strong style="color:var(--gold);">${escapeHtml(sourceVendor.name)}</strong>: <strong>${preview}</strong>`
            : `Desde <strong style="color:var(--gold);">${escapeHtml(sourceVendor.name)}</strong> (${matched.length} objetos): ${preview}${extra}`;
    }

    const searchEl = document.getElementById('transfer-vendor-search');
    if (searchEl) searchEl.value = '';
    renderTransferVendorList('');

    const overlay = document.getElementById('transfer-item-overlay');
    if (overlay) overlay.classList.add('active');
    if (searchEl) setTimeout(() => searchEl.focus(), 40);
};

async function executeItemTransfer(mode) {
    const { sourceVendorKey, itemIds, targetVendorKey } = transferModalState;
    if (!isDM || !sourceVendorKey || !targetVendorKey || sourceVendorKey === targetVendorKey) return;

    const sourceVendor = shopData[sourceVendorKey];
    const targetVendor = shopData[targetVendorKey];
    if (!sourceVendor || !targetVendor) return;

    if (!Array.isArray(sourceVendor.items)) sourceVendor.items = [];
    if (!Array.isArray(targetVendor.items)) targetVendor.items = [];

    const idSet = new Set(itemIds.map(String));
    const matched = sourceVendor.items.filter((it) => it && idSet.has(String(it.id)));
    if (matched.length === 0) {
        closeTransferModal();
        return;
    }

    const existingIds = new Set();
    Object.values(shopData).forEach((v) => {
        (Array.isArray(v?.items) ? v.items : []).forEach((it) => {
            if (it && it.id) existingIds.add(String(it.id));
        });
    });
    const makeUniqueId = () => {
        let candidate;
        do {
            candidate = `i_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        } while (existingIds.has(candidate));
        existingIds.add(candidate);
        return candidate;
    };

    if (mode === 'move') {
        sourceVendor.items = sourceVendor.items.filter((it) => !it || !idSet.has(String(it.id)));
        const targetIds = new Set(targetVendor.items.map((it) => String(it?.id)));
        matched.forEach((src) => {
            const cloned = { ...src };
            if (!cloned.id || targetIds.has(String(cloned.id))) {
                cloned.id = makeUniqueId();
            }
            targetIds.add(String(cloned.id));
            targetVendor.items.push(cloned);
        });
    } else {
        matched.forEach((src) => {
            targetVendor.items.push({ ...src, id: makeUniqueId() });
        });
    }

    lastTransferTargetVendorKey = targetVendorKey;
    selectedBulkItemIds.clear();
    if (sourceVendor.items.length === 0) {
        bulkSelectMode = false;
    }
    updateBulkTransferBar();
    closeTransferModal();

    await saveShop();
    populateCategoryFilters();

    if (currentVendorKey && shopData[currentVendorKey]) {
        openShop(currentVendorKey, true);
    } else {
        renderVendors();
        if (typeof window.performGlobalSearch === 'function') {
            const hasGlobalFilter = (globalSearchInput && globalSearchInput.value.trim() !== '') ||
                (globalFilterCategory && globalFilterCategory.value !== '') ||
                (globalFilterRarity && globalFilterRarity.value !== '');
            if (hasGlobalFilter) window.performGlobalSearch();
        }
    }

    const actionLabel = mode === 'move'
        ? (matched.length === 1 ? 'Movido' : `Movidos ${matched.length} objetos`)
        : (matched.length === 1 ? 'Copiado' : `Copiados ${matched.length} objetos`);
    const itemLabel = matched.length === 1 ? `"${matched[0].name}" ` : '';
    showNotification(`${actionLabel} ${itemLabel}→ ${targetVendor.name}`);
}

const transferOverlay = document.getElementById('transfer-item-overlay');
const btnCloseTransferModal = document.getElementById('btn-close-transfer-modal');
const btnTransferCancel = document.getElementById('btn-transfer-cancel');
const btnTransferMove = document.getElementById('btn-transfer-move');
const btnTransferCopy = document.getElementById('btn-transfer-copy');
const transferVendorSearch = document.getElementById('transfer-vendor-search');

if (btnCloseTransferModal) btnCloseTransferModal.addEventListener('click', closeTransferModal);
if (btnTransferCancel) btnTransferCancel.addEventListener('click', closeTransferModal);
if (transferOverlay) {
    transferOverlay.addEventListener('click', (e) => {
        if (e.target === transferOverlay) closeTransferModal();
    });
}
if (transferVendorSearch) {
    transferVendorSearch.addEventListener('input', () => renderTransferVendorList(transferVendorSearch.value));
}
if (btnTransferMove) btnTransferMove.addEventListener('click', () => executeItemTransfer('move'));
if (btnTransferCopy) btnTransferCopy.addEventListener('click', () => executeItemTransfer('copy'));

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && transferOverlay && transferOverlay.classList.contains('active')) {
        closeTransferModal();
    }
});

// =============================================================
// VISOR DE IMAGEN AMPLIADA (LIGHTBOX)
// =============================================================

const imageLightboxOverlay = document.getElementById('image-lightbox-overlay');
const imageLightboxStage = document.getElementById('image-lightbox-stage');
const imageLightboxImg = document.getElementById('image-lightbox-img');
const imageLightboxTitle = document.getElementById('image-lightbox-title');
const imageLightboxSub = document.getElementById('image-lightbox-sub');
const imageLightboxDesc = document.getElementById('image-lightbox-desc');
const btnCloseImageLightbox = document.getElementById('btn-close-image-lightbox');
let lightboxZoomed = false;

function applyLightboxSizing() {
    if (!imageLightboxImg) return;
    const natW = imageLightboxImg.naturalWidth;
    const natH = imageLightboxImg.naturalHeight;
    if (!natW || !natH) return;

    const hasDesc = Boolean(imageLightboxDesc && imageLightboxDesc.classList.contains('is-visible'));
    const maxW = Math.min(window.innerWidth * 0.9, 1050);
    const maxH = window.innerHeight * (hasDesc ? 0.54 : 0.78);
    const baseScale = Math.min(Math.min(maxW / natW, maxH / natH), 2.2);
    const finalScale = lightboxZoomed ? baseScale * 1.65 : baseScale;

    imageLightboxImg.style.width = `${Math.round(natW * finalScale)}px`;
    imageLightboxImg.style.height = `${Math.round(natH * finalScale)}px`;
    imageLightboxImg.classList.toggle('is-zoomed', lightboxZoomed);
    if (imageLightboxStage) {
        imageLightboxStage.classList.toggle('is-zoomed', lightboxZoomed);
    }
}

window.openImageLightbox = function(src, title = '', subtitle = '', description = '') {
    if (!imageLightboxOverlay) return;
    const hasValidImage = Boolean(src && !String(src).startsWith('https://via.placeholder.com/'));
    const cleanDesc = String(description || '').trim();
    if (!hasValidImage && !cleanDesc && !title) return;

    lightboxZoomed = false;
    imageLightboxOverlay.classList.toggle('no-image', !hasValidImage);
    imageLightboxOverlay.classList.toggle('no-desc', !cleanDesc);

    if (imageLightboxImg) {
        imageLightboxImg.style.width = '';
        imageLightboxImg.style.height = '';
        imageLightboxImg.classList.remove('is-zoomed');
        if (hasValidImage) {
            imageLightboxImg.onload = applyLightboxSizing;
            imageLightboxImg.src = src;
            imageLightboxImg.alt = title || 'Imagen de objeto';
            if (imageLightboxImg.complete && imageLightboxImg.naturalWidth) {
                applyLightboxSizing();
            }
        } else {
            imageLightboxImg.onload = null;
            imageLightboxImg.src = '';
            imageLightboxImg.alt = '';
        }
    }
    if (imageLightboxStage) imageLightboxStage.classList.remove('is-zoomed');

    if (imageLightboxTitle) imageLightboxTitle.textContent = title || '';
    if (imageLightboxSub) imageLightboxSub.textContent = subtitle || '';
    if (imageLightboxDesc) {
        imageLightboxDesc.textContent = cleanDesc;
        imageLightboxDesc.classList.toggle('is-visible', Boolean(cleanDesc));
    }

    imageLightboxOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
};

window.closeImageLightbox = function() {
    if (!imageLightboxOverlay) return;
    imageLightboxOverlay.classList.remove('active', 'no-image', 'no-desc');
    lightboxZoomed = false;
    if (imageLightboxImg) {
        imageLightboxImg.onload = null;
        imageLightboxImg.src = '';
        imageLightboxImg.style.width = '';
        imageLightboxImg.style.height = '';
        imageLightboxImg.classList.remove('is-zoomed');
    }
    if (imageLightboxDesc) {
        imageLightboxDesc.textContent = '';
        imageLightboxDesc.classList.remove('is-visible');
    }
    if (imageLightboxStage) imageLightboxStage.classList.remove('is-zoomed');
    document.body.style.overflow = '';
};

if (imageLightboxImg) {
    imageLightboxImg.addEventListener('click', (e) => {
        e.stopPropagation();
        lightboxZoomed = !lightboxZoomed;
        applyLightboxSizing();
    });
}

if (btnCloseImageLightbox) {
    btnCloseImageLightbox.addEventListener('click', closeImageLightbox);
}

if (imageLightboxOverlay) {
    imageLightboxOverlay.addEventListener('click', (e) => {
        if (e.target === imageLightboxOverlay) {
            closeImageLightbox();
        }
    });
}

window.addEventListener('resize', () => {
    if (imageLightboxOverlay && imageLightboxOverlay.classList.contains('active')) {
        applyLightboxSizing();
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && imageLightboxOverlay && imageLightboxOverlay.classList.contains('active')) {
        closeImageLightbox();
    }
});
