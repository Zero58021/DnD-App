import re

with open("app.js", "r", encoding="utf-8") as f:
    text = f.read()

# 1. Add variable declarations at the top
var_decls = """
const globalFilterCategory = document.getElementById('global-filter-category');
const globalFilterRarity = document.getElementById('global-filter-rarity');
const localFilterCategory = document.getElementById('local-filter-category');
const localFilterRarity = document.getElementById('local-filter-rarity');
"""
text = text.replace("const globalSearchInput = document.getElementById('global-search-input');", var_decls + "\nconst globalSearchInput = document.getElementById('global-search-input');")


# 2. Add populateCategoryFilters function and call it
populate_fn = """
function populateCategoryFilters() {
    const categories = new Set();
    Object.values(shopData).forEach(vendor => {
        vendor.items.forEach(item => {
            if (item.category) categories.add(item.category);
        });
    });
    const catArray = Array.from(categories).sort();
    
    const optionsHtml = '<option value="">Todas las Categorías</option>' + catArray.map(c => `<option value="${c}">${c}</option>`).join('');
    
    if (globalFilterCategory) {
        const currentGlobal = globalFilterCategory.value;
        globalFilterCategory.innerHTML = optionsHtml;
        globalFilterCategory.value = currentGlobal;
    }
    
    if (localFilterCategory) {
        const currentLocal = localFilterCategory.value;
        localFilterCategory.innerHTML = optionsHtml;
        localFilterCategory.value = currentLocal;
    }
}
"""
text = text.replace("renderVendors();\n    if (currentVendorKey) openShop(currentVendorKey);", "renderVendors();\n    populateCategoryFilters();\n    if (currentVendorKey) openShop(currentVendorKey);")
text = text.replace("function renderVendors() {", populate_fn + "\nfunction renderVendors() {")

# 3. Modify globalSearchInput logic to a separate function so filters can use it
global_search_logic = """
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
                const rarity = (item.rarity || 'Común').toLowerCase();
                
                const matchesTerm = term === '' || cat.includes(term) || name.includes(term);
                const matchesCat = catFilter === '' || cat === catFilter;
                const matchesRarity = rarityFilter === '' || rarity === rarityFilter;
                
                if (matchesTerm && matchesCat && matchesRarity) {
                    matchedItems.push({ ...item, vendorKey: vKey, vendorName: vendor.name });
                }
            });
        }
        renderGlobalItems(matchedItems);
    }
    
    if (globalSearchInput) {
        globalSearchInput.addEventListener('input', performGlobalSearch);
    }
    if (globalFilterCategory) {
        globalFilterCategory.addEventListener('change', performGlobalSearch);
    }
    if (globalFilterRarity) {
        globalFilterRarity.addEventListener('change', performGlobalSearch);
    }
"""

text = re.sub(r'if \(globalSearchInput\) \{\s*globalSearchInput\.addEventListener\(\'input\',.*?renderGlobalItems\(matchedItems\);\s*\}\);\s*\}', global_search_logic, text, flags=re.DOTALL)

# 4. Modify localSearchInput logic similarly
local_search_logic = """
    function performLocalSearch() {
        if (!currentVendorKey || !shopData[currentVendorKey]) return;
        
        const term = localSearchInput ? localSearchInput.value.toLowerCase().trim() : '';
        const catFilter = localFilterCategory ? localFilterCategory.value.toLowerCase() : '';
        const rarityFilter = localFilterRarity ? localFilterRarity.value.toLowerCase() : '';
        
        const vendor = shopData[currentVendorKey];
        
        let filteredItems = vendor.items;
        
        if (term !== '' || catFilter !== '' || rarityFilter !== '') {
            filteredItems = vendor.items.filter(item => {
                const cat = (item.category || '').toLowerCase();
                const name = (item.name || '').toLowerCase();
                const rarity = (item.rarity || 'Común').toLowerCase();
                
                const matchesTerm = term === '' || cat.includes(term) || name.includes(term);
                const matchesCat = catFilter === '' || cat === catFilter;
                const matchesRarity = rarityFilter === '' || rarity === rarityFilter;
                
                return matchesTerm && matchesCat && matchesRarity;
            });
        }
        
        renderItems(filteredItems);
    }

    if (localSearchInput) {
        localSearchInput.addEventListener('input', performLocalSearch);
    }
    if (localFilterCategory) {
        localFilterCategory.addEventListener('change', performLocalSearch);
    }
    if (localFilterRarity) {
        localFilterRarity.addEventListener('change', performLocalSearch);
    }
"""

text = re.sub(r'if \(localSearchInput\) \{\s*localSearchInput\.addEventListener\(\'input\',.*?renderItems\(filteredItems\);\s*\}\);\s*\}', local_search_logic, text, flags=re.DOTALL)

# Also clear local search filters on back
text = text.replace("if (localSearchInput) localSearchInput.value = '';", "if (localSearchInput) localSearchInput.value = '';\n        if (localFilterCategory) localFilterCategory.value = '';\n        if (localFilterRarity) localFilterRarity.value = '';")

with open("app.js", "w", encoding="utf-8") as f:
    f.write(text)
print("Filters applied.")
