import pandas as pd
import json
import re

df = pd.read_excel('f:/D&D/Tiendas/Objetos de tienda.xlsx')
df['Vendedor'] = df['Vendedor'].ffill()

frederik_items = df[df['Vendedor'] == 'Frederik']

items_list = []
for _, row in frederik_items.iterrows():
    price_str = str(row['Precio'])
    price_str = price_str.replace(',', '')
    match = re.search(r'(\d+)\s*(po|pp|pe|pc|ppl)?', price_str, re.IGNORECASE)
    
    price_num = 0
    price_coin = 'po'
    
    if match:
        price_num = int(match.group(1))
        if match.group(2):
            price_coin = match.group(2).lower()
            
    rarity = str(row['Rareza']).strip()
    if pd.isna(row['Rareza']) or rarity.lower() == 'nan':
        rarity = 'Común'

    desc = str(row['Efecto/ Descripción']).replace('Frederik', 'Silas')
    
    item = {
        'id': 'i_' + str(pd.util.hash_pandas_object(pd.Series(row['Objeto']))[0])[:8],
        'name': str(row['Objeto']),
        'priceNum': price_num,
        'priceCoin': price_coin,
        'rarity': rarity,
        'desc': desc
    }
    items_list.append(item)

# Read data.js
with open('f:/D&D/Tiendas/data.js', 'r', encoding='utf-8') as f:
    js_content = f.read()

silas_replacement = '    "silas": {\n        "name": "Silas",\n        "title": "Artefactos Oscuros",\n        "items": ' + json.dumps(items_list, ensure_ascii=False, indent=8) + '\n    }'

new_content = re.sub(r'"silas":\s*\{\s*"name":\s*"Silas",\s*"title":\s*"Artefactos Oscuros",\s*"items":\s*\[\]\s*\}', silas_replacement, js_content)

with open('f:/D&D/Tiendas/data.js', 'w', encoding='utf-8') as f:
    f.write(new_content)
