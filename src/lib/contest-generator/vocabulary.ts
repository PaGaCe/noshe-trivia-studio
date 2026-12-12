import type { Difficulty } from "./model";

export type WordChain = { first: string; last: string; link: string };
export type AnagramEntry = { word: string; difficulty: Difficulty };
export type ProgressiveClue = { answer: string; clues: string[]; difficulty: Difficulty };

export const wordChains: WordChain[] = [
  { first: "Agua", last: "Lluvia", link: "Nube" },
  { first: "Sol", last: "Playa", link: "Arena" },
  { first: "Libro", last: "Clase", link: "Profesor" },
  { first: "Pan", last: "Horno", link: "Fuego" },
  { first: "Llave", last: "Casa", link: "Puerta" },
  { first: "Papel", last: "Carta", link: "Sobre" },
  { first: "Noche", last: "Cielo", link: "Luna" },
  { first: "Mar", last: "Viento", link: "Ola" },
  { first: "Hielo", last: "Verano", link: "Polo" },
  { first: "Zapato", last: "Correr", link: "Pie" },
  { first: "Música", last: "Oído", link: "Nota" },
  { first: "Tren", last: "Metal", link: "Vía" },
  { first: "Flor", last: "Abeja", link: "Miel" },
  { first: "Rey", last: "Tablero", link: "Torre" },
  { first: "Vela", last: "Noche", link: "Cera" },
  { first: "Río", last: "Mar", link: "Delta" },
  { first: "Café", last: "Mañana", link: "Taza" },
  { first: "Cuerda", last: "Música", link: "Guitarra" },
  { first: "Fruta", last: "Sidra", link: "Manzana" },
  { first: "Espejo", last: "Agua", link: "Reflejo" },
  { first: "Nieve", last: "Montaña", link: "Pico" },
  { first: "Campo", last: "Balón", link: "Fútbol" },
  { first: "Diente", last: "Hada", link: "Ratón" },
  { first: "Sombra", last: "Lámpara", link: "Luz" },
  { first: "Bosque", last: "Papel", link: "Madera" },
  { first: "Semilla", last: "Fruto", link: "Árbol" },
  { first: "Pluma", last: "Cielo", link: "Pájaro" },
  { first: "Aceite", last: "Ensalada", link: "Oliva" },
  { first: "Rueda", last: "Carretera", link: "Coche" },
  { first: "Pizarra", last: "Alumno", link: "Clase" },
  { first: "Martillo", last: "Muro", link: "Clavo" },
  { first: "Aguja", last: "Tela", link: "Hilo" },
  { first: "Receta", last: "Harina", link: "Pastel" },
  { first: "Llama", last: "Oscuridad", link: "Vela" },
  { first: "Sal", last: "Cocina", link: "Sartén" },
  { first: "Raíz", last: "Sombra", link: "Copa" },
  { first: "Lana", last: "Invierno", link: "Bufanda" },
  { first: "Moneda", last: "Deseo", link: "Fuente" },
  { first: "Ancla", last: "Puerto", link: "Barco" },
  { first: "Mapa", last: "Oro", link: "Tesoro" },
  { first: "Tijera", last: "Pelo", link: "Corte" },
  { first: "Pincel", last: "Lienzo", link: "Cuadro" },
  { first: "Brasa", last: "Jardín", link: "Carbón" },
  { first: "Sirena", last: "Ambulancia", link: "Urgencia" },
  { first: "Lupa", last: "Crimen", link: "Pista" },
  { first: "Cámara", last: "Recuerdo", link: "Foto" },
  { first: "Tijera", last: "Regalo", link: "Cinta" },
  { first: "Nido", last: "Primavera", link: "Huevo" },
  { first: "Arena", last: "Reloj", link: "Tiempo" },
  { first: "Pista", last: "Avión", link: "Vuelo" },
];

export const anagrams: AnagramEntry[] = [
  { word: "Estrella", difficulty: "easy" },
  { word: "Montaña", difficulty: "easy" },
  { word: "Guitarra", difficulty: "easy" },
  { word: "Chocolate", difficulty: "easy" },
  { word: "Mariposa", difficulty: "easy" },
  { word: "Teléfono", difficulty: "easy" },
  { word: "Campana", difficulty: "easy" },
  { word: "Naranja", difficulty: "easy" },
  { word: "Paloma", difficulty: "easy" },
  { word: "Tomate", difficulty: "easy" },
  { word: "Cocodrilo", difficulty: "medium" },
  { word: "Elefante", difficulty: "medium" },
  { word: "Semáforo", difficulty: "medium" },
  { word: "Almohada", difficulty: "medium" },
  { word: "Escorpión", difficulty: "medium" },
  { word: "Caramelo", difficulty: "medium" },
  { word: "Volcán", difficulty: "medium" },
  { word: "Brújula", difficulty: "medium" },
  { word: "Paraguas", difficulty: "medium" },
  { word: "Cangrejo", difficulty: "medium" },
  { word: "Zapato", difficulty: "medium" },
  { word: "Espejo", difficulty: "medium" },
  { word: "Tijera", difficulty: "medium" },
  { word: "Tesoro", difficulty: "medium" },
  { word: "Cremallera", difficulty: "hard" },
  { word: "Murciélago", difficulty: "hard" },
  { word: "Archipiélago", difficulty: "hard" },
  { word: "Hipopótamo", difficulty: "hard" },
  { word: "Quirófano", difficulty: "hard" },
  { word: "Rascacielos", difficulty: "hard" },
  { word: "Crucigrama", difficulty: "hard" },
  { word: "Estetoscopio", difficulty: "hard" },
  { word: "Ferrocarril", difficulty: "hard" },
  { word: "Constelación", difficulty: "hard" },
  { word: "Enciclopedia", difficulty: "hard" },
  { word: "Trabalenguas", difficulty: "hard" },
];

export const progressiveClues: ProgressiveClue[] = [
  {
    answer: "La Torre Eiffel",
    clues: ["Se inauguró en 1889 para una exposición universal.", "Tiene más de 300 metros de altura.", "Está en la orilla de un famoso río europeo.", "Es el monumento más visitado de París."],
    difficulty: "easy",
  },
  {
    answer: "El piano",
    clues: ["Se inventó en Italia a principios del siglo XVIII.", "Tiene teclas blancas y negras.", "Beethoven y Mozart lo tocaban.", "Es un instrumento de cuerda percutida con teclado."],
    difficulty: "easy",
  },
  {
    answer: "El Amazonas",
    clues: ["Atraviesa varios países de Sudamérica.", "Es el más caudaloso del mundo.", "Su cuenca contiene la mayor selva tropical.", "Nace en Perú y desemboca en el Atlántico."],
    difficulty: "medium",
  },
  {
    answer: "Leonardo da Vinci",
    clues: ["Nació en Italia en el siglo XV.", "Diseñó máquinas voladoras siglos antes de los aviones.", "Pintó la Última Cena en Milán.", "Es el autor de la Mona Lisa."],
    difficulty: "medium",
  },
  {
    answer: "El ajedrez",
    clues: ["Se originó en la India hace más de mil años.", "Se juega en un tablero de 64 casillas.", "El objetivo es dar jaque mate.", "Tiene piezas como la torre, el alfil y el caballo."],
    difficulty: "easy",
  },
  {
    answer: "Marie Curie",
    clues: ["Nació en Polonia en 1867.", "Fue la primera persona en ganar dos premios Nobel.", "Investigó la radiactividad junto a su marido.", "Descubrió el polonio y el radio."],
    difficulty: "hard",
  },
  {
    answer: "El Coliseo de Roma",
    clues: ["Se construyó en el siglo I después de Cristo.", "Podía albergar a más de 50 000 espectadores.", "Es una de las siete maravillas del mundo moderno.", "Los gladiadores luchaban en su arena."],
    difficulty: "medium",
  },
  {
    answer: "El chocolate",
    clues: ["Los aztecas lo preparaban como bebida amarga.", "Los españoles lo llevaron a Europa en el siglo XVI.", "Suiza y Bélgica son famosas por su producción.", "Se obtiene del cacao y se consume como tableta o bebida."],
    difficulty: "easy",
  },
  {
    answer: "Miguel de Cervantes",
    clues: ["Nació en Alcalá de Henares en 1547.", "Participó en la batalla de Lepanto.", "Le llamaban el Manco de Lepanto.", "Escribió Don Quijote de la Mancha."],
    difficulty: "medium",
  },
  {
    answer: "La Gran Muralla China",
    clues: ["Su construcción duró más de dos mil años.", "Mide miles de kilómetros de longitud.", "Se construyó para defenderse de invasiones del norte.", "Es visible desde la órbita terrestre baja."],
    difficulty: "easy",
  },
  {
    answer: "Cleopatra",
    clues: ["Fue la última gobernante de una dinastía fundada por un general de Alejandro Magno.", "Hablaba nueve idiomas.", "Tuvo una relación con Julio César y Marco Antonio.", "Fue la última reina del antiguo Egipto."],
    difficulty: "hard",
  },
  {
    answer: "El telescopio",
    clues: ["Se inventó en los Países Bajos a principios del siglo XVII.", "Galileo lo perfeccionó para observar el cielo.", "Con él se descubrieron las lunas de Júpiter.", "Sirve para ver objetos muy lejanos más grandes."],
    difficulty: "medium",
  },
  {
    answer: "Frida Kahlo",
    clues: ["Sufrió un grave accidente de autobús siendo joven.", "Se casó con otro artista famoso de su país.", "Muchas de sus obras son autorretratos.", "Fue una pintora mexicana del siglo XX."],
    difficulty: "medium",
  },
  {
    answer: "El Nilo",
    clues: ["Desde la antigüedad sus crecidas regulaban la agricultura.", "Tiene una longitud de más de 6 000 kilómetros.", "Desemboca en el Mediterráneo formando un gran delta.", "Es el río más largo de África."],
    difficulty: "medium",
  },
  {
    answer: "Wolfgang Amadeus Mozart",
    clues: ["Empezó a componer a los cinco años.", "Nació en Salzburgo en 1756.", "Compuso más de 600 obras antes de morir con 35 años.", "Es uno de los compositores más célebres de la música clásica."],
    difficulty: "hard",
  },
  {
    answer: "La brújula",
    clues: ["Los chinos la usaban ya en el siglo XI.", "Funciona gracias al campo magnético de la Tierra.", "Su aguja siempre señala la misma dirección.", "Es un instrumento que indica el norte."],
    difficulty: "easy",
  },
  {
    answer: "Machu Picchu",
    clues: ["Fue construida en el siglo XV por los incas.", "Está a más de 2 400 metros de altitud.", "Fue redescubierta por Hiram Bingham en 1911.", "Es una ciudadela en las montañas de Perú."],
    difficulty: "medium",
  },
  {
    answer: "Albert Einstein",
    clues: ["De joven le costaba encontrar trabajo como profesor.", "Publicó su teoría más famosa en 1905.", "Recibió el Nobel de Física, pero no por la relatividad.", "Formuló la ecuación E = mc²."],
    difficulty: "hard",
  },
  {
    answer: "La patata",
    clues: ["Llegó a Europa desde América en el siglo XVI.", "Al principio la gente desconfiaba de ella.", "Irlanda sufrió una gran hambruna cuando se perdió su cosecha.", "Es un tubérculo que se cultiva en todo el mundo."],
    difficulty: "easy",
  },
  {
    answer: "Los Juegos Olímpicos",
    clues: ["Se celebraban cada cuatro años en la antigua Grecia.", "Se suspendieron durante más de mil quinientos años.", "Volvieron en 1896 en Atenas.", "Son la mayor competición deportiva del mundo."],
    difficulty: "easy",
  },
  {
    answer: "Nikola Tesla",
    clues: ["Nació en el Imperio austrohúngaro en 1856.", "Rivalizó con Thomas Edison por el sistema eléctrico.", "Defendió la corriente alterna frente a la continua.", "Su apellido da nombre a una unidad de campo magnético."],
    difficulty: "hard",
  },
  {
    answer: "La imprenta",
    clues: ["Transformó la cultura europea en el siglo XV.", "Permitió producir libros mucho más rápido.", "Su inventor era un orfebre de Maguncia.", "Gutenberg la creó usando tipos móviles de metal."],
    difficulty: "medium",
  },
  {
    answer: "El Everest",
    clues: ["Fue escalado por primera vez en 1953.", "Está en la frontera entre Nepal y el Tíbet.", "Tiene 8 849 metros de altitud.", "Es la montaña más alta del mundo."],
    difficulty: "easy",
  },
  {
    answer: "Pablo Picasso",
    clues: ["Nació en Málaga en 1881.", "Fundó el cubismo junto a Georges Braque.", "Pintó el Guernica como protesta contra un bombardeo.", "Es uno de los artistas más influyentes del siglo XX."],
    difficulty: "medium",
  },
];

export const movieTitles = [
  "Titanic", "El Rey León", "Toy Story", "Harry Potter",
  "Star Wars", "Jurassic Park", "El Padrino", "Forrest Gump",
  "Matrix", "Indiana Jones", "Regreso al futuro", "El Señor de los Anillos",
  "Piratas del Caribe", "Frozen", "Buscando a Nemo", "Shrek",
  "Batman", "Spider-Man", "Los Vengadores", "Gladiator",
  "Rocky", "E.T.", "Tiburón", "Grease",
  "Coco", "Up", "Ratatouille", "Aladdín",
  "Tarzán", "Dumbo", "Bambi", "Cenicienta",
  "Peter Pan", "Mulan", "Hércules", "Pocahontas",
  "Robin Hood", "Fantasía", "Blancanieves", "Pinocho",
];

export type RareWord = { word: string; definition: string; difficulty: Difficulty };

export const rareWords: RareWord[] = [
  { word: "Petricor", definition: "Olor que produce la lluvia al caer sobre tierra seca.", difficulty: "easy" },
  { word: "Serendipia", definition: "Hallazgo valioso que se produce de manera accidental.", difficulty: "easy" },
  { word: "Resiliencia", definition: "Capacidad de adaptarse y recuperarse ante la adversidad.", difficulty: "easy" },
  { word: "Efímero", definition: "Que dura muy poco tiempo.", difficulty: "easy" },
  { word: "Nostalgia", definition: "Tristeza melancólica al recordar algo pasado.", difficulty: "easy" },
  { word: "Empatía", definition: "Capacidad de ponerse en el lugar de otra persona.", difficulty: "easy" },
  { word: "Acendrado", definition: "Puro, depurado, sin mancha ni defecto.", difficulty: "medium" },
  { word: "Sempiterno", definition: "Que durará siempre, que no tendrá fin.", difficulty: "medium" },
  { word: "Baladí", definition: "De poca importancia, insignificante.", difficulty: "medium" },
  { word: "Lóbrego", definition: "Oscuro, sombrío, que causa tristeza.", difficulty: "medium" },
  { word: "Ataraxia", definition: "Estado de serenidad y ausencia de turbación.", difficulty: "medium" },
  { word: "Sibilino", definition: "Misterioso, oscuro, con intención oculta.", difficulty: "medium" },
  { word: "Epifanía", definition: "Momento de comprensión súbita o revelación.", difficulty: "medium" },
  { word: "Idiosincrasia", definition: "Rasgos distintivos del carácter de una persona o pueblo.", difficulty: "medium" },
  { word: "Próvido", definition: "Previsor, que se adelanta a las necesidades futuras.", difficulty: "hard" },
  { word: "Acrisolado", definition: "Probado y purificado, de virtud intachable.", difficulty: "hard" },
  { word: "Nictálope", definition: "Que ve mejor de noche o con poca luz que de día.", difficulty: "hard" },
  { word: "Jitanjáfora", definition: "Enunciado sin sentido cuyo valor está en la sonoridad.", difficulty: "hard" },
  { word: "Mendaz", definition: "Que miente o contiene mentira.", difficulty: "hard" },
  { word: "Vesania", definition: "Locura, demencia, furia extrema.", difficulty: "hard" },
  { word: "Pogonofobia", definition: "Miedo o aversión irracional a las barbas.", difficulty: "hard" },
  { word: "Ultracrepidario", definition: "Persona que opina sobre lo que no sabe.", difficulty: "hard" },
  { word: "Aprisco", definition: "Lugar cercado donde se recoge el ganado.", difficulty: "hard" },
  { word: "Cáfila", definition: "Grupo numeroso de personas o animales en fila.", difficulty: "hard" },
];

export type MovieEmoji = { emojis: string; title: string; difficulty: Difficulty };

export const movieEmojis: MovieEmoji[] = [
  { emojis: "🦁👑", title: "El Rey León", difficulty: "easy" },
  { emojis: "🧊🚢💔", title: "Titanic", difficulty: "easy" },
  { emojis: "🧸🚀🌍", title: "Toy Story", difficulty: "easy" },
  { emojis: "⚡🧙‍♂️🏰", title: "Harry Potter", difficulty: "easy" },
  { emojis: "🐠🔍🌊", title: "Buscando a Nemo", difficulty: "easy" },
  { emojis: "❄️👸⛄", title: "Frozen", difficulty: "easy" },
  { emojis: "🕷️🦸‍♂️🏙️", title: "Spider-Man", difficulty: "easy" },
  { emojis: "🏴‍☠️🚢💀", title: "Piratas del Caribe", difficulty: "easy" },
  { emojis: "🦖🏝️⚡", title: "Jurassic Park", difficulty: "easy" },
  { emojis: "⭐⚔️🌌", title: "Star Wars", difficulty: "easy" },
  { emojis: "🧟‍♂️🌍🔫", title: "Guerra mundial Z", difficulty: "medium" },
  { emojis: "🐉👧🛤️", title: "El viaje de Chihiro", difficulty: "medium" },
  { emojis: "🧪💊🔴🔵", title: "Matrix", difficulty: "medium" },
  { emojis: "👽📞🏠🚲", title: "E.T.", difficulty: "medium" },
  { emojis: "🏃‍♂️🍫🪶", title: "Forrest Gump", difficulty: "medium" },
  { emojis: "🐀👨‍🍳🇫🇷", title: "Ratatouille", difficulty: "medium" },
  { emojis: "🤖❤️🌱", title: "WALL-E", difficulty: "medium" },
  { emojis: "🏠🎈👴", title: "Up", difficulty: "medium" },
  { emojis: "🧛‍♂️🩸🏰", title: "Drácula", difficulty: "medium" },
  { emojis: "🦈🏖️😱", title: "Tiburón", difficulty: "medium" },
  { emojis: "🏍️✈️🕶️", title: "Top Gun", difficulty: "medium" },
  { emojis: "🥊🏆🇺🇸", title: "Rocky", difficulty: "medium" },
  { emojis: "🧙‍♂️💍🌋", title: "El Señor de los Anillos", difficulty: "medium" },
  { emojis: "🤠🐍🏛️", title: "Indiana Jones", difficulty: "medium" },
  { emojis: "🐒👑🌴", title: "Tarzán", difficulty: "hard" },
  { emojis: "🐘🎪✈️", title: "Dumbo", difficulty: "hard" },
  { emojis: "🌹🐺🏰", title: "La Bella y la Bestia", difficulty: "hard" },
  { emojis: "🧞‍♂️🏜️🕌", title: "Aladdín", difficulty: "hard" },
  { emojis: "🎭👻🎵", title: "El fantasma de la ópera", difficulty: "hard" },
  { emojis: "🧪🦎🟢", title: "Monstruos University", difficulty: "hard" },
  { emojis: "🏎️⚡🏁", title: "Cars", difficulty: "hard" },
  { emojis: "🐼🥋🐍", title: "Kung Fu Panda", difficulty: "hard" },
  { emojis: "💀🎸🇲🇽", title: "Coco", difficulty: "hard" },
  { emojis: "🧜‍♀️🏰🌊", title: "La Sirenita", difficulty: "hard" },
];

export type MovieTitle = { latinoamericano: string; espanol: string; difficulty: Difficulty };

export const movieTitlePairs: MovieTitle[] = [
  { latinoamericano: "Rápidos y furiosos", espanol: "A todo gas", difficulty: "easy" },
  { latinoamericano: "Intensa-mente", espanol: "Del revés", difficulty: "easy" },
  { latinoamericano: "Moana", espanol: "Vaiana", difficulty: "easy" },
  { latinoamericano: "Zootopia", espanol: "Zootrópolis", difficulty: "medium" },
  { latinoamericano: "Enredados", espanol: "Rapunzel", difficulty: "easy" },
  { latinoamericano: "Mi villano favorito", espanol: "Gru, mi villano favorito", difficulty: "easy" },
  { latinoamericano: "Ralph el demoledor", espanol: "¡Rompe Ralph!", difficulty: "medium" },
  { latinoamericano: "Monsters Inc.", espanol: "Monstruos, S.A.", difficulty: "medium" },
  { latinoamericano: "Lluvia de hamburguesas", espanol: "Bienvenidos a Bellolandia", difficulty: "medium" },
  { latinoamericano: "Valiente", espanol: "Brave (Indomable)", difficulty: "medium" },
  { latinoamericano: "Un amigo para Frank", espanol: "Robot & Frank", difficulty: "hard" },
  { latinoamericano: "El hombre araña", espanol: "Spider-Man", difficulty: "easy" },
  { latinoamericano: "Un gran dinosaurio", espanol: "El viaje de Arlo", difficulty: "hard" },
  { latinoamericano: "Frozen 2", espanol: "Frozen 2: El secreto de Arendelle", difficulty: "medium" },
  { latinoamericano: "Elementos", espanol: "Elemental", difficulty: "medium" },
  { latinoamericano: "Intensamente 2", espanol: "Del revés 2", difficulty: "medium" },
  { latinoamericano: "Cars: una aventura sobre ruedas", espanol: "Cars", difficulty: "easy" },
  { latinoamericano: "Los súper héroes", espanol: "Los increíbles", difficulty: "medium" },
  { latinoamericano: "Toy Story 2: los juguetes vuelven a la carga", espanol: "Toy Story 2", difficulty: "easy" },
  { latinoamericano: "Aviones", espanol: "Aviones (Planes)", difficulty: "medium" },
  { latinoamericano: "Metegol", espanol: "Futbolín", difficulty: "hard" },
  { latinoamericano: "Lluvia de albóndigas", espanol: "Bienvenidos a Bellolandia 2", difficulty: "hard" },
  { latinoamericano: "Escuadrón suicida", espanol: "El escuadrón suicida", difficulty: "medium" },
  { latinoamericano: "La era del hielo", espanol: "Ice Age", difficulty: "easy" },
  { latinoamericano: "Hora de aventura", espanol: "Hora de aventuras", difficulty: "easy" },
  { latinoamericano: "Wifi Ralph", espanol: "Ralph rompe Internet", difficulty: "hard" },
  { latinoamericano: "Operación regalo", espanol: "Arthur Christmas", difficulty: "hard" },
  { latinoamericano: "Hotel Transylvania", espanol: "Hotel Transilvania", difficulty: "easy" },
  { latinoamericano: "Up: una aventura de altura", espanol: "Up", difficulty: "easy" },
  { latinoamericano: "Kung Fu Panda: el guerrero dragón", espanol: "Kung Fu Panda", difficulty: "easy" },
];

export type FakeNewsSet = { headlines: [string, string, string, string]; fake: 0 | 1 | 2 | 3; difficulty: Difficulty };

export const fakeNewsSets: FakeNewsSet[] = [
  { headlines: ["España aprobó la jornada laboral de 37,5 horas semanales", "Japón tiene más de 6.800 islas", "Un pulpo tiene tres corazones", "Australia perdió una guerra contra los emús y ganó"], fake: 3, difficulty: "easy" },
  { headlines: ["La Gran Muralla China se ve desde la Luna a simple vista", "El corazón de un camarón está en su cabeza", "Los flamencos nacen blancos y se vuelven rosas por su dieta", "Hay más árboles en la Tierra que estrellas en la Vía Láctea"], fake: 0, difficulty: "easy" },
  { headlines: ["Un rayo puede alcanzar los 30.000 grados Celsius", "Las vacas tienen mejores amigas y se estresan si las separan", "El inventor de la bombilla fue Thomas Edison", "Los delfines duermen con un ojo abierto"], fake: 2, difficulty: "medium" },
  { headlines: ["Cleopatra vivió más cerca de la invención del iPhone que de la construcción de las pirámides", "Suecia importa basura de otros países para generar energía", "La miel nunca caduca: se ha encontrado miel comestible en tumbas egipcias", "Napoleón era muy bajo para su época"], fake: 3, difficulty: "medium" },
  { headlines: ["Oxford es más antigua que el Imperio azteca", "Las zanahorias siempre han sido naranjas", "Un grupo de flamencos se llama flamboyance en inglés", "Los koalas tienen huellas dactilares casi idénticas a las humanas"], fake: 1, difficulty: "medium" },
  { headlines: ["En Finlandia existe un campeonato mundial de llevar a tu pareja a cuestas", "La Torre Eiffel fue diseñada originalmente para Barcelona", "Los caballitos de mar machos son los que se quedan embarazados", "Rusia vendió Alaska a Estados Unidos por 7,2 millones de dólares"], fake: 1, difficulty: "hard" },
  { headlines: ["En Noruega hay un pueblo llamado Hell (Infierno) que se congela en invierno", "Un plátano es una baya y una fresa no lo es, botánicamente", "Los tiburones existían antes que los árboles", "El cerebro humano consume el 50% de la energía del cuerpo"], fake: 3, difficulty: "hard" },
  { headlines: ["En Japón hay más mascotas que niños menores de 15 años", "El WiFi fue inventado en Australia", "Venus gira en sentido contrario al de los demás planetas", "El agua caliente se congela más lento que la fría siempre"], fake: 3, difficulty: "hard" },
  { headlines: ["Islandia no tiene ejército", "Las hormigas no duermen nunca", "Hay un hotel en Suecia hecho enteramente de hielo que se reconstruye cada año", "Plutón fue descubierto en 1930 y aún no ha completado una órbita alrededor del Sol"], fake: 1, difficulty: "medium" },
  { headlines: ["En Suiza es ilegal tener una sola cobaya porque se considera crueldad animal", "Los tomates fueron considerados venenosos en Europa hasta el siglo XVIII", "El nombre completo de Picasso tiene 23 palabras", "El primer emoji fue creado en Japón en 2007"], fake: 3, difficulty: "medium" },
  { headlines: ["Las nutrias se agarran de las manos al dormir para no separarse", "Se tardan 8 minutos en llegar a Marte a la velocidad de la luz", "El país más pequeño del mundo es el Vaticano", "Hay un lago en Australia que es naturalmente rosa"], fake: 1, difficulty: "easy" },
  { headlines: ["Un día en Venus dura más que un año en Venus", "Los elefantes son los únicos animales que no pueden saltar", "El Amazonas es el río más largo del mundo", "El inventor de las Pringles está enterrado en un tubo de Pringles"], fake: 2, difficulty: "easy" },
];

export type TriviaQuestion = { question: string; answer: string; aliases?: string[]; difficulty: Difficulty };

export const cultureQuestions: TriviaQuestion[] = [
  { question: "¿En qué ciudad se encuentra el museo del Louvre?", answer: "París", difficulty: "easy" },
  { question: "¿Quién pintó el Guernica?", answer: "Picasso", aliases: ["Pablo Picasso"], difficulty: "easy" },
  { question: "¿Cuál es el océano más grande del mundo?", answer: "Pacífico", aliases: ["Océano Pacífico"], difficulty: "easy" },
  { question: "¿En qué año cayó el Muro de Berlín?", answer: "1989", difficulty: "easy" },
  { question: "¿Cuál es el planeta más grande del sistema solar?", answer: "Júpiter", difficulty: "easy" },
  { question: "¿Qué gas respiramos principalmente?", answer: "Nitrógeno", difficulty: "medium" },
  { question: "¿Quién escribió Cien años de soledad?", answer: "Gabriel García Márquez", aliases: ["García Márquez", "Gabo"], difficulty: "medium" },
  { question: "¿En qué país se encuentra Machu Picchu?", answer: "Perú", difficulty: "easy" },
  { question: "¿Cuántos huesos tiene el cuerpo humano adulto?", answer: "206", difficulty: "medium" },
  { question: "¿Quién compuso Las cuatro estaciones?", answer: "Vivaldi", aliases: ["Antonio Vivaldi"], difficulty: "medium" },
  { question: "¿Cuál es el metal más abundante en la corteza terrestre?", answer: "Aluminio", difficulty: "hard" },
  { question: "¿En qué año se fundó la ONU?", answer: "1945", difficulty: "medium" },
  { question: "¿Qué inventor patentó el teléfono?", answer: "Alexander Graham Bell", aliases: ["Graham Bell", "Bell"], difficulty: "medium" },
  { question: "¿Cuál es el río más largo de Europa?", answer: "Volga", difficulty: "hard" },
  { question: "¿Quién formuló la teoría de la evolución por selección natural?", answer: "Darwin", aliases: ["Charles Darwin"], difficulty: "medium" },
  { question: "¿Cuántas sinfonías compuso Beethoven?", answer: "9", aliases: ["Nueve"], difficulty: "hard" },
  { question: "¿Qué vitamina produce el cuerpo al exponerse al sol?", answer: "Vitamina D", aliases: ["D"], difficulty: "medium" },
  { question: "¿En qué ciudad se celebraron los primeros Juegos Olímpicos modernos?", answer: "Atenas", difficulty: "medium" },
  { question: "¿Cuál es el animal terrestre más rápido?", answer: "Guepardo", aliases: ["Cheetah"], difficulty: "easy" },
  { question: "¿Qué país tiene forma de bota?", answer: "Italia", difficulty: "easy" },
  { question: "¿Quién fue el primer ser humano en pisar la Luna?", answer: "Neil Armstrong", aliases: ["Armstrong"], difficulty: "easy" },
  { question: "¿En qué siglo se descubrió América?", answer: "XV", aliases: ["Siglo XV", "15"], difficulty: "easy" },
  { question: "¿Cuál es la capital de Canadá?", answer: "Ottawa", difficulty: "hard" },
  { question: "¿Qué instrumento tocaba Miles Davis?", answer: "Trompeta", difficulty: "hard" },
];

export const logicPuzzles: TriviaQuestion[] = [
  { question: "Un pastor tiene 15 ovejas. Se le mueren todas menos 9. ¿Cuántas le quedan?", answer: "9", aliases: ["Nueve"], difficulty: "easy" },
  { question: "¿Qué pesa más, un kilo de plumas o un kilo de hierro?", answer: "Pesan igual", aliases: ["Lo mismo", "Igual", "Pesan lo mismo"], difficulty: "easy" },
  { question: "Si un médico te da 3 pastillas y te dice que tomes una cada media hora, ¿en cuánto tiempo se acaban?", answer: "1 hora", aliases: ["Una hora", "60 minutos"], difficulty: "easy" },
  { question: "¿Cuántos meses del año tienen 28 días?", answer: "12", aliases: ["Todos", "Doce"], difficulty: "easy" },
  { question: "Un avión se estrella justo en la frontera entre España y Francia. ¿Dónde entierran a los supervivientes?", answer: "No se entierra a los supervivientes", aliases: ["En ningún sitio", "A los supervivientes no se les entierra", "No se entierran"], difficulty: "easy" },
  { question: "Si tienes una cerilla y entras en una habitación con una vela, una estufa y una chimenea, ¿qué enciendes primero?", answer: "La cerilla", difficulty: "medium" },
  { question: "El padre de María tiene 5 hijas: Nana, Nene, Nini, Nono... ¿Cómo se llama la quinta?", answer: "María", difficulty: "medium" },
  { question: "Un ladrillo pesa un kilo más medio ladrillo. ¿Cuánto pesa el ladrillo?", answer: "2 kilos", aliases: ["2", "Dos kilos", "Dos"], difficulty: "medium" },
  { question: "¿Qué hay en diciembre que no hay en ningún otro mes?", answer: "La letra D", aliases: ["La d", "D"], difficulty: "medium" },
  { question: "Si un tren eléctrico va de norte a sur, ¿hacia dónde va el humo?", answer: "No tiene humo", aliases: ["No hay humo", "Los trenes eléctricos no echan humo"], difficulty: "easy" },
  { question: "Dos padres y dos hijos van a pescar. Cada uno pesca un pez, pero solo traen tres. ¿Cómo es posible?", answer: "Son abuelo, padre e hijo", aliases: ["Son tres personas", "Abuelo padre e hijo"], difficulty: "medium" },
  { question: "¿Cuántas veces se puede restar 5 de 25?", answer: "Una vez", aliases: ["Una", "1"], difficulty: "hard" },
  { question: "Si un reloj tarda 5 segundos en dar 6 campanadas, ¿cuánto tarda en dar 12?", answer: "11 segundos", aliases: ["11"], difficulty: "hard" },
  { question: "Tres gatos cazan tres ratones en tres minutos. ¿Cuántos gatos hacen falta para cazar 100 ratones en 100 minutos?", answer: "3", aliases: ["Tres"], difficulty: "hard" },
  { question: "¿Qué animal camina con las patas en la cabeza?", answer: "El piojo", aliases: ["Piojo", "Un piojo"], difficulty: "medium" },
  { question: "¿Qué tiene cabeza y cola pero no tiene cuerpo?", answer: "Una moneda", aliases: ["Moneda", "La moneda"], difficulty: "medium" },
];

export type RebusEntry = { display: string; answer: string; difficulty: Difficulty };

export const rebuses: RebusEntry[] = [
  { display: "ES ANTE ANTE ANTE", answer: "Estresante", difficulty: "easy" },
  { display: "CULO\nMAS\nCULO", answer: "Acumular", difficulty: "medium" },
  { display: "ANDO → R → ANDO", answer: "Rondando", difficulty: "medium" },
  { display: "PAN 🔻 ÓN", answer: "Pantalón", difficulty: "easy" },
  { display: "⬛ MA ⬛ MA ⬛ MA", answer: "Panorama", difficulty: "hard" },
  { display: "CO + 🌭", answer: "Cocinar", difficulty: "medium" },
  { display: "CARA COL", answer: "Caracol", difficulty: "easy" },
  { display: "BRÓCOLI - COL + ÚJ + ULA", answer: "Brújula", difficulty: "hard" },
  { display: "⬇️ CARGA", answer: "Descarga", difficulty: "easy" },
  { display: "CAMPA → MENTO", answer: "Campamento", difficulty: "easy" },
  { display: "PEZ + ADI + LLA", answer: "Pesadilla", difficulty: "medium" },
  { display: "CONTRA + ⌚", answer: "Contratiempo", difficulty: "medium" },
  { display: "🐟 → CADO", answer: "Pescado", difficulty: "easy" },
  { display: "TELE + 📞", answer: "Teléfono", difficulty: "easy" },
  { display: "🌊 + PITAL", answer: "Hospital", difficulty: "medium" },
  { display: "🏠 ARIO", answer: "Domiciliario", difficulty: "hard" },
  { display: "SUPER + 🦸‍♂️", answer: "Superhéroe", difficulty: "easy" },
  { display: "🎵 + LOCO", answer: "Soliloquio", difficulty: "hard" },
  { display: "🧪 + TURA", answer: "Cultura", difficulty: "medium" },
  { display: "🔑 + DADO", answer: "Cuidado", difficulty: "medium" },
];

export type MatchingPairSet = {
  letters: { A: string; B: string; C: string; D: string; E: string };
  numbers: { "1": string; "2": string; "3": string; "4": string; "5": string };
  pairs: { A: string; B: string; C: string; D: string; E: string };
  difficulty: Difficulty;
};

export const matchingPairSets: MatchingPairSet[] = [
  {
    letters: { A: "España", B: "Francia", C: "Italia", D: "Alemania", E: "Portugal" },
    numbers: { "1": "Madrid", "2": "París", "3": "Roma", "4": "Berlín", "5": "Lisboa" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "easy",
  },
  {
    letters: { A: "Japón", B: "Brasil", C: "Egipto", D: "Australia", E: "Canadá" },
    numbers: { "1": "Tokio", "2": "Brasilia", "3": "El Cairo", "4": "Canberra", "5": "Ottawa" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "medium",
  },
  {
    letters: { A: "Suiza", B: "Tailandia", C: "Argentina", D: "Kenia", E: "Noruega" },
    numbers: { "1": "Berna", "2": "Bangkok", "3": "Buenos Aires", "4": "Nairobi", "5": "Oslo" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "hard",
  },
  {
    letters: { A: "Cervantes", B: "Shakespeare", C: "Tolkien", D: "García Márquez", E: "Victor Hugo" },
    numbers: { "1": "Don Quijote", "2": "Hamlet", "3": "El Hobbit", "4": "Cien años de soledad", "5": "Los miserables" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "easy",
  },
  {
    letters: { A: "Beethoven", B: "Mozart", C: "Vivaldi", D: "Tchaikovsky", E: "Bach" },
    numbers: { "1": "Para Elisa", "2": "La flauta mágica", "3": "Las cuatro estaciones", "4": "El lago de los cisnes", "5": "Tocata y fuga" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "medium",
  },
  {
    letters: { A: "Picasso", B: "Van Gogh", C: "Da Vinci", D: "Dalí", E: "Munch" },
    numbers: { "1": "Guernica", "2": "La noche estrellada", "3": "La Mona Lisa", "4": "La persistencia de la memoria", "5": "El grito" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "easy",
  },
  {
    letters: { A: "Corazón", B: "Pulmones", C: "Hígado", D: "Riñones", E: "Cerebro" },
    numbers: { "1": "Bombear sangre", "2": "Respirar", "3": "Filtrar toxinas", "4": "Producir orina", "5": "Pensar" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "easy",
  },
  {
    letters: { A: "Oro", B: "Plata", C: "Hierro", D: "Cobre", E: "Mercurio" },
    numbers: { "1": "Au", "2": "Ag", "3": "Fe", "4": "Cu", "5": "Hg" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "medium",
  },
  {
    letters: { A: "Nilo", B: "Amazonas", C: "Danubio", D: "Misisipi", E: "Ganges" },
    numbers: { "1": "Egipto", "2": "Brasil", "3": "Austria", "4": "Estados Unidos", "5": "India" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "easy",
  },
  {
    letters: { A: "Cebra", B: "Pulpo", C: "Araña", D: "Hormiga", E: "Gato" },
    numbers: { "1": "Rayas", "2": "Ocho brazos", "3": "Teje telas", "4": "Vive en colonias", "5": "Ronronea" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "easy",
  },
  {
    letters: { A: "Saturno", B: "Marte", C: "Venus", D: "Júpiter", E: "Neptuno" },
    numbers: { "1": "Anillos", "2": "Planeta rojo", "3": "Lucero del alba", "4": "El más grande", "5": "El más lejano" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "medium",
  },
  {
    letters: { A: "Guitarra", B: "Batería", C: "Piano", D: "Flauta", E: "Violín" },
    numbers: { "1": "Cuerda pulsada", "2": "Percusión", "3": "Teclas", "4": "Viento madera", "5": "Cuerda frotada" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "medium",
  },
  {
    letters: { A: "Quevedo", B: "Lorca", C: "Neruda", D: "Machado", E: "Bécquer" },
    numbers: { "1": "El Buscón", "2": "La casa de Bernarda Alba", "3": "Veinte poemas de amor", "4": "Campos de Castilla", "5": "Rimas y leyendas" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "hard",
  },
  {
    letters: { A: "Estómago", B: "Páncreas", C: "Intestino delgado", D: "Vesícula", E: "Esófago" },
    numbers: { "1": "Ácido gástrico", "2": "Insulina", "3": "Absorbe nutrientes", "4": "Almacena bilis", "5": "Conecta boca y estómago" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "hard",
  },
  {
    letters: { A: "Halcón", B: "Tortuga", C: "Guepardo", D: "Delfín", E: "Colibrí" },
    numbers: { "1": "El ave más rápida", "2": "Lleva su casa", "3": "El terrestre más rápido", "4": "Usa ecolocalización", "5": "Vuela hacia atrás" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "medium",
  },
  {
    letters: { A: "Sahara", B: "Antártida", C: "Amazonía", D: "Himalaya", E: "Gran Barrera de Coral" },
    numbers: { "1": "Desierto más grande", "2": "Continente helado", "3": "Selva más extensa", "4": "Techo del mundo", "5": "Mayor arrecife" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "easy",
  },
  {
    letters: { A: "Coliseo", B: "Taj Mahal", C: "Machu Picchu", D: "Chichén Itzá", E: "Petra" },
    numbers: { "1": "Roma", "2": "India", "3": "Perú", "4": "México", "5": "Jordania" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "easy",
  },
  {
    letters: { A: "Marie Curie", B: "Einstein", C: "Newton", D: "Galileo", E: "Hawking" },
    numbers: { "1": "Radiactividad", "2": "Relatividad", "3": "Gravedad", "4": "Heliocentrismo", "5": "Agujeros negros" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "medium",
  },
  {
    letters: { A: "Goya", B: "Velázquez", C: "El Greco", D: "Murillo", E: "Sorolla" },
    numbers: { "1": "Los fusilamientos", "2": "Las meninas", "3": "El entierro del señor de Orgaz", "4": "Niños comiendo uvas", "5": "Paseo a orillas del mar" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "hard",
  },
  {
    letters: { A: "Hidrógeno", B: "Oxígeno", C: "Nitrógeno", D: "Carbono", E: "Helio" },
    numbers: { "1": "H", "2": "O", "3": "N", "4": "C", "5": "He" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "medium",
  },
  {
    letters: { A: "Samba", B: "Flamenco", C: "Tango", D: "Vals", E: "Salsa" },
    numbers: { "1": "Brasil", "2": "España", "3": "Argentina", "4": "Austria", "5": "Cuba" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "easy",
  },
  {
    letters: { A: "Everest", B: "Kilimanjaro", C: "Mont Blanc", D: "Aconcagua", E: "Denali" },
    numbers: { "1": "Asia", "2": "África", "3": "Europa", "4": "Sudamérica", "5": "Norteamérica" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "hard",
  },
  {
    letters: { A: "Pizza", B: "Sushi", C: "Paella", D: "Croissant", E: "Kebab" },
    numbers: { "1": "Italia", "2": "Japón", "3": "España", "4": "Francia", "5": "Turquía" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "easy",
  },
  {
    letters: { A: "Messi", B: "Michael Jordan", C: "Usain Bolt", D: "Nadal", E: "Phelps" },
    numbers: { "1": "Fútbol", "2": "Baloncesto", "3": "Atletismo", "4": "Tenis", "5": "Natación" },
    pairs: { A: "1", B: "2", C: "3", D: "4", E: "5" },
    difficulty: "easy",
  },
];

export type BrandEntry = { name: string; hint: string; difficulty: Difficulty };

export const brandBank: BrandEntry[] = [
  { name: "Nike", hint: "Marca deportiva del swoosh", difficulty: "easy" },
  { name: "Apple", hint: "Manzana mordida tecnológica", difficulty: "easy" },
  { name: "McDonald's", hint: "Arcos dorados de comida rápida", difficulty: "easy" },
  { name: "Coca-Cola", hint: "Refresco de cola más famoso", difficulty: "easy" },
  { name: "Adidas", hint: "Tres franjas deportivas", difficulty: "easy" },
  { name: "IKEA", hint: "Muebles suecos en azul y amarillo", difficulty: "easy" },
  { name: "Starbucks", hint: "Sirena verde del café", difficulty: "easy" },
  { name: "Ferrari", hint: "Caballo rampante italiano", difficulty: "easy" },
  { name: "Google", hint: "Buscador de letras de colores", difficulty: "easy" },
  { name: "Amazon", hint: "Flecha de la A a la Z", difficulty: "easy" },
  { name: "Zara", hint: "Moda española de Inditex", difficulty: "medium" },
  { name: "Spotify", hint: "Ondas verdes de música", difficulty: "medium" },
  { name: "Netflix", hint: "N roja de streaming", difficulty: "medium" },
  { name: "Lego", hint: "Bloques de construcción daneses", difficulty: "medium" },
  { name: "Lacoste", hint: "Cocodrilo verde francés", difficulty: "medium" },
  { name: "Puma", hint: "Felino saltando sobre la marca", difficulty: "medium" },
  { name: "Rolex", hint: "Corona dorada de relojería suiza", difficulty: "medium" },
  { name: "Shell", hint: "Concha amarilla y roja de gasolina", difficulty: "medium" },
  { name: "Versace", hint: "Medusa de la moda italiana", difficulty: "hard" },
  { name: "Lamborghini", hint: "Toro bravo de supercoches", difficulty: "hard" },
  { name: "Chanel", hint: "Dos ces entrelazadas de alta costura", difficulty: "hard" },
  { name: "Porsche", hint: "Escudo de Stuttgart con caballo", difficulty: "hard" },
  { name: "Burberry", hint: "Patrón de tartán británico", difficulty: "hard" },
  { name: "Toblerone", hint: "Montaña con oso escondido", difficulty: "hard" },
];

export type ProductEntry = { name: string; price: number; difficulty: Difficulty };

export const productBank: ProductEntry[] = [
  { name: "Barra de pan", price: 1.20, difficulty: "easy" },
  { name: "Litro de leche", price: 1.05, difficulty: "easy" },
  { name: "Docena de huevos", price: 2.80, difficulty: "easy" },
  { name: "Kilo de naranjas", price: 1.90, difficulty: "easy" },
  { name: "Tableta de chocolate", price: 2.50, difficulty: "easy" },
  { name: "Botella de aceite de oliva (1 L)", price: 9.50, difficulty: "easy" },
  { name: "Pack de 6 yogures", price: 2.40, difficulty: "easy" },
  { name: "Bolsa de patatas fritas", price: 1.80, difficulty: "easy" },
  { name: "Lata de atún", price: 1.60, difficulty: "easy" },
  { name: "Café molido (250 g)", price: 3.50, difficulty: "easy" },
  { name: "Auriculares inalámbricos", price: 29.99, difficulty: "medium" },
  { name: "Cargador portátil", price: 19.99, difficulty: "medium" },
  { name: "Mochila escolar", price: 35.00, difficulty: "medium" },
  { name: "Zapatillas deportivas", price: 69.99, difficulty: "medium" },
  { name: "Reloj digital", price: 24.95, difficulty: "medium" },
  { name: "Juego de mesa Catan", price: 39.99, difficulty: "medium" },
  { name: "Sartén antiadherente", price: 22.50, difficulty: "medium" },
  { name: "Paraguas plegable", price: 12.99, difficulty: "medium" },
  { name: "Consola Nintendo Switch", price: 299.99, difficulty: "hard" },
  { name: "Robot aspirador", price: 189.00, difficulty: "hard" },
  { name: "Bicicleta de montaña", price: 349.00, difficulty: "hard" },
  { name: "Cafetera espresso", price: 79.99, difficulty: "hard" },
  { name: "Patinete eléctrico", price: 399.00, difficulty: "hard" },
  { name: "Televisor 50 pulgadas", price: 449.00, difficulty: "hard" },
];

export type SongEntry = { title: string; artist: string; year: number; difficulty: Difficulty };

export const songBank: SongEntry[] = [
  { title: "Macarena", artist: "Los del Río", year: 1993, difficulty: "easy" },
  { title: "La Bamba", artist: "Ritchie Valens", year: 1958, difficulty: "easy" },
  { title: "Livin' la Vida Loca", artist: "Ricky Martin", year: 1999, difficulty: "easy" },
  { title: "Waka Waka", artist: "Shakira", year: 2010, difficulty: "easy" },
  { title: "Despacito", artist: "Luis Fonsi", year: 2017, difficulty: "easy" },
  { title: "Thriller", artist: "Michael Jackson", year: 1982, difficulty: "easy" },
  { title: "Bohemian Rhapsody", artist: "Queen", year: 1975, difficulty: "easy" },
  { title: "Billie Jean", artist: "Michael Jackson", year: 1983, difficulty: "easy" },
  { title: "Hotel California", artist: "Eagles", year: 1977, difficulty: "medium" },
  { title: "Stayin' Alive", artist: "Bee Gees", year: 1977, difficulty: "medium" },
  { title: "Sweet Child O' Mine", artist: "Guns N' Roses", year: 1987, difficulty: "medium" },
  { title: "Smells Like Teen Spirit", artist: "Nirvana", year: 1991, difficulty: "medium" },
  { title: "Vivo por ella", artist: "Andrea Bocelli", year: 1995, difficulty: "medium" },
  { title: "La Flaca", artist: "Jarabe de Palo", year: 1996, difficulty: "medium" },
  { title: "Aserejé", artist: "Las Ketchup", year: 2002, difficulty: "medium" },
  { title: "La Tortura", artist: "Shakira", year: 2005, difficulty: "medium" },
  { title: "Shape of You", artist: "Ed Sheeran", year: 2017, difficulty: "medium" },
  { title: "Blinding Lights", artist: "The Weeknd", year: 2020, difficulty: "medium" },
  { title: "Entre dos aguas", artist: "Paco de Lucía", year: 1973, difficulty: "hard" },
  { title: "Corazón partío", artist: "Alejandro Sanz", year: 1997, difficulty: "hard" },
  { title: "Volver", artist: "Estrella Morente", year: 2006, difficulty: "hard" },
  { title: "Hijo de la luna", artist: "Mecano", year: 1986, difficulty: "hard" },
  { title: "Mediterranean Sundance", artist: "Al Di Meola", year: 1977, difficulty: "hard" },
  { title: "Pienso en tu mirá", artist: "Rosalía", year: 2018, difficulty: "hard" },
  { title: "Me gustas tú", artist: "Manu Chao", year: 2001, difficulty: "medium" },
  { title: "Vivir mi vida", artist: "Marc Anthony", year: 2013, difficulty: "easy" },
  { title: "Bailando", artist: "Enrique Iglesias", year: 2014, difficulty: "easy" },
  { title: "La Camisa Negra", artist: "Juanes", year: 2004, difficulty: "medium" },
  { title: "Whenever, Wherever", artist: "Shakira", year: 2001, difficulty: "medium" },
  { title: "Mi gente", artist: "J Balvin", year: 2017, difficulty: "medium" },
];

export type MovieClipEntry = { title: string; year: number; difficulty: Difficulty };

export const movieClipBank: MovieClipEntry[] = [
  { title: "Titanic", year: 1997, difficulty: "easy" },
  { title: "El Rey León", year: 1994, difficulty: "easy" },
  { title: "Harry Potter y la piedra filosofal", year: 2001, difficulty: "easy" },
  { title: "Piratas del Caribe", year: 2003, difficulty: "easy" },
  { title: "Star Wars: Episodio IV", year: 1977, difficulty: "easy" },
  { title: "E.T.", year: 1982, difficulty: "easy" },
  { title: "Regreso al futuro", year: 1985, difficulty: "easy" },
  { title: "Jurassic Park", year: 1993, difficulty: "easy" },
  { title: "Forrest Gump", year: 1994, difficulty: "medium" },
  { title: "Matrix", year: 1999, difficulty: "medium" },
  { title: "El Padrino", year: 1972, difficulty: "medium" },
  { title: "Gladiator", year: 2000, difficulty: "medium" },
  { title: "El Señor de los Anillos", year: 2001, difficulty: "medium" },
  { title: "Indiana Jones", year: 1981, difficulty: "medium" },
  { title: "Toy Story", year: 1995, difficulty: "easy" },
  { title: "Frozen", year: 2013, difficulty: "easy" },
  { title: "Coco", year: 2017, difficulty: "medium" },
  { title: "Buscando a Nemo", year: 2003, difficulty: "easy" },
  { title: "Up", year: 2009, difficulty: "medium" },
  { title: "Shrek", year: 2001, difficulty: "easy" },
  { title: "Los Vengadores", year: 2012, difficulty: "medium" },
  { title: "Interstellar", year: 2014, difficulty: "hard" },
  { title: "Parásitos", year: 2019, difficulty: "hard" },
  { title: "Amélie", year: 2001, difficulty: "hard" },
  { title: "Cinema Paradiso", year: 1988, difficulty: "hard" },
  { title: "El laberinto del fauno", year: 2006, difficulty: "hard" },
  { title: "Volver", year: 2006, difficulty: "hard" },
  { title: "Mar adentro", year: 2004, difficulty: "hard" },
];

export type SevilleLocation = { name: string; lat: number; lng: number; hint: string; difficulty: Difficulty };

export const sevilleLocations: SevilleLocation[] = [
  { name: "Plaza de España", lat: 37.3772, lng: -5.9869, hint: "Plaza semicircular con canal y puentes", difficulty: "easy" },
  { name: "Catedral de Sevilla", lat: 37.3861, lng: -5.9932, hint: "La catedral gótica más grande del mundo", difficulty: "easy" },
  { name: "Torre del Oro", lat: 37.3824, lng: -5.9963, hint: "Torre albarrana dodecagonal junto al río", difficulty: "easy" },
  { name: "Real Alcázar", lat: 37.3838, lng: -5.9910, hint: "Palacio real mudéjar junto a la catedral", difficulty: "easy" },
  { name: "Puente de Triana", lat: 37.3860, lng: -6.0017, hint: "Puente de hierro sobre el Guadalquivir", difficulty: "easy" },
  { name: "Metropol Parasol (Setas)", lat: 37.3932, lng: -5.9918, hint: "Estructura de madera en la Encarnación", difficulty: "easy" },
  { name: "Barrio de Santa Cruz", lat: 37.3850, lng: -5.9880, hint: "Callejuelas estrechas junto al Alcázar", difficulty: "medium" },
  { name: "Parque de María Luisa", lat: 37.3740, lng: -5.9870, hint: "Gran parque con fuentes y glorietas", difficulty: "medium" },
  { name: "Calle Sierpes", lat: 37.3900, lng: -5.9950, hint: "Calle comercial peatonal del centro", difficulty: "medium" },
  { name: "Archivo de Indias", lat: 37.3851, lng: -5.9926, hint: "Edificio renacentista entre la catedral y el Alcázar", difficulty: "medium" },
  { name: "Plaza del Salvador", lat: 37.3892, lng: -5.9926, hint: "Plaza con la segunda iglesia más grande de Sevilla", difficulty: "medium" },
  { name: "Alameda de Hércules", lat: 37.3975, lng: -5.9960, hint: "Paseo con columnas romanas y terrazas", difficulty: "medium" },
  { name: "Plaza de la Alfalfa", lat: 37.3885, lng: -5.9905, hint: "Pequeña plaza con fuente en el centro histórico", difficulty: "hard" },
  { name: "Iglesia de San Luis de los Franceses", lat: 37.3942, lng: -5.9942, hint: "Iglesia barroca con cúpula pintada", difficulty: "hard" },
  { name: "Hospital de los Venerables", lat: 37.3845, lng: -5.9896, hint: "Edificio barroco en Santa Cruz con patio", difficulty: "hard" },
  { name: "Plaza del Cabildo", lat: 37.3870, lng: -5.9960, hint: "Plaza semicircular junto a la avenida de la Constitución", difficulty: "hard" },
  { name: "Palacio de las Dueñas", lat: 37.3938, lng: -5.9915, hint: "Palacio de la Casa de Alba en calle Dueñas", difficulty: "hard" },
  { name: "Torre de Don Fadrique", lat: 37.3900, lng: -5.9988, hint: "Torre gótica en el convento de Santa Clara", difficulty: "hard" },
];

export type SpanishAdEntry = { brand: string; product: string; slogan: string; difficulty: Difficulty };

export const spanishAdBank: SpanishAdEntry[] = [
  { brand: "Cola Cao", product: "Cacao en polvo", slogan: "Yo soy aquel negrito del África tropical", difficulty: "easy" },
  { brand: "Nocilla", product: "Crema de cacao", slogan: "Ñam, ñam", difficulty: "easy" },
  { brand: "Actimel", product: "Lácteo probiótico", slogan: "Ayuda a tus defensas", difficulty: "easy" },
  { brand: "Fairy", product: "Lavavajillas", slogan: "Un poco es mucho", difficulty: "easy" },
  { brand: "El Almendro", product: "Turrón", slogan: "Vuelve a casa por Navidad", difficulty: "easy" },
  { brand: "Campofrío", product: "Embutidos", slogan: "Eso solo se bebe en España", difficulty: "medium" },
  { brand: "Kas", product: "Refresco de naranja", slogan: "Kas es Kas", difficulty: "medium" },
  { brand: "Loewe", product: "Perfume", slogan: "Solo Loewe", difficulty: "medium" },
  { brand: "Cruzcampo", product: "Cerveza", slogan: "Con mucho acento", difficulty: "medium" },
  { brand: "Estrella Damm", product: "Cerveza", slogan: "Mediterráneamente", difficulty: "medium" },
  { brand: "Freixenet", product: "Cava", slogan: "Burbujas de cava", difficulty: "medium" },
  { brand: "Ruavieja", product: "Licor de hierbas", slogan: "Tenemos que vernos más", difficulty: "medium" },
  { brand: "Lotería de Navidad", product: "Lotería", slogan: "El mayor premio es compartirlo", difficulty: "easy" },
  { brand: "Calvo", product: "Atún en lata", slogan: "Eres bienvenido", difficulty: "hard" },
  { brand: "Amstel", product: "Cerveza", slogan: "Para corazones inquietos", difficulty: "hard" },
  { brand: "Schweppes", product: "Tónica", slogan: "¿Desde cuándo bebe usted Schweppes?", difficulty: "hard" },
];

export type ViralVideoQuestion = { title: string; questions: [string, string]; answers: [string, string]; difficulty: Difficulty };

export const viralVideoBank: ViralVideoQuestion[] = [
  { title: "Charlie Bit My Finger", questions: ["¿Qué dedo muerde Charlie?", "¿De qué color es la camiseta del hermano mayor?"], answers: ["El índice", "Blanca"], difficulty: "easy" },
  { title: "Dramatic Chipmunk", questions: ["¿Qué animal aparece realmente en el vídeo?", "¿Cuántos segundos dura el clip original?"], answers: ["Una ardilla de las praderas", "5 segundos"], difficulty: "medium" },
  { title: "Keyboard Cat", questions: ["¿Qué instrumento toca el gato?", "¿De qué color es la camiseta que lleva el gato?"], answers: ["Un teclado electrónico", "Azul"], difficulty: "medium" },
  { title: "David After Dentist", questions: ["¿De dónde vuelve David?", "¿Qué frase se hizo famosa del vídeo?"], answers: ["Del dentista", "Is this real life?"], difficulty: "medium" },
  { title: "Nyan Cat", questions: ["¿Qué alimento forma el cuerpo del gato?", "¿Qué deja tras de sí al volar?"], answers: ["Una tostada con mermelada", "Un arcoíris"], difficulty: "easy" },
  { title: "Gangnam Style", questions: ["¿De qué país es el cantante?", "¿Qué movimiento de baile se hizo viral?"], answers: ["Corea del Sur", "El baile del caballo"], difficulty: "easy" },
  { title: "Evolution of Dance", questions: ["¿Cuántos bailes diferentes se imitan en el vídeo?", "¿El actor baila solo o acompañado?"], answers: ["Más de 30", "Solo"], difficulty: "hard" },
  { title: "Double Rainbow", questions: ["¿Cuántos arcoíris se ven en el cielo?", "¿Qué reacción tiene la persona que graba?"], answers: ["Dos", "Llora de emoción"], difficulty: "medium" },
  { title: "Ice Bucket Challenge", questions: ["¿Para qué enfermedad se recaudaba dinero?", "¿Qué se echa la gente por encima?"], answers: ["ELA (esclerosis lateral amiotrófica)", "Un cubo de agua con hielo"], difficulty: "easy" },
  { title: "Harlem Shake", questions: ["¿Qué pasa cuando suena el drop de la canción?", "¿Quién es el productor de la canción original?"], answers: ["Todos empiezan a bailar alocadamente", "Baauer"], difficulty: "hard" },
  { title: "Mannequin Challenge", questions: ["¿Qué hacen las personas en el vídeo?", "¿Qué canción sonaba de fondo habitualmente?"], answers: ["Se quedan completamente quietos como maniquíes", "Black Beatles de Rae Sremmurd"], difficulty: "hard" },
  { title: "Baby Shark", questions: ["¿Cuántos miembros de la familia tiburón se nombran?", "¿Qué gesto se hace con las manos?"], answers: ["Cinco (baby, mama, papa, grandma, grandpa)", "Abrir y cerrar como una boca de tiburón"], difficulty: "easy" },
];

export type SongLyricsEntry = { title: string; artist: string; fragment: string; continuation: string; difficulty: Difficulty };

export const songLyricsBank: SongLyricsEntry[] = [
  { title: "La Macarena", artist: "Los del Río", fragment: "Dale a tu cuerpo alegría, Macarena, que tu cuerpo es pa' darle alegría y cosa buena...", continuation: "Dale a tu cuerpo alegría, Macarena, eeeh, Macarena", difficulty: "easy" },
  { title: "Aserejé", artist: "Las Ketchup", fragment: "Aserejé, ja de jé, de jebe tu de jebere seibiunouva...", continuation: "Majavi an de bugui an de güididípi", difficulty: "medium" },
  { title: "Corazón partío", artist: "Alejandro Sanz", fragment: "Ya lo ves, que no hay dos sin tres, que la vida va y viene y que no se detiene...", continuation: "Y qué sé yo", difficulty: "medium" },
  { title: "La Flaca", artist: "Jarabe de Palo", fragment: "Por un beso de la Flaca yo daría lo que fuera, por un beso de ella...", continuation: "Aunque solo uno fuera", difficulty: "medium" },
  { title: "Hijo de la luna", artist: "Mecano", fragment: "Tonto el que no entienda, cuenta una leyenda, que una hembra gitana...", continuation: "Conjuró a la luna hasta el amanecer", difficulty: "hard" },
  { title: "Vivir mi vida", artist: "Marc Anthony", fragment: "Voy a reír, voy a bailar, vivir mi vida, la la la la...", continuation: "Voy a reír, voy a gozar, vivir mi vida, la la la la", difficulty: "easy" },
  { title: "Despacito", artist: "Luis Fonsi", fragment: "Despacito, quiero respirar tu cuello despacito...", continuation: "Deja que te diga cosas al oído", difficulty: "easy" },
  { title: "Bailando", artist: "Enrique Iglesias", fragment: "Yo te miro, se me corta la respiración, cuando tú me miras se me sube el corazón...", continuation: "Y en un silencio tu mirada dice mil palabras", difficulty: "medium" },
  { title: "Me gustas tú", artist: "Manu Chao", fragment: "Me gustan los aviones, me gustas tú, me gusta viajar...", continuation: "Me gustas tú, me gusta la mañana, me gustas tú", difficulty: "easy" },
  { title: "Macarena", artist: "Los del Río", fragment: "Macarena tiene un novio que se llama...", continuation: "Que se llama de apellido Vitorino", difficulty: "hard" },
];

export function scrambleWord(word: string, next: (limit: number) => number) {
  const letters = [...word.toUpperCase()];
  for (let i = letters.length - 1; i > 0; i--) {
    const j = next(i + 1);
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  if (letters.join("") === word.toUpperCase()) {
    [letters[0], letters[letters.length - 1]] = [letters[letters.length - 1], letters[0]];
  }
  return letters.join("");
}
