// spanish_subclasses_part1.js
// Complete Spanish subclasses for: artificer, barbarian, bard, blood_hunter, cleric, druid, fighter

export function mkSub(id, classId, esName, enName, unlockLevel, esDesc, featTuples) {
  return {
    id,
    class_id: classId,
    name: { es: esName, en: enName },
    description: { es: esDesc, en: esDesc },
    subclass_unlock_level: unlockLevel,
    features: featTuples.map(([level, esFeat, enFeat, esFeatDesc]) => ({
      level,
      name: { es: esFeat, en: enFeat },
      description: { es: esFeatDesc, en: esFeatDesc }
    }))
  };
}

export const SUBCLASSES_PART_1 = [
  // ================= ARTÍFICE (5) =================
  mkSub('artificer_alchemist', 'artificer', 'Alquimista', 'Alchemist', 3,
    'Experto en combinar reactivos arcanos para crear elixires experimentales, curaciones y pociones explosivas.',
    [
      [3, 'Competencia y Conjuros de Alquimista', 'Alchemist Spells', 'Competencia con suministros de alquimista. Siempre preparados: Palabra de curación, Rayo nauseabundo, Esfera flamígera, Restauración menor, Forma gaseosa, Nube apestosa.'],
      [3, 'Elixir Experimental', 'Experimental Elixir', 'Tras descanso largo creas gratis elixires con efectos aleatorios o elegidos gastando espacios de conjuro (Curación, Celeridad, Resistencia, Audacia, Vuelo o Transformación).'],
      [5, 'Erudito Alquímico', 'Alchemical Savant', 'Al lanzar conjuros usando herramientas de alquimista sumas tu mod de INT al daño (ácido, fuego, necrótico, veneno) o curación.'],
      [9, 'Reactivos Restauradores', 'Restorative Reagents', 'Tus elixires otorgan PG temporales (2d6 + INT) y puedes lanzar Restauración menor gratis tantas veces como tu mod INT/día.'],
      [15, 'Maestría Química', 'Chemical Mastery', 'Resistencia al ácido y veneno, inmunidad a envenenado y lanzas Restauración mayor y Curar sin espacio 1/día.']
    ]),

  mkSub('artificer_armorer', 'artificer', 'Armero', 'Armorer', 3,
    'Ingeniero arcano que modifica su armadura pesada convirtiéndola en una armadura de poder mágica con modo Guardián o Infiltrador.',
    [
      [3, 'Armadura Arcana y Conjuros', 'Arcane Armor', 'Competencia con armadura pesada sin penalización de FUE; actúa como foco arcano. Conjuros: Proyectil mágico, Onda atronadora, Imagen múltiple, Estallar, Relámpago, Patrón hipnótico.'],
      [3, 'Modelo de Armadura (Guardián / Infiltrador)', 'Armor Model', 'Guardián: Guanteletes atronadores (1d8 trueno + desventaja al enemigo contra otros) y Campo defensivo (PG temp). Infiltrador: Lanzarrayos (1d6 rayo, +1d6/turno), +5 pies vel. y ventaja en Sigilo.'],
      [5, 'Ataque Adicional', 'Extra Attack', 'Puedes atacar dos veces en lugar de una cuando realizas la acción de Atacar.'],
      [9, 'Modificaciones de Armadura', 'Armor Modifications', 'Tu armadura arcana cuenta como 4 piezas separadas para infusiones y ganas +2 infusiones conocidas (solo para armadura).'],
      [15, 'Armadura Perfeccionada', 'Perfected Armor', 'Guardián puede atraer enemigos y derribar como reacción; Infiltrador hace brillar enemigos dando ventaja y +1d6 rayo.']
    ]),

  mkSub('artificer_artillerist', 'artificer', 'Artillero', 'Artillerist', 3,
    'Maestro artillero que despliega cañones arcanos de energía destructiva, lanzallamas o escudos protectores.',
    [
      [3, 'Cañón Sobrenatural y Conjuros', 'Eldritch Cannon', 'Invocas un cañón arcano (Lanzallamas 2d8 fuego, Balista de fuerza 2d8 + empuje 5 pies, o Protector 1d8 + INT PG temporales en área). Conjuros: Escudo, Onda atronadora, Esfera flamígera, Rayo abrasador, Bola de fuego.'],
      [5, 'Arma de Fuego Arcana', 'Arcane Firearm', 'Grabas runas en una varita/bastón para añadir +1d8 de daño extra a cualquier conjuro de artífice que lances con él.'],
      [9, 'Cañón Explosivo', 'Explosive Cannon', 'El daño de tus cañones sube +1d8 y puedes detonarlos como acción haciendo 3d8 de daño de fuerza en área de 20 pies.'],
      [15, 'Posición Fortificada', 'Fortified Position', 'Puedes mantener dos cañones activos a la vez y otorgan media cobertura (+2 CA y salvaciones DES) a aliados cercanos.']
    ]),

  mkSub('artificer_battle_smith', 'artificer', 'Herrero de Batalla', 'Battle Smith', 3,
    'Protector marcial que combina armas mágicas imbuídas con Inteligencia y lucha codo a codo con su Defensor de Acero.',
    [
      [3, 'Listo para la Batalla y Defensor de Acero', 'Steel Defender', 'Usas armas marciales y tu mod INT para ataque y daño con armas mágicas. Creas un Defensor de Acero (compañero constructo que ataca y protege con reacción). Conjuros: Heroísmo, Castigo abrasador, Aura de vitalidad.'],
      [5, 'Ataque Adicional', 'Extra Attack', 'Realizas dos ataques con arma cuando usas la acción de Atacar.'],
      [9, 'Sacudida Arcana', 'Arcane Jolt', 'Al impactar con arma mágica o Defensor de Acero infliges +2d6 fuerza extra o curas 2d6 a un aliado a 30 pies (mod INT veces/descanso largo).'],
      [15, 'Defensor Mejorado', 'Improved Defender', 'Sacudida Arcana mejora a 4d6, el Defensor gana +2 CA e inflige 1d4+INT de fuerza a quien ataque con su reacción deflectora.']
    ]),

  mkSub('artificer_cartographer', 'artificer', 'Cartógrafo', 'Cartographer', 3,
    'Explorador y erudito arcano que traza mapas místicos capaces de teletransportar aliados, revelar rutas ocultas y localizar tesoros.',
    [
      [3, 'Atlas Arcano y Trazado Dimensional', 'Arcane Atlas', 'Creas mapas mágicos vinculados al grupo que permiten consultar rutas, evitar perderse y otorgar bonificadores a iniciativa y Percepción.'],
      [5, 'Salto Cartográfico', 'Cartographic Jaunt', 'Como acción adicional teletransportas tu posición o la de un aliado marcado en el mapa dentro de un alcance de 30 pies.'],
      [9, 'Brújula Infalible', 'Unerring Compass', 'Aumenta la velocidad táctica del grupo, detectas trampas y criaturas invisibles cercanas y lanzas conjuros de adivinación gratis.'],
      [15, 'Señor de los Planos Trazados', 'Master Cartographer', 'Puedes abrir portales de corto alcance entre ubicaciones cartografiadas y teletransportar a varios aliados como reacción ante peligro.']
    ]),

  // ================= BÁRBARO (11) =================
  mkSub('barbarian_berserker', 'barbarian', 'Camino del Bersérker', 'Path of the Berserker', 3,
    'Canaliza su furia hacia una violencia indómita y sangrienta, desatando golpes frenéticos y resistiendo cualquier control mental.',
    [
      [3, 'Frenesí', 'Frenzy', 'Si usas Ataque Temerario en Furia, infliges una cantidad de dados d6 extra igual a tu bonificador de daño de Furia en el primer impacto de tu turno.'],
      [6, 'Furia Irracional', 'Mindless Rage', 'Inmunidad a los estados Hechizado y Asustado mientras estés en Furia. Si ya los sufrías al entrar en Furia, terminan inmediatamente.'],
      [10, 'Represalia', 'Retaliation', 'Cuando sufres daño de una criatura a 5 pies o menos, puedes usar tu Reacción para hacer un ataque cuerpo a cuerpo contra ella.'],
      [14, 'Presencia Intimidante', 'Intimidating Presence', 'Como acción adicional desatas terror en una emanación de 30 pies (salvación SAB o Asustado 1 minuto). Se recarga con descanso largo o gastando un uso de Furia.']
    ]),

  mkSub('barbarian_wild_heart', 'barbarian', 'Camino del Corazón Salvaje (Totémico)', 'Path of the Wild Heart', 3,
    'Comulga con espíritus animales primordiales (Oso, Águila, Lobo) para obtener resistencia total a elementos, movilidad o apoyo en manada.',
    [
      [3, 'Hablante Animal y Furia de la Bestia', 'Rage of the Wilds', 'Lanzas Hablar con los animales y Sentido de la bestia como rituales. Al enfurecerte eliges: Oso (resistencia a casi todo daño salvo fuerza/psíquico), Águila (Destrabarse y Correr como acción adicional) o Lobo (ventaja a aliados cuerpo a cuerpo).'],
      [6, 'Aspecto de las Bestias', 'Aspect of the Wilds', 'Ganas beneficio pasivo permanente: Búho (visión oscuridad 60 pies), Pantera (vel. escalada) o Salmón (vel. nado).'],
      [10, 'Hablante de la Naturaleza', 'Nature Speaker', 'Puedes lanzar Comunión con la naturaleza como ritual (10 min) para conocer el terreno y peligros del entorno.'],
      [14, 'Poder de los Salvajes', 'Power of the Wilds', 'Al enfurecerte ganas el rasgo de Halcón (velocidad de vuelo igual a caminar), León (desventaja enemiga contra aliados) o Carnero (derribar al impactar).']
    ]),

  mkSub('barbarian_world_tree', 'barbarian', 'Camino del Árbol del Mundo', 'Path of the World Tree', 3,
    'Extrae vitalidad y magia planar de las raíces de Yggdrasil, otorgando vida temporal a aliados y manipulando el espacio.',
    [
      [3, 'Vitalidad del Árbol', 'Vitality of the Tree', 'Al entrar en Furia ganas PG temporales iguales a tu nivel de Bárbaro; en cada turno de Furia otorgas 1d6 de PG temporales a un aliado a 10 pies.'],
      [6, 'Ramas del Árbol', 'Branches of the Tree', 'Como reacción en Furia teletransportas a un enemigo o aliado a 30 pies hasta un espacio junto a ti y puedes reducir su velocidad a 0.'],
      [10, 'Raíces Maltrechas', 'Battering Roots', 'Tus armas cuerpo a cuerpo pesadas o versátiles aumentan su alcance en +10 pies en tu turno y aplican maestrías Empujar o Derribar automáticamente.'],
      [14, 'Viajar por el Árbol', 'Travel Along the Tree', 'Al activar Furia o como acción adicional te teletransportas 60 pies y puedes llevar contigo hasta 6 aliados cercanos a hasta 150 pies.']
    ]),

  mkSub('barbarian_zealot', 'barbarian', 'Camino del Zelote', 'Path of the Zealot', 3,
    'Guerrero sagrado impulsado por una deidad de guerra cuya furia canaliza energía radiante o necrótica y desafía a la propia muerte.',
    [
      [3, 'Furia Divina y Guerrero de los Dioses', 'Divine Fury', 'Tu primer impacto en cada turno en Furia inflige +1d6 + mitad nivel de daño radiante o necrótico. Puedes curarte 1d12 (reserva de dados) como acción adicional.'],
      [6, 'Enfoque Fanático', 'Fanatical Focus', 'Si fallas una tirada de salvación en Furia puedes volver a tirarla una vez con un bonificador igual a tu daño de Furia.'],
      [10, 'Presencia Ferviente', 'Zealous Presence', 'Como acción adicional lanzas un grito de guerra que da ventaja en ataques y salvaciones a hasta 10 aliados hasta tu próximo turno (1/descanso largo o gastando Furia).'],
      [14, 'Furia de los Dioses', 'Rage of the Gods', 'Como acción adicional durante la Furia ganas velocidad de vuelo, resistencia a daño radiante/necrótico/psíquico y evitas que tus aliados mueran a 0 PG con tu reacción.']
    ]),

  mkSub('barbarian_ancestral_guardian', 'barbarian', 'Camino del Guardián Ancestral', 'Path of the Ancestral Guardian', 3,
    'Invoca a los espíritus guerreros de sus ancestros para hostigar a los enemigos y defender al grupo con escudos espirituales.',
    [
      [3, 'Protectores Ancestrales', 'Ancestral Protectors', 'El primer enemigo que impactes en tu turno en Furia sufre desventaja al atacar a cualquiera que no seas tú y tus aliados tienen resistencia a su daño.'],
      [6, 'Escudo Espiritual', 'Spirit Shield', 'Como reacción reduces en 2d6 (sube hasta 4d6) el daño recibido por un aliado a 30 pies mientras estás en Furia.'],
      [10, 'Consultar a los Espíritus', 'Consult the Spirits', 'Puedes lanzar Augurio o Clarividencia como ritual invocando a tus ancestros sin componentes materiales.'],
      [14, 'Ancestros Vengativos', 'Vengeful Ancestors', 'Cuando tu Escudo Espiritual reduce daño, el atacante recibe daño de fuerza igual al daño prevenido.']
    ]),

  mkSub('barbarian_storm_herald', 'barbarian', 'Camino del Heraldo de la Tormenta', 'Path of the Storm Herald', 3,
    'Irradia un aura elemental de Desierto (fuego), Mar (rayo) o Tundra (frío y escarcha) mientras ruge en Furia.',
    [
      [3, 'Aura de Tormenta', 'Storm Aura', 'Emana un aura de 10 pies en Furia activable como acción adicional: Desierto (daño fuego automático), Mar (rayo 1d6-4d6) o Tundra (PG temporales aliados).'],
      [6, 'Alma de la Tormenta', 'Storm Soul', 'Obtienes resistencia permanente al elemento de tu aura (fuego, rayo o frío) y habilidades ambientales (respirar bajo agua, caminar sobre hielo).'],
      [10, 'Tormenta Protectora', 'Shielding Storm', 'Tus aliados dentro del aura comparten tu resistencia al daño elemental de la tormenta.'],
      [14, 'Tormenta Furiosa', 'Raging Storm', 'Desierto quema como reacción; Mar derriba objetivos grandes al rayo; Tundra congela y reduce velocidad a 0.']
    ]),

  mkSub('barbarian_beast', 'barbarian', 'Camino de la Bestia', 'Path of the Beast', 3,
    'Transforma parcialmente su cuerpo al enfurecerse desarrollando armas naturales monstruosas (mordisco vampírico, garras rápidas o cola defensiva).',
    [
      [3, 'Forma de la Bestia', 'Form of the Beast', 'En Furia obtienes una transformación natural: Mordisco (1d8 perforante y recupera PB puntos de vida si estás bajo 50% PG), Garras (1d6 y +1 ataque gratis) o Cola (1d8 alcance 10 pies + reacción +1d8 CA).'],
      [6, 'Alma Bestial', 'Bestial Soul', 'Tus armas naturales se consideran mágicas. Tras descanso corto eliges: velocidad de nado y respiración acuática, trepar paredes/techos o añadir prueba de Atletismo a la distancia de salto.'],
      [10, 'Furia Infecciosa', 'Infectious Furry', 'Al impactar con arma natural obligas a salvar SAB o atacar a otra criatura / sufrir 2d12 psíquico.'],
      [14, 'Llamada a la Cacería', 'Call the Hunt', 'Al enfurecerte marcas hasta CON aliados a 30 pies otorgándote +5 PG temp por cada uno y ellos infligen +1d6 daño extra 1 vez/turno.']
    ]),

  mkSub('barbarian_wild_magic', 'barbarian', 'Camino de la Magia Salvaje', 'Path of Wild Magic', 3,
    'Imbuido de magia caótica feérica o planar, libera oleadas mágicas impredecibles cada vez que desata su Furia.',
    [
      [3, 'Conciencia Mágica y Oleada Salvaje', 'Wild Surge', 'Detectas objetos y conjuros mágicos a 60 pies. Al enfurecerte tiras 1d8 en la tabla de Magia Salvaje (teletransporte, zarcillos necróticos, luz protectora, rayo de pecho, arma arrojadiza).'],
      [6, 'Magia Reforzadora', 'Bolstering Magic', 'Como acción tocas a un aliado (o a ti mismo) para otorgar +1d3 en ataques/pruebas durante 10 min o recuperar un espacio de conjuro de nivel 1d3.'],
      [10, 'Reacción Inestable', 'Unstable Backlash', 'Al recibir daño o fallar una salvación en Furia puedes usar tu reacción para tirar una nueva oleada de Magia Salvaje de inmediato.'],
      [14, 'Oleada Controlada', 'Controlled Surge', 'Tiras dos veces en la tabla de Magia Salvaje al enfurecerte y eliges cuál de los dos efectos se manifiesta.']
    ]),

  mkSub('barbarian_giant', 'barbarian', 'Camino del Gigante', 'Path of the Giant', 3,
    'Canaliza el poder primordial de los gigantes, creciendo hasta tamaño Grande o Enorme y cargando armas arrojadizas con daño elemental.',
    [
      [3, 'Poder de los Gigantes y Estrago del Gigante', 'Giant\'s Havoc', 'Conoces Taumaturgia y idioma Gigante. Al enfurecerte sumas tu daño de Furia a armas arrojadizas usando FUE, y te vuelves tamaño Grande con +5 pies de alcance.'],
      [6, 'Cuchilla Elemental (Elemental Cleaver)', 'Elemental Cleaver', 'Infudes un arma con ácido, frío, fuego, rayo o trueno (+1d6 elemental), gana la propiedad Arrojadiza (20/60) y vuelve mágicamente a tu mano tras lanzarla.'],
      [10, 'Impulso Poderoso', 'Mighty Impel', 'Como acción adicional en Furia lanzas a una criatura Mediana o menor hasta 30 pies a través del aire (salvación FUE).'],
      [14, 'Coloso Demiúrgico', 'Demiurgic Colossus', 'Te vuelves tamaño Enorme (+10 pies alcance), +2d6 elemental en Cuchilla y lanzas enemigos Grandes.']
    ]),

  mkSub('barbarian_battlerager', 'barbarian', 'Camino del Furioso de Batalla', 'Path of the Battlerager', 3,
    'Guerrero frenético que viste armadura con púas afiladas para embestir y aplastar enemigos en agarres mortales.',
    [
      [3, 'Armadura de Púas (Battlerager Armor)', 'Battlerager Armor', 'Puedes usar la armadura con púas como arma (1d4 + FUE perforante como acción adicional en Furia) e infliges 3 de daño perforante al iniciar un agarre.'],
      [6, 'Abandono Temerario', 'Reckless Abandon', 'Al usar Ataque Temerario en Furia obtienes PG temporales iguales a tu modificador de Constitución.'],
      [10, 'Carga de Furioso', 'Battlerager Charge', 'Puedes usar la acción de Correr (Dash) como acción adicional mientras estás en Furia.'],
      [14, 'Represalia con Púas', 'Spiked Retribution', 'Cuando una criatura te impacta cuerpo a cuerpo a 5 pies mientras vistes tu armadura de púas y estás en Furia, recibe 3 de daño perforante automático.']
    ]),

  mkSub('barbarian_juggernaut', 'barbarian', 'Camino del Juggernaut', 'Path of the Juggernaut', 3,
    'Fuerza imparable capaz de abrirse paso a través de formaciones enemigas, derribar construcciones y resistir todo desplazamiento (Tal\'Dorei / Wikidot).',
    [
      [3, 'Fuerza Imparable y Puño Demoledor', 'Thunderous Blows', 'Tu velocidad y paso no pueden ser reducidos en Furia; tus ataques infligen doble daño a objetos y estructuras y empujan al objetivo 5 pies.'],
      [6, 'Postura Inamovible', 'Steadfast', 'No puedes ser empujado, derribado ni movido contra tu voluntad mientras estés en Furia y tienes ventaja contra parálisis.'],
      [10, 'Empuje Arrollador', 'Hurricane Strike', 'Puedes derribar o empujar hasta 15 pies a cualquier objetivo de tamaño Enorme o menor al impactar.'],
      [14, 'Imparable', 'Unstoppable', 'Inmunidad a ser agarrado, apresado, aturdido o derribado en Furia; puedes demoler muros con un único golpe brutal.']
    ]),

  // ================= BARDO (9) =================
  mkSub('bard_dance', 'bard', 'Colegio de la Danza', 'College of Dance', 3,
    'Artista marcial acrobático que canaliza la magia bárdica a través del ritmo corporal, el baile y ataques desarmados rápidos.',
    [
      [3, 'Gracia Deslumbrante y Defensa sin Armadura', 'Dazzling Footwork', 'Mientras no lleves armadura ni escudo tu CA es 10 + DES + CAR. Al usar Inspiración Bárdica realizas un Golpe Desarmado gratis usando tu dado de Inspiración como daño + DES.'],
      [6, 'Movimiento Inspirador y Evasión en Tándem', 'Inspiring Movement', 'Como reacción cuando un enemigo termina su turno junto a ti gastas Inspiración para moverte con un aliado sin ataques de oportunidad. Evasión compartida con aliados cercanos.'],
      [14, 'Danza Líder (Leading Evasion)', 'Leading Evasion', 'Cuando tus aliados a 5 pies sufren un efecto de salvación de Destreza, tu Evasión se extiende a ellos y tus movimientos dan ventaja táctica.']
    ]),

  mkSub('bard_glamour', 'bard', 'Colegio del Glamour', 'College of Glamour', 3,
    'Bardo imbuido del encanto hechizante de los Tierras Salvajes de los Hadas (Feywild), capaz de cautivar multitudes y reposicionar aliados.',
    [
      [3, 'Magia Seductora y Manto de Inspiración', 'Mantle of Inspiration', 'Siempre preparado Hechizar persona y Paso brumoso. Como acción adicional otorgas PG temporales a aliados y les permites moverse usando su reacción sin ataques de oportunidad.'],
      [6, 'Manto de Majestad', 'Mantle of Majesty', 'Lanzas Orden imperiosa como acción adicional sin gastar espacios durante 1 minuto (los objetivos hechizados fallan automáticamente la salvación).'],
      [14, 'Inquebrantable (Unbreakable Majesty)', 'Unbreakable Majesty', 'Durante 1 minuto tras acción adicional irradias belleza sobrenatural: los enemigos deben superar una salvación de CAR o no pueden atacarte.']
    ]),

  mkSub('bard_lore', 'bard', 'Colegio del Saber', 'College of Lore', 3,
    'Erudito coleccionista de mitos y arcanos que domina más habilidades y conjuros secretos de cualquier tradición mágica.',
    [
      [3, 'Competencias Adicionales y Palabras Hirientes', 'Cutting Words', 'Ganas competencia en 3 habilidades cualesquiera. Como reacción gastas Inspiración Bárdica para restar el dado a la tirada de ataque, prueba o daño de un enemigo visible a 60 pies.'],
      [6, 'Descubrimientos Mágicos', 'Magical Discoveries', 'Aprendes dos conjuros cualesquiera de las listas de Clérigo, Druida o Mago que puedas lanzar y siempre los tienes preparados.'],
      [14, 'Habilidad Incomparable', 'Peerless Skill', 'Si fallas una prueba de característica o tirada de ataque, puedes tirar tu dado de Inspiración Bárdica y sumarlo al resultado (no se gasta si sigue fallando).']
    ]),

  mkSub('bard_valor', 'bard', 'Colegio del Valor', 'College of Valor', 3,
    'Escaldo guerrero que marcha al frente del combate cantando hazañas épicas, armado con armadura media, escudo y armas marciales.',
    [
      [3, 'Inspiración de Combate y Entrenamiento Marcial', 'Combat Inspiration', 'Competencia con armaduras medias, escudos y armas marciales. Tus aliados pueden sumar la Inspiración Bárdica al daño de arma o a su CA como reacción.'],
      [6, 'Ataque Adicional (Con Truco)', 'Extra Attack', 'Atacas dos veces por acción y puedes sustituir uno de esos ataques por el lanzamiento de un truco de bardo.'],
      [14, 'Magia de Batalla', 'Battle Magic', 'Cuando usas tu acción para lanzar un conjuro de bardo, puedes realizar un ataque con arma como acción adicional en el mismo turno.']
    ]),

  mkSub('bard_swords', 'bard', 'Colegio de las Espadas', 'College of Swords', 3,
    'Duelista acrobático que convierte sus armas en focos arcanos y ejecuta florituras mortales en combate.',
    [
      [3, 'Estilo de Combate y Florituras de Espada', 'Blade Flourish', 'Competencia con armadura media, cimitarra y estilo (Duelista o Dos Armas). Al atacar gastas Inspiración Bárdica para ganar +10 pies de vel. y ejecutar Floritura Defensiva (+CA), Cortante (daña adyacentes) o Móvil (empuja y mueve).'],
      [6, 'Ataque Adicional', 'Extra Attack', 'Realizas dos ataques con arma cuando usas la acción de Atacar.'],
      [14, 'Floritura de Maestro', 'Master\'s Flourish', 'Puedes usar 1d6 gratuito para ejecutar cualquier Floritura de Espada sin gastar tus usos de Inspiración Bárdica.']
    ]),

  mkSub('bard_whispers', 'bard', 'Colegio de los Susurros', 'College of Whispers', 3,
    'Espía y manipulador que implanta paranoia mediante magia sombría, inflige daño psíquico y roba la sombra de sus víctimas.',
    [
      [3, 'Hojas Psíquicas y Palabras de Terror', 'Psychic Blades', 'Al impactar con arma gastas Inspiración para añadir +2d6 (sube hasta 8d6) de daño psíquico extra. Puedes asustar con conversación privada de 1 min.'],
      [6, 'Manto de Susurros', 'Mantle of Whispers', 'Al morir un humanoide a 30 pies capturas su sombra y adoptas su disfraz, voz y recuerdos superficiales hasta 1 hora.'],
      [14, 'Saber Oscuro (Shadow Lore)', 'Shadow Lore', 'Susurras palabras mágicas que encantan a una criatura durante 8 horas obligándola a obedecer por miedo a que reveles su mayor secreto.']
    ]),

  mkSub('bard_eloquence', 'bard', 'Colegio de la Elocuencia', 'College of Eloquence', 3,
    'Orador maestro cuya persuasión mágica garantiza éxito mínimo en palabras diplomáticas y debilita salvaciones enemigas.',
    [
      [3, 'Lengua de Plata y Palabras Inquietantes', 'Silver Tongue', 'Tus tiradas de Persuasión y Engaño nunca pueden sacar menos de 10 en el d20. Como acción adicional restas tu Inspiración a la siguiente salvación de un enemigo.'],
      [6, 'Inspiración Infalible y Habla Universal', 'Unfailing Inspiration', 'Si un aliado usa tu Inspiración y sigue fallando la tirada, no pierde el dado. Entiendes y te entienden todos los idiomas durante 1 hora.'],
      [14, 'Inspiración Contagiosa', 'Infectious Inspiration', 'Cuando un aliado tiene éxito usando tu Inspiración, como reacción otorgas otro dado de Inspiración gratis a un segundo aliado.']
    ]),

  mkSub('bard_creation', 'bard', 'Colegio de la Creación', 'College of Creation', 3,
    'Entona las notas primordiales del cosmos para conjurar objetos físicos de la nada y animar objetos cotidianos como compañeros.',
    [
      [3, 'Mota de Potencial y Actuación de la Creación', 'Performance of Creation', 'Tu Inspiración crea una mota mágica que da bonificadores extra (vida temp, área daño o ventaja habilidad). Creas cualquier objeto no mágico de valor limitado (20 × nivel po).'],
      [6, 'Objeto Animado (Animating Performance)', 'Animating Performance', 'Como acción animas un objeto Grande o menor como constructo volador que lucha y protege a tus aliados con tu acción adicional.'],
      [14, 'Crescendo Creativo', 'Creative Crescendo', 'Creas varios objetos simultáneos sin límite de coste en monedas de oro (hasta tamaño Enorme si son de nivel).']
    ]),

  mkSub('bard_spirits', 'bard', 'Colegio de los Espíritus', 'College of Spirits', 3,
    'Médium ocultista que canaliza relatos y voces de héroes y fantasmas pasados a través de cartas tarokka, cristales o calaveras.',
    [
      [3, 'Foco Espiritual y Relatos del Más Allá', 'Tales from Beyond', 'Aprendes Guía (18 m) y usas focos ocultistas (+1d6 sanación o daño desde lv 6). Tiras en la tabla de Relatos Espirituales gastando Inspiración para desatar efectos fantasmales.'],
      [6, 'Sesión Espiritual', 'Spirit Session', 'Realizas una sesión de 1 hora tras descanso para aprender temporalmente un conjuro de adivinación o nigromancia de cualquier clase.'],
      [14, 'Conexión Mística', 'Mystical Connection', 'Tiras dos veces en la tabla de Relatos Espirituales y eliges cuál manifestar cada vez.']
    ]),

  // ================= CAZADOR DE SANGRE (4) =================
  mkSub('blood_hunter_ghostslayer', 'blood_hunter', 'Orden del Cazador de Fantasmas', 'Order of the Ghostslayer', 3,
    'Cazador especializado en exterminar no-muertos y espectros usando Rito del Alba radiante y proyecciones etéreas.',
    [
      [3, 'Rito del Alba y Especialista en Maldiciones', 'Rite of the Dawn', 'Aprendes Rito del Alba (daño radiante y doble dado contra no-muertos), emites luz tenue y tus Maldiciones de Sangre pueden afectar incluso a criaturas sin sangre.'],
      [7, 'Paso Etéreo (Aether Walk)', 'Aether Walk', 'Como acción adicional atraviesas muros y criaturas por el Plano Etéreo durante tu turno (usos por descanso).'],
      [11, 'Marca de Separación', 'Brand of Sundering', 'Tu Marca de Castigo inflige daño radiante adicional e impide que los monstruos usen incorporeidad o regresen de la muerte.'],
      [15, 'Alma Exorcista y Renacimiento', 'Rite Revival', 'Si caes a 0 PG con el Rito activo puedes gastar Rito/Inspiración para levantarte a 1 PG y hacer un ataque radiante automático.']
    ]),

  mkSub('blood_hunter_lycan', 'blood_hunter', 'Orden del Licántropo', 'Order of the Lycan', 3,
    'Canaliza el virus de la licantropía bajo estricto autocontrol ritual para transformarse en una bestia híbrida letal.',
    [
      [3, 'Sentidos Elevados y Transformación Híbrida', 'Hybrid Transformation', 'Ventaja en Percepción (olfato/oído). Como acción adicional te transformas 1 hora en híbrido: resistencia a daño contundente/cortante/perforante no mágico, +1 CA, ataques desarmados +1/+1d6-1d8 (puedes usar DES) y +1 al daño cuerpo a cuerpo.'],
      [7, 'Acechador Sanguinario', 'Stalker\'s Prowess', '+10 pies de velocidad y ventaja/bono a saltos; tus golpes híbridos se vuelven mágicos con +1/+2 al ataque y daño.'],
      [11, 'Transformación Avanzada y Regeneración', 'Advanced Transformation', 'Recuperas PG al inicio de tu turno si estás herido en forma híbrida (+1d6 + CON mientras estés bajo 50% PG).'],
      [18, 'Presa Marcada por la Sangre', 'Hybrid Mastery', 'Forma híbrida ilimitada en duración y tus ataques híbridos causan crítico o sangrado devastador contra criaturas marcadas.']
    ]),

  mkSub('blood_hunter_mutant', 'blood_hunter', 'Orden del Mutante', 'Order of the Mutant', 3,
    'Alquimista de combate que destila mutágenos prohibidos para alterar físicamente sus estadísticas a cambio de efectos secundarios.',
    [
      [3, 'Fórmulas de Mutagénesis (Mutágens)', 'Mutagencraft', 'Creas mutágenos tras descanso corto o largo (Potencia +3 FUE, Celeridad +3 DES, Sagacidad +3 INT, Conversión elemental, Impermeabilidad, etc.) con coste de desventaja secundaria temporal.'],
      [7, 'Metabolismo Extraño', 'Strange Metabolism', 'Inmunidad al veneno y al estado envenenado; una vez por descanso largo puedes ignorar el efecto negativo de tu mutágeno durante 1 minuto.'],
      [11, 'Marca de Axioma', 'Brand of Axiom', 'Tu Marca de Castigo disipa ilusiones, invisibilidad y polimorfos obligando a la criatura marcada a revelar su forma verdadera.'],
      [15, 'Sangre Exaltada', 'Exalted Mutation', 'Puedes beber un nuevo mutágeno como acción adicional en combate y mantener múltiples mutaciones activas simultáneamente.']
    ]),

  mkSub('blood_hunter_profane_soul', 'blood_hunter', 'Orden del Alma Profana', 'Order of the Profane Soul', 3,
    'Forja un pacto menor con una entidad oscura o feérica combinando la hemomancia marcial con magia de pacto de brujo.',
    [
      [3, 'Magia del Pacto y Enfoque de Rito', 'Pact Magic', 'Obtienes espacios de conjuro de pacto (INT o SAB) que se recargan en descanso corto y un Patrón (Infernal, Celestial, Archifeérico, Gran Primigenio, No-muerto o Filo Maldito). Tu arma con Rito sirve como foco arcano.'],
      [7, 'Frenesí Místico (Mystic Frenzy)', 'Mystic Frenzy', 'Cuando usas tu acción para lanzar un truco, puedes realizar un ataque con arma como acción adicional.'],
      [11, 'Marca del Devorador de Almas', 'Brand of the Sapping Scar', 'Tus objetivos marcados tienen desventaja en las tiradas de salvación contra tus conjuros de brujo.'],
      [18, 'Sifón del Alma', 'Soul Syphon', 'Al matar a una criatura con un ataque bajo Rito recuperas un espacio de conjuro del pacto gastado.']
    ]),

  // ================= CLÉRIGO (15) =================
  mkSub('cleric_life', 'cleric', 'Dominio de la Vida', 'Life Domain', 3,
    'Devoto de las fuerzas vitales que potencia toda magia de sanación y viste armadura pesada para proteger a sus compañeros.',
    [
      [3, 'Conjuros de Dominio y Discípulo de la Vida', 'Disciple of Life', 'Armadura Pesada gratis. Conjuros siempre preparados: Bendecir, Curar heridas, Restauración menor, Arma espiritual, Faro de esperanza, Revivir. Tus conjuros de curación curan +2 + nivel del conjuro PG adicionales.'],
      [3, 'Preservar la Vida', 'Preserve Life', 'Como Canalizar Divinidad restauras PG iguales a 5 veces tu nivel de clérigo repartidos entre aliados heridos a 30 pies (hasta 50% de su vida máxima).'],
      [6, 'Sanador Bendito', 'Blessed Healer', 'Cuando lanzas un conjuro de curación sobre otra criatura, tú mismo recuperas 2 + el nivel del conjuro puntos de golpe.'],
      [17, 'Curación Suprema', 'Supreme Healing', 'Cuando lanzas cualquier conjuro de curación, en lugar de tirar los dados usas automáticamente el valor máximo de cada dado.']
    ]),

  mkSub('cleric_light', 'cleric', 'Dominio de la Luz', 'Light Domain', 3,
    'Heraldo del sol y el fuego purificador que ciega a los atacantes con destellos guardianes y abrasa enemigos en área.',
    [
      [3, 'Conjuros de Dominio y Destello Guardián', 'Warding Flare', 'Conjuros: Manos ardientes, Fuego feérico, Esfera flamígera, Rayo abrasador, Luz del día, Bola de fuego. Como reacción impones desventaja a un ataque enemigo a 30 pies (desde nv 6 protege también a aliados).'],
      [3, 'Resplandor del Alba', 'Radiance of the Dawn', 'Canalizar Divinidad: disipas oscuridad mágica e infliges 2d10 + nivel de clérigo de daño radiante en un radio de 30 pies (salvación CON).'],
      [6, 'Destello Guardián Mejorado', 'Improved Warding Flare', 'Recuperas todos los usos de Destello Guardián en descanso corto y otorga además 2d6 + SAB de PG temporales al aliado protegido.'],
      [17, 'Corona de Luz', 'Corona of Light', 'Como acción emanas luz solar brillante en 60 pies durante 1 minuto: los enemigos dentro tienen desventaja en salvaciones contra daño de fuego o radiante.']
    ]),

  mkSub('cleric_trickery', 'cleric', 'Dominio del Engaño', 'Trickery Domain', 3,
    'Agente astuto de la ilusión y el sigilo que proyecta duplicados espectrales para engañar ataques y lanzar conjuros a distancia.',
    [
      [3, 'Bendición del Embaucador e Invocar Duplicado', 'Invoke Duplicity', 'Conjuros: Hechizar persona, Disfrazarse, Invisibility, Pasar sin rastro, Patrón hipnótico, Polimorfar. Das ventaja en Sigilo a un aliado. Como acción adicional creas un duplicado ilusorio móvil que da ventaja a ataques cuerpo a cuerpo y permite lanzar conjuros desde su posición.'],
      [6, 'Paso de Embaucador (Trickster\'s Transposition)', 'Trickster\'s Transposition', 'Cuando creas o mueves tu duplicado ilusorio puedes intercambiar mágicamente tu posición con él.'],
      [17, 'Duplicado Mejorado', 'Improved Duplicity', 'Cuando tu duplicado desaparece curas a aliados cercanos y otorgas ventaja compartida a todo el grupo contra objetivos adyacentes al clon.']
    ]),

  mkSub('cleric_war', 'cleric', 'Dominio de la Guerra', 'War Domain', 3,
    'Campeón marcial en armadura pesada que combina ataques adicionales de combate con bendiciones divinas de precisión letal.',
    [
      [3, 'Sacerdote de la Guerra y Golpe Guiado', 'War Priest', 'Armadura Pesada y armas marciales. Puedes atacar con arma como acción adicional (mod SAB usos/descanso corto). Canalizar Divinidad: +10 a una tirada de ataque propia o de un aliado cercano.'],
      [6, 'Bendición del Dios de la Guerra', 'War God\'s Blessing', 'Como Canalizar Divinidad lanzas Escudo de fe o Arma espiritual sin concentración durante 1 minuto como acción adicional.'],
      [17, 'Avatar de la Batalla', 'Avatar of Battle', 'Obtienes resistencia permanente a daño contundente, cortante y perforante de cualquier ataque con arma.']
    ]),

  mkSub('cleric_knowledge', 'cleric', 'Dominio del Conocimiento', 'Knowledge Domain', 3,
    'Erudito devoto del saber oculto que gana pericia en ciencias arcanas o históricas y adquiere competencias a voluntad.',
    [
      [3, 'Bendiciones del Conocimiento y Conocimiento de las Eras', 'Blessings of Knowledge', 'Aprendes 2 idiomas y ganas Pericia (doble bono) en Arcano, Historia, Naturaleza o Religión. Canalizar Divinidad: adquieres competencia temporal con cualquier habilidad o herramienta durante 10 min.'],
      [6, 'Leer Pensamientos', 'Read Thoughts', 'Canalizar Divinidad para leer pensamientos superficiales y lanzar Sugestión gratis sin espacio si fallan salvación.'],
      [17, 'Visiones del Pasado', 'Visions of the Past', 'Meditas durante minutos para ver con exactitud acontecimientos históricos sucedidos con un objeto o en una estancia.']
    ]),

  mkSub('cleric_nature', 'cleric', 'Dominio de la Naturaleza', 'Nature Domain', 3,
    'Guardián sagrado de bosques y elementos naturales que empuña trucos druídicos y amortigua ataques elementales.',
    [
      [3, 'Acólito de la Naturaleza y Encantar Animales/Plantas', 'Acolyte of Nature', 'Armadura Pesada, un truco de druida y competencia en Naturaleza, Supervivencia o Trato con Animales. Canalizar Divinidad para encantar bestias y plantas a 30 pies.'],
      [6, 'Amortiguar Elementos', 'Dampen Elements', 'Como reacción otorgas resistencia a ácido, frío, fuego, rayo o trueno a un aliado a 30 pies.'],
      [17, 'Maestro de la Naturaleza', 'Master of Nature', 'Puedes ordenar con acciones adicionales a las criaturas encantadas por tu Canalizar Divinidad.']
    ]),

  mkSub('cleric_tempest', 'cleric', 'Dominio de la Tempestad', 'Tempest Domain', 3,
    'Sacerdote de las tormentas y relámpagos capaz de maximizar por completo el daño de rayo y trueno.',
    [
      [3, 'Ira de la Tormenta y Furia Destructiva', 'Destructive Wrath', 'Armadura Pesada y armas marciales. Reacción al ser golpeado inflige 2d8 rayo/trueno. Canalizar Divinidad: maximizas al 100% todos los dados de daño de un conjuro de rayo o trueno.'],
      [6, 'Golpe del Rayo (Thunderbolt Strike)', 'Thunderbolt Strike', 'Cuando infliges daño de rayo a una criatura Grande o menor, puedes empujarla hasta 10 pies lejos de ti.'],
      [17, 'Nacido de la Tormenta', 'Stormborn', 'Tienes velocidad de vuelo igual a tu velocidad al aire libre mientras no estés bajo techo o subterráneo.']
    ]),

  mkSub('cleric_forge', 'cleric', 'Dominio de la Fragua', 'Forge Domain', 3,
    'Artesano bendecido por los dioses de la herrería que vuelve mágicas las armaduras o armas mundanas e ignora el fuego.',
    [
      [3, 'Bendición de la Fragua y Bendición del Artesano', 'Blessing of the Forge', 'Armadura Pesada y herramientas de herrero. Tras descanso largo transformas un arma o armadura en +1 mágica. Conjuros: Identificar, Castigo abrasador, Arma mágica, Muro de fuego.'],
      [6, 'Alma de la Fragua', 'Soul of the Forge', 'Resistencia permanente al fuego y +1 permanente a tu CA mientras vistas armadura pesada.'],
      [17, 'Santo de la Fragua y el Fuego', 'Saint of Forge and Fire', 'Inmunidad permanente al fuego y resistencia a daño contundente, cortante y perforante no mágico en armadura pesada.']
    ]),

  mkSub('cleric_grave', 'cleric', 'Dominio de la Tumba', 'Grave Domain', 3,
    'Vigilante de la frontera entre vida y muerte que maximiza curaciones en moribundos, anula críticos enemigos e impone vulnerabilidad.',
    [
      [3, 'Círculo de Mortalidad y Ojos de la Tumba', 'Circle of Mortality', 'Al curar a alguien con 0 PG tiras automáticamente el máximo en todos los dados; lanzas Piedad con los moribundos como acción adicional a 30 pies. Detectas no-muertos a 60 pies.'],
      [3, 'Sendero a la Tumba', 'Path to the Grave', 'Canalizar Divinidad: maldices a un enemigo; el próximo ataque que sufra recibe vulnerabilidad (doble daño) a todo el daño del impacto.'],
      [6, 'Centinela a las Puertas de la Muerte', 'Sentinel at Death\'s Door', 'Como reacción anulas un impacto crítico contra ti o un aliado a 30 pies convirtiéndolo en un golpe normal (SAB usos/día).'],
      [17, 'Guardián de las Almas', 'Keeper of Souls', 'Cuando un enemigo muere a 60 pies curas automáticamente a un aliado cercano un número de PG igual a los Dados de Golpe del caído.']
    ]),

  mkSub('cleric_order', 'cleric', 'Dominio del Orden', 'Order Domain', 3,
    'Juez de la ley y la disciplina marcial que coordina ataques tácticos de sus aliados cada vez que lanza bendiciones sobre ellos.',
    [
      [3, 'Voz de la Autoridad', 'Voice of Authority', 'Armadura Pesada y Persuasión o Intimidación. Cuando lanzas un conjuro de nivel 1+ sobre un aliado, éste puede usar su reacción para realizar un ataque con arma inmediato.'],
      [3, 'Exigencia del Orden', 'Order\'s Demand', 'Canalizar Divinidad que encanta criaturas a 30 pies y las obliga a soltar lo que sostienen en las manos.'],
      [6, 'Encarnación de la Ley', 'Embodiment of the Law', 'Puedes lanzar conjuros de Encantamiento de nivel 1+ como acción adicional en lugar de acción (SAB usos/día).'],
      [17, 'Ira del Orden', 'Order\'s Wrath', 'Al golpear con Golpe Divino maldices al objetivo haciendo que el próximo aliado que le impacte inflija +2d8 psíquico adicional.']
    ]),

  mkSub('cleric_peace', 'cleric', 'Dominio de la Paz', 'Peace Domain', 3,
    'Tejedor de vínculos espirituales que enlaza al grupo para sumar +1d4 a ataques/salvaciones y repartir el daño entre compañeros.',
    [
      [3, 'Vínculo Envalentonador (Emboldening Bond)', 'Emboldening Bond', 'Creas un vínculo mágico de 10 min entre aliados a 30 pies: 1 vez/turno pueden sumar +1d4 a un ataque, prueba o salvación mientras estén a 30 pies entre sí.'],
      [3, 'Bálsamo de Paz', 'Balm of Peace', 'Canalizar Divinidad: te mueves toda tu velocidad sin provocar ataques de oportunidad y curas 2d6 + SAB a cada aliado junto al que pases.'],
      [6, 'Vínculo Protector', 'Protective Bond', 'Cuando un aliado vinculado recibe daño, otro miembro del vínculo a 30 pies puede teletransportarse junto a él como reacción y recibir el daño en su lugar.'],
      [17, 'Vínculo Expansivo', 'Expansive Bond', 'El alcance de los efectos del vínculo sube a 60 pies y quien absorbe daño como reacción gana resistencia al mismo.']
    ]),

  mkSub('cleric_twilight', 'cleric', 'Dominio del Crepúsculo', 'Twilight Domain', 3,
    'Guardián de las sombras apacibles que comparte visión nocturna de 300 pies, otorga ventaja a la iniciativa y regenera PG temporales en área.',
    [
      [3, 'Ojos de la Noche y Bendición Vigilante', 'Eyes of Night', 'Armadura Pesada y armas marciales. Visión en la oscuridad de 300 pies compartible con el grupo. Otorgas ventaja en la siguiente tirada de iniciativa a ti o a un aliado.'],
      [3, 'Santuario del Crepúsculo', 'Twilight Sanctuary', 'Canalizar Divinidad: emanas una esfera de luz tenue de 30 pies durante 1 min; al final del turno de cada aliado le das 1d6 + nivel de clérigo PG temporales o terminas un efecto de Miedo/Hechizo.'],
      [6, 'Pasos de la Noche', 'Steps of Night', 'Como acción adicional mientras estés en luz tenue u oscuridad ganas velocidad de vuelo igual a tu velocidad durante 1 minuto.'],
      [17, 'Mortaja del Crepúsculo', 'Twilight Shroud', 'Tú y todos tus aliados dentro del Santuario del Crepúsculo ganan media cobertura (+2 CA y salvaciones DES).']
    ]),

  mkSub('cleric_arcana', 'cleric', 'Dominio Arcano', 'Arcana Domain', 3,
    'Sacerdote que estudia los misterios de la Urdimbre arcana dominando trucos de mago y conjuros de disipación y alto círculo.',
    [
      [3, 'Iniciado Arcano y Abjuración Arcana', 'Arcane Initiate', 'Competencia en Arcano y obtienes dos trucos de mago considerados conjuros de clérigo. Canalizar Divinidad para expulsar celestiales, feéricos, elementales o infernales.'],
      [6, 'Rompeconjuros (Spell Breaker)', 'Spell Breaker', 'Cuando restauras PG a un aliado con un conjuro de nivel 1+, también terminas automáticamente sobre él un conjuro hostil de igual o menor nivel.'],
      [17, 'Maestría Arcana', 'Arcane Mastery', 'Eliges cuatro conjuros de mago (uno de cada nivel 6, 7, 8 y 9) y los añades de forma permanente a tus conjuros de dominio siempre preparados.']
    ]),

  mkSub('cleric_death', 'cleric', 'Dominio de la Muerte', 'Death Domain', 3,
    'Canalizador de energía necrótica capaz de duplicar trucos de nigromancia sobre objetivos adyacentes e ignorar resistencias necróticas.',
    [
      [3, 'Segador (Reaper) y Toque de la Muerte', 'Touch of Death', 'Armas marciales. Tus trucos de nigromancia de un objetivo afectan a dos enemigos adyacentes. Canalizar Divinidad: añades 5 + doble nivel de clérigo en daño necrótico al impactar cuerpo a cuerpo.'],
      [6, 'Destrucción Ineludible', 'Inescapable Destruction', 'El daño necrótico de tus conjuros de clérigo y Canalizar Divinidad ignora por completo la resistencia al daño necrótico.'],
      [17, 'Segador Mejorado', 'Improved Reaper', 'Cuando lanzas un conjuro de nigromancia de nivel 1 a 5 de un solo objetivo, puedes duplicarlo sobre un segundo objetivo a 5 pies del primero.']
    ]),

  mkSub('cleric_blood', 'cleric', 'Dominio de la Sangre', 'Blood Domain', 3,
    'Canaliza el poder vital de la hemomancia divina para extraer daño adicional de enemigos heridos y controlar cuerpos ajenos (Tal\'Dorei / Wikidot).',
    [
      [3, 'Letanía de Sangre (Bloodletting Focus)', 'Bloodletting Focus', 'Armas marciales. Tus conjuros dañinos hacen +2 + nivel del conjuro de daño necrótico adicional a criaturas que posean sangre.'],
      [3, 'Títere Carmesí', 'Crimson Puppet', 'Canalizar Divinidad: obligas a un enemigo a 60 pies que falle salvación de CON a moverse y realizar un ataque contra un aliado suyo.'],
      [6, 'Lazo Sanguíneo', 'Sanguine Recall', 'Sacrificas parte de tu vida actual para recuperar espacios de conjuro gastados como acción.'],
      [17, 'Corrupción Vascular', 'Vascular Corruption Aura', 'Emana un aura donde los enemigos sufren desventaja en salvaciones de sangrado y reciben daño necrótico masivo en cada turno.']
    ]),

  // ================= DRUIDA (9) =================
  mkSub('druid_land', 'druid', 'Círculo de la Tierra', 'Circle of the Land', 3,
    'Vinculado a un bioma sagrado (Árido, Polar, Templado, Tropical), amplía su repertorio mágico y regenera energía natural en área.',
    [
      [3, 'Conjuros de Círculo y Auxilio de la Tierra', 'Land\'s Aid', 'Eliges bioma tras cada descanso largo ganando sus conjuros preparados. Gastas Forma Salvaje como acción para crear un estallido de 10 pies que daña enemigos (2d6 necrótico) y cura a un aliado (2d6).'],
      [6, 'Recuperación Natural', 'Natural Recovery', 'Durante descanso corto recuperas espacios de conjuro sumando niveles hasta la mitad de tu nivel de druida y lanzas un conjuro de círculo gratis al día.'],
      [10, 'Guardián de la Naturaleza', 'Nature\'s Ward', 'Inmunidad al estado Envenenado y resistencia al tipo elemental asociado a tu bioma elegido.'],
      [14, 'Santuario de la Naturaleza', 'Nature\'s Sanctuary', 'Como acción gastas Forma Salvaje para invocar árboles y enredaderas espirituales en un cubo de 15 pies que otorgan media cobertura y resistencia a ti y tus aliados.']
    ]),

  mkSub('druid_moon', 'druid', 'Círculo de la Luna', 'Circle of the Moon', 3,
    'Maestro cambiante que adopta formas de bestia de alto Desafío como acción adicional conservando alta CA y conjuros lunares.',
    [
      [3, 'Formas del Círculo y Conjuros Lunares', 'Circle Forms', 'Transformación a bestias de VD hasta nivel/3 (mínimo VD 1). En Forma Salvaje tu CA es al menos 13 + SAB, ganas 3 × nivel PG temporales, y puedes lanzar conjuros del Círculo como Paso brumoso o Curar heridas en forma animal.'],
      [6, 'Formas Lunares Mejoradas', 'Improved Circle Forms', 'Tus ataques de bestia infligen daño radiante opcional y sumas tu mod SAB a las tiradas de salvación de Constitución en forma animal.'],
      [10, 'Zancada Lunar', 'Moonlight Step', 'Como acción adicional te teletransportas 30 pies a luz de luna ganando ventaja en tu próximo ataque (usos = SAB/descanso largo).'],
      [14, 'Forma Lunar Suprema', 'Lunar Form', 'En Forma Salvaje infliges +2d10 radiante por golpe y puedes llevar contigo a un aliado al usar Zancada Lunar.']
    ]),

  mkSub('druid_sea', 'druid', 'Círculo del Mar', 'Circle of the Sea', 3,
    'Canaliza las corrientes oceánicas, mareas y borrascas rodeándose de una tormenta acuática protectora y ofensiva.',
    [
      [3, 'Ira del Mar', 'Wrath of the Sea', 'Gastas Forma Salvaje como acción adicional para crear una emanación marina de 5-10 pies durante 10 min que golpea enemigos cercanos con daño de frío (d6 igual a SAB) y los empuja 15 pies. Conjuros de mar preparados.'],
      [6, 'Afinidad Acuática', 'Aquatic Affinity', 'El aura de Ira del Mar crece a 10 pies y obtienes velocidad de nado igual a tu velocidad terrestre.'],
      [10, 'Nacido de la Tormenta', 'Stormborn', 'Mientras Ira del Mar está activa tienes velocidad de vuelo igual a tu velocidad y resistencia al daño de frío, rayo y trueno.'],
      [14, 'Ofrenda Oceánica', 'Oceanic Gift', 'Puedes manifestar el aura de Ira del Mar alrededor de un aliado cercano o sobre ti mismo y otro compañero simultáneamente.']
    ]),

  mkSub('druid_stars', 'druid', 'Círculo de las Estrellas', 'Circle of the Stars', 3,
    'Astrónomo místico que lee constelaciones en su Mapa Estelar y asume formas brillantes de Arquero, Cáliz o Dragón.',
    [
      [3, 'Mapa Estelar y Forma Estrellada', 'Starry Form', 'Tienes Guía y Proyectil guía gratis. Gastas Forma Salvaje como acción adicional para adoptar constelación luminosa: Arquero (ataque radiante 1d8+SAB adicional), Cáliz (curación extra 1d8+SAB a ti u otro aliado) o Dragón (tirada mínima de 10 en Concentración, Arcano e Historia).'],
      [6, 'Presagio Cósmico', 'Cosmic Omen', 'Cada mañana tiras un dado para obtener augurios (Augurio/Desgracia) con los que sumas o restas 1d6 como reacción a tiradas ajenas.'],
      [10, 'Constelaciones Centelleantes', 'Twinkling Constellations', 'Los dados de Arquero y Cáliz suben a 2d8, Dragón te da velocidad de vuelo de 20 pies, y puedes cambiar de constelación gratis al inicio de cada turno.'],
      [14, 'Lleno de Estrellas', 'Full of Stars', 'Mientras estás en Forma Estrellada ganas resistencia a todo daño contundente, cortante y perforante.']
    ]),

  mkSub('druid_dreams', 'druid', 'Círculo de los Sueños', 'Circle of Dreams', 3,
    'Vinculado al Corte de Verano del Feywild, cura heridas a larga distancia con bálsamos feéricos y abre portales oníricos.',
    [
      [3, 'Bálsamo de la Corte de Verano', 'Balm of the Summer Court', 'Reserva de d6 igual a tu nivel de druida; como acción adicional curas a un aliado a 120 pies gastando hasta la mitad de tus dados y dando +1 PG temporal por dado.'],
      [6, 'Hogar de Luz de Luna y Sombra', 'Hearth of Moonlight and Shadow', 'En descanso corto o largo creas una esfera invisible de 30 pies que oculta luz, da +5 en Sigilo y Percepción y protege el campamento.'],
      [10, 'Senderos Ocultos', 'Hidden Paths', 'Como acción adicional te teletransportas 60 pies (o teletransportas a un aliado 30 pies) tantas veces como tu mod SAB/día.'],
      [14, 'Caminante de los Sueños', 'Walker in Dreams', 'Al terminar un descanso corto lanzas gratis Escudriñamiento, Círculo de teletransportación o Sueño sobre tus aliados.']
    ]),

  mkSub('druid_shepherd', 'druid', 'Círculo del Pastor', 'Circle of the Shepherd', 3,
    'Invocador y protector de animales y seres feéricos que despliega tótems espirituales en el campo de batalla.',
    [
      [3, 'Habla de los Bosques y Espíritu Totémico', 'Spirit Totem', 'Puedes comunicarte con animales y feéricos. Invocas tótems de 30 pies como acción adicional: Oso (PG temporales + ventaja FUE), Halcón (ventaja en ataques usando reacción + Percepción) o Unicornio (detecta criaturas + cada curación sana también a todos en el aura).'],
      [6, 'Invocador Poderoso', 'Mighty Summoner', 'Las bestias y feéricos que invoques ganan +2 PG máximos por cada Dado de Golpe y sus armas cuentan como mágicas.'],
      [10, 'Espíritu Guardián', 'Guardian Spirit', 'Las criaturas invocadas dentro de tu Tótem recuperan PG iguales a la mitad de tu nivel de druida al terminar sus turnos.'],
      [14, 'Invocaciones Fieles', 'Faithful Summons', 'Si quedas incapacitado o a 0 PG, conjuras automáticamente 4 animales mágicos protectores (Conjurar animales a nivel 9) para defenderte.']
    ]),

  mkSub('druid_spores', 'druid', 'Círculo de las Esporas', 'Circle of Spores', 3,
    'Encuentra belleza en la descomposición fúngica, alzando hongos zombis y rodeándose de esporas necróticas en combate.',
    [
      [3, 'Halo de Esporas y Entidad Simbiótica', 'Symbiotic Entity', 'Infliges daño necrótico como reacción a quienes se acerquen a 10 pies. Gastas Forma Salvaje para ganar 4 × nivel PG temporales, +1d6 necrótico a tus golpes cuerpo a cuerpo y doblar tu daño de esporas.'],
      [6, 'Infestación Fúngica', 'Fungal Infestation', 'Cuando una bestia o humanoide muere a 10 pies lo animas instantáneamente como un zombi de esporas con 1 PG bajo tu control como reacción.'],
      [10, 'Esporas Dispersas', 'Spreading Spores', 'Como acción adicional lanzas tu Halo de Esporas a un punto a 30 pies formando una nube dañina fija de 10 pies.'],
      [14, 'Cuerpo Fúngico', 'Fungal Body', 'Inmunidad a ceguera, sordera, miedo, veneno y ningún golpe crítico te causa daño adicional mientras estés activo.']
    ]),

  mkSub('druid_wildfire', 'druid', 'Círculo del Fuego Salvaje', 'Circle of Wildfire', 3,
    'Entiende que el incendio renueva los bosques, combatiendo junto a un Espíritu de Fuego Salvaje que quema enemigos y teletransporta aliados.',
    [
      [3, 'Invocar Espíritu de Fuego Salvaje', 'Summon Wildfire Spirit', 'Gastas Forma Salvaje para invocar un elemental de fuego volador que emite llamas dañinas al aparecer, dispara semillas ígneas y teletransporta aliados 15 pies provocando explosión de fuego tras ellos (Fiery Teleportation).'],
      [6, 'Vínculo Mejorado', 'Enhanced Bond', 'Sumas +1d8 al daño de fuego o curación de tus conjuros y puedes originar tus hechizos desde el espacio de tu Espíritu.'],
      [10, 'Llamas Cauterizantes', 'Cauterizing Flames', 'Cuando muere una criatura pequeña o mayor cerca, una llama espectral cura o daña (2d10 + SAB) a quien entre en su casilla como reacción.'],
      [14, 'Avivamiento Ardiente', 'Blazing Revival', 'Si caerías a 0 PG puedes sacrificar a tu Espíritu de Fuego Salvaje a 120 pies para recuperarte con la mitad de tus PG máximos al instante.']
    ]),

  mkSub('druid_blighted', 'druid', 'Círculo de los Marchitos', 'Circle of the Blighted', 3,
    'Druida sombrío que canaliza terrenos corruptos, plagas vegetales y espinas contaminantes (Tal\'Dorei / Wikidot).',
    [
      [3, 'Profanación Natural (Defile Ground)', 'Defile Ground', 'Corrompes una zona de 10-20 pies de radio haciendo que el terreno sea difícil para enemigos y añadiendo daño necrótico adicional a tus conjuros e invocaciones dentro de ella.'],
      [6, 'Retoño Corrupto (Call of the Shadowseeds)', 'Call of the Shadowseeds', 'Cuando invocas criaturas o plantas, estas brotan fortalecidas con espinas oscuras, mayor resistencia y ataques necróticos.'],
      [10, 'Savia Pestilente', 'Foul Conjuration', 'Aumenta tus defensas con corteza putrefacta y las criaturas derrotadas en tu suelo profanado explotan dañando a sus aliados.'],
      [14, 'Encarnación de la Plaga', 'Incarnation of Corruption', 'Obtienes resistencia permanente al daño necrótico y veneno, y tu zona profanada se mueve contigo debilitando a toda criatura hostil.']
    ]),

  // ================= GUERRERO (11) =================
  mkSub('fighter_battle_master', 'fighter', 'Maestro de la Batalla', 'Battle Master', 3,
    'Estratega marcial consumado que ejecuta maniobras tácticas de combate gastando Dados de Superioridad.',
    [
      [3, 'Superioridad en Combate y Estudiante de Guerra', 'Combat Superiority', 'Obtienes 4 Dados de Superioridad (1d8, suben a d10 y d12) para Maniobras (Derribar, Desarmar, Empujar, Finta, Maniobra de Comandante, Contraataque, Precisión) y competencia con herramientas de artesano.'],
      [7, 'Conoce a tu Enemigo', 'Know Your Enemy', 'Como acción adicional descubres instantáneamente las resistencias, vulnerabilidades e inmunidades de una criatura visible a 30 pies.'],
      [10, 'Superioridad en Combate Mejorada', 'Improved Combat Superiority', 'Tus Dados de Superioridad aumentan de tamaño a 1d10 (y a 1d12 en nivel 18).'],
      [15, 'Implacable (Relentless)', 'Relentless', 'Una vez por turno cuando realizas una maniobra puedes usar un 1d8 gratis en lugar de gastar un Dado de Superioridad de tu reserva.']
    ]),

  mkSub('fighter_champion', 'fighter', 'Campeón', 'Champion', 3,
    'Perfeccionista físico que busca la excelencia marcial pura ampliando su rango de golpes críticos y resistencia atlética.',
    [
      [3, 'Crítico Mejorado y Atleta Notable', 'Improved Critical', 'Tus tiradas de ataque obtienen impacto crítico con 19 o 20 en el d20. Ventaja permanente en Atletismo e Iniciativa; tras un crítico te mueves mitad velocidad sin ataques de oportunidad.'],
      [7, 'Estilo de Combate Adicional', 'Additional Fighting Style', 'Obtienes una dote de Estilo de Combate adicional a tu elección.'],
      [10, 'Guerrero Heroico', 'Heroic Warrior', 'Durante el combate obtienes Inspiración Heroica automáticamente al inicio de tu turno si no tienes ninguna.'],
      [15, 'Crítico Superior', 'Superior Critical', 'Tu rango de golpe crítico se amplía a 18, 19 o 20 en el d20.'],
      [18, 'Superviviente', 'Survivor', 'Ventaja en salvaciones contra la muerte (sacas crítico con 18-20) y recuperas 5 + mod CON puntos de golpe al principio de tu turno si estás por debajo del 50% de vida.']
    ]),

  mkSub('fighter_eldritch_knight', 'fighter', 'Caballero Arcano', 'Eldritch Knight', 3,
    'Entrelaza esgrima pesada con magia arcana de mago para defenderse con Escudo, potenciar ataques con trucos y teletransportarse.',
    [
      [3, 'Lanzamiento de Conjuros y Vínculo de Arma', 'Spellcasting', 'Lanzas conjuros de Mago (INT, progresión de tercio). Vinculas mágicamente hasta 2 armas para no ser desarmado e invocarlas a tu mano como acción adicional.'],
      [7, 'Magia de Guerra', 'War Magic', 'Cuando realizas la acción de Atacar puedes sustituir uno de tus ataques por el lanzamiento de un truco de mago.'],
      [10, 'Golpe Arcano (Eldritch Strike)', 'Eldritch Strike', 'Cuando impactas a una criatura con un ataque de arma, tiene desventaja en la siguiente tirada de salvación contra un conjuro que lances antes del final de tu próximo turno.'],
      [15, 'Carga Arcana', 'Arcane Charge', 'Al usar tu Acción Súbita te teletransportas hasta 30 pies a un espacio desocupado visible antes o después de la acción extra.'],
      [18, 'Magia de Guerra Mejorada', 'Improved War Magic', 'Puedes sustituir dos ataques de tu acción de Atacar por el lanzamiento de un conjuro de nivel 1 o nivel 2.']
    ]),

  mkSub('fighter_psi_warrior', 'fighter', 'Guerrero Psiónico', 'Psi Warrior', 3,
    'Canaliza energía telequinética psiónica en sus golpes, levita objetos o compañeros y desvía el daño con escudos mentales.',
    [
      [3, 'Poder Psiónico (Dados de Energía Psiónica)', 'Psionic Power', 'Reserva de Dados de Energía Psiónica (el doble de tu BC, 1d6-1d12): Campo Protector (reacción reduce daño en dado + INT), Golpe Psiónico (+dado + INT de daño psíquico extra) y Movimiento Telequinético (mueve objetos o aliados 30 pies).'],
      [7, 'Adepto Telequinético', 'Telekinetic Adept', 'Salto Psi (ganas velocidad de vuelo temporal igual al doble de velocidad por un turno) y Empuje Telequinético (derriba o empuja 10 pies al hacer Golpe Psiónico).'],
      [10, 'Mente Guardiana', 'Guarded Mind', 'Resistencia al daño psíquico y puedes gastar un dado psiónico para liberarte de inmediato de estados Hechizado o Asustado.'],
      [15, 'Baluarte de Fuerza', 'Bulwark of Force', 'Como acción adicional otorgas media cobertura (+2 CA/DES) durante 1 minuto a un grupo de aliados igual a tu mod INT.'],
      [18, 'Maestro Telequinético', 'Telekinetic Master', 'Lanzas Telequinesis gratis usando tu poder psiónico y puedes atacar con arma como acción adicional mientras la mantienes.']
    ]),

  mkSub('fighter_arcane_archer', 'fighter', 'Arquero Arcano', 'Arcane Archer', 3,
    'Arquero élfico o estudioso que imbuye flechas en el aire con explosiones arcanas, sombras cegadoras y disparos perseguidores.',
    [
      [3, 'Sabiduría de Arquero Arcano y Disparo Arcano', 'Arcane Shot', 'Competencia en Arcano o Naturaleza y el truco Prestidigitación o Druidismo. 2 usos/descanso corto de Disparo Arcano: Flecha Buscadora, Explosiva, Enredadora, Sombría, Destierro, etc.'],
      [7, 'Flecha Mágica y Disparo Curvo', 'Curving Shot', 'Todas tus flechas normales cuentan como mágicas. Si fallas un ataque a distancia puedes usar acción adicional para redirigir la flecha a otro enemigo a 60 pies.'],
      [10, 'Disparos adicionales y siempre listo', 'Ever-Ready Shot', 'Si inicias un combate sin usos de Disparo Arcano recuperas automáticamente 1 uso al tirar iniciativa.'],
      [15, 'Disparos Arcanos Supremos', 'Master Arcane Shot', 'El daño de todos tus Disparos Arcanos sube automáticamente a 4d6.']
    ]),

  mkSub('fighter_cavalier', 'fighter', 'Caballero Jinete', 'Cavalier', 3,
    'Protector blindado experto en lucha montada y control posicional que castiga a cualquier enemigo que ignore su guardia.',
    [
      [3, 'Nacido en la Silla y Marca Inquebrantable', 'Unwavering Mark', 'Ventaja contra desmontar y montar con solo 5 pies. Marcas enemigos golpeados cuerpo a cuerpo dándoles desventaja contra otros y atacándolos con ventaja + daño extra como acción adicional si dañan a un aliado.'],
      [7, 'Maniobra Guardiana', 'Warding Maneuver', 'Como reacción sumas 1d8 a la CA de un aliado (o propia) a 5 pies contra un ataque y le das resistencia al daño si aun así impacta.'],
      [10, 'Mantener la Línea', 'Hold the Line', 'Cualquier criatura que se mueva al menos 5 pies dentro de tu alcance provoca un ataque de oportunidad y reduces su velocidad a 0 si impactas.'],
      [15, 'Cargador Feroz y Defensor Vigilante', 'Vigilant Defender', 'Puedes derribar enemigos tras moverte 10 pies en línea recta. Desde nv 18 ganas una Reacción especial en el turno de CADA enemigo para ataques de oportunidad.']
    ]),

  mkSub('fighter_samurai', 'fighter', 'Samurái', 'Samurai', 3,
    'Guerrero disciplinado de voluntad férrea que se otorga ventaja instantánea a todos los ataques de un turno y resiste golpes letales.',
    [
      [3, 'Cortesano Elegante y Espíritu Combativo', 'Fighting Spirit', 'Competencia en Historia, Perspicacia, Persuasión o Actuación. 3/día como acción adicional ganas ventaja en todas tus tiradas de ataque este turno y +5 a +15 PG temporales.'],
      [7, 'Cortesano Elegante (Salvaciones Sabiduría)', 'Elegant Courtier', 'Sumas tu mod de SAB a pruebas de Persuasión y ganas competencia en tiradas de salvación de Sabiduría.'],
      [10, 'Espíritu Incansable', 'Tireless Spirit', 'Si tiras iniciativa sin usos de Espíritu Combativo recuperas 1 uso al momento.'],
      [15, 'Golpe Rápido (Rapid Strike) y Fuerza ante la Muerte', 'Rapid Strike', 'Puedes renunciar a la ventaja de un ataque para ganar un ataque adicional en ese turno; a nv 18 al caer a 0 PG puedes tomar un turno extra entero antes de caer inconsciente.']
    ]),

  mkSub('fighter_rune_knight', 'fighter', 'Caballero Rúnico', 'Rune Knight', 3,
    'Forjador de runas gigantes antiguas (Nube, Fuego, Escarcha, Colina, Piedra, Tormenta) en armas y armaduras para crecer a gigante.',
    [
      [3, 'Tallador de Runas y Poderío de Gigante', 'Giant\'s Might', 'Grabas runas mágicas con efectos pasivos y activos (Nube redirige ataques, Fuego inmoviliza con grilletes ardientes, Piedra encanta enemigos). Como acción adicional creces a tamaño Grande, ventaja en FUE y +1d6 por turno.'],
      [7, 'Escudo Rúnico', 'Runic Shield', 'Como reacción a 60 pies obligas a un atacante enemigo a repetir su tirada de ataque contra un aliado (PB usos/día).'],
      [10, 'Gran Estatura y Más Runas', 'Great Stature', 'Crecen tus pulgadas y Poderío de Gigante inflige +1d8 adicional.'],
      [15, 'Maestro de Runas y Coloso Rúnico', 'Master of Runes', 'Cada runa conocida se puede invocar dos veces por descanso corto; a nv 18 puedes crecer hasta tamaño Enorme y subir el daño extra a +1d10.']
    ]),

  mkSub('fighter_echo_knight', 'fighter', 'Caballero del Eco', 'Echo Knight', 3,
    'Manipulador de líneas temporales (Dunamancy) que proyecta un eco sombrío de una realidad alternativa para atacar y teletransportarse (Wildemount).',
    [
      [3, 'Manifestar Eco y Desatar Encarnación', 'Manifest Echo', 'Como acción adicional creas un Eco a 15 pies (móvil a 30 pies). Puedes intercambiar lugares con tu Eco (15 pies mov), atacar y realizar ataques de oportunidad desde su espacio, y hacer +1 ataque extra desde el Eco (CON usos/día).'],
      [7, 'Avatar del Eco', 'Echo Avatar', 'Puedes ver y oír a través de tu Eco hasta a 1000 pies de distancia para explorar sin riesgo.'],
      [10, 'Mártir Sombrio (Shadow Martyr)', 'Shadow Martyr', 'Como reacción haces que tu Eco intercepte un ataque dirigido contra cualquier aliado visible a 30 pies.'],
      [15, 'Reclamo de Potencial y Legión de Uno', 'Legion of One', 'Recuperas PG temporales cuando tu Eco es destruido y a nv 18 manifiestas hasta DOS Ecos simultáneos y recuperas usos al tirar iniciativa.']
    ]),

  mkSub('fighter_banneret', 'fighter', 'Caballero Dragón Púrpura (Abanderado)', 'Purple Dragon Knight (Banneret)', 3,
    'Comandante inspirador en el frente de batalla que extiende sus curaciones, Acciones Súbitas y salvaciones a sus compañeros de armas.',
    [
      [3, 'Grito de Reunión (Rallying Cry)', 'Rallying Cry', 'Al usar tu Tomar Aliento, hasta tres aliados a 60 pies que te oigan o vean recuperan tantos PG como tu nivel de guerrero.'],
      [7, 'Enviado Real', 'Royal Envoy', 'Competencia en Persuasión (o Pericia con el doble de bono si ya tenías competencia).'],
      [10, 'Oleada Inspiradora', 'Inspiring Surge', 'Al usar Acción Súbita puedes elegir a un aliado cercano para que realice un ataque cuerpo a cuerpo o a distancia con su reacción (2 aliados en nv 18).'],
      [15, 'Baluarte (Bulwark)', 'Bulwark', 'Al usar Indomable para repetir una salvación de INT, SAB o CAR permites a un aliado fallado repetirla también con el mismo bonificador.']
    ]),

  mkSub('fighter_gunslinger', 'fighter', 'Pistolero (Gunslinger)', 'Gunslinger', 3,
    'Experto armero e ingeniero balístico que fabrica armas de fuego únicas y ejecuta tiros de truco letales para desarmar o herir puntos vitales (Wikidot / Critical Role).',
    [
      [3, 'Armero y Tiro de Truco (Grit)', 'Deadeye / Trick Shots', 'Competencia con armas de fuego y herramientas de chapucero. Usas puntos de Temple (mod SAB, se recuperan con críticos o eliminaciones) para Disparos Letales (ventaja), Desarmadores, Incapacitantes o Penetrantes.'],
      [7, 'Desenfundado Rápido', 'Quickdraw', 'Sumas tu bonificador de competencia a las tiradas de Iniciativa y puedes guardar/sacar armas de fuego gratis en cada turno.'],
      [10, 'Reparación Rápida', 'Rapid Repair', 'Reparas cualquier arma de fuego atascada como acción adicional en combate sin perder tu turno.'],
      [15, 'Recarga Relámpago y Hemorragia', 'Lightning Reload / Hemorrhaging Critical', 'Recargas armas de fuego como acción adicional; desde nv 18 tus golpes críticos infligen la mitad del daño otra vez al final del siguiente turno enemigo.']
    ])
];

