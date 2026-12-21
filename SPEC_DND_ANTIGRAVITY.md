# Especificación Técnica para Antigravity: Sistema y Base de Datos de D&D 5e (2014) y 5.5e (2024)

## 1. Objetivo del Proyecto (Qué quiero conseguir)
Necesito que construyas e integres una base de datos completa y estructurada de Dungeons & Dragons que soporte de forma simultánea o seleccionable las ediciones 5e (reglas de 2014) y 5.5e (revisión de 2024). El sistema debe importar, relacionar y exponer programáticamente las siguientes entidades con todos sus datos mecánicos y textos descriptivos (priorizando soporte en español e inglés):

1. **Razas (5e 2014) y Especies (5.5e 2024)**: Incluyendo subrazas, linajes/legados, tamaño, velocidad, visión en la oscuridad, resistencias, rasgos pasivos, habilidades activas que escalan por Bonificador de Competencia y conjuros raciales/de linaje desbloqueables por nivel.
2. **Trasfondos (Backgrounds)**: Con sus competencias en habilidades y herramientas, equipo inicial y, en el caso de 5.5e (2024), los aumentos de característica permitidos y la Dote de Origen asociada.
3. **Clases y Subclases (Progresión Nivel 1 a 20)**: Las 12 clases principales (más el Artífice en fuentes expandidas) con sus dados de golpe, competencias, tabla de progresión del nivel 1 al 20, recursos de clase (Furia, Puntos de Concentración, Puntos de Hechicería, Canalizar Divinidad, Dados de Superioridad), elecciones modulares y todas las características de sus subclases.
4. **Hechizos / Conjuros (Spells)**: Catálogo completo (nivel 0/trucos a nivel 9) con escuela de magia, tiempo de lanzamiento, alcance, componentes (V, S, M), duración, concentración, etiqueta de ritual, descripción completa, escalado en niveles superiores y listas de clases/subclases que pueden aprenderlos o prepararlos.
5. **Pasivas, Dotes (Feats) y Maestrías de Armas (Weapon Masteries)**: Modificadores estadísticos pasivos (ActiveEffects / modifiers), prerrequisitos de nivel o atributo, las 4 categorías de dotes de 2024 y las 8 propiedades de maestría de armas marciales.

---

## 2. Fuentes de Datos y Repositorios que Debes Usar (Pipeline de Ingesta)
Para evitar errores de parsing, bloqueos por paginación o cortafuegos antibots, debes extraer la información clonando y procesando en primer lugar los siguientes repositorios de datos estructurados (JSON, Markdown y XML) y utilizar las páginas web indicadas únicamente como respaldo o para completar traducciones al español.

### A. Ingesta Primaria de Manuales Completos (5e 2014 y 5.5e 2024 en JSON)
Para obtener todas las clases, subclases, razas/especies, dotes y hechizos de más de 60 manuales oficiales (incluyendo contenido fuera del SRD), utiliza los repositorios espejo de 5etools junto con sus herramientas de extracción para IA:
- **Repositorio 5.5e (2024 - Reglas actuales)**:
  `https://github.com/5etools-mirror-3/5etools-src.git` (identificadores clave: `xphb` para Player's Handbook 2024, `xdmg` para Dungeon Master's Guide 2024, `xmm` para Monster Manual 2024).
- **Repositorio 5e (2014 - Reglas Legacy)**:
  `https://github.com/5etools-mirror-3/5etools-2014-src.git` (identificadores clave: `phb`, `dmg`, `mm`, `xge` para Xanathar, `tce` para Tasha, `erlw` y `efa` para Eberron, `egw` para Wildemount).
- **Utilidad de clonado ligero y conversión a Markdown**:
  `https://github.com/s-machina/dnd-library-tools`.
- **Servidor MCP para consulta y limpieza de etiquetas (`{@spell ...}`, `@classFeature[]`, `@subclassFeature[]`)**:
  `https://github.com/jazzsequence/5eMCP`.

Ejecuta este flujo de clonado disperso (sparse-checkout) para descargar únicamente los directorios de datos JSON necesarios sin bajar toda la aplicación web:
```bash
git clone --filter=blob:none --sparse https://github.com/5etools-mirror-3/5etools-src.git dnd-data-2024
cd dnd-data-2024
git sparse-checkout set data/
```

### B. Mecánicas Programáticas, Pasivas (ActiveEffects) y Traducción al Español
Para obtener las pasivas parametrizadas, el avance automático de personaje nivel por nivel y las traducciones validadas al español, cruza los siguientes repositorios:
- **Sistema Oficial D&D 5e en Foundry VTT (JSON CC-BY-4.0)**:
  `https://github.com/foundryvtt/dnd5e` — Lee la carpeta `packs/_source/`, que contiene tanto SRD 5.1 (2014) como SRD 5.2 (2024) en rutas como `packs/_source/spells24/`, `packs/_source/actors24/` y `packs/_source/classfeatures24/` con modelos estructurados de actividades (Activity), efectos pasivos (ActiveEffect) y progresión (Advancement).
- **Traducción al Español del SRD 5.2.1 para Foundry VTT (JSON)**:
  `https://github.com/foundryvtt-sinregistrar/translate-dnd5e-sdr2-es` (manifiesto en `https://github.com/foundryvtt-sinregistrar/translate-dnd5e-sdr2-es/releases/latest/download/module.json`) — Contiene 2.453 documentos validados en español repartidos en 10 archivos de mapeo (Actors, Classes, Rules content, Effects, Equipment, Feats, Monster features, Origins, Spells, Tables).
- **Compendio SRD 5.2.1 Multilingüe (Español, Inglés, Francés, Alemán, Italiano)**:
  `https://github.com/Ismaelbase/compendio-srd` — Contiene el texto oficial traducido y corregido del SRD 5.2.1 en notas enlazadas y JSON local, con soporte dual de unidades en metros/kilos y pies/libras.

### C. Bases de Datos Semilla, Markdown Limpio y XML de Progresión
- **SRD 5.2.1 Completo en Markdown (2024)**:
  `https://github.com/downfallx/dnd-5e-srd-markdown` — 13 archivos Markdown (~1,9 MB) con tablas GFM listos para parsear: `classes.md` (292 KB, 12 clases y subclases), `character-origins.md` (17 KB, trasfondos y especies), `feats.md` (7,5 KB), `spells.md` (319 KB, 500+ conjuros A–Z), `equipment.md` (71 KB), `magic-items.md` (239 KB), `monsters-A-Z.md` (506 KB) y `rules-glossary.md` (72 KB).
- **Monorepo 5e-bits (JSON Semilla 2014 y 2024 + Esquemas Zod)**:
  `https://github.com/5e-bits/5e-srd-api` — Extrae los JSON semilla directamente de `packages/5e-database` (`src/2014/` y `src/2024/en/`), ya que el antiguo repositorio independiente 5e-database fue archivado e integrado aquí y el endpoint público `/api/2014` aún no expone `/api/2024` en producción.
- **Compilador Unificado SRD 2024 (JSON)**:
  `https://github.com/neuralinitiative/claude-dnd-skill` — Incluye el script `scripts/build_srd.py --ruleset 2024` que unifica 5e-bits y foundryvtt/dnd5e en un único archivo `data/dnd5e_srd_2024.json` con más de 1.420 registros (341 conjuros nativos 2024, 376 monstruos, 9 especies, 24 subespecies, 17 dotes, 8 maestrías de armas y 4 trasfondos).
- **Open5e API v2 (REST JSON)**:
  `https://api.open5e.com/v2/` — Endpoints `/v2/classes/`, `/v2/species/`, `/v2/spells/`, `/v2/feats/`, `/v2/backgrounds/` y `/v2/creatures/`, filtrando el contenido de 2024 mediante `?document__key__in=srd-2024`.
- **Compendio XML 5e + 5.5e (FightClub5eXML)**:
  `https://github.com/vidalvanbergen/FightClub5eXML` — Archivos XML validados con `compendium.xsd` que fusionan contenido 2014, Player's Handbook 2024, terceros y Unearthed Arcana, modelando clases con etiquetas `<autolevel>`, `<feature optional="YES">` para subclases, `<counter>` con reinicio por descanso (`<reset>S</reset>` o L) y modificadores estadísticos `<modifier category="ability score">`.

### D. Páginas Web de Respaldo para Scraping Selectivo (Español e Inglés)
Si necesitas hacer scraping de páginas web para extraer textos en español de manuales completos o verificar las 4 subclases por clase del Player's Handbook 2024, utiliza estas rutas estáticas:
- **Nivel20 (5.5e)**: `https://nivel20.com/games/dnd-2024/professions`, `/races`, `/spells`, `/feats`, `/backgrounds`, `/items`, `/conditions`, `/creatures` (Español: Las 12 clases y arquetipos, especies y subrazas, dotes categorizadas y trasfondos).
- **Nivel20 (5e)**: `https://nivel20.com/games/dnd-5/professions`, `/races`, `/spells`, `/feats` (Español: Clases clásicas con desglose de rasgos, razas, conjuros paginados y dotes de 2014).
- **AideDD (Conjuros y Dotes)**: `https://www.aidedd.org/spell/es/`, `https://www.aidedd.org/spell/`, `https://www.aidedd.org/feat/`, `https://www.aidedd.org/dnd-filters/spells-5e.php` (Español, Inglés, Francés: Tabla con 391 conjuros de 5.5e exportable en XML, y dotes 5.5e).
- **AideDD (Clases y Especies 2024)**: `https://www.aidedd.org/en/barbarian-2024/` (y bard, cleric, druid, fighter, monk, paladin, ranger, rogue, sorcerer, warlock, wizard-2024/) + `/en/species-descriptions/` (Inglés: Progresión completa nivel 1–20 de las 12 clases con las 4 subclases del PHB 2024 por clase y las 9 especies con todos sus linajes).
- **5e24srd / 5thSRD**: `https://5e24srd.com/`, `https://5thsrd.org/` (Inglés: HTML estático ultraligero sin bloqueos para consulta rápida del SRD 5.2 y SRD 5.1).
- **D&D Beyond SRD PDFs**: `https://media.dndbeyond.com/compendium-images/srd/5.2/SP_SRD_CC_v5.2.1.pdf` y `SRD_CC_v5.2.1.pdf` (Español e Inglés: Documentos oficiales íntegros del SRD 5.2.1 y guía de conversión converting-to-srd-5.2.1.pdf).

*Nota de restricción: No ejecutes scraping masivo sobre `https://dnd5e.wikidot.com/` ni `http://dnd2024.wikidot.com/` porque están detrás de protecciones antibots de Cloudflare.*

---

## 3. Reglas de Arquitectura y Esquema de Base de Datos (Diferencias 5e vs. 5.5e)
Al diseñar las tablas o colecciones de la base de datos, no fuerces el contenido de 2024 dentro del esquema rígido de 2014. Cada entidad principal debe incluir el campo `ruleset: "2014" | "2024"` y respetar estas reglas de modelado:

### 3.1. Razas (2014) vs. Especies y Linajes (2024)
- **En `ruleset: "2014"` (races / subraces)**: Los aumentos de puntuación de característica (`ability_score_increases`) y los idiomas iniciales están vinculados directamente a la raza y subraza (incluyendo Half-Elf y Half-Orc).
- **En `ruleset: "2024"` (species / lineages)**:
  - Las especies no otorgan aumentos de característica ni idiomas fijos.
  - Se eliminan Half-Elf y Half-Orc del SRD 5.2 y se añaden Goliath (con 6 ancestros gigantes: Cloud, Fire, Frost, Hill, Stone, Storm) y Orc.
  - Permite selector de tamaño (`Small` o `Medium`) en especies como Humano o Tiefling, y soporta tipos de criatura distintos de Humanoid en suplementos (ej. Warforged es Construct en 2024).
  - Modela una estructura de conjuros de linaje escalables a niveles 1, 3 y 5 (`lineage_spells`: truco en Nv. 1, conjuro de Nv. 1 en Nv. 3 y conjuro de Nv. 2 en Nv. 5, siempre preparados y con 1 lanzamiento gratuito por descanso largo) junto con un selector de característica mágica (`INT`, `WIS` o `CHA`), aplicable a linajes élficos (Alto Elfo, Drow, Elfo de los Bosques), gnomos y legados de Tiefling (Abisal, Ctónico, Infernal).
  - Modela usos de rasgos activos vinculados al Bonificador por Competencia (`uses_equal_proficiency_bonus: true`, recargables en descanso largo).

### 3.2. Trasfondos (Backgrounds) e Idiomas
- **En `ruleset: "2024"`**: El trasfondo es el motor estadístico de Nivel 1 y debe almacenar:
  - `allowed_ability_scores`: Array de 3 características elegibles para subir (+2/+1 o +1/+1/+1), por ejemplo: Acólito (INT, WIS, CHA), Criminal (DEX, CON, INT), Erudito (CON, INT, WIS), Soldado (STR, DEX, CON).
  - `origin_feat_id`: Clave foránea a la Dote de Origen gratuita que otorga a nivel 1 (ej. Iniciado en la magia, Alerta, Atacante salvaje).
  - `skill_proficiencies` (2 habilidades), `tool_proficiency` (1 herramienta) y `starting_equipment` (Opción A con objetos o Opción B con 50 po).
- **Tabla de Idiomas (languages)**: En 2024 todo personaje empieza con Common + 2 idiomas de categoría Standard (Common Sign Language, Draconic, Dwarvish, Elvish, Giant, Gnomish, Goblin, Halfling, Orc), mientras que los de categoría Rare (Abyssal, Celestial, Deep Speech, Druidic, Infernal, Primordial, Sylvan, Thieves' Cant) requieren rasgo de clase o talento.

### 3.3. Sistema de Dotes (Feats)
Añade los campos `category`, `level_prerequisite`, `ability_score_increase` y `max_ability_cap` en la tabla feats para soportar la estructura de 2024:
- `origin`: Dotes de nivel 1 sin aumento de atributo (ej. Alerta, Iniciado en la magia, Atacante salvaje).
- `general`: Requisito level >= 4; otorgan su beneficio pasivo/activo y suman +1 a una característica elegible hasta un máximo de 20 (incluye la propia dote Ability Score Improvement).
- `fighting_style`: Estilos de combate convertidos en dotes (Archery, Defense, Great Weapon Fighting, Two-Weapon Fighting, además de Blessed Warrior para Paladín y Druidic Warrior para Explorador).
- `epic_boon`: Requisito level >= 19; otorgan un beneficio de nivel épico y suman +1 a una característica pudiendo superar 20 hasta un máximo de 30 (ej. Boon of Combat Prowess, Dimensional Travel, Fate, Fortitude, Irresistible Offense, Night Spirit, Recovery, Skill, Spell Recall, Truesight).

### 3.4. Clases, Subclases, Pasivas y Maestrías de Armas
- **Desbloqueo de Subclase (`subclass_unlock_level`)**: En "2014" varía según la clase (nivel 1 para Clérigo, Hechicero y Brujo; nivel 2 para Druida y Mago; nivel 3 para el resto). En "2024", las 12 clases desbloquean su subclase exactamente a Nivel 3 y reciben un Epic Boon a Nivel 19.
- **Elecciones Modulares de Clase (`class_choices`)**: Modela una tabla o subdocumento `class_choices` para elecciones internas como Divine Order (Clérigo Nv. 1: Protector vs. Thaumaturge), Primal Order (Druida Nv. 1: Warden vs. Magician), Blessed Strikes (Clérigo Nv. 7), Elemental Fury (Druida Nv. 7), Eldritch Invocations (Brujo desde Nv. 1), Cunning Strike (Pícaro Nv. 5 y Nv. 14) y Brutal Strike (Bárbaro Nv. 9, 13 y 17).
- **Propiedades de Maestría con Armas (`weapon_mastery`)**: Añade a cada arma de 2024 su propiedad táctica (Cleave, Graze, Nick, Push, Sap, Slow, Topple, Vex) y permite que las clases con acceso a Weapon Mastery (Bárbaro, Guerrero, Paladín, Explorador y Pícaro) seleccionen y cambien sus armas dominadas tras un Descanso Largo.
- **Sistema de Conjuros Unificado (2024)**: En 2024 todos los lanzadores usan listas de conjuros preparados (`prepared_spells`). Añade banderas booleanas para conjuros siempre preparados (`always_prepared: true`, que no consumen el límite de preparación) y contador de lanzamientos gratuitos por descanso largo (`free_casts_per_long_rest`, necesario para Hunter's Mark en Explorador, Divine Smite y Find Steed en Paladín, o conjuros de linaje/subclase). Registra también los cambios de escuela en 2024 (los conjuros de curación pasan a Abjuration) y los renombrados por marca registrada en el SRD 5.2.1 (Hideous Laughter, Arcane Hand, Faithful Hound, Resilient Sphere).

### 3.5. Esquema JSON de Referencia para el Modelo de Datos
```json
{
  "ruleset": "2024",
  "locales": ["es", "en"],
  "entities": {
    "species": {
      "id": "elf",
      "name": { "es": "Elfo", "en": "Elf" },
      "creature_type": "Humanoid",
      "size_options": ["Medium"],
      "speed_ft": 30,
      "darkvision_ft": 60,
      "passive_traits": ["fey_ancestry", "keen_senses", "trance"],
      "lineages": [
        {
          "id": "drow",
          "name": { "es": "Drow", "en": "Drow" },
          "darkvision_override_ft": 120,
          "spellcasting_ability_options": ["INT", "WIS", "CHA"],
          "spells_by_level": {
            "1": { "spell_id": "dancing_lights", "always_prepared": true },
            "3": { "spell_id": "faerie_fire", "always_prepared": true, "free_casts_long_rest": 1 },
            "5": { "spell_id": "darkness", "always_prepared": true, "free_casts_long_rest": 1 }
          }
        }
      ]
    },
    "background": {
      "id": "criminal",
      "name": { "es": "Criminal", "en": "Criminal" },
      "allowed_ability_increases": ["DEX", "CON", "INT"],
      "granted_origin_feat_id": "alert",
      "skill_proficiencies": ["sleight_of_hand", "stealth"],
      "tool_proficiencies": ["thieves_tools"]
    },
    "class": {
      "id": "paladin",
      "name": { "es": "Paladín", "en": "Paladin" },
      "hit_die": "1d10",
      "primary_abilities": ["STR", "CHA"],
      "saving_throws": ["WIS", "CHA"],
      "subclass_unlock_level": 3,
      "weapon_mastery_count_lv1": 2,
      "spellcasting": {
        "ability": "CHA",
        "prepare_from_level": 1,
        "always_prepared_features": [
          { "level": 2, "spell_id": "divine_smite", "free_casts_long_rest": 1 },
          { "level": 5, "spell_id": "find_steed", "free_casts_long_rest": 1 }
        ]
      }
    }
  }
}
```

---

## 4. Plan de Ejecución Paso a Paso para Antigravity
1. **Fase 1 (Clonado e Ingesta)**: Clona los datos JSON de `5etools-src` (2024) y `5etools-2014-src` (2014), los paquetes `_source` de `foundryvtt/dnd5e`, el Markdown de `downfallx/dnd-5e-srd-markdown` y las traducciones al español de `translate-dnd5e-sdr2-es` e `Ismaelbase/compendio-srd`.
2. **Fase 2 (Base de Datos y Esquemas)**: Crea las migraciones/tablas para `races_species`, `lineages_subraces`, `backgrounds`, `classes`, `subclasses`, `class_features`, `feats`, `spells`, `weapons_equipment` y `conditions`, asegurando soporte dual 2014 y 2024 y campos localizados (`es` y `en`).
3. **Fase 3 (Scripts de Normalización y Cruce de Idiomas)**: Construye un script de seed que importe todas las entidades en inglés y cruce automáticamente sus identificadores/nombres con los compendios en español de `translate-dnd5e-sdr2-es`, `compendio-srd`, `aidedd.org/spell/es/` y `nivel20.com`.
4. **Fase 4 (Verificación)**: Valida que las 12 clases tengan sus tablas de progresión del nivel 1 al 20, sus subclases asociadas, sus listas de hechizos vinculadas y sus pasivas/efectos listos para ser consumidos por la aplicación.

