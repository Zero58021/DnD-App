import re
with open('f:/D&D/Tiendas/data.js', 'r', encoding='utf-8') as f:
    js_content = f.read()

# Rename the key
js_content = re.sub(r'"silas":\s*\{', '"frederik": {', js_content)

# Use regex to find the frederik object and replace Silas with Frederik inside it
def replace_silas(match):
    return match.group(0).replace('Silas', 'Frederik')

js_content = re.sub(r'"frederik":\s*\{.*?\]\s*\}', replace_silas, js_content, flags=re.DOTALL)

with open('f:/D&D/Tiendas/data.js', 'w', encoding='utf-8') as f:
    f.write(js_content)
