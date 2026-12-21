// build_all_subclasses.js
// Compiles all official D&D subclasses for 2024 (48 subclasses) and 2014 in Spanish & English
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { clean5eTags } from './ingestion/ingestPipeline.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const classDir = path.join(__dirname, 'sources/5etools-2024/data/class');
const dataDir2024 = path.join(__dirname, 'data/2024');
const dataDir2014 = path.join(__dirname, 'data/2014');

const CLASS_IDS = [
  'barbarian', 'bard', 'cleric', 'druid', 'fighter', 'monk',
  'paladin', 'ranger', 'rogue', 'sorcerer', 'warlock', 'wizard'
];

const SUBCLASS_NAMES_ES = {
  // Barbarian
  'Path of the Berserker': 'Camino del Bersérker',
  'Path of the Wild Heart': 'Camino del Corazón Salvaje',
  'Path of the Totem Warrior': 'Camino del Guerrero Totémico',
  'Path of the World Tree': 'Camino del Árbol del Mundo',
  'Path of the Zealot': 'Camino del Zelote',
  'Path of the Battlerager': 'Camino del Furioso de Batalla',
  'Path of the Ancestral Guardian': 'Camino del Guardián Ancestral',
  'Path of the Storm Herald': 'Camino del Heraldo de la Tormenta',
  'Path of the Beast': 'Camino de la Bestia',
  'Path of Wild Magic': 'Camino de la Magia Salvaje',
  'Path of the Giant': 'Camino del Gigante',

  // Bard
  'College of Dance': 'Colegio de la Danza',
  'College of Glamour': 'Colegio del Glamour',
  'College of Lore': 'Colegio del Saber',
  'College of Valor': 'Colegio del Valor',
  'College of Swords': 'Colegio de las Espadas',
  'College of Whispers': 'Colegio de los Susurros',
  'College of Eloquence': 'Colegio de la Elocuencia',
  'College of Creation': 'Colegio de la Creación',

  // Cleric
  'Life Domain': 'Dominio de la Vida',
  'Light Domain': 'Dominio de la Luz',
  'Trickery Domain': 'Dominio del Engaño',
  'War Domain': 'Dominio de la Guerra',
  'Knowledge Domain': 'Dominio del Conocimiento',
  'Nature Domain': 'Dominio de la Naturaleza',
  'Tempest Domain': 'Dominio de la Tempestad',
  'Death Domain': 'Dominio de la Muerte',
  'Forge Domain': 'Dominio de la Fragua',
  'Grave Domain': 'Dominio de la Tumba',
  'Order Domain': 'Dominio del Orden',
  'Peace Domain': 'Dominio de la Paz',
  'Twilight Domain': 'Dominio del Crepúsculo',

  // Druid
  'Circle of the Land': 'Círculo de la Tierra',
  'Circle of the Moon': 'Círculo de la Luna',
  'Circle of the Sea': 'Círculo del Mar',
  'Circle of the Stars': 'Círculo de las Estrellas',
  'Circle of Dreams': 'Círculo de los Sueños',
  'Circle of the Shepherd': 'Círculo del Pastor',
  'Circle of Spores': 'Círculo de las Esporas',
  'Circle of Wildfire': 'Círculo del Fuego Salvaje',

  // Fighter
  'Battle Master': 'Maestro de la Batalla',
  'Champion': 'Campeón',
  'Eldritch Knight': 'Caballero Arcano',
  'Psi Warrior': 'Guerrero Psiónico',
  'Arcane Archer': 'Arquero Arcano',
  'Cavalier': 'Caballero Jinete',
  'Samurai': 'Samurái',
  'Rune Knight': 'Caballero Rúnico',
  'Echo Knight': 'Caballero del Eco',

  // Monk
  'Warrior of Mercy': 'Guerrero de la Piedad',
  'Way of Mercy': 'Camino de la Piedad',
  'Warrior of Shadow': 'Guerrero de las Sombras',
  'Way of Shadow': 'Camino de las Sombras',
  'Warrior of the Elements': 'Guerrero de los Elementos',
  'Way of the Four Elements': 'Camino de los Cuatro Elementos',
  'Warrior of the Open Hand': 'Guerrero de la Mano Abierta',
  'Way of the Open Hand': 'Camino de la Mano Abierta',
  'Way of the Kensei': 'Camino del Kensei',
  'Way of the Sun Soul': 'Camino del Alma Solar',
  'Way of the Drunken Master': 'Camino del Maestro Borracho',
  'Way of the Astral Self': 'Camino del Yo Astral',
  'Way of the Ascendant Dragon': 'Camino del Dragón Ascendente',

  // Paladin
  'Oath of Devotion': 'Juramento de Devoción',
  'Oath of Glory': 'Juramento de Gloria',
  'Oath of the Ancients': 'Juramento de los Antiguos',
  'Oath of Vengeance': 'Juramento de Venganza',
  'Oath of Conquest': 'Juramento de Conquista',
  'Oath of Redemption': 'Juramento de Redención',
  'Oath of the Watchers': 'Juramento de los Vigilantes',
  'Oathbreaker': 'Rompejuramentos',

  // Ranger
  'Beast Master': 'Señor de las Bestias',
  'Fey Wanderer': 'Caminante Feérico',
  'Gloom Stalker': 'Acechador de las Sombras',
  'Hunter': 'Cazador',
  'Monster Slayer': 'Cazador de Monstruos',
  'Horizon Walker': 'Caminante del Horizonte',
  'Swarmkeeper': 'Guardián del Enjambre',
  'Drakewarden': 'Guardián del Draco',

  // Rogue
  'Arcane Trickster': 'Bribón Arcano',
  'Assassin': 'Asesino',
  'Soulknife': 'Cuchilla del Alma',
  'Thief': 'Ladrón',
  'Inquisitive': 'Inquisitivo',
  'Mastermind': 'Mente Maestra',
  'Scout': 'Explorador Pícaro',
  'Swashbuckler': 'Espadachín',
  'Phantom': 'Fantasma',

  // Sorcerer
  'Aberrant Sorcery': 'Hechicería Aberrante',
  'Aberrant Mind': 'Mente Aberrante',
  'Clockwork Sorcery': 'Hechicería Mecánica',
  'Clockwork Soul': 'Alma Mecánica',
  'Draconic Sorcery': 'Hechicería Dracónica',
  'Draconic Bloodline': 'Linaje Dracónico',
  'Wild Magic Sorcery': 'Hechicería de Magia Salvaje',
  'Wild Magic': 'Magia Salvaje',
  'Divine Soul': 'Alma Divina',
  'Shadow Magic': 'Magia de las Sombras',
  'Storm Sorcery': 'Hechicería de la Tormenta',

  // Warlock
  'Archfey Patron': 'Patrón Archifeérico',
  'The Archfey': 'El Archifeérico',
  'Celestial Patron': 'Patrón Celestial',
  'The Celestial': 'El Celestial',
  'Fiend Patron': 'Patrón Infernal',
  'The Fiend': 'El Infernal',
  'Great Old One Patron': 'Patrón Gran Primigenio',
  'The Great Old One': 'El Gran Primigenio',
  'The Hexblade': 'La Hoja Maldita (Hexblade)',
  'The Undying': 'El Inmortal',
  'The Fathomless': 'Las Profundidades',
  'The Genie': 'El Genio',
  'The Undead': 'El No-Muerto',

  // Wizard
  'Abjurer': 'Abjurador',
  'School of Abjuration': 'Escuela de Abjuración',
  'Diviner': 'Adivino',
  'School of Divination': 'Escuela de Adivinación',
  'Evoker': 'Evocador',
  'School of Evocation': 'Escuela de Evocación',
  'Illusionist': 'Ilusionista',
  'School of Illusion': 'Escuela de Ilusión',
  'Conjurer': 'Conjurador',
  'School of Conjuration': 'Escuela de Conjuración',
  'Enchanter': 'Encantador',
  'School of Enchantment': 'Escuela de Encantamiento',
  'Necromancer': 'Nigromante',
  'School of Necromancy': 'Escuela de Nigromancia',
  'Transmuter': 'Transmutador',
  'School of Transmutation': 'Escuela de Transmutación',
  'War Magic': 'Magia de Guerra',
  'Bladesinging': 'Canto de la Espada',
  'Order of Scribes': 'Orden de los Escribas'
};

const COMMON_FEATURE_TRANSLATIONS = {
  'Improved Critical': { es: 'Crítico Mejorado', desc: 'Tus ataques con armas y desarmados obtienen impacto crítico con un resultado de 19 o 20 en el d20.' },
  'Remarkable Athlete': { es: 'Atleta Notable', desc: 'Ventaja en pruebas de Fuerza (Atletismo) y saltas más distancia.' },
  'Additional Fighting Style': { es: 'Estilo de Combate Adicional', desc: 'Obtienes una Dote de Estilo de Combate adicional a tu elección.' },
  'Heroic Warrior': { es: 'Guerrero Heroico', desc: 'Durante el combate obtienes Inspiración Heroica al inicio de cada uno de tus turnos.' },
  'Superior Critical': { es: 'Crítico Superior', desc: 'Tus tiradas de ataque obtienen impacto crítico con un resultado de 18, 19 o 20 en el d20.' },
  'Survivor': { es: 'Superviviente', desc: 'Tienes ventaja en tiradas de salvación contra la muerte y recuperas PG automáticamente si tienes menos de la mitad de PG.' },
  'Frenzy': { es: 'Frenesí', desc: 'Al enfurecerte, infliges 1d6 de daño adicional con tu primer ataque en cada turno (escala con tu nivel).' },
  'Mindless Rage': { es: 'Furia Descerebrada', desc: 'No puedes ser Hechizado ni Asustado mientras estés en Furia.' },
  'Retaliation': { es: 'Represalia', desc: 'Cuando recibes daño de una criatura a 5 pies, puedes usar tu Reacción para realizar un ataque cuerpo a cuerpo contra ella.' },
  'Fast Hands': { es: 'Manos Rápidas', desc: 'Como Acción Adicional puedes hacer una prueba de Juego de Manos, usar tus herramientas de ladrón o la acción de Usar un Objeto.' },
  'Second-Story Work': { es: 'Trabajo de Segundo Piso', desc: 'Velocidad de escalada igual a tu velocidad y tus saltos en carrera se basan en tu Destreza.' },
  'Supreme Sneak': { es: 'Sigilo Supremo', desc: 'Tienes ventaja en las pruebas de Sigilo si no te mueves más de la mitad de tu velocidad.' },
  'Use Magic Device': { es: 'Usar Objeto Mágico', desc: 'Ignoras todos los requisitos de clase, raza y nivel para usar objetos mágicos y puedes sintonizarte con hasta 4 objetos.' },
  'Thief\'s Reflexes': { es: 'Reflejos de Ladrón', desc: 'Puedes realizar dos turnos completos en el primer asalto de cualquier combate.' },
  'Assassinate': { es: 'Asesinar', desc: 'Ventaja en tiradas de ataque contra cualquier criatura que aún no haya actuado en combate y críticos automáticos si impactas a una criatura sorprendida.' },
  'Disciple of Life': { es: 'Discípulo de la Vida', desc: 'Tus conjuros de curación curan 2 + el nivel del conjuro puntos de golpe adicionales.' },
  'Preserve Life': { es: 'Canalizar Divinidad: Preservar la Vida', desc: 'Como acción curas a tus aliados una cantidad de PG igual a 5 veces tu nivel de clérigo.' },
  'Blessed Healer': { es: 'Sanador Bendito', desc: 'Al lanzar un conjuro de curación sobre otra criatura, también recuperas PG iguales a 2 + nivel del conjuro.' },
  'Potent Spellcasting': { es: 'Lanzamiento Potente de Conjuros', desc: 'Sumas tu modificador de Sabiduría al daño de tus trucos de clérigo.' },
  'Supreme Healing': { es: 'Curación Suprema', desc: 'En lugar de tirar dados para curar con conjuros, usas el resultado máximo posible en cada dado.' },
  'Sculpt Spells': { es: 'Esculpir Conjuros', desc: 'Al lanzar un conjuro de evocación de área, puedes elegir criaturas aliadas para que superen automáticamente la salvación y no sufran daño.' },
  'Potent Cantrip': { es: 'Truco Potente', desc: 'Tus trucos dañinos infligen la mitad de su daño a los objetivos que superen la salvación.' },
  'Empowered Evocation': { es: 'Evocación Potenciada', desc: 'Sumas tu modificador de Inteligencia a una tirada de daño de cualquier conjuro de evocación.' },
  'Overchannel': { es: 'Sobrecarga', desc: 'Puedes maximizar el daño de un conjuro de evocación de nivel 1 a 5.' }
};

function formatEntries(entries) {
  if (!entries || !Array.isArray(entries)) return '';
  const lines = [];
  for (const e of entries) {
    if (typeof e === 'string') {
      const clean = clean5eTags(e).trim();
      if (clean) lines.push(clean);
    } else if (e.type === 'list' && Array.isArray(e.items)) {
      for (const item of e.items) {
        const clean = clean5eTags(typeof item === 'string' ? item : (item.name || '')).trim();
        if (clean) lines.push(`- ${clean}`);
      }
    } else if (e.type === 'entries' && Array.isArray(e.entries)) {
      lines.push(formatEntries(e.entries));
    }
  }
  return lines.join('\n\n');
}

export function compileSubclasses() {
  console.log("Compiling all D&D Subclasses for 2024 and 2014...");

  const subclasses2024 = [];
  const subclasses2014 = [];

  for (const classId of CLASS_IDS) {
    const filePath = path.join(classDir, `class-${classId}.json`);
    if (!fs.existsSync(filePath)) continue;

    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const rawSubclasses = data.subclass || [];
    const rawSubclassFeatures = data.subclassFeature || [];

    // Process 2024 (source === 'XPHB')
    const xphbSubs = rawSubclasses.filter(s => s.source === 'XPHB');
    for (const sc of xphbSubs) {
      const scNameEn = sc.name;
      const scNameEs = SUBCLASS_NAMES_ES[scNameEn] || scNameEn;
      const scId = `${classId}_${sc.shortName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;

      // Extract features for this subclass
      const features = [];
      const relevantFeatures = rawSubclassFeatures.filter(sf => sf.subclassSource === 'XPHB' && sf.subclassShortName === sc.shortName);

      for (const rf of relevantFeatures) {
        const featNameEn = rf.name;
        const featMapping = COMMON_FEATURE_TRANSLATIONS[featNameEn];
        const featNameEs = featMapping?.es || featNameEn;
        const rawDesc = formatEntries(rf.entries);
        const featDescEs = featMapping?.desc || rawDesc;

        features.push({
          level: rf.level || 3,
          name: { es: featNameEs, en: featNameEn },
          description: { es: featDescEs, en: rawDesc }
        });
      }

      subclasses2024.push({
        id: scId,
        class_id: classId,
        ruleset: "2024",
        name: { es: scNameEs, en: scNameEn },
        short_name: sc.shortName,
        subclass_unlock_level: 3,
        features
      });
    }

    // Process 2014 (source === 'PHB')
    const phbSubs = rawSubclasses.filter(s => s.source === 'PHB');
    const seenPhb = new Set();
    for (const sc of phbSubs) {
      if (seenPhb.has(sc.shortName)) continue;
      seenPhb.add(sc.shortName);

      const scNameEn = sc.name;
      const scNameEs = SUBCLASS_NAMES_ES[scNameEn] || scNameEn;
      const scId = `${classId}_${sc.shortName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;

      const features = [];
      const relevantFeatures = rawSubclassFeatures.filter(sf => sf.subclassSource === 'PHB' && sf.subclassShortName === sc.shortName);

      for (const rf of relevantFeatures) {
        const featNameEn = rf.name;
        const featMapping = COMMON_FEATURE_TRANSLATIONS[featNameEn];
        const featNameEs = featMapping?.es || featNameEn;
        const rawDesc = formatEntries(rf.entries);
        const featDescEs = featMapping?.desc || rawDesc;

        features.push({
          level: rf.level || (classId === 'cleric' ? 1 : (classId === 'wizard' ? 2 : 3)),
          name: { es: featNameEs, en: featNameEn },
          description: { es: featDescEs, en: rawDesc }
        });
      }

      const unlockLevel = classId === 'cleric' || classId === 'sorcerer' || classId === 'warlock' ? 1 : (classId === 'wizard' || classId === 'druid' ? 2 : 3);

      subclasses2014.push({
        id: scId,
        class_id: classId,
        ruleset: "2014",
        name: { es: scNameEs, en: scNameEn },
        short_name: sc.shortName,
        subclass_unlock_level: unlockLevel,
        features
      });
    }
  }

  fs.writeFileSync(path.join(dataDir2024, 'subclasses.json'), JSON.stringify(subclasses2024, null, 2), 'utf8');
  fs.writeFileSync(path.join(dataDir2014, 'subclasses.json'), JSON.stringify(subclasses2014, null, 2), 'utf8');

  console.log(`Compiled ${subclasses2024.length} subclasses for 2024.`);
  console.log(`Compiled ${subclasses2014.length} subclasses for 2014.`);
}

compileSubclasses();

