// spanish_subclasses_part2.js
// Complete Spanish subclasses for: monk, mystic, paladin, ranger, rogue, sorcerer, warlock, wizard

import { mkSub } from './spanish_subclasses_part1.js';

export const SUBCLASSES_PART_2 = [
  // ================= MONJE (11) =================
  mkSub('monk_mercy', 'monk', 'Guerrero de la Piedad', 'Warrior of Mercy', 3,
    'Manipulador enmascarado de la energía vital (Ki) que puede tanto sanar heridas con un toque como infligir necrosis mortal.',
    [
      [3, 'Mano de Sanación, Mano de Daño e Implementos de Piedad', 'Hands of Healing / Harm', 'Competencia en Perspicacia, Medicina y kit de herboristería. Sustituyes un golpe desarmado o Ráfaga de golpes por curar (dado de Artes Marciales + SAB) o dañar (+dado + SAB necrótico).'],
      [6, 'Toque del Médico', 'Physician\'s Touch', 'Tu Mano de Sanación cura enfermedades y estados (ceguera, sordera, parálisis, envenenado, aturdido); tu Mano de Daño inflige el estado Envenenado automáticamente sin salvación hasta el fin de tu próximo turno.'],
      [11, 'Ráfaga de Sanación y Daño', 'Flurry of Healing and Harm', 'Al usar Ráfaga de Golpes aplicas Mano de Sanación y Mano de Daño a los golpes sin coste adicional de Puntos de Concentración/Ki.'],
      [17, 'Mano de la Piedad Suprema', 'Hand of Ultimate Mercy', 'Gastas 5 puntos para devolver a la vida a una criatura que haya muerto en las últimas 24 horas con 4d10 + SAB de vida.']
    ]),

  mkSub('monk_shadow', 'monk', 'Guerrero de las Sombras', 'Warrior of Shadow', 3,
    'Ninja y espía místico que conjura esferas de oscuridad impenetrables en las que solo él puede ver, y se teletransporta entre sombras.',
    [
      [3, 'Artes de las Sombras', 'Shadow Arts', 'Conoces Ilusión menor; gastas 1 punto de Concentración para lanzar Oscuridad (en la que puedes ver perfectamente) y moverla contigo al inicio de cada turno.'],
      [6, 'Paso Sombrío (Shadow Step)', 'Shadow Step', 'Como acción adicional mientras estés en luz tenue u oscuridad te teletransportas 60 pies a otra sombra ganando ventaja en tu próximo ataque cuerpo a cuerpo.'],
      [11, 'Paso Sombrío Mejorado', 'Improved Shadow Step', 'Puedes gastar 1 punto para usar Paso Sombrío desde cualquier iluminación y realizar un Golpe Desarmado inmediatamente tras teletransportarte.'],
      [17, 'Manto de Sombras', 'Cloak of Shadows', 'Como acción adicional en oscuridad te vuelves completamente Invisible durante 1 minuto y atraviesas criaturas/objetos sólidos usando Paso del Viento gratis.']
    ]),

  mkSub('monk_open_hand', 'monk', 'Guerrero de la Mano Abierta', 'Warrior of the Open Hand', 3,
    'Maestro del combate cuerpo a cuerpo desarmado capaz de derribar, empujar y desorganizar a los enemigos con Ráfaga de Golpes y curarse en calma.',
    [
      [3, 'Técnica de la Mano Abierta', 'Open Hand Technique', 'Cuando golpeas con Ráfaga de Golpes puedes: empujar al objetivo 15 pies (FUE), derribarlo (DES) o quitarle sus Reacciones hasta el fin de tu próximo turno.'],
      [6, 'Integridad del Cuerpo', 'Wholeness of Body', 'Como acción adicional recuperas puntos de golpe iguales a tu dado de Artes Marciales + mod SAB (SAB usos/descanso largo).'],
      [11, 'Flota de Paso (Fleet Step)', 'Fleet Step', 'Al gastar Concentración para cualquier técnica puedes usar Paso del Viento automáticamente en el mismo turno sin coste extra.'],
      [17, 'Palma Vibratoria (Quivering Palm)', 'Quivering Palm', 'Al impactar gastas 4 puntos para implantar vibraciones letales; después usas tu acción para causar 10d12 daño de fuerza (mitad si supera CON).']
    ]),

  mkSub('monk_elements', 'monk', 'Guerrero de los Elementos', 'Warrior of the Elements', 3,
    'Canaliza el fuego, frío, rayo o ácido en sus puños ampliando su alcance elemental a 15 pies e impulsando su vuelo elemental.',
    [
      [3, 'Sintonía Elemental y Elementalismo', 'Elemental Attunement', 'Conoces el truco Elementalismo. Gastas 1 punto de Concentración como acción adicional durante 10 min: tus Golpes Desarmados ganan +10 pies de alcance (15 pies total), infligen daño ácido, frío, fuego, rayo o trueno y empujan/atraen 10 pies (FUE).'],
      [6, 'Estallido Elemental', 'Environmental Burst', 'Como acción gastas 2 puntos para detonar una esfera elemental de 20 pies a 120 pies causando 3 dados de Artes Marciales de daño (salvación DES).'],
      [11, 'Zancada de los Elementos', 'Stride of the Elements', 'Mientras estés en Sintonía Elemental obtienes velocidad de vuelo y nado igual a tu velocidad terrestre.'],
      [17, 'Epítome Elemental', 'Elemental Epitome', 'En Sintonía ganas resistencia a un elemento elegible, +velocidad +20 pies al usar Paso del Viento causando daño al pasar, y +1 dado elemental extra en golpes.']
    ]),

  mkSub('monk_kensei', 'monk', 'Camino del Kensei', 'Way of the Kensei', 3,
    'Maestro de la espada y el arco que convierte armas marciales elegidas en extensiones fluidas de sus Artes Marciales.',
    [
      [3, 'Sendero del Kensei', 'Path of the Kensei', 'Eliges armas cuerpo a cuerpo y distancia como Armas Kensei (usan DES y escala de artes marciales). Al atacar desarmado sujetando el arma ganas +2 CA; a distancia añades +1d4 extra al disparo con acción adicional.'],
      [6, 'Uno con la Hoja', 'One with the Blade', 'Tus armas Kensei cuentan como mágicas; al impactar puedes gastar 1 Ki para sumar el dado de Artes Marciales al daño.'],
      [11, 'Afilar la Hoja', 'Sharpen the Blade', 'Gastas hasta 3 puntos de Ki como acción adicional para otorgar un bonificador mágico de +1 a +3 al ataque y daño de tu arma Kensei durante 1 minuto.'],
      [17, 'Precisión Infalible', 'Unerring Accuracy', 'Una vez por turno cuando fallas un ataque con un arma de monje puedes volver a tirar el dado de ataque.']
    ]),

  mkSub('monk_drunken_master', 'monk', 'Camino del Maestro Borracho', 'Way of the Drunken Master', 3,
    'Acróbata impredecible cuyo estilo tambaleante desconcierta a los enemigos, redirige ataques fallidos y evade con agilidad extrema.',
    [
      [3, 'Técnica del Borracho', 'Drunken Technique', 'Competencia en Interpretación y suministros de cervecero. Al usar Ráfaga de Golpes ganas los beneficios de Destrabarse y +10 pies de velocidad ese turno.'],
      [6, 'Mecer de las Puntas (Tipsy Sway)', 'Tipsy Sway', 'Te levantas del suelo costando solo 5 pies de movimiento. Si un enemigo falla un ataque cuerpo a cuerpo contra ti, gastas 1 Ki como reacción para que el golpe impacte a otra criatura cercana.'],
      [11, 'Suerte del Ebrio', 'Drunkard\'s Luck', 'Gastas 2 puntos de Ki para cancelar la desventaja de cualquier tirada de ataque, prueba o salvación.'],
      [17, 'Frenesí Intoxicado', 'Intoxicated Frenzy', 'Al usar Ráfaga de Golpes puedes hacer hasta 3 golpes adicionales extra siempre que cada uno apunte a un enemigo diferente.']
    ]),

  mkSub('monk_sun_soul', 'monk', 'Camino del Alma Solar', 'Way of the Sun Soul', 3,
    'Proyecta rayos ardientes de luz solar pura desde sus puños a distancia y lanza estallidos luminosos en área.',
    [
      [3, 'Rayo Solar Radiante', 'Radiant Sun Bolt', 'Obtienes un ataque de conjuro a distancia de 30 pies que inflige daño radiante igual a tu dado de Artes Marciales + DES (puedes usarlo en Ráfaga de Golpes).'],
      [6, 'Golpe de Arco Ardiente', 'Searing Arc Strike', 'Tras la acción de Atacar gastas 2+ Ki como acción adicional para lanzar Manos ardientes en cono.'],
      [11, 'Estallido Solar Abrasador', 'Searing Sunburst', 'Como acción arrojas un orbe de luz a 150 pies en un radio de 20 pies infligiendo 2d6 a 8d6 daño radiante (salvación CON).'],
      [17, 'Escudo Solar', 'Sun Shield', 'Emanas luz brillante en 30 pies y como reacción al ser impactado devuelves 5 + mod SAB de daño radiante al atacante.']
    ]),

  mkSub('monk_astral_self', 'monk', 'Camino del Yo Astral', 'Way of the Astral Self', 3,
    'Manifiesta brazos, rostro y armadura espectrales psíquicos usando Sabiduría para atacar a 10 pies de alcance con daño de fuerza.',
    [
      [3, 'Brazos del Yo Astral', 'Arms of the Astral Self', 'Gastas 1 Ki como acción adicional para invocar brazos astrales durante 10 min (daño 2 dados a 10 pies en área al aparecer): usan mod SAB en lugar de FUE/DES para pruebas de Fuerza y golpes desarmados (alcance 10 pies, daño fuerza).'],
      [6, 'Rostro del Yo Astral', 'Visage of the Astral Self', 'Ves normalmente en oscuridad mágica hasta 120 pies, ventaja en Intimidación y Perspicacia y hablas mentalmente a 600 pies.'],
      [11, 'Cuerpo del Yo Astral', 'Body of the Astral Self', 'Desvías daño elemental como reacción y añades tu dado de Artes Marciales extra a un impacto astral por turno.'],
      [17, 'Yo Astral Despertado', 'Awakened Astral Self', 'Invocas tu Yo Astral completo ganando +2 permanente a la CA y 3 ataques con tu acción de Atacar.']
    ]),

  mkSub('monk_ascendant_dragon', 'monk', 'Camino del Dragón Ascendente', 'Way of the Ascendant Dragon', 3,
    'Emula el poder ancestral de los dragones exhalando alientos elementales, infundiendo daño elemental a los golpes y volando.',
    [
      [3, 'Presencia Dracónica y Golpe Dracónico', 'Draconic Strike', 'Hablas Dracónico y repites pruebas fallidas de Intimidación/Persuasión. Puedes cambiar el daño de tus golpes desarmados a ácido, frío, fuego, rayo o veneno.'],
      [3, 'Aliento del Dragón', 'Breath of the Dragon', 'Sustituyes un ataque de tu acción de Atacar por un cono de 20 pies o línea de 30 pies que inflige 2 dados de Artes Marciales de daño elemental (salvación DES).'],
      [6, 'Alas Desplegadas (Wings Unfurled)', 'Wings Unfurled', 'Al usar Paso del Viento despliegas alas espectrales y obtienes velocidad de vuelo igual a caminar ese turno (BC usos/día).'],
      [11, 'Aspecto del Wyrm', 'Aspect of the Wyrm', 'Emanas aura de 10 pies que da resistencia elemental a aliados o miedo a enemigos; a nv 17 explota en daño al terminar.']
    ]),

  mkSub('monk_long_death', 'monk', 'Camino de la Larga Muerte', 'Way of the Long Death', 3,
    'Estudia la frontera de la muerte para absorber vitalidad de los enemigos derrotados y negarse a morir gastando Ki.',
    [
      [3, 'Toque de la Muerte (Touch of Death)', 'Touch of Death', 'Al reducir a 0 PG a una criatura a 5 pies ganas PG temporales iguales a mod SAB + tu nivel de monje.'],
      [6, 'Hora de la Cosecha', 'Hour of Reaping', 'Como acción emanas pavor en 30 pies obligando a las criaturas a superar salvación de SAB o quedar Asustadas hasta el fin de tu próximo turno.'],
      [11, 'Dominio de la Muerte', 'Mastery of Death', 'Si caerías a 0 PG, puedes gastar 1 punto de Ki (sin reacción) para quedarte simplemente en 1 PG.'],
      [17, 'Toque de la Larga Muerte', 'Touch of the Long Death', 'Como acción gastas de 1 a 10 Ki para infligir hasta 20d10 de daño necrótico a una criatura que toques (mitad si supera CON).']
    ]),

  mkSub('monk_cobalt_soul', 'monk', 'Camino del Alma de Cobalto', 'Way of the Cobalt Soul', 3,
    'Erudito marcial que analiza las debilidades enemigas con Ráfaga de Golpes y realiza múltiples reacciones para contraatacar (Tal\'Dorei).',
    [
      [3, 'Extraer Aspectos', 'Extract Aspects', 'Al golpear con Ráfaga de Golpes descubres automáticamente sus vulnerabilidades, resistencias e inmunidades, y puedes atacarle como reacción si falla un golpe contra ti.'],
      [6, 'Mente Extática y Erudito Místico', 'Extirpate Truth / Mystical Erudition', 'Ganas competencias/pericias en Historia, Arcano, Religión o Investigación y puedes obligar a decir la verdad con un golpe de Ki.'],
      [11, 'Mente sobre Materia', 'Mind of Mercury', 'Puedes gastar 1 Ki para tomar reacciones adicionales en un mismo asalto igual a tu número de ataques de oportunidad o contraataques.'],
      [17, 'Debilitar al Enemigo (Debilitating Barrage)', 'Debilitating Barrage', 'Gastas 3 Ki al golpear para imponer vulnerabilidad (doble daño) a un tipo de daño elegido hasta el fin de tu próximo turno.']
    ]),

  // ================= MÍSTICO (6) =================
  mkSub('mystic_avatar', 'mystic', 'Orden del Avatar', 'Order of the Avatar', 1,
    'Comandante psiónico en armadura pesada que manipula las emociones de aliados y enemigos en el fragor del combate.',
    [
      [1, 'Entrenamiento de Avatar y Disciplinas Adicionales', 'Avatar of Battle', 'Competencia con armaduras medias, escudos y armas marciales; conoces 2 disciplinas del Avatar adicionales.'],
      [3, 'Aura de Alacridad (Aura of Alacrity)', 'Aura of Alacrity', 'Mientras estés consciente tú y tus aliados a 30 pies ganáis +2 a la iniciativa y velocidad aumentada en aura.'],
      [6, 'Aura de Combate (Avatar of Battle)', 'Avatar of Battle', 'Emanas aura táctica de +2 a la CA o bonificación de ataque para aliados que estén a 30 pies.'],
      [14, 'Avatar de la Guerra', 'Avatar of Speed', 'Los aliados en tu aura pueden usar Correr como acción adicional y ganar inmunidad a miedo.']
    ]),

  mkSub('mystic_awakened', 'mystic', 'Orden del Despertado', 'Order of the Awakened', 1,
    'Telépata maestro enfocado en la manipulación mental, investigación psíquica y defensa contra hechizos mentales.',
    [
      [1, 'Talento Despertado y Disciplinas Telepáticas', 'Awakened Talent', 'Competencia en dos habilidades mentales (Engaño, Intimidación, Investigación, Perspicacia o Persuasión) y 2 disciplinas de telepatía.'],
      [3, 'Investigación Psíquica', 'Psionic Investigation', 'Al tocar un objeto percibes psíquicamente su historia reciente y quién lo sostuvo en las últimas 24 horas.'],
      [6, 'Aumento Psiónico', 'Psionic Surge', 'Gastas foco psiónico para imponer desventaja en una salvación enemiga contra tus disciplinas psíquicas.'],
      [14, 'Forma Espectral', 'Spectral Form', 'Te vuelves casi invisible e inmaterial ganando resistencia a todo daño físico y atravesando muros durante 1 minuto.']
    ]),

  mkSub('mystic_immortal', 'mystic', 'Orden del Inmortal', 'Order of the Immortal', 1,
    'Guerrero psiónico que refuerza su cuerpo hasta límites sobrehumanos mediante piel psíquica, regeneración y vida máxima aumentada.',
    [
      [1, 'Durabilidad Inmortal y Disciplinas', 'Immortal Durability', 'Tus PG máximos aumentan +1 por nivel de místico y tu CA base sin armadura es 10 + DES + CON.'],
      [3, 'Resiliencia Psiónica', 'Psionic Resilience', 'Al inicio de cada turno ganas PG temporales iguales a tu modificador de Inteligencia.'],
      [6, 'Oleada de Vitalidad', 'Surge of Health', 'Como reacción cuando recibes daño reduces ese daño a la mitad gastando tu foco psiónico.'],
      [14, 'Voluntad Inmortal', 'Immortal Will', 'Si caes a 0 PG al inicio de tu turno gastas 5 puntos Psi para recuperar automáticamente la mitad de tu vida máxima.']
    ]),

  mkSub('mystic_nomad', 'mystic', 'Orden del Nómada', 'Order of the Nomad', 1,
    'Viajero planar y maestro de la teletransportación capaz de memorizar múltiples idiomas y esquivar ataques desapareciendo en el aire.',
    [
      [1, 'Amplitud de Conocimiento', 'Breadth of Knowledge', 'Ganas competencias temporales cambiables tras cada descanso largo en dos habilidades o herramientas cualesquiera.'],
      [3, 'Memoria del Paso (Memory of One Thousand Steps)', 'Memory of One Thousand Steps', 'Como reacción cuando eres impactado te teletransportas 30 pies y el ataque falla automáticamente (1/descanso).'],
      [6, 'Teletransporte Superior', 'Superior Teleportation', 'Aumenta en +10 pies cualquier efecto psiónico de teletransporte que utilices.'],
      [14, 'Sin Esfuerzo (Effortless Journey)', 'Effortless Journey', 'Puedes teletransportarte en lugar de caminar normal usando tu velocidad de movimiento una vez por turno.']
    ]),

  mkSub('mystic_soul_knife', 'mystic', 'Orden del Cuchillo del Alma', 'Order of the Soul Knife', 1,
    'Asesino psiónico que materializa hojas de pura energía mental en ambos puños para cortar la psique enemiga.',
    [
      [1, 'Cuchillos del Alma', 'Soul Knives', 'Invocas dos hojas psiónicas ligeras y sutiles (1d8 psíquico cada una) con las que puedes atacar como acción adicional.'],
      [3, 'Afilar la Hoja (Hone the Blade)', 'Hone the Blade', 'Gastas puntos Psi para otorgar un bonificador de +1, +2 o +4 a los ataques y daño de tus hojas psiónicas durante 10 min.'],
      [6, 'Cortar para Matar (Consumptive Knife)', 'Consumptive Knife', 'Al matar a una criatura con tus Cuchillos del Alma recuperas 2 puntos Psi al instante.'],
      [14, 'Torbellino Fantasma', 'Phantom Knife', 'Realizas un ataque devastador de cuchillo que apunta contra la CA 10 (ignorando armaduras físicas) y causa daño psíquico puro.']
    ]),

  mkSub('mystic_wu_jen', 'mystic', 'Orden del Wu Jen', 'Order of the Wu Jen', 1,
    'Místico elementalista que domina el fuego, agua, tierra, aire y madera, y aprende conjuros arcanos de mago canalizados con puntos Psi.',
    [
      [1, 'Ermitaño Elemental', 'Hermit\'s Study', 'Competencia en dos habilidades de conocimiento o naturaleza y 2 disciplinas de Maestría elemental.'],
      [3, 'Harmonía Elemental', 'Elemental Attunement', 'Ignoras la resistencia elemental de los objetivos al usar disciplinas elementales gastando foco.'],
      [6, 'Sinfonía Arcana', 'Arcane Dabbler', 'Aprendes 3 conjuros de mago (nvl 1 a 3) y puedes lanzarlos convirtiendo puntos Psi en espacios mágicos.'],
      [14, 'Dominio Elemental Absoluto', 'Master of Elements', 'Obtienes inmunidad al daño del elemento en el que te enfoques y puedes invocar elementales poderosos.']
    ]),

  // ================= PALADÍN (10) =================
  mkSub('paladin_devotion', 'paladin', 'Juramento de Devoción', 'Oath of Devotion', 3,
    'El arquetipo del caballero en armadura brillante que jura honestidad, coraje y compasión imbuiendo su arma con luz sagrada.',
    [
      [3, 'Arma Sagrada y Conjuros de Juramento', 'Sacred Weapon', 'Conjuros: Protección contra el mal y el bien, Escudo de fe, Auxilio, Zona de la verdad. Como parte de atacar activas Canalizar Divinidad (10 min): sumas tu mod de CAR al ataque (mín +1), el arma emite luz brillante y haces daño radiante opcional.'],
      [7, 'Aura de Devoción', 'Aura of Devotion', 'Ni tú ni tus aliados dentro de tu Aura de Protección podéis quedar Hechizados mientras estés consciente.'],
      [15, 'Castigo de Devoción (Smite of Protection)', 'Smite of Protection', 'Al usar Castigo Divino tú y los aliados en tu aura ganáis media cobertura (+2 CA y salvaciones DES) hasta el inicio de tu próximo turno.'],
      [20, 'Nimbus Sagrado', 'Holy Nimbus', 'Como acción adicional emites luz solar de 30 pies durante 10 min causando daño radiante automático a enemigos al iniciar su turno y ventaja en salvaciones contra infernales/no-muertos.']
    ]),

  mkSub('paladin_glory', 'paladin', 'Juramento de Gloria', 'Oath of Glory', 3,
    'Héroe atlético que cree en el destino grandioso y realiza proezas legendarias inspirando vitalidad temporal con cada golpe.',
    [
      [3, 'Atleta Incomparable y Castigo Inspirador', 'Inspiring Smite / Peerless Athlete', 'Conjuros: Rayo guiador, Heroísmo, Arma mágica, Potenciar característica. Canalizar Divinidad: ventaja en Atletismo/Acrobacias y saltos dobles durante 1 hora, o repartes 2d8 + nivel de paladín en PG temporales tras usar Castigo Divino.'],
      [7, 'Aura de Alacridad', 'Aura of Alacrity', 'Tu velocidad aumenta +10 pies y la de cualquier aliado que comience su turno dentro de tu aura también aumenta +10 pies.'],
      [15, 'Defensa Gloriosa', 'Glorious Defense', 'Cuando tú o un aliado a 10 pies sois atacados sumas tu mod CAR a la CA como reacción y si el atacante falla le haces un ataque cuerpo a cuerpo inmediato.'],
      [20, 'Leyenda Viviente', 'Living Legend', 'Durante 10 min ganas ventaja en pruebas de CAR, conviertes un ataque fallado en acierto 1/turno y repites salvaciones falladas como reacción.']
    ]),

  mkSub('paladin_ancients', 'paladin', 'Juramento de los Antiguos', 'Oath of the Ancients', 3,
    'Caballero feérico y guardián de la luz y la vida natural cuya aura otorga resistencia a todo daño de conjuros.',
    [
      [3, 'Ira de la Naturaleza', 'Nature\'s Wrath', 'Conjuros: Enmarañar, Hablar con los animales, Paso brumoso, Rayo lunar. Canalizar Divinidad: vides espectrales apresan a los enemigos a 15 pies que fallen FUE/DES.'],
      [7, 'Aura de Guardián (Warding)', 'Aura of Warding', 'Tú y todos tus aliados dentro de tu aura tenéis resistencia al daño necrótico, psíquico y radiante (en 2014: resistencia a todo daño de conjuros).'],
      [15, 'Centinela Inmortal', 'Undying Sentinel', 'Cuando caerías a 0 PG puedes elegir quedarte automáticamente con el triple de tu nivel de paladín en PG (o 1 PG) y envejeces sin límite.'],
      [20, 'Campeón Antiguo', 'Elder Champion', 'Durante 1 minuto recuperas 10 PG por turno, lanzas conjuros de paladín como acción adicional y tus enemigos tienen desventaja en salvaciones contra ti.']
    ]),

  mkSub('paladin_vengeance', 'paladin', 'Juramento de Venganza', 'Oath of Vengeance', 3,
    'Cazador implacable de malhechores que jura enemistad contra un enemigo para atacarlo con ventaja constante.',
    [
      [3, 'Voto de Enemistad y Conjuros', 'Vow of Enmity', 'Conjuros: Perdición, Marca del cazador, Inmovilizar persona, Paso brumoso, Celeridad, Puerta dimensional. Al hacer atacar usas Canalizar Divinidad sobre un enemigo a 30 pies: tienes Ventaja en todas tus tiradas de ataque contra él durante 1 minuto (transferible si muere).'],
      [7, 'Vengador Implacable', 'Relentless Avenger', 'Cuando impactas un ataque de oportunidad tu velocidad no provoca ataques de oportunidad y te mueves mitad velocidad (y reduces velocidad enemiga a 0).'],
      [15, 'Alma de Venganza', 'Soul of Vengeance', 'Cuando el objetivo de tu Voto de Enemistad realiza cualquier ataque, puedes usar tu reacción para atacarle de inmediato cuerpo a cuerpo.'],
      [20, 'Ángel Vengador', 'Avenging Angel', 'Durante 10 min brotas alas espectrales (velocidad de vuelo 60 pies) e irradias aura de terror que asusta enemigos cercanos.']
    ]),

  mkSub('paladin_conquest', 'paladin', 'Juramento de Conquista', 'Oath of Conquest', 3,
    'Caballero tiránico y temible que aplasta la moral enemiga inmovilizando a los asustados bajo sus botas.',
    [
      [3, 'Presencia Conquistadora y Golpe Guiado', 'Conquering Presence / Guided Strike', 'Conjuros: Armadura de Agathys, Orden imperiosa, Inmovilizar persona, Arma espiritual, Miedo. Canalizar Divinidad: asusta en área de 30 pies o suma +10 a un ataque fallado.'],
      [7, 'Aura de Conquista', 'Aura of Conquest', 'Cualquier enemigo Asustado dentro de tu aura tiene su velocidad reducida a 0 y sufre daño psíquico igual a la mitad de tu nivel de paladín al iniciar su turno.'],
      [15, 'Represalia Despreciativa', 'Scornful Rebuke', 'Las criaturas que te impacten con un ataque sufren daño psíquico automático igual a tu modificador de Carisma.'],
      [20, 'Conquistador Invencible', 'Invincible Conqueror', 'Durante 1 minuto ganas resistencia a todo daño, 3 ataques por acción y tus ataques hacen crítico con 19-20.']
    ]),

  mkSub('paladin_redemption', 'paladin', 'Juramento de Redención', 'Oath of Redemption', 3,
    'Pacifista diplomático y protector que prefiere evitar el combate pero castiga duramente con daño radiante a quien ataque a sus aliados.',
    [
      [3, 'Emisario de Paz y Reprensión Violenta', 'Rebuke the Violent', 'Conjuros: Santuario, Dormir, Calmar emociones, Inmovilizar persona, Contrahechizo. Canalizar Divinidad: +5 en Persuasión 10 min, o devuelves al atacante el daño total sufrido por un aliado en forma de daño radiante (reacción).'],
      [7, 'Aura del Guardián', 'Aura of the Guardian', 'Como reacción cuando un aliado dentro de tu aura sufre daño, recibes tú el daño mágicamente en su lugar (sin poder reducirlo).'],
      [15, 'Espíritu Protector', 'Protective Spirit', 'Al final de tu turno recuperas automáticamente 1d6 + mitad de nivel de paladín PG si estás por debajo del 50% de vida.'],
      [20, 'Emisario de Redención', 'Emissary of Redemption', 'Tienes resistencia a todo el daño causado por otras criaturas y les devuelves la mitad como daño radiante (dura mientras no ataques).']
    ]),

  mkSub('paladin_watchers', 'paladin', 'Juramento de los Vigilantes', 'Oath of the Watchers', 3,
    'Centinela contra amenazas extraplanares (aberraciones, infernales, feéricos) que protege las mentes del grupo y acelera su iniciativa.',
    [
      [3, 'Voluntad del Vigilante y Abjurar lo Extraplanar', 'Watcher\'s Will', 'Conjuros: Alarma, Detectar el bien y el mal, Imagen múltiple, Ver lo invisible, Contrahechizo. Canalizar Divinidad: ventaja en salvaciones INT/SAB/CAR a aliados a 30 pies o expulsas aberraciones, celestiales, elementales, feéricos e infernales.'],
      [7, 'Aura de Centinela', 'Aura of the Sentinel', 'Tú y todos los aliados dentro de tu aura sumáis tu bonificador por competencia a las tiradas de Iniciativa.'],
      [15, 'Represalia Vigilante', 'Vigilant Rebuke', 'Cuando un aliado dentro de 30 pies supera una salvación de INT/SAB/CAR, usas tu reacción para infligir 2d8 + CAR de daño de fuerza al lanzador enemigo.'],
      [20, 'Baluarte Mortal', 'Mortal Bulwark', 'Truesight 120 pies, ventaja al atacar extraplanares y puedes desterrarlos a su plano natal tras impactar.']
    ]),

  mkSub('paladin_crown', 'paladin', 'Juramento de la Corona', 'Oath of the Crown', 3,
    'Leal defensor de la ley, la civilización y la soberanía que provoca desafíos obligatorios impidiendo huir a los enemigos.',
    [
      [3, 'Desafío de Campeón y Marea del Cambio', 'Champion Challenge / Turn the Tide', 'Conjuros: Orden imperiosa, Duelo obligado, Vínculo protector, Espíritus guardianes. Canalizar Divinidad: impides que enemigos a 30 pies se alejen de ti, o curas 1d6+CAR a todos los aliados heridos a 30 pies.'],
      [7, 'Lealtad Divina', 'Divine Allegiance', 'Como reacción cuando un aliado a 5 pies recibe daño puedes interponerte y recibir tú todo ese daño en su lugar.'],
      [15, 'Espíritu Inflexible', 'Unyielding Spirit', 'Ventaja permanente en todas las tiradas de salvación para evitar quedar Paralizado o Aturdido.'],
      [20, 'Campeón Exaltado', 'Exalted Champion', 'Durante 1 hora ganas resistencia a daño físico de armas y tus aliados a 30 pies tienen ventaja en salvaciones contra la muerte y de Sabiduría.']
    ]),

  mkSub('paladin_oathbreaker', 'paladin', 'Rompejuramentos', 'Oathbreaker', 3,
    'Paladín caído que rompió sus votos sagrados para dominar energía oscura, comandar no-muertos y sembrar pánico.',
    [
      [3, 'Controlar No-muertos y Aspecto Aterrador', 'Control Undead / Dreadful Aspect', 'Conjuros: Infligir heridas, Reprensión infernal, Oscuridad, Corona de locura, Animar muertos. Canalizar Divinidad: asustas a todos a 30 pies o subyugas permanentemente a un no-muerto bajo tu mando.'],
      [7, 'Aura de Odio (Aura of Hate)', 'Aura of Hate', 'Tú y cualquier infernal o no-muerto dentro de 10 pies sumáis tu modificador de Carisma (mín +1) al daño de armas cuerpo a cuerpo.'],
      [15, 'Resistencia Sobrenatural', 'Supernatural Resistance', 'Obtienes resistencia permanente al daño contundente, cortante y perforante de armas no mágicas.'],
      [20, 'Señor del Terror', 'Dread Lord', 'Emanas aura de oscuridad sombría de 30 pies que inflige 4d10 psíquico a enemigos asustados y te permite hacer un ataque extra sombrío con acción adicional.']
    ]),

  mkSub('paladin_open_sea', 'paladin', 'Juramento del Mar Abierto', 'Oath of the Open Sea', 3,
    'Caballero corsario amante de la libertad oceánica que levanta bancos de niebla marinos e ignora toda atadura física (Tal\'Dorei / Wikidot).',
    [
      [3, 'Furia de las Mareas y Niebla Marina', 'Marine Layer / Fury of the Tides', 'Conjuros: Crear o destruir agua, Zancada prodigiosa, Racha de viento, Paso brumoso, Llamar relámpagos. Canalizar Divinidad: empujas enemigos 10 pies al golpear o levantas niebla de 20 pies en la que ves perfectamente.'],
      [7, 'Aura de Liberación', 'Aura of Liberation', 'Tú y los aliados en tu aura tenéis inmunidad a ser agarrados o apresados e ignoráis penalizadores al nadar y luchar bajo el agua.'],
      [15, 'Bendición Tormentosa', 'Stormy Waters', 'Como reacción cuando una criatura entra o sale de 5 pies de ti, desatas un torrente que la daña y derriba.'],
      [20, 'Avatar de la Tempestad', 'Mythic Swashbuckler', 'Durante 1 minuto ganas velocidad extra, ventaja en Destreza, ignoras ataques de oportunidad y atacas 1 vez adicional por turno.']
    ]),

  // ================= EXPLORADOR (8) =================
  mkSub('ranger_beast_master', 'ranger', 'Señor de las Bestias', 'Beast Master', 3,
    'Combate unido en mente y espíritu con una Bestia Primordial leal (de Tierra, Mar o Cielo) que escala junto a él.',
    [
      [3, 'Compañero Primordial', 'Primal Companion', 'Invocas una Bestia de la Tierra, Mar o Cielo con PB y puntos de golpe escalables. Actúa en tu turno con tu acción adicional (o sacrificando un ataque tuyo) y puede revivir gratis en 1 minuto gastando un espacio de nivel 1.'],
      [7, 'Entrenamiento Excepcional', 'Exceptional Training', 'Al ordenar a tu bestia atacar también puede usar Correr, Destrabarse, Esquivar o Ayudar como acción adicional, y sus ataques infligen daño de fuerza opcional.'],
      [11, 'Furia Bestial', 'Bestial Fury', 'Tu compañero animal realiza DOS ataques cuando le ordenas usar la acción de Atacar y aplica el daño extra de tu Marca del Cazador.'],
      [15, 'Compartir Conjuros', 'Share Spells', 'Cuando lanzas un conjuro sobre ti mismo también afecta automáticamente a tu compañero animal si está a 30 pies.']
    ]),

  mkSub('ranger_fey_wanderer', 'ranger', 'Caminante Feérico', 'Fey Wanderer', 3,
    'Guerrero tocado por las Tierras Salvajes de los Hadas que suma Sabiduría a su Carisma, inflige daño psíquico y redirige miedos.',
    [
      [3, 'Golpes Terribles y Encanto de Otro Mundo', 'Dreadful Strikes / Otherworldly Glamour', 'Conjuros: Hechizar persona, Paso brumoso, Disipar magia. Sumas +1d4 (sube a 1d6 en nv 11) daño psíquico a cada objetivo que impactes en el turno. Sumas tu mod SAB a todas las pruebas de Carisma y ganas competencia en Engaño/Interpretación/Persuasión.'],
      [7, 'Giro Seductor (Beguiling Twist)', 'Beguiling Twist', 'Ventaja contra Hechizado y Asustado; como reacción cuando cualquiera a 120 pies supera una salvación contra miedo o hechizo, rediriges ese efecto contra otra criatura a 120 pies.'],
      [11, 'Refuerzos Feéricos', 'Fey Reinforcements', 'Puedes lanzar Invocar Feérico sin componentes materiales ni concentración (o sin gastar espacio 1/día).'],
      [15, 'Caminante Brumoso (Misty Wanderer)', 'Misty Wanderer', 'Lanzas Paso brumoso gratis igual a tu mod SAB/día y puedes llevarte a un aliado voluntario contigo al teletransportarte.']
    ]),

  mkSub('ranger_gloom_stalker', 'ranger', 'Acechador de las Sombras', 'Gloom Stalker', 3,
    'Depredador de las profundidades invisibles para la visión en la oscuridad que golpea letalmente en el primer asalto de combate.',
    [
      [3, 'Emboscador Terrible y Vista Sombría', 'Dread Ambusher / Umbral Sight', 'Conjuros: Disfrazarse, Truco de la cuerda, Miedo. Sumas mod SAB a Iniciativa y en el primer turno ganas +10 pies de velocidad. Golpe Terrible: sumas +2d6 psíquico (SAB usos/día) y eres completamente invisible para criaturas que usen visión en la oscuridad.'],
      [7, 'Mente de Hierro (Iron Mind)', 'Iron Mind', 'Obtienes competencia en tiradas de salvación de Sabiduría (o INT/CAR si ya tenías).'],
      [11, 'Ráfaga del Acechador', 'Stalker\'s Flurry', 'Al usar Golpe Terrible ahora haces +2d8 psíquico y puedes asustar en área o golpear a un segundo enemigo cercano al instante.'],
      [15, 'Esquiva Sombría', 'Shadowy Dodge', 'Como reacción cuando un enemigo te ataca le impones desventaja y puedes teletransportarte 30 pies tras el ataque.']
    ]),

  mkSub('ranger_hunter', 'ranger', 'Cazador', 'Hunter', 3,
    'Rastreador táctico especializado en abatir colosos o hordas enteras analizando automáticamente sus vulnerabilidades.',
    [
      [3, 'Saber de Cazador y Presa de Cazador', 'Hunter\'s Prey', 'Conoces automáticamente inmunidades/resistencias/vulnerabilidades de tu presa de Marca del Cazador. Elige cada descanso: Asesino de Colosos (+1d8 daño 1/turno contra heridos) o Rompedor de Hordas (+1 ataque gratis contra enemigo adyacente).'],
      [7, 'Tácticas Defensivas', 'Defensive Tactics', 'Elige al descansar: Defensa contra Múltiples Ataques (+4 CA tras recibir golpe del mismo atacante en el turno) o Escapar de la Horda (ataques de oportunidad enemigos contra ti tienen desventaja).'],
      [11, 'Presa de Cazador Superior', 'Superior Hunter\'s Prey', 'Tu daño de Asesino de Colosos puede aplicarse también a un segundo enemigo afectado por Marca del Cazador una vez por turno.'],
      [15, 'Defensa de Cazador Superior', 'Superior Hunter\'s Defense', 'Cuando te golpea un ataque puedes usar reacción para ganar resistencia a todo ese daño y del mismo tipo hasta fin del turno.']
    ]),

  mkSub('ranger_horizon_walker', 'ranger', 'Caminante del Horizonte', 'Horizon Walker', 3,
    'Vigilante de portales planares capaz de transformar sus golpes en daño de fuerza pura y teletransportarse antes de cada ataque.',
    [
      [3, 'Detectar Portales y Guerrero Planar', 'Planar Warrior', 'Conjuros: Protección contra el mal y el bien, Paso brumoso, Acelerar. Detectas portales a 1 milla. Como acción adicional conviertes todo el daño de tu siguiente impacto con arma en daño de Fuerza y añades +1d8 (sube a +2d8 en nv 11).'],
      [7, 'Paso Etéreo', 'Ethereal Step', 'Como acción adicional lanzas Etéreo hasta el fin del turno actual (1/descanso corto).'],
      [11, 'Golpe Distante', 'Distant Strike', 'Al usar Atacar te teletransportas 10 pies antes de cada ataque; si atacas a 2 objetivos distintos haces un 3er ataque gratis contra un tercer objetivo.'],
      [15, 'Defensa Espectral', 'Spectral Defense', 'Como reacción cuando recibes daño de un ataque obtienes resistencia a todo el daño de ese golpe.']
    ]),

  mkSub('ranger_monster_slayer', 'ranger', 'Cazador de Monstruos', 'Monster Slayer', 3,
    'Inquisidor experto en cazar vampiros, liches y aberraciones bloqueando sus teletransportes y contrarrestando su magia.',
    [
      [3, 'Sentido de Cazador y Presa de Exterminador', 'Slayer\'s Prey', 'Conoces vulnerabilidades/inmunidades de una criatura a 60 pies. Marcas como acción adicional a un enemigo para infligirle +1d6 adicional cada turno.'],
      [7, 'Defensa Sobrenatural', 'Supernatural Defense', 'Sumas +1d6 a cualquier tirada de salvación o prueba de escape de agarre provocada por tu presa marcada.'],
      [11, 'Némesis del Conjurador', 'Magic-User\'s Nemesis', 'Como reacción frustras el intento de tu enemigo a 60 pies de lanzar un conjuro o teletransportarse (salvación SAB).'],
      [15, 'Contraataque del Exterminador', 'Slayer\'s Counter', 'Cuando tu presa te obliga a tirar una salvación, usas reacción para atacarle con un arma primero; si aciertas superas automáticamente la salvación.']
    ]),

  mkSub('ranger_swarmkeeper', 'ranger', 'Guardián del Enjambre', 'Swarmkeeper', 3,
    'Acompañado por un enjambre místico de insectos, hadas diminutas o aves que le permiten volar, empujar enemigos e infligir daño extra.',
    [
      [3, 'Enjambre Reunido', 'Gathered Swarm', 'Conjuros: Fuego feérico, Red, Forma gaseosa. 1/turno al impactar con arma tu enjambre puede: hacer +1d6 perforante, empujar al enemigo 15 pies (FUE) o desplazarte 5 pies sin ataques de oportunidad.'],
      [7, 'Marea Retorcida (Writhing Tide)', 'Writhing Tide', 'Como acción adicional obtienes velocidad de vuelo de 10 pies durante 1 minuto sostenido por el enjambre.'],
      [11, 'Enjambre Poderoso', 'Mighty Swarm', 'El daño del enjambre sube a 1d8, los enemigos empujados quedan también derribados, y al moverte ganas media cobertura (+2 CA).'],
      [15, 'Dispersión de Enjambre', 'Swarming Dispersal', 'Como reacción al recibir daño te disuelves en tu enjambre obteniendo resistencia al daño y teletransportándote 30 pies.']
    ]),

  mkSub('ranger_drakewarden', 'ranger', 'Guardián del Draco', 'Drakewarden', 3,
    'Combate vinculado a un Compañero Draco elemental (ácido, frío, fuego, rayo o veneno) que crece hasta volverse montura alada.',
    [
      [3, 'Don Dracónico y Compañero Draco', 'Drake Companion', 'Hablas Dracónico y conoces Taumaturgia. Invocas a tu Draco como acción (escala en PG, ataque elemental y reacción +1d6 daño elemental a tus golpes de arma).'],
      [7, 'Vínculo de Colmillo y Escama', 'Bond of Fang and Scale', 'Tu Draco crece a tamaño Mediano (puedes montarlo), gana mordisco elemental +1d6 y te da resistencia al elemento elegido.'],
      [11, 'Aliento del Draco', 'Drake\'s Breath', 'Como acción tú o tu Draco exhaláis un cono de 30 pies de 8d6 de daño elemental (sube a 10d6 en nv 15).'],
      [15, 'Compañero Perfeccionado', 'Perfected Bond', 'Tu Draco crece a tamaño Grande con velocidad de vuelo y te otorga resistencia como reacción contra ataques cercanos.']
    ]),

  // ================= PÍCARO (9) =================
  mkSub('rogue_arcane_trickster', 'rogue', 'Bribón Arcano', 'Arcane Trickster', 3,
    'Combina la pericia del pícaro y el Ataque Furtivo con magia ilusionista y encantadora invisible (Mano de mago prestidigitadora).',
    [
      [3, 'Lanzamiento de Conjuros y Prestidigitación de Mano de Mago', 'Mage Hand Legerdemain', 'Lanzas conjuros de Mago (INT, progresión de tercio). Tu Mano de mago es invisible y puede robar bolsillos, abrir cerraduras y desarmar trampas a distancia.'],
      [9, 'Emboscador Mágico', 'Magical Ambush', 'Si estás oculto cuando lanzas un conjuro a un objetivo, ese enemigo tiene desventaja en la tirada de salvación.'],
      [13, 'Embaucador Versátil', 'Versatile Trickster', 'Como acción adicional distraes a un objetivo a 5 pies de tu Mano de mago para ganar ventaja en tus ataques contra él ese turno.'],
      [17, 'Ladrón de Conjuros', 'Spell Thief', 'Como reacción robas mágicamente el conocimiento de un conjuro que te acaben de lanzar durante 8 horas e impides que te afecte.']
    ]),

  mkSub('rogue_assassin', 'rogue', 'Asesino', 'Assassin', 3,
    'Letal especialista en emboscadas e infiltración que siempre ataca primero con daño extra masivo en el primer asalto.',
    [
      [3, 'Asesinar y Herramientas de Asesino', 'Assassinate', 'Competencia con kits de disfraz y envenenador. Ventaja en Iniciativa y en ataques contra criaturas que aún no hayan actuado en combate; en tu primer turno sumas tu nivel de pícaro al daño de Ataque Furtivo.'],
      [9, 'Secretos de Infiltración', 'Infiltration Expertise', 'Velocidad de movimiento normal en sigilo, puedes imitar voces/escrituras y redirigir ataques fallidos contra objetivos adyacentes.'],
      [13, 'Armas Envenenadas', 'Envenom Weapons', 'Al usar Golpe Astuto de Veneno ignoras resistencia al veneno e infliges +2d6 de daño de veneno directo (sin reducir dados de furtivo).'],
      [17, 'Golpe Mortal', 'Death Strike', 'En el primer asalto si impactas tu Ataque Furtivo, el objetivo debe superar salvación de CON o sufrir el DOBLE de daño total del ataque.']
    ]),

  mkSub('rogue_soulknife', 'rogue', 'Cuchilla del Alma', 'Soulknife', 3,
    'Asesino psíquico que manifiesta dagas mentales que no dejan herida física y enlaza telepáticamente al equipo con dados psiónicos.',
    [
      [3, 'Poder Psiónico y Hojas Psíquicas', 'Psychic Blades', 'Reserva de Dados Psiónicos (1d6-1d12) para potenciar habilidades fallidas y enlazar telepáticamente al grupo. Creas hojas psíquicas (1d6 psíquico alcance 60 pies, +1 ataque de 1d4 psíquico como acción adicional).'],
      [9, 'Hojas del Alma (Soul Blades)', 'Soul Blades', 'Golpe Teledirigido: sumas tu dado psiónico a una tirada de ataque fallada para impactar. Teletransportación Psíquica: lanzas tu hoja hasta 10 × dado pies y te teletransportas a donde caiga.'],
      [13, 'Velo Psíquico', 'Psychic Veil', 'Como acción te vuelves completamente Invisible durante 1 hora (1/día o gastando dado psiónico).'],
      [17, 'Desgarrar la Mente', 'Rend Mind', 'Cuando infliges Ataque Furtivo con tu hoja psíquica obligas a superar salvación de SAB o quedar Aturdido hasta 1 minuto.']
    ]),

  mkSub('rogue_thief', 'rogue', 'Ladrón', 'Thief', 3,
    'Infiltrador ágil experto en trepar muros, manipular cerraduras o objetos mágicos en pleno combate y tomar dos turnos completos.',
    [
      [3, 'Manos Rápidas y Trabajo de Segundo Piso', 'Fast Hands', 'Como acción adicional realizas pruebas de Juego de Manos, usas herramientas de ladrón, activas objetos o objetos mágicos. Ganas velocidad de escalada y saltas con Destreza.'],
      [9, 'Sigilo Supremo', 'Supreme Sneak', 'Nuevo Golpe Astuto: tras atacar oculto gastas 1d6 para permanecer invisible/oculto si acabas tras cobertura.'],
      [13, 'Usar Objeto Mágico', 'Use Magic Device', 'Puedes sintonizarte con hasta 4 objetos mágicos, usar cualquier pergamino mágico y recargar objetos sin gastar cargas ocasionalmente.'],
      [17, 'Reflejos de Ladrón', 'Thief\'s Reflexes', 'Realizas DOS turnos completos durante el primer asalto de cada combate (a tu iniciativa y a iniciativa -10).']
    ]),

  mkSub('rogue_inquisitive', 'rogue', 'Inquisitivo', 'Inquisitive', 3,
    'Detective astuto cuyo ojo clínico detecta mentiras infaliblemente y le permite usar Ataque Furtivo tras analizar debilidades enemigas.',
    [
      [3, 'Oído para el Engaño y Combate Perspicaz', 'Insightful Fighting', 'Mínimo de 8 en el d20 para detectar mentiras; buscas pistas como acción adicional. Con Perspicacia opuesta a Engaño enemigo desbloqueas Ataque Furtivo sin necesidad de ventaja durante 1 minuto.'],
      [9, 'Ojo Inamovible (Steady Eye)', 'Steady Eye', 'Ventaja permanente en pruebas de Percepción e Investigación si no te mueves más de la mitad de tu velocidad.'],
      [13, 'Ojo Infalible', 'Unerring Eye', 'Como acción detectas automáticamente cualquier ilusión, cambiante o efecto mágico oculto a 30 pies.'],
      [17, 'Ojo para la Debilidad', 'Eye for Weakness', 'Mientras tu Combate Perspicaz esté activo contra un objetivo tu Ataque Furtivo inflige +3d6 de daño adicional.']
    ]),

  mkSub('rogue_mastermind', 'rogue', 'Mente Maestra', 'Mastermind', 3,
    'Estratega intrigante que falsifica documentos, imita acentos y otorga ventaja a ataques aliados desde 30 pies de distancia.',
    [
      [3, 'Maestro de la Intriga y Maestro de Tácticas', 'Master of Tactics', 'Competencia en disfraz, falsificación y juego; hablas 2 idiomas e imitas acentos. Puedes usar la acción de Ayudar como acción adicional hasta a 30 pies de distancia para otorgar ventaja a un aliado.'],
      [9, 'Manipulador Perspicaz', 'Insightful Manipulator', 'Observas a un objetivo 1 min y conoces si sus puntuaciones mentales o niveles son superiores o inferiores a los tuyos.'],
      [13, 'Desorientación (Misdirection)', 'Misdirection', 'Como reacción cuando alguien te ataca mientras tienes cobertura tras otra criatura, rediriges el golpe para que impacte a esa criatura.'],
      [17, 'Alma de Engaño', 'Soul of Enceit', 'Inmunidad a lectura telepática de pensamientos y siempre pasas las pruebas mágicas que detecten mentiras.']
    ]),

  mkSub('rogue_scout', 'rogue', 'Explorador Pícaro', 'Scout', 3,
    'Guerrillero salvaje de extrema movilidad que se escabulle automáticamente cuando enemigos se acercan y gana doble pericia natural.',
    [
      [3, 'Escaramuzador y Superviviente', 'Skirmisher / Survivalist', 'Obtienes competencia y Pericia (doble bono) en Naturaleza y Supervivencia. Como reacción cuando un enemigo termina su turno a 5 pies de ti te mueves mitad velocidad sin provocar ataques de oportunidad.'],
      [9, 'Movilidad Superior', 'Superior Mobility', 'Tu velocidad base para caminar, escalar y nadar aumenta +10 pies de forma permanente.'],
      [13, 'Maestro de Emboscadas', 'Ambush Master', 'Tienes ventaja en Iniciativa y el primer objetivo al que impactes en el primer asalto queda marcado otorgando ventaja a todos tus aliados contra él.'],
      [17, 'Golpe Súbito', 'Sudden Strike', 'Si usas la acción de Atacar puedes realizar otro ataque adicional como acción adicional y aplicar Ataque Furtivo una segunda vez en un segundo enemigo distinto.']
    ]),

  mkSub('rogue_swashbuckler', 'rogue', 'Espadachín', 'Swashbuckler', 3,
    'Duelista temerario de carisma arrebatador que entra y sale del combate sin ataques de oportunidad y hace Furtivo en duelo 1 contra 1.',
    [
      [3, 'Juego de Pies Elegante y Audacia Arrogante', 'Fancy Footwork / Rakish Audacity', 'Si realizas un ataque cuerpo a cuerpo contra un enemigo, no puede hacerte ataques de oportunidad ese turno. Sumas tu mod CAR a Iniciativa y haces Ataque Furtivo en duelo 1v1 sin necesidad de ventaja ni aliados cerca.'],
      [9, 'Panache', 'Panache', 'Usas Persuasión vs Perspicacia para encantar a un aliado o forzar en combate a un enemigo a atacarte solo a ti con desventaja contra los demás.'],
      [13, 'Maniobra Elegante', 'Elegant Maneuver', 'Como acción adicional obtienes ventaja en tu siguiente prueba de Acrobacias o Atletismo en ese mismo turno.'],
      [17, 'Maestro Duelista', 'Master Duelist', 'Cuando fallas una tirada de ataque puedes repetir la tirada con Ventaja (1/descanso corto o largo).']
    ]),

  mkSub('rogue_phantom', 'rogue', 'Fantasma', 'Phantom', 3,
    'Vinculado al umbral de la muerte, absorbe conocimientos efímeros de los fallecidos y divide el daño de Ataque Furtivo entre varios enemigos.',
    [
      [3, 'Susurros de los Muertos y Lamentos de la Tumba', 'Wails from the Grave', 'Obtienes competencia cambiable en cualquier habilidad tras descansar. Al infligir Ataque Furtivo infliges la mitad de tus dados de Furtivo como daño necrótico a una segunda criatura a 30 pies (PB usos/día).'],
      [9, 'Fichas de los Caídos (Tokens of the Departed)', 'Tokens of the Departed', 'Al morir criaturas cerca capturas fragmentos de alma como amuletos para ganar ventaja en salvaciones contra la muerte/CON, interrogar espíritus y lanzar Lamentos gratis.'],
      [13, 'Caminante Fantasma', 'Ghost Walk', 'Como acción adicional adoptas forma espectral voladora de 10 pies que atraviesa objetos sólidos dando desventaja a ataques en tu contra.'],
      [17, 'Amigo de la Muerte', 'Death\'s Friend', 'Infliges el daño necrótico de Lamentos también al objetivo principal y al acabar un descanso siempre empiezas con una Ficha de alma.']
    ]),

  // ================= HECHICERO (9) =================
  mkSub('sorcerer_aberrant', 'sorcerer', 'Hechicería Aberrante', 'Aberrant Sorcery', 3,
    'Mente tocada por energías psiónicas y el Reino Lejano que habla telepáticamente y lanza conjuros psiónicos sin componentes.',
    [
      [3, 'Conjuros Psiónicos y Habla Telepática', 'Psionic Spells', 'Conjuros siempre preparados (Disonancias, Armas de Hadar, Calmar emociones, Detectar pensamientos, Hambre de Hadar, Telequinesis, etc.). Enlace telepático con aliados a distancia en millas igual a tu CAR.'],
      [6, 'Hechicería Psiónica', 'Psionic Sorcery', 'Puedes lanzar tus Conjuros Psiónicos pagando Puntos de Hechicería iguales al nivel del conjuro sin componentes verbales, somáticos ni materiales.'],
      [14, 'Revelación en Carne', 'Revelation in Flesh', 'Gastas Puntos de Hechicería para ganar vuelo, visión verdadera, cuerpo viscoso o respirar bajo el agua durante 10 min.'],
      [18, 'Implosión Deformante', 'Warping Implosion', 'Te teletransportas 120 pies dejando atrás un vórtice gravitatorio de 30 pies que atrae y aplasta enemigos con 3d10 de fuerza.']
    ]),

  mkSub('sorcerer_clockwork', 'sorcerer', 'Hechicería Mecánica', 'Clockwork Sorcery', 3,
    'Canalizador de la ley cósmica de Mechanus que anula ventajas o desventajas en el campo de batalla y erige bastiones defensivos.',
    [
      [3, 'Conjuros Mecánicos y Restaurar Equilibrio', 'Restore Balance', 'Conjuros de orden (Alarma, Protección contra el mal, Auxilio, Restauración menor, Disipar magia, Muro de fuerza). Como reacción anulas la ventaja o desventaja de cualquier tirada visible a 60 pies (PB usos/día).'],
      [6, 'Bastión de la Ley', 'Bastion of Law', 'Gastas de 1 a 5 Puntos de Hechicería para crear un escudo giratorio de dados d8 sobre ti o un aliado que reduce el daño recibido al instante.'],
      [14, 'Trance del Orden', 'Trance of Order', 'Durante 1 minuto las tiradas de ataque en tu contra no tienen ventaja y tus propias tiradas de ataque, pruebas y salvaciones nunca sacan menos de 10 en el d20.'],
      [18, 'Cabalgata Mecánica', 'Clockwork Cavalcade', 'Invocas espíritus geométricos en cubo de 30 pies que curan hasta 100 PG totales a aliados, reparan objetos y disipan todo conjuro de nivel 6 o menor.']
    ]),

  mkSub('sorcerer_draconic', 'sorcerer', 'Hechicería Dracónica', 'Draconic Sorcery', 3,
    'Lleva sangre de dragones antiguos en sus venas manifestando escamas protectoras, mayor vida máxima, aliento elemental y alas dracónicas.',
    [
      [3, 'Resistencia Dracónica y Conjuros Dracónicos', 'Draconic Resilience', 'Conjuros: Alterar aspecto, Orbe cromático, Comandar, Aliento de dragón, Volar, Bola de fuego. Ganas +1 PG máximo por nivel de hechicero y tu CA base es 10 + DES + CAR sin armadura.'],
      [6, 'Afinidad Elemental', 'Elemental Affinity', 'Resistencia al daño del elemento de tu ancestro dracónico (fuego, frío, rayo, ácido o veneno) y sumas tu mod CAR al daño de ese elemento en conjuros.'],
      [14, 'Alas de Dragón', 'Dragon Wings', 'Como acción adicional brotas alas dracónicas ganando velocidad de vuelo de 60 pies durante 1 hora sin requerir concentración.'],
      [18, 'Compañero Dragón', 'Dragon Companion', 'Lanzas Invocar Dragón gratis sin componentes materiales ni concentración 1/día.']
    ]),

  mkSub('sorcerer_wild_magic', 'sorcerer', 'Hechicería de Magia Salvaje', 'Wild Magic Sorcery', 3,
    'Conducto vivo de magia caótica pura capaz de doblar las probabilidades con Mareas del Caos y desatar efectos salvajes sorprendentes.',
    [
      [3, 'Oleada de Magia Salvaje y Mareas del Caos', 'Wild Magic Surge', 'Ganas ventaja en una tirada cualquier momento usando Mareas del Caos; al lanzar tu siguiente conjuro desatas una Oleada Salvaje en la tabla d100 recargando la ventaja al instante.'],
      [6, 'Doblar la Suerte', 'Bend Luck', 'Como reacción gastas 1 Punto de Hechicería para sumar o restar 1d4 a cualquier ataque, prueba o salvación de otra criatura a 60 pies.'],
      [14, 'Caos Controlado', 'Controlled Chaos', 'Siempre que tiras en la tabla de Oleada de Magia Salvaje tiras dos veces y eliges cuál de los dos efectos ocurre.'],
      [18, 'Bombardeo de Conjuros', 'Tamed Surge / Spell Bombardment', 'Al sacar el máximo valor en un dado de daño de conjuro tiras otro dado igual extra para seguir sumando daño explosivo; puedes elegir exactamente qué efecto de Magia Salvaje provocar.']
    ]),

  mkSub('sorcerer_divine_soul', 'sorcerer', 'Alma Divina', 'Divine Soul', 3,
    'Tocado por la chispa celestial o divina, puede elegir libremente conjuros de la lista completa de Clérigo además de la de Hechicero.',
    [
      [3, 'Magia Divina y Favorecido por los Dioses', 'Divine Magic / Favored by the Gods', 'Eliges libremente conjuros tanto de Clérigo como de Hechicero (y aprendes un conjuro de afinidad como Curar heridas o Bendecir gratis). Si fallas una salvación o ataque sumas +2d4 al resultado (1/descanso).'],
      [6, 'Curación Potenciada', 'Empowered Healing', 'Cuando tú o un aliado a 5 pies tiráis dados para curar con un conjuro, gastas 1 Punto de Hechicería para volver a tirar cualquier número de esos dados.'],
      [14, 'Alas de Otro Mundo', 'Otherworldly Wings', 'Como acción adicional manifiestas alas angelicales, espectrales o murciélago ganando velocidad de vuelo de 30 pies.'],
      [18, 'Recuperación Sobrenatural', 'Unearthly Recovery', 'Como acción adicional recuperas de golpe la mitad de tus PG máximos si te encuentras por debajo del 50% de vida (1/descanso largo).']
    ]),

  mkSub('sorcerer_shadow', 'sorcerer', 'Magia de las Sombras', 'Shadow Magic', 3,
    'Vinculado al Páramo Sombrío (Shadowfell), ve a través de su propia Oscuridad mágica, resiste golpes mortales y conjura sabuesos de sombra.',
    [
      [3, 'Ojos de la Oscuridad y Fuerza de la Tumba', 'Eyes of the Dark / Strength of the Grave', 'Visión oscuridad 120 pies y ves a través del conjuro Oscuridad que lanzas pagando 2 Puntos de Hechicería. Al caer a 0 PG tiras salvación de CAR (CD 5 + daño) para quedarte en 1 PG.'],
      [6, 'Sabueso del Mal Presagio', 'Hound of Ill Omen', 'Gastas 3 Puntos de Hechicería para invocar un lobo terrible de sombra que persigue a un enemigo imponiéndole desventaja en salvaciones contra tus conjuros.'],
      [14, 'Caminar en las Sombras', 'Shadow Walk', 'Como acción adicional te teletransportas hasta 120 pies de una sombra o zona de luz tenue a otra.'],
      [18, 'Forma Umbral', 'Umbral Form', 'Gastas 6 Puntos para volverte sombra pura incorpórea durante 1 minuto ganando resistencia a todo daño (excepto fuerza y radiante) y atravesando muros.']
    ]),

  mkSub('sorcerer_storm', 'sorcerer', 'Hechicería de la Tormenta', 'Storm Sorcery', 3,
    'Hijo del relámpago y los vendavales que vuela sin ataques de oportunidad tras lanzar hechizos y electrocuta a los enemigos cercanos.',
    [
      [3, 'Hablante del Viento y Magia Tempestuosa', 'Tempestuous Magic', 'Hablas Primordial. Tras lanzar un conjuro de nivel 1+ vuelas hasta 10 pies como acción adicional sin provocar ataques de oportunidad.'],
      [6, 'Corazón de la Tormenta y Guía de la Tormenta', 'Heart of the Storm', 'Resistencia al rayo y trueno; al lanzar hechizos de esos tipos infliges daño automático igual a mitad de tu nivel a enemigos a 10 pies. Controlas la dirección del viento local.'],
      [14, 'Furia de la Tormenta', 'Storm\'s Fury', 'Como reacción al recibir un golpe cuerpo a cuerpo infliges daño de rayo igual a tu nivel de hechicero y empujas al atacante 20 pies (FUE).'],
      [18, 'Alma del Viento', 'Wind Soul', 'Inmunidad al rayo y trueno, velocidad de vuelo permanente de 60 pies y puedes compartir vuelo de 30 pies con tus aliados.']
    ]),

  mkSub('sorcerer_lunar', 'sorcerer', 'Hechicería Lunar', 'Lunar Sorcery', 3,
    'Sintonizado con las fases cambiantes de la luna (Llena, Nueva o Creciente), alternando listas enteras de conjuros y metamagias con descuento.',
    [
      [3, 'Encarnación Lunar y Fuego Lunar', 'Lunar Embodiment', 'Aprendes Llama sagrada (puede golpear a 2 objetivos a la vez) y cambias de fase lunar al terminar un descanso largo ganando 5 conjuros extra gratuitos temáticos (Abjuración/Adivinación en Llena, Encantamiento/Nigromancia en Nueva, Ilusión/Transmutación en Creciente).'],
      [6, 'Bendiciones Lunares', 'Lunar Boons', 'Los conjuros de las escuelas de tu fase actual cuestan 1 Punto de Hechicería menos al aplicarles Metamagia.'],
      [14, 'Crecimiento y Menguante', 'Waxing and Waning', 'Gastas 1 Punto como acción adicional para cambiar instantáneamente de fase lunar en combate ganando beneficios de movilidad, invisibilidad o luz protectora.'],
      [18, 'Fenómeno Lunar', 'Lunar Phenomenon', 'Al cambiar de fase estallas en efecto lunar de 30 pies que cura aliados, ciega enemigos o te vuelve invisible con resistencia al daño.']
    ]),

  mkSub('sorcerer_pyromancer', 'sorcerer', 'Piromante', 'Pyromancer', 3,
    'Mago elemental del fuego puro capaz de prender el aire circundante, atravesar resistencias al fuego e inmunizarse ante las llamas (PSK / Wikidot).',
    [
      [3, 'Corazón en Llamas (Heart of Fire)', 'Heart of Fire', 'Al lanzar cualquier conjuro de nivel 1+ que haga daño de fuego, criaturas hostiles a 10 pies reciben fuego automático igual a mitad de tu nivel de hechicero.'],
      [6, 'Fuego en las Venas', 'Fire in the Veins', 'Obtienes resistencia permanente al daño de fuego y tus conjuros IGNORAN cualquier resistencia enemiga al fuego.'],
      [14, 'Furia del Piromante', 'Pyromancer\'s Fury', 'Como reacción cuando te impactan cuerpo a cuerpo quemas al atacante por mitad de tu nivel de hechicero en daño de fuego ignorando resistencia.'],
      [18, 'Alma Ardiente', 'Fiery Soul', 'Obtienes INMUNIDAD completa al daño de fuego y cualquier inmunidad enemiga al fuego pasa a tratarse solo como resistencia frente a tus conjuros.']
    ]),

  // ================= BRUJO (10) =================
  mkSub('warlock_archfey', 'warlock', 'Patrón Archifeérico', 'Archfey Patron', 3,
    'Vinculado a un señor feérico del Feywild, domina teletransportes frecuentes de Paso brumoso cargados de magia ilusoria o curativa.',
    [
      [3, 'Conjuros de Archifeérico y Pasos de las Hadas', 'Steps of the Fey', 'Conjuros: Calmar emociones, Fuego feérico, Paso brumoso, Dormir, Pasar sin rastro, Dominar bestia. Lanzas Paso brumoso gratis tantas veces como tu mod CAR/descanso largo añadiendo efectos extra: Paso Refrescante (1d10 PG temp a un aliado) o Paso Burlón (2d10 psíquico a enemigos cercanos).'],
      [6, 'Escape Brumoso', 'Misty Escape', 'Como reacción cuando sufres daño puedes lanzar Paso brumoso gratis y activas Paso Desvanecedor (te vuelves Invisible) o Paso Aterrador (Asustas enemigos cercanos).'],
      [10, 'Defensas Seductoras', 'Beguiling Defenses', 'Inmunidad al estado Hechizado y como reacción devuelves a la mitad y reflejas como daño psíquico cualquier daño que recibas tras Paso brumoso.'],
      [14, 'Magia Hechizante', 'Bewitching Magic', 'Al lanzar un conjuro de Encantamiento o Ilusión con espacio, puedes lanzar Paso brumoso gratis como parte de esa acción adicional.']
    ]),

  mkSub('warlock_celestial', 'warlock', 'Patrón Celestial', 'Celestial Patron', 3,
    'Sirviente de ángeles, kirin o solares de los Planos Superiores que dispone de reserva de curación rápida y luz radiante.',
    [
      [3, 'Luz Curativa y Conjuros Celestiales', 'Healing Light', 'Trucos Luz y Llama sagrada gratis. Conjuros: Curar heridas, Rayo guiador, Restauración menor, Esfera flamígera, Revivir, Muro de fuego. Reserva de d6 (1 + nivel de brujo) para curar aliados a 60 pies como acción adicional.'],
      [6, 'Alma Radiante', 'Radiant Soul', 'Resistencia permanente al daño radiante; 1 vez por turno sumas tu mod CAR al daño de cualquier conjuro que inflija daño radiante o de fuego.'],
      [10, 'Resistencia Celestial', 'Celestial Resilience', 'Tras cada descanso corto o largo tú ganas PG temporales iguales a nivel + CAR y hasta cinco aliados ganan mitad de nivel + CAR.'],
      [14, 'Venganza Abrasadora', 'Searing Vengeance', 'Cuando tú o un aliado hacéis una salvación contra la muerte os levantáis inmediatamente con la mitad de la vida máxima provocando estallido de 2d8 + CAR radiante y cegando enemigos cercanos.']
    ]),

  mkSub('warlock_fiend', 'warlock', 'Patrón Infernal', 'Fiend Patron', 3,
    'Pactante con señores demoníacos o archidiablos de los Nueve Infiernos que absorbe vida temporal al matar y arroja enemigos al infierno.',
    [
      [3, 'Bendición del Oscuro y Conjuros Infernales', 'Dark One\'s Blessing', 'Conjuros: Manos ardientes, Orden imperiosa, Rayo abrasador, Sugestión, Bola de fuego, Nube apestosa, Muro de fuego. Cada vez que reduces a 0 PG a un enemigo (o muere uno a 10 pies) ganas PG temporales iguales a tu mod CAR + nivel de brujo.'],
      [6, 'Suerte Propia del Oscuro', 'Dark One\'s Own Luck', 'Al fallar o hacer una prueba de característica o salvación añades +1d10 al resultado (CAR usos/descanso largo).'],
      [10, 'Resistencia Infernal', 'Fiendish Resilience', 'Tras cada descanso corto o largo eliges un tipo de daño cualquiera (salvo fuerza) y obtienes resistencia permanente al mismo.'],
      [14, 'Arrojar a través del Infierno', 'Hurl Through Hell', 'Al impactar un ataque obligas al objetivo (CAR) a desaparecer en los planos inferiores hasta tu próximo turno sufriendo 8d10 de daño psíquico devastador.']
    ]),

  mkSub('warlock_great_old_one', 'warlock', 'Patrón Gran Primigenio', 'Great Old One Patron', 3,
    'Sintonizado con horrores cósmicos del Reino Lejano que habla telepáticamente, lanza ilusiones mentales sin palabras e invoca terrores psíquicos.',
    [
      [3, 'Mente Despierta y Lanzador Psíquico', 'Awakened Mind / Psychic Spells', 'Conjuros: Susurros disonantes, Risa horrible de Tasha, Detectar pensamientos, Fuerza fantasmal, Clarividencia, Tentáculos negros. Hablas telepáticamente con criaturas a 30 pies y lanzas conjuros de Ilusión/Encantamiento sin componentes verbales ni somáticos.'],
      [6, 'Suerte Clarividente y Defensas Psíquicas', 'Clairvoyant Combatant', 'Impones desventaja en ataques contra ti o ganas ventaja contra tu enemigo conectado telepáticamente infligiendo daño psíquico convertido opcional.'],
      [10, 'Maldición del Hex Sobrenatural y Escudo Mental', 'Eldritch Hex / Thought Shield', 'Resistencia al daño psíquico, reflejas daño psíquico al atacante y tu Maleficio (Hex) impone desventaja en todas las salvaciones de una característica elegida.'],
      [14, 'Crear Esclavo Mental (Create Thrall)', 'Create Thrall', 'Lanzas Invocar Aberración sin concentración como acción adicional protegiendo aliados e imponiendo locura.']
    ]),

  mkSub('warlock_hexblade', 'warlock', 'El Filo Maldito (Hexblade)', 'The Hexblade', 3,
    'Guerrero pactante de la Sombra que blande armas marciales usando Carisma en lugar de Fuerza o Destreza e invoca espectros.',
    [
      [3, 'Guerrero Maldito y Maldición de Hexblade', 'Hex Warrior / Hexblade\'s Curse', 'Armaduras medias, escudos y armas marciales. Usas tu mod CAR para ataque y daño con armas. Maldición 1/descanso: sumas PB al daño, haces crítico con 19-20 y te curas al matar al objetivo maldito.'],
      [6, 'Espectro Maldito', 'Accursed Specter', 'Cuando matas a un humanoide alzas su espíritu como Espectro bajo tu mando hasta el siguiente descanso largo (+ mitad de tu nivel en ataque y PG temp).'],
      [10, 'Armadura de Maleficios', 'Armor of Hexes', 'Como reacción cuando tu objetivo maldito te impacta tiras 1d6: con un 4 o más el ataque falla automáticamente.'],
      [14, 'Maestro de Maleficios', 'Master of Hexes', 'Al morir la criatura bajo tu Maldición de Hexblade la transfieres gratis inmediatamente a otra criatura a 30 pies.']
    ]),

  mkSub('warlock_genie', 'warlock', 'El Genio', 'The Genie', 3,
    'Pactante con un Dao, Djinni, Efreeti o Marid que posee un Recipiente portátil mágico dentro del cual descansar e inflige daño elemental extra.',
    [
      [3, 'Recipiente del Genio (Genie\'s Vessel)', 'Genie\'s Vessel', 'Tienes un anillo o lámpara extradimensional en cuyo interior amueblado puedes entrar y descansar. Sumas tu bonificador por competencia en daño elemental (contundente, trueno, fuego o frío) 1/turno y aprendes conjuros de tu Genio (como Deseo en nv 17).'],
      [6, 'Don Elemental', 'Elemental Gift', 'Resistencia permanente al daño elemental de tu Genio y puedes ganar velocidad de vuelo de 30 pies durante 10 minutos como acción adicional (PB usos/día).'],
      [10, 'Santuario en el Recipiente', 'Sanctuary Vessel', 'Puedes llevar hasta 5 aliados dentro de tu Recipiente mágico obteniendo beneficios completos de descanso corto en tan solo 10 minutos.'],
      [14, 'Deseo Limitado', 'Limited Wish', 'Como acción pides cualquier conjuro existente de nivel 6 o menor de CUALQUIER lista de clase con efecto inmediato sin gastar componentes (1 cada 1d4 descansos largos).']
    ]),

  mkSub('warlock_fathomless', 'warlock', 'Las Profundidades', 'The Fathomless', 3,
    'Vinculado a krakens o leviatanes abisales que invoca tentáculos espectrales acuáticos para azotar enemigos y reducir el daño recibido.',
    [
      [3, 'Tentáculo de las Profundidades y Don del Mar', 'Tentacle of the Deeps', 'Velocidad de nado de 40 pies y respiración subacuática. Como acción adicional invocas un tentáculo de 10 pies que ataca (1d8-2d8 frío) y ralentiza 10 pies. Conjuros de hielo y agua.'],
      [6, 'Alma Oceánica y Bobina Guardiana', 'Guardian Coil', 'Resistencia al frío y hablas con criaturas marinas. Tu tentáculo usa tu reacción para reducir en 1d8-2d8 el daño sufrido por ti o un aliado a 10 pies.'],
      [10, 'Zarcillos Aferrantes', 'Grasping Tentacles', 'Lanzas Tentáculos negros de Evard gratis sin poder perder concentración en ellos por daño y ganas PG temporales.'],
      [14, 'Sumersión Insondable', 'Fathomless Plunge', 'Te teletransportas junto a hasta 5 aliados hasta a 1 milla a una masa de agua que conozcas.']
    ]),

  mkSub('warlock_undead', 'warlock', 'El No-Muerto', 'The Undead', 3,
    'Pactante de un liche o señor vampiro que adopta una Forma Aterradora convirtiéndose en pesadilla necrótica inmune al miedo.',
    [
      [3, 'Forma de Terror (Form of Dread)', 'Form of Dread', 'Como acción adicional durante 1 min ganas 1d10 + nivel PG temporales, inmunidad a Asustado y cada vez que impactas un ataque obligas a salvar SAB o quedar Asustado de ti. Conjuros de muerte y plaga.'],
      [6, 'Tumba Toca-Cuerpos (Grave Touched)', 'Grave Touched', 'No necesitas comer, beber ni respirar. Puedes convertir el daño de un ataque en necrótico y lanzar un dado de daño adicional entero si estás en Forma de Terror.'],
      [10, 'Cascara Necrótica', 'Necrotic Husk', 'Resistencia al daño necrótico (inmunidad en Forma de Terror). Si caerías a 0 PG puedes explotar en energía necrótica (2d10 + nivel) y reanimarte automáticamente a 1 PG (1 cada 1d4 días).'],
      [14, 'Proyección Espiritual', 'Spirit Projection', 'Separas tu espíritu fantasmal de tu cuerpo obteniendo vuelo, atravesar muros y resistencia física mientras tu cuerpo descansa seguro.']
    ]),

  mkSub('warlock_undying', 'warlock', 'El Inmortal', 'The Undying', 3,
    'Súbdito de seres inmortales que protege al portador contra ataques de no-muertos, regenera miembros perdidos y desafía la muerte.',
    [
      [3, 'Entre los Muertos', 'Among the Dead', 'Truco Piedad con los moribundos gratis y ventaja contra enfermedades. Los no-muertos que intenten atacarte deben superar salvación de Sabiduría o perder el ataque.'],
      [6, 'Desafiar a la Muerte', 'Defy Death', 'Recuperas 1d8 + CON PG siempre que superes una tirada de salvación contra la muerte o estabilices a un moribundo.'],
      [10, 'Naturaleza Inmortal', 'Undying Nature', 'Envejeces 10 veces más lento, no necesitas respirar, comer ni beber, y duermes totalmente consciente.'],
      [14, 'Vida Indestructible', 'Indestructible Life', 'Como acción adicional recuperas 1d8 + nivel de brujo PG y puedes volver a unir al cuerpo cualquier miembro amputado.']
    ]),

  mkSub('warlock_raven_queen', 'warlock', 'La Reina Cuervo', 'The Raven Queen', 3,
    'Elegido de la soberana de las sombras y la muerte, acompañado por un cuervo centinela que otorga ventaja y visión en la oscuridad.',
    [
      [3, 'Cuervo Centinela (Sentinel Raven)', 'Sentinel Raven', 'Un cuervo espiritual se posa en tu hombro dándote visión en la oscuridad 30 pies y sumando tu mod CAR a Percepción pasiva. Si muere, ganas ventaja en todos los ataques contra su asesino durante 24 horas.'],
      [6, 'Alma del Cuervo', 'Soul of the Raven', 'Como acción adicional te fusionas con tu cuervo transformándote en un cuervo diminuto volador de 50 pies conservando tus stats mentales y capacidades de lanzamiento.'],
      [10, 'Escudo de la Reina Cuervo', 'Raven\'s Shield', 'Ventaja permanente contra salvaciones de muerte, inmunidad a ser Asustado y resistencia al daño necrótico.'],
      [14, 'Mano Derecha de la Reina', 'Queen\'s Right Hand', 'Puedes lanzar Dedo de la muerte una vez al día sin gastar espacio de conjuro.']
    ]),

  // ================= MAGO (14) =================
  mkSub('wizard_abjurer', 'wizard', 'Abjurador (Escuela de Abjuración)', 'Abjurer', 3,
    'Protector mágico maestro de los escudos y los contrahechizos que mantiene una Defensa Arcana recargable capaz de proteger aliados.',
    [
      [3, 'Erudito Abjurador y Defensa Arcana', 'Arcane Ward', 'Ahorras tiempo y dinero copiando conjuros de Abjuración y los tienes preparados siempre. Creas una Defensa Arcana con PG mágicos (2 × nivel de mago + INT) que absorbe daño antes que tu vida y se recarga cada vez que lanzas Abjuración.'],
      [6, 'Defensa Proyectada', 'Projected Ward', 'Como reacción proyectas tu Defensa Arcana a cualquier aliado visible a 30 pies para que absorba el daño por él.'],
      [10, 'Rompeconjuros (Spell Breaker)', 'Spell Breaker', 'Tienes Contrahechizo y Disipar magia siempre preparados; puedes sumarte tu bonificador de competencia a la prueba de característica y no gastas espacio si el intento falla.'],
      [14, 'Resistencia a los Conjuros', 'Spell Resistance', 'Tienes Ventaja en todas las tiradas de salvación contra conjuros y obtienes resistencia permanente contra todo el daño infligido por conjuros.']
    ]),

  mkSub('wizard_diviner', 'wizard', 'Adivino (Escuela de Adivinación)', 'Diviner', 3,
    'Vidente del destino que tira dos d20 cada mañana (Presagio) para sustituir a voluntad tiradas de ataque, pruebas o salvaciones de la partida.',
    [
      [3, 'Erudito Adivino y Presagio (Portent)', 'Portent', 'Copias conjuros de adivinación a mitad de coste. Al terminar cada descanso largo tiras 2d20 y anotas sus resultados: puedes sustituir cualquier tirada de ataque, prueba o salvación tuya o de otro a la vista por uno de tus dados guardados sin tirada.'],
      [6, 'Adivinación Experta', 'Expert Divination', 'Cuando lanzas un conjuro de adivinación de nivel 2 o superior recuperas automáticamente un espacio gastado de un nivel inferior.'],
      [10, 'El Tercer Ojo', 'The Third Eye', 'Como acción ganas visión en la oscuridad, visión etérea, leer todos los idiomas o ver invisibilidad a 10-60 pies hasta tu próximo descanso.'],
      [14, 'Presagio Mayor', 'Greater Portent', 'Al terminar descanso largo ahora tiras y guardas TRES d20 de Presagio en lugar de dos.']
    ]),

  mkSub('wizard_evoker', 'wizard', 'Evocador (Escuela de Evocación)', 'Evoker', 3,
    'Artillero arcano maestro de bolas de fuego y rayos que esculpe áreas seguras alrededor de aliados y maximiza sus hechizos.',
    [
      [3, 'Erudito Evocador y Truco Potente', 'Potent Cantrip', 'Copias evocaciones a mitad de coste. Tus trucos de daño siguen infligiendo la mitad del daño incluso si el objetivo supera su tirada de salvación.'],
      [6, 'Esculpir Conjuros', 'Sculpt Spells', 'Al lanzar cualquier conjuro de Evocación con área eliges hasta 1 + nivel del conjuro criaturas: superan automáticamente su salvación y sufren cero daño del hechizo.'],
      [10, 'Evocación Potenciada', 'Empowered Evocation', 'Sumas tu modificador de Inteligencia a una tirada de daño de cualquier conjuro de evocación de mago que lances.'],
      [14, 'Sobrecarga (Overchannel)', 'Overchannel', 'Infliges automáticamente el DAÑO MÁXIMO posible de cualquier conjuro de nivel 1 a 5 (con riesgo de daño necrótico si lo repites antes de descansar).']
    ]),

  mkSub('wizard_illusionist', 'wizard', 'Ilusionista (Escuela de Ilusión)', 'Illusionist', 3,
    'Manipulador maestro de la percepción capaz de lanzar Ilusión menor como acción adicional, modificar ilusiones y volverlas reales.',
    [
      [3, 'Erudito Ilusionista e Ilusión Mejorada', 'Improved Illusions', 'Aprendes Ilusión menor gratis (la lanzas como acción adicional y sin componente verbal con rango ampliado +60 pies). Creas imagen Y sonido al mismo tiempo.'],
      [6, 'Criaturas Fantasmales (Phantasmal Creatures)', 'Phantasmal Creatures', 'Invocar Bestia e Invocar Feérico siempre preparados y puedes lanzarlos como Ilusión otorgándoles resistencia ilusoria.'],
      [10, 'Yo Ilusorio', 'Illusory Self', 'Como reacción cuando un ataque te va a impactar interpones un doble ilusorio haciendo que el golpe falle automáticamente (1/descanso corto o espacio nv 2+).'],
      [14, 'Realidad Ilusoria', 'Illusory Reality', 'Como acción adicional eliges un objeto inanimado no mágico de una de tus ilusiones y lo vuelves FÍSICAMENTE REAL durante 1 minuto.']
    ]),

  mkSub('wizard_conjurer', 'wizard', 'Conjurador (Escuela de Conjuración)', 'Conjurer', 3,
    'Maestro del teletransporte y la invocación que materializa objetos mundanos de la nada e invoca criaturas con vida máxima aumentada.',
    [
      [3, 'Conjuración Menor', 'Minor Conjuration', 'Como acción conjuras en tu mano cualquier objeto no mágico de hasta 3 pies y 10 libras durante 1 hora.'],
      [6, 'Transposición Benigna', 'Benign Transposition', 'Como acción te teletransportas 30 pies o intercambias posiciones con un aliado voluntario (se recarga al lanzar conjuración nv 1+).'],
      [10, 'Conjuración Enfocada', 'Focused Conjuration', 'Mientras mantengas concentración en un conjuro de Conjuración, tu concentración NO puede romperse al recibir daño.'],
      [14, 'Invocaciones Duraderas', 'Durable Summons', 'Cualquier criatura que invoques o crees con Conjuración gana automáticamente +30 puntos de golpe temporales.']
    ]),

  mkSub('wizard_enchanter', 'wizard', 'Encantador (Escuela de Encantamiento)', 'Enchanter', 3,
    'Hipnotizador capaz de paralizar mentes con la mirada, desviar ataques hacia enemigos y duplicar hechizos de control mental.',
    [
      [3, 'Mirada Hipnótica', 'Hypnotic Gaze', 'Como acción hipnotizas e incapacitas con velocidad 0 a una criatura a 5 pies mientras mantengas tu acción cada turno (salvación SAB).'],
      [6, 'Encanto Instintivo', 'Instinctive Charm', 'Como reacción cuando una criatura a 30 pies te ataca la desvías mágicamente obligándola a atacar a otra criatura cercana (salvación SAB).'],
      [10, 'Dividir Encantamiento', 'Split Enchantment', 'Cuando lanzas un conjuro de Encantamiento de nivel 1+ de un solo objetivo puedes afectar a un segundo objetivo simultáneamente sin coste extra.'],
      [14, 'Alterar Recuerdos', 'Alter Memories', 'Tus criaturas encantadas no recuerdan haber sido hechizadas y puedes borrar/reescribir hasta varias horas de sus memorias.']
    ]),

  mkSub('wizard_necromancer', 'wizard', 'Nigromante (Escuela de Nigromancia)', 'Necromancer', 3,
    'Señor de los muertos que absorbe vida al matar con magia, alza ejércitos de esqueletos fortalecidos y comanda hasta momias y vampiros.',
    [
      [3, 'Cosecha Siniestra', 'Grim Harvest', 'Cuando matas a una criatura con un conjuro de nivel 1+ recuperas PG iguales al doble del nivel del conjuro (o el triple si fue de Nigromancia).'],
      [6, 'Esclavos No-muertos', 'Undead Thralls', 'Aprendes Animar muertos gratis, animas un no-muerto adicional cada vez y todos tus no-muertos ganan +nivel en PG máximos y +BC al daño de arma.'],
      [10, 'Sostenido por la No-muerte', 'Inured to Undeath', 'Resistencia permanente al daño necrótico y tus PG máximos jamás pueden ser reducidos por efectos enemigos.'],
      [14, 'Comandar No-muertos', 'Command Undead', 'Como acción tomas el control mental permanente sobre cualquier criatura no-muerta visible a 60 pies que falle salvación de Carisma.']
    ]),

  mkSub('wizard_transmuter', 'wizard', 'Transmutador (Escuela de Transmutación)', 'Transmuter', 3,
    'Alquimista supremo que convierte materia y forja una Piedra de Transmutador capaz de curar petrificación, dar resistencia o revivir muertos.',
    [
      [3, 'Alquimia Menor', 'Minor Alchemy', 'Transmutas temporalmente madera, piedra, hierro, cobre o plata entre sí hasta durante 1 hora por concentración.'],
      [6, 'Piedra de Transmutador', 'Transmuter\'s Stone', 'Creas una gema mágica que otorga a su portador visión en la oscuridad 60 pies, +10 pies velocidad, competencia en salvaciones CON o resistencia elemental (cambiable al lanzar).'],
      [10, 'Cambiaformas', 'Shapechanger', 'Aprendes Polimorfar gratis y puedes transformarte en bestia VD 1 o menor gratis 1/descanso corto sin gastar espacio.'],
      [14, 'Maestro Transmutador', 'Master Transmuter', 'Consumes tu Piedra para realizar un prodigio mayor: restaurar la juventud, devolver la vida como Reanimar a los muertos o curar toda herida/enfermedad.']
    ]),

  mkSub('wizard_bladesinger', 'wizard', 'Hoja Cantante (Bladesinging)', 'Bladesinger', 3,
    'Esgrimista arcano élfico que baila su Canto de la Espada ganando CA igual a su Inteligencia, +10 pies de velocidad y doble ataque con truco.',
    [
      [3, 'Canto de la Espada (Bladesong)', 'Bladesong', 'Armadura ligera, un arma cuerpo a cuerpo a una mano y Actuación. Como acción adicional activas Canto 1 min: sumas mod INT a tu CA y a tus salvaciones de Concentración, +10 pies de velocidad y ventaja en Acrobacias.'],
      [6, 'Ataque Adicional (Con Truco)', 'Extra Attack', 'Atacas dos veces cuando usas la acción de Atacar y puedes sustituir uno de esos ataques por el lanzamiento de un truco.'],
      [10, 'Canto de Defensa', 'Song of Defense', 'Como reacción gastas un espacio de conjuro para reducir el daño recibido en 5 × nivel del espacio gastado.'],
      [14, 'Canto de Victoria', 'Song of Victory', 'Mientras dure tu Canto de la Espada sumas tu modificador de Inteligencia al daño de todos tus ataques cuerpo a cuerpo con arma.']
    ]),

  mkSub('wizard_war_magic', 'wizard', 'Magia de Guerra', 'War Magic', 3,
    'Mago de batalla enfocado en defensa instantánea (+2 CA / +4 salvaciones como reacción), alta iniciativa y oleadas de fuerza tras disipar magia.',
    [
      [3, 'Deflexión Arcana e Ingenio Táctico', 'Arcane Deflection / Tactical Wit', 'Sumas tu mod INT a tus tiradas de Iniciativa. Como reacción ante un golpe o salvación fallida ganas +2 CA o +4 a esa salvación gratis sin gastar espacios.'],
      [6, 'Oleada de Poder (Power Surge)', 'Power Surge', 'Almacenas cargas al usar Contrahechizo o Disipar magia con éxito y las liberas para sumar +mitad nivel de mago de daño de fuerza a tus hechizos.'],
      [10, 'Magia Duradera', 'Durable Magic', 'Mientras mantienes Concentración en un conjuro obtienes un bonificador de +2 a tu CA y +2 a todas tus tiradas de salvación.'],
      [14, 'Sudario Deflector', 'Deflecting Shroud', 'Cuando usas Deflexión Arcana emites un destello de fuerza que inflige mitad de tu nivel en daño a hasta tres enemigos a 60 pies.']
    ]),

  mkSub('wizard_scribes', 'wizard', 'Orden de los Escribas', 'Order of Scribes', 3,
    'Erudito con un Libro de Conjuros Despierto consciente que cambia los tipos elementales de sus hechizos y lanza desde el fantasma de su tomo.',
    [
      [3, 'Pluma de Mago y Libro de Conjuros Despierto', 'Awakened Spellbook', 'Copias hechizos en tan solo 2 minutos por nivel. Tu libro es consciente y puedes cambiar el tipo elemental de cualquier conjuro por otro elemento presente en otro hechizo del mismo nivel en tu libro.'],
      [6, 'Mente Manifiesta', 'Manifest Mind', 'Proyectas la mente espectral de tu libro hasta 300 pies pudiendo ver, oír y lanzar conjuros desde la ubicación del espectro (BC veces/día).'],
      [10, 'Escriba Maestro', 'Master Scrivener', 'Creas un Pergamino de Conjuro mágico gratuito tras cada descanso largo de nivel 1-2 cuya potencia escala un nivel arriba sin coste en oro.'],
      [14, 'Uno con la Palabra', 'One with the Word', 'Ventaja en Arcano; como reacción puedes sacrificar temporalmente páginas de conjuro del libro para anular por completo todo el daño de un golpe.']
    ]),

  mkSub('wizard_chronurgy', 'wizard', 'Magia Cronúrgica (Chronurgy)', 'Chronurgy Magic', 3,
    'Manipulador del tiempo (Dunamancy) que repite tiradas ajenas, guarda conjuros en cuentas temporales estáticas e inmoviliza objetivos en el tiempo (Wildemount).',
    [
      [3, 'Cambio Cronal y Conciencia Temporal', 'Chronal Shift / Temporal Awareness', 'Sumas tu mod INT a Iniciativa. Como reacción (2/día) obligas a una criatura (o a ti) a 30 pies a volver a tirar cualquier d20 de ataque, prueba o salvación.'],
      [6, 'Estasis Momentánea', 'Momentary Stasis', 'Como acción encapsulas a una criatura Grande o menor en un campo temporal incapacitándola con velocidad 0 hasta tu próximo turno (salvación CON).'],
      [10, 'Abeyance Arcana', 'Arcane Abeyance', 'Condensas un conjuro de nivel 4 o menor en una pequeña perla mágica que cualquier aliado puede liberar en batalla manteniendo la concentración él mismo.'],
      [14, 'Futuro Convergente', 'Convergent Future', 'Como reacción ignoras los dados y decides tú directamente el resultado exacto (éxito o fallo justo) de una tirada en combate a cambio de 1 nivel de agotamiento.']
    ]),

  mkSub('wizard_graviturgy', 'wizard', 'Magia Gravitúrgica (Graviturgy)', 'Graviturgy Magic', 3,
    'Maestro de la densidad y la gravedad (Dunamancy) capaz de aligerar o doblar el peso de enemigos, desplazarlos al lanzar magia y crear pozos de fuerza (Wildemount).',
    [
      [3, 'Ajustar Densidad', 'Adjust Density', 'Como acción doblas o reduces a la mitad el peso de una criatura u objeto a 30 pies otorgando +10 pies velocidad y ventaja DES (ligero) o -10 pies velocidad y ventaja FUE (pesado).'],
      [6, 'Pozo de Gravedad (Gravity Well)', 'Gravity Well', 'Cada vez que lanzas un conjuro sobre una criatura puedes moverla 5 pies en cualquier dirección tras aplicarse el hechizo (100% táctico).'],
      [10, 'Retribución Violenta', 'Violent Attraction', 'Como reacción añades +1d10 de daño a un impacto con arma de un aliado o +2d10 extra al daño de caída de un enemigo.'],
      [14, 'Horizonte de Sucesos', 'Event Horizon', 'Emanas gravedad aplastante en 30 pies durante 1 minuto causando 2d10 fuerza y reduciendo a un tercio la velocidad enemiga al iniciar su turno.']
    ]),

  mkSub('wizard_blood_magic', 'wizard', 'Magia de Sangre (Hemomancia)', 'Blood Magic', 3,
    'Mago de Wildemount / Tal\'Dorei que emplea su propia sangre vital como foco arcano, potencia conjuros con dolor propio y drena sangre enemiga.',
    [
      [3, 'Canalización Sanguínea', 'Blood Channeling', 'Tu propio cuerpo herido actúa como foco arcano sin necesidad de componentes materiales baratos; puedes sufrir daño necrótico voluntario para sumar bonificadores al daño o recuperar espacios.'],
      [6, 'Maleficio Sangriento (Sanguine Burst)', 'Sanguine Burst', 'Al gastar tus PG potenciando un conjuro añades dados de daño extra necrótico y aplicas sangrado adicional sobre el objetivo.'],
      [10, 'Vínculo Vital', 'Glyph of Hemorrhaging', 'Cualquier criatura dañada por tus hechizos sangrantes sufre desventaja en sus salvaciones de Constitución para mantener concentración.'],
      [14, 'Maestro Hemomántico', 'Bloodletting Mastery', 'Recuperas vitalidad cada vez que tus hechizos derrotan enemigos y puedes sacrificar vida para lanzar conjuros con Metamagia natural.']
    ])
];

