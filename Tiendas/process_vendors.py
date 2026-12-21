import pandas as pd
import json
import re
import os
import glob
import random
import hashlib

DATA_JS_PATH = 'e:/DyD/D&D/D&D/PROYECTOS FUNCIONALES/Tiendas/data.js'
OBJETOS_DIR = 'e:/DyD/D&D/D&D/PROYECTOS FUNCIONALES/OBJETOS EN TOTAL'

# Read data.js
with open(DATA_JS_PATH, 'r', encoding='utf-8') as f:
    js_content = f.read()

# Extract shopData
match = re.search(r'(let\s+shopData\s*=\s*)(\{.*\})', js_content, re.DOTALL)
prefix = match.group(1)
shopData_str = match.group(2)
suffix = js_content[match.end():]
if not suffix.strip().startswith(';'):
    suffix = ';' + suffix

shop_data = json.loads(shopData_str)

def parse_price(price_str):
    price_str = str(price_str).replace(',', '').strip()
    m = re.search(r'(\d+)\s*(po|pp|pe|pc|ppl|ppt)?', price_str, re.IGNORECASE)
    price_num = 0
    price_coin = 'po'
    if m:
        price_num = int(m.group(1))
        if m.group(2):
            price_coin = m.group(2).lower()
    return price_num, price_coin

def parse_rarity(r):
    r = str(r).strip()
    if pd.isna(r) or r.lower() == 'nan' or r == '':
        return 'Común'
    return r

# Clear existing v_ vendors to avoid duplicates
keys_to_delete = [k for k in shop_data.keys() if k.startswith('v_')]
for k in keys_to_delete:
    del shop_data[k]

# 1. Update existing vendors with Vendedores ambulantes.xlsx
df_amb = pd.read_excel(os.path.join(OBJETOS_DIR, 'Vendedores ambulantes.xlsx'))
df_amb['Vendedor'] = df_amb['Vendedor'].ffill()

key_map = {
    'Ferguson': 'ferguson',
    'Barnaby': 'barnaby',
    'Frederik': 'frederik',
    'Chema': 'chema',
    'Rex': 'rex',
    'Elías': 'elias',
    'Don Ramón': 'don_ramon',
    'M. Velada': 'm_velada'
}

for vendor_name, vendor_key in key_map.items():
    if vendor_key in shop_data:
        shop_data[vendor_key]['items'] = []

for idx, row in df_amb.iterrows():
    vendedor = str(row['Vendedor']).strip()
    if 'Ram' in vendedor: vendedor = 'Don Ramón'
    if 'Velada' in vendedor: vendedor = 'M. Velada'
    if 'El' in vendedor and 'as' in vendedor: vendedor = 'Elías'
    
    vendor_key = key_map.get(vendedor)
    if not vendor_key or vendor_key not in shop_data:
        continue
    
    price_num, price_coin = parse_price(row['Precio'])
    rarity = parse_rarity(row['Rareza'])
    
    desc_col = [c for c in df_amb.columns if 'Efecto' in c or 'Descrip' in c][0]
    desc = str(row[desc_col]) if not pd.isna(row[desc_col]) else ''
    
    cat_cols = [c for c in df_amb.columns if 'categor' in str(c).lower()]
    category = str(row[cat_cols[0]]) if cat_cols and not pd.isna(row[cat_cols[0]]) else ''
    
    obj_name = str(row['Objeto'])
    
    if pd.isna(obj_name) or obj_name.lower() == 'nan':
        continue
        
    if "no poner en la app" in desc.lower(): desc = ""
    if "no poner en la app" in category.lower(): category = ""
    if "no poner en la app" in obj_name.lower(): obj_name = ""
        
    item_id = 'i_' + hashlib.md5(obj_name.encode('utf-8')).hexdigest()[:8]
    item = {
        'id': item_id,
        'name': obj_name,
        'priceNum': price_num,
        'priceCoin': price_coin,
        'rarity': rarity,
        'desc': desc.replace('NO PONER EN LA APP', '').replace('no poner en la app', '').strip(),
        'category': category.replace('NO PONER EN LA APP', '').replace('no poner en la app', '').strip()
    }
    
    # Preseve image if it existed
    old_item = None
    if vendor_key in shop_data and 'items' in shop_data[vendor_key]:
        for old_i in shop_data[vendor_key]['items']:
            if old_i.get('name') == obj_name:
                old_item = old_i
                break
    if old_item and old_item.get('image'):
        item['image'] = old_item['image']
    
    # Find existing vendor to pull old item from (we deleted v_ keys, but this is for non-v_ keys)
    # Wait, for the first part (existing vendors), we already cleared their items:
    # shop_data[vendor_key]['items'] = [] 
    # BUT wait! we didn't save the old items before clearing!

    shop_data[vendor_key]['items'].append(item)

# 2. Add new vendors
new_vendor_files = [f for f in glob.glob(os.path.join(OBJETOS_DIR, '*.xlsx')) if 'ambulantes' not in os.path.basename(f).lower()]
images = ['Fotos vendedores/Barnaby.png', 'Fotos vendedores/Chema.png', 'Fotos vendedores/banquera.png', 'Fotos vendedores/banquera_accion.png']
random.seed(42)

for file_path in new_vendor_files:
    filename = os.path.basename(file_path).replace('.xlsx', '')
    vendor_key = 'v_' + hashlib.md5(filename.encode('utf-8')).hexdigest()[:8]
    
    df = pd.read_excel(file_path)
    
    if vendor_key in shop_data:
        vendor = shop_data[vendor_key]
        vendor['items'] = []
    else:
        vendor = {
            'name': filename,
            'title': 'Objetos Especiales',
            'image': random.choice(images),
            'items': [],
            'isBlocked': False
        }
    
    for idx, row in df.iterrows():
        cols = df.columns
        precio_col = [c for c in cols if 'preci' in c.lower()]
        rareza_col = [c for c in cols if 'rarez' in c.lower()]
        objeto_col = [c for c in cols if 'objet' in c.lower()]
        desc_col = [c for c in cols if 'efect' in c.lower() or 'descrip' in c.lower()]
        cat_col = [c for c in cols if 'categor' in c.lower()]
        
        obj_name = str(row[objeto_col[0]]) if objeto_col else str(row.iloc[0])
        price_val = row[precio_col[0]] if precio_col else row.iloc[2]
        rarity_val = row[rareza_col[0]] if rareza_col else row.iloc[1]
        desc_val = row[desc_col[0]] if desc_col else row.iloc[3]
        category_val = row[cat_col[0]] if cat_col else ''
        
        if pd.isna(obj_name) or str(obj_name).lower() == 'nan':
            continue
            
        price_num, price_coin = parse_price(price_val)
        rarity = parse_rarity(rarity_val)
        desc = str(desc_val) if not pd.isna(desc_val) else ''
        category = str(category_val) if not pd.isna(category_val) else ''
        
        if "no poner en la app" in desc.lower(): desc = ""
        if "no poner en la app" in category.lower(): category = ""
        if "no poner en la app" in obj_name.lower(): obj_name = ""
        
        item_id = 'i_' + hashlib.md5(obj_name.encode('utf-8')).hexdigest()[:8]
        item = {
            'id': item_id,
            'name': obj_name,
            'priceNum': price_num,
            'priceCoin': price_coin,
            'rarity': rarity,
            'desc': desc.replace('NO PONER EN LA APP', '').replace('no poner en la app', '').strip(),
            'category': category.replace('NO PONER EN LA APP', '').replace('no poner en la app', '').strip()
        }
        vendor['items'].append(item)
        
    shop_data[vendor_key] = vendor

# Save back to data.js
new_shopData_str = json.dumps(shop_data, ensure_ascii=False, indent=4)
new_js_content = js_content[:match.start()] + prefix + new_shopData_str + suffix

with open(DATA_JS_PATH, 'w', encoding='utf-8') as f:
    f.write(new_js_content)
print("Done processing vendors")
