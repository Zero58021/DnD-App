#!/usr/bin/env python3
"""
Parses 'Equipamiento DND 5e.xlsx' into a structured JSON catalog
at dnd-engine/data/equipment_dnd5e.json.
"""
import json
import os
import re
import unicodedata
import openpyxl

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_XLSX_PATH = os.path.abspath(
    os.path.join(SCRIPT_DIR, "..", "..", "..", "OBJETOS EN TOTAL", "Equipamiento DND 5e.xlsx")
)
OUTPUT_JSON_PATH = os.path.join(SCRIPT_DIR, "data", "equipment_dnd5e.json")

SHEET_META = {
    "Armaduras": {"id": "armaduras", "icon": "🛡️"},
    "Armas": {"id": "armas", "icon": "⚔️"},
    "Equipo de Aventurero": {"id": "equipo_aventurero", "icon": "🎒"},
    "Paquetes de Equipamiento": {"id": "paquetes", "icon": "🧰"},
    "Herramientas": {"id": "herramientas", "icon": "🔧"},
    "Monturas y Vehículos": {"id": "monturas_vehiculos", "icon": "🐎"},
    "Mercancías": {"id": "mercancias", "icon": "📦"},
    "Gastos y Servicios": {"id": "gastos_servicios", "icon": "🍺"},
}

PACK_UNPACK_MAP = {
    "Equipo de Ladrón": [
        {"name": "Mochila", "qty": 1},
        {"name": "Rodamientos (bolsa de 1.000)", "qty": 1},
        {"name": "Hilo (10 pies)", "qty": 1},
        {"name": "Campanilla", "qty": 1},
        {"name": "Vela", "qty": 5},
        {"name": "Palanca", "qty": 1},
        {"name": "Martillo", "qty": 1},
        {"name": "Pitón", "qty": 10},
        {"name": "Linterna, sorda o encapuchada", "qty": 1},
        {"name": "Aceite (frasco)", "qty": 2},
        {"name": "Raciones (1 día)", "qty": 5},
        {"name": "Yesquero", "qty": 1},
        {"name": "Odre", "qty": 1},
        {"name": "Cuerda, de cáñamo (50 pies)", "qty": 1},
    ],
    "Equipo de Diplomático": [
        {"name": "Cofre", "qty": 1},
        {"name": "Estuche, de mapas o pergaminos", "qty": 2},
        {"name": "Ropa, elegante", "qty": 1},
        {"name": "Tinta (botella de 1 onza)", "qty": 1},
        {"name": "Cálamo", "qty": 1},
        {"name": "Lámpara", "qty": 1},
        {"name": "Aceite (frasco)", "qty": 2},
        {"name": "Papel (una hoja)", "qty": 5},
        {"name": "Perfume (vial)", "qty": 1},
        {"name": "Lacre", "qty": 1},
        {"name": "Jabón", "qty": 1},
    ],
    "Equipo de Saqueador": [
        {"name": "Saco de dormir", "qty": 1},
        {"name": "Palanca", "qty": 1},
        {"name": "Martillo", "qty": 1},
        {"name": "Pitón", "qty": 10},
        {"name": "Antorcha", "qty": 10},
        {"name": "Yesquero", "qty": 1},
        {"name": "Raciones (1 día)", "qty": 10},
        {"name": "Odre", "qty": 1},
        {"name": "Cuerda, de cáñamo (50 pies)", "qty": 1},
    ],
    "Equipo de Actor": [
        {"name": "Mochila", "qty": 1},
        {"name": "Saco de dormir", "qty": 1},
        {"name": "Traje de actuación", "qty": 2},
        {"name": "Vela", "qty": 5},
        {"name": "Raciones (1 día)", "qty": 5},
        {"name": "Odre", "qty": 1},
        {"name": "Kit de disfraz", "qty": 1},
    ],
    "Equipo de Explorador": [
        {"name": "Mochila", "qty": 1},
        {"name": "Saco de dormir", "qty": 1},
        {"name": "Kit de cocina", "qty": 1},
        {"name": "Yesquero", "qty": 1},
        {"name": "Antorcha", "qty": 10},
        {"name": "Raciones (1 día)", "qty": 10},
        {"name": "Odre", "qty": 1},
        {"name": "Cuerda, de cáñamo (50 pies)", "qty": 1},
    ],
    "Equipo de Sacerdote": [
        {"name": "Mochila", "qty": 1},
        {"name": "Manta", "qty": 1},
        {"name": "Vela", "qty": 10},
        {"name": "Yesquero", "qty": 1},
        {"name": "Caja de limosnas", "qty": 1},
        {"name": "Incienso (barra)", "qty": 2},
        {"name": "Incensario", "qty": 1},
        {"name": "Vestimentas", "qty": 1},
        {"name": "Raciones (1 día)", "qty": 2},
        {"name": "Odre", "qty": 1},
    ],
    "Equipo de Erudito": [
        {"name": "Mochila", "qty": 1},
        {"name": "Libro de conocimiento", "qty": 1},
        {"name": "Tinta (botella de 1 onza)", "qty": 1},
        {"name": "Cálamo", "qty": 1},
        {"name": "Pergamino (una hoja)", "qty": 10},
        {"name": "Bolsa pequeña de arena", "qty": 1},
        {"name": "Pequeño cuchillo", "qty": 1},
    ],
}

COIN_TO_PC = {
    "pc": 1,
    "pp": 10,
    "pe": 50,
    "po": 100,
    "ppt": 1000,
}


def clean_str(val):
    if val is None:
        return ""
    return str(val).strip()


def slugify(text):
    norm = unicodedata.normalize("NFD", text)
    ascii_str = "".join(ch for ch in norm if unicodedata.category(ch) != "Mn")
    slug = re.sub(r"[^a-zA-Z0-9]+", "_", ascii_str.lower()).strip("_")
    return slug or "item"


def parse_cost(cost_str):
    raw = clean_str(cost_str)
    if not raw or raw in ("—", "-", "x4"):
        return None, None
    # Match e.g. "30.000 po", "2 po por día", "3 pc por milla (1,60 Km.)"
    m = re.match(r"^([\d.]+)\s*(ppt|po|pe|pp|pc)\b(.*)$", raw, re.IGNORECASE)
    if not m:
        return None, None
    num_str = m.group(1).replace(".", "")
    coin = m.group(2).lower()
    unit_rest = m.group(3).strip() or None
    try:
        amount = int(num_str)
    except ValueError:
        return None, unit_rest
    return amount * COIN_TO_PC.get(coin, 100), unit_rest


def parse_weight_lb(weight_str):
    raw = clean_str(weight_str)
    if not raw or raw in ("—", "-", "x2"):
        return None
    # Handle fractions like "¼ lb.", "½ lb.", "1 ½ lb.", "5 lb. (lleno)"
    s = raw.replace("¼", " 0.25 ").replace("½", " 0.5 ").replace("¾", " 0.75 ")
    m = re.match(r"^\s*(?:(\d+(?:[.,]\d+)?)\s+)?(\d+(?:[.,]\d+)?)\s*lb", s, re.IGNORECASE)
    if m:
        first = float(m.group(1).replace(",", ".")) if m.group(1) else 0.0
        second = float(m.group(2).replace(",", "."))
        return round(first + second, 2)
    return None


def suggest_adventuring_slot(name, category):
    low = name.lower()
    if low.startswith("ropa") or low == "túnica":
        return "ropa"
    if low in ("amuleto", "relicario"):
        return "amuleto"
    if "anillo" in low:
        return "anillos"
    if category in ("Foco arcano", "Foco druídico"):
        return "armas"
    return None


def make_unique_id(seen_ids, prefix, name):
    base = f"{prefix}_{slugify(name)}"
    candidate = base
    idx = 2
    while candidate in seen_ids:
        candidate = f"{base}_{idx}"
        idx += 1
    seen_ids.add(candidate)
    return candidate


def parse_workbook(xlsx_path):
    wb = openpyxl.load_workbook(xlsx_path, data_only=True)
    items = []
    seen_ids = set()

    # 1. Armaduras
    ws = wb["Armaduras"]
    for r in range(2, ws.max_row + 1):
        cat = clean_str(ws.cell(r, 1).value)
        name = clean_str(ws.cell(r, 2).value)
        if not name:
            continue
        cost = clean_str(ws.cell(r, 3).value)
        ac = clean_str(ws.cell(r, 4).value)
        strength = clean_str(ws.cell(r, 5).value)
        stealth = clean_str(ws.cell(r, 6).value)
        weight = clean_str(ws.cell(r, 7).value)
        cost_pc, cost_unit = parse_cost(cost)
        weight_lb = parse_weight_lb(weight)

        parts = [f"Categoría: {cat}", f"CA: {ac}"]
        if strength and strength != "—":
            parts.append(f"Fuerza req.: {strength}")
        if stealth and stealth != "—":
            parts.append(f"Sigilo: {stealth}")
        if cost and cost != "—":
            parts.append(f"Coste: {cost}")
        if weight and weight != "—":
            parts.append(f"Peso: {weight}")

        items.append({
            "id": make_unique_id(seen_ids, "armaduras", name),
            "sheetId": "armaduras",
            "sheetName": "Armaduras",
            "category": cat or "Armaduras",
            "name": name,
            "rawName": name,
            "cost": cost,
            "costPC": cost_pc,
            "costUnit": cost_unit,
            "weight": weight,
            "weightLb": weight_lb,
            "suggestedSlot": "pechera",
            "details": {
                "ac": ac,
                "strength": strength,
                "stealth": stealth,
            },
            "description": " | ".join(parts),
        })

    # 2. Armas
    ws = wb["Armas"]
    for r in range(2, ws.max_row + 1):
        cat = clean_str(ws.cell(r, 1).value)
        name = clean_str(ws.cell(r, 2).value)
        if not name:
            continue
        cost = clean_str(ws.cell(r, 3).value)
        damage = clean_str(ws.cell(r, 4).value)
        weight = clean_str(ws.cell(r, 5).value)
        props = clean_str(ws.cell(r, 6).value)
        cost_pc, cost_unit = parse_cost(cost)
        weight_lb = parse_weight_lb(weight)

        parts = [f"Categoría: {cat}"]
        if damage and damage != "—":
            parts.append(f"Daño: {damage}")
        if props and props != "—":
            parts.append(f"Propiedades: {props}")
        if cost and cost != "—":
            parts.append(f"Coste: {cost}")
        if weight and weight != "—":
            parts.append(f"Peso: {weight}")

        items.append({
            "id": make_unique_id(seen_ids, "armas", name),
            "sheetId": "armas",
            "sheetName": "Armas",
            "category": cat or "Armas",
            "name": name,
            "rawName": name,
            "cost": cost,
            "costPC": cost_pc,
            "costUnit": cost_unit,
            "weight": weight,
            "weightLb": weight_lb,
            "suggestedSlot": "armas",
            "details": {
                "damage": damage,
                "properties": props,
            },
            "description": " | ".join(parts),
        })

    # 3. Equipo de Aventurero
    ws = wb["Equipo de Aventurero"]
    for r in range(2, ws.max_row + 1):
        cat = clean_str(ws.cell(r, 1).value)
        name = clean_str(ws.cell(r, 2).value)
        if not name:
            continue
        cost = clean_str(ws.cell(r, 3).value)
        weight = clean_str(ws.cell(r, 4).value)
        cost_pc, cost_unit = parse_cost(cost)
        weight_lb = parse_weight_lb(weight)

        # Avoid ambiguous names like "Amuleto" vs Símbolo sagrado
        display_name = name
        if cat in ("Foco arcano", "Foco druídico", "Símbolo sagrado"):
            display_name = f"{name} ({cat})"

        parts = [f"Equipo de Aventurero — {cat}"]
        if cost and cost != "—":
            parts.append(f"Coste: {cost}")
        if weight and weight != "—":
            parts.append(f"Peso: {weight}")

        items.append({
            "id": make_unique_id(seen_ids, "aventurero", display_name),
            "sheetId": "equipo_aventurero",
            "sheetName": "Equipo de Aventurero",
            "category": cat or "General",
            "name": display_name,
            "rawName": name,
            "cost": cost,
            "costPC": cost_pc,
            "costUnit": cost_unit,
            "weight": weight,
            "weightLb": weight_lb,
            "suggestedSlot": suggest_adventuring_slot(name, cat),
            "details": {},
            "description": " | ".join(parts),
        })

    # 4. Paquetes de Equipamiento
    ws = wb["Paquetes de Equipamiento"]
    for r in range(2, ws.max_row + 1):
        name = clean_str(ws.cell(r, 1).value)
        if not name:
            continue
        cost = clean_str(ws.cell(r, 2).value)
        content = clean_str(ws.cell(r, 3).value)
        cost_pc, cost_unit = parse_cost(cost)

        pack_items = PACK_UNPACK_MAP.get(name, [])
        parts = ["Paquete de Equipamiento"]
        if cost and cost != "—":
            parts.append(f"Coste: {cost}")
        if content:
            parts.append(content)

        items.append({
            "id": make_unique_id(seen_ids, "paquetes", name),
            "sheetId": "paquetes",
            "sheetName": "Paquetes de Equipamiento",
            "category": "Paquetes de Equipamiento",
            "name": name,
            "rawName": name,
            "cost": cost,
            "costPC": cost_pc,
            "costUnit": cost_unit,
            "weight": "—",
            "weightLb": None,
            "suggestedSlot": None,
            "details": {
                "packContent": content,
                "packItems": pack_items,
            },
            "description": " | ".join(parts),
        })

    # 5. Herramientas
    ws = wb["Herramientas"]
    for r in range(2, ws.max_row + 1):
        cat = clean_str(ws.cell(r, 1).value)
        name = clean_str(ws.cell(r, 2).value)
        if not name:
            continue
        cost = clean_str(ws.cell(r, 3).value)
        weight = clean_str(ws.cell(r, 4).value)
        cost_pc, cost_unit = parse_cost(cost)
        weight_lb = parse_weight_lb(weight)

        parts = [f"Herramientas — {cat}"]
        if cost and cost != "—":
            parts.append(f"Coste: {cost}")
        if weight and weight != "—":
            parts.append(f"Peso: {weight}")

        items.append({
            "id": make_unique_id(seen_ids, "herramientas", name),
            "sheetId": "herramientas",
            "sheetName": "Herramientas",
            "category": cat or "Herramientas",
            "name": name,
            "rawName": name,
            "cost": cost,
            "costPC": cost_pc,
            "costUnit": cost_unit,
            "weight": weight,
            "weightLb": weight_lb,
            "suggestedSlot": None,
            "details": {},
            "description": " | ".join(parts),
        })

    # 6. Monturas y Vehículos (3 sub-tables)
    ws = wb["Monturas y Vehículos"]
    current_section = None
    for r in range(1, ws.max_row + 1):
        c1 = clean_str(ws.cell(r, 1).value)
        c2 = clean_str(ws.cell(r, 2).value)
        c3 = clean_str(ws.cell(r, 3).value)
        c4 = clean_str(ws.cell(r, 4).value)
        if not c1 and not c2:
            continue
        if c1 == "MONTURAS Y OTROS ANIMALES":
            current_section = "Monturas y otros animales"
            continue
        if c1 == "ARREOS, GUARNICIONES Y VEHÍCULOS DE TIRO":
            current_section = "Arreos, guarniciones y vehículos de tiro"
            continue
        if c1 == "VEHÍCULOS ACUÁTICOS":
            current_section = "Vehículos acuáticos"
            continue
        if c1 in ("Montura", "Objeto") and c2 == "Coste":
            continue

        cost_pc, cost_unit = parse_cost(c2)
        if current_section == "Monturas y otros animales":
            speed = c3
            capacity = c4
            parts = [current_section]
            if speed:
                parts.append(f"Velocidad: {speed}")
            if capacity:
                parts.append(f"Capacidad de carga: {capacity}")
            if c2 and c2 != "—":
                parts.append(f"Coste: {c2}")
            items.append({
                "id": make_unique_id(seen_ids, "monturas", c1),
                "sheetId": "monturas_vehiculos",
                "sheetName": "Monturas y Vehículos",
                "category": current_section,
                "name": c1,
                "rawName": c1,
                "cost": c2,
                "costPC": cost_pc,
                "costUnit": cost_unit,
                "weight": "—",
                "weightLb": None,
                "suggestedSlot": "mascotas",
                "details": {
                    "subsection": current_section,
                    "speed": speed,
                    "carryingCapacity": capacity,
                },
                "description": " | ".join(parts),
            })
        elif current_section == "Arreos, guarniciones y vehículos de tiro":
            weight = c3
            weight_lb = parse_weight_lb(weight)
            parts = [current_section]
            if c2 and c2 != "—":
                parts.append(f"Coste: {c2}")
            if weight and weight != "—":
                parts.append(f"Peso: {weight}")
            items.append({
                "id": make_unique_id(seen_ids, "arreos", c1),
                "sheetId": "monturas_vehiculos",
                "sheetName": "Monturas y Vehículos",
                "category": current_section,
                "name": c1,
                "rawName": c1,
                "cost": c2,
                "costPC": cost_pc,
                "costUnit": cost_unit,
                "weight": weight,
                "weightLb": weight_lb,
                "suggestedSlot": None,
                "details": {
                    "subsection": current_section,
                },
                "description": " | ".join(parts),
            })
        elif current_section == "Vehículos acuáticos":
            speed = c3
            parts = [current_section]
            if speed:
                parts.append(f"Velocidad: {speed}")
            if c2 and c2 != "—":
                parts.append(f"Coste: {c2}")
            items.append({
                "id": make_unique_id(seen_ids, "acuaticos", c1),
                "sheetId": "monturas_vehiculos",
                "sheetName": "Monturas y Vehículos",
                "category": current_section,
                "name": c1,
                "rawName": c1,
                "cost": c2,
                "costPC": cost_pc,
                "costUnit": cost_unit,
                "weight": "—",
                "weightLb": None,
                "suggestedSlot": None,
                "details": {
                    "subsection": current_section,
                    "speed": speed,
                },
                "description": " | ".join(parts),
            })

    # 7. Mercancías
    ws = wb["Mercancías"]
    for r in range(2, ws.max_row + 1):
        cost = clean_str(ws.cell(r, 1).value)
        name = clean_str(ws.cell(r, 2).value)
        if not name:
            continue
        cost_pc, cost_unit = parse_cost(cost)
        parts = ["Mercancía comercial"]
        if cost:
            parts.append(f"Valor: {cost}")

        items.append({
            "id": make_unique_id(seen_ids, "mercancias", name),
            "sheetId": "mercancias",
            "sheetName": "Mercancías",
            "category": "Mercancías",
            "name": name,
            "rawName": name,
            "cost": cost,
            "costPC": cost_pc,
            "costUnit": cost_unit,
            "weight": "—",
            "weightLb": None,
            "suggestedSlot": None,
            "details": {},
            "description": " | ".join(parts),
        })

    # 8. Gastos y Servicios (2 sub-tables)
    ws = wb["Gastos y Servicios"]
    current_section = None
    for r in range(1, ws.max_row + 1):
        c1 = clean_str(ws.cell(r, 1).value)
        c2 = clean_str(ws.cell(r, 2).value)
        c3 = clean_str(ws.cell(r, 3).value)
        if not c1 and not c2:
            continue
        if c1 == "COMIDA, BEBIDA Y ALOJAMIENTO":
            current_section = "Comida, Bebida y Alojamiento"
            continue
        if c1 == "SERVICIOS":
            current_section = "Servicios"
            continue
        if c1 == "Categoría" and c2 in ("Objeto", "Servicio"):
            continue

        cat = c1
        raw_name = c2
        cost = c3
        cost_pc, cost_unit = parse_cost(cost)

        # Build self-explanatory display name when the row item is a tier/size
        if cat in ("Comida y Bebida", "General"):
            display_name = raw_name
        else:
            display_name = f"{cat}: {raw_name}"

        parts = [f"{current_section} — {cat}"]
        if cost:
            parts.append(f"Coste: {cost}")

        items.append({
            "id": make_unique_id(seen_ids, "gastos", display_name),
            "sheetId": "gastos_servicios",
            "sheetName": "Gastos y Servicios",
            "category": cat or current_section,
            "name": display_name,
            "rawName": raw_name,
            "cost": cost,
            "costPC": cost_pc,
            "costUnit": cost_unit,
            "weight": "—",
            "weightLb": None,
            "suggestedSlot": None,
            "details": {
                "subsection": current_section,
            },
            "description": " | ".join(parts),
        })

    categories = []
    for sheet_name, meta in SHEET_META.items():
        sheet_items = [it for it in items if it["sheetId"] == meta["id"]]
        subcats = []
        for it in sheet_items:
            if it["category"] not in subcats:
                subcats.append(it["category"])
        categories.append({
            "id": meta["id"],
            "name": sheet_name,
            "icon": meta["icon"],
            "count": len(sheet_items),
            "subcategories": subcats,
        })

    return {
        "source": os.path.basename(xlsx_path),
        "total": len(items),
        "categories": categories,
        "items": items,
    }


def main():
    catalog = parse_workbook(DEFAULT_XLSX_PATH)
    os.makedirs(os.path.dirname(OUTPUT_JSON_PATH), exist_ok=True)
    with open(OUTPUT_JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(catalog, f, ensure_ascii=False, indent=2)
    print(f"Generated {OUTPUT_JSON_PATH} with {catalog['total']} items across {len(catalog['categories'])} categories.")
    for cat in catalog["categories"]:
        print(f"  {cat['icon']} {cat['name']}: {cat['count']} items ({len(cat['subcategories'])} subcats)")


if __name__ == "__main__":
    main()
