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
];

export const anagrams: AnagramEntry[] = [
  { word: "Estrella", difficulty: "easy" },
  { word: "Montaña", difficulty: "easy" },
  { word: "Guitarra", difficulty: "easy" },
  { word: "Chocolate", difficulty: "easy" },
  { word: "Mariposa", difficulty: "easy" },
  { word: "Teléfono", difficulty: "easy" },
  { word: "Cocodrilo", difficulty: "medium" },
  { word: "Elefante", difficulty: "medium" },
  { word: "Semáforo", difficulty: "medium" },
  { word: "Almohada", difficulty: "medium" },
  { word: "Escorpión", difficulty: "medium" },
  { word: "Caramelo", difficulty: "medium" },
  { word: "Volcán", difficulty: "medium" },
  { word: "Brújula", difficulty: "medium" },
  { word: "Cremallera", difficulty: "hard" },
  { word: "Murciélago", difficulty: "hard" },
  { word: "Archipiélago", difficulty: "hard" },
  { word: "Hipopótamo", difficulty: "hard" },
  { word: "Quirófano", difficulty: "hard" },
  { word: "Rascacielos", difficulty: "hard" },
];

export const progressiveClues: ProgressiveClue[] = [
  {
    answer: "La Torre Eiffel",
    clues: [
      "Se inauguró en 1889 para una exposición universal.",
      "Tiene más de 300 metros de altura.",
      "Está en la orilla de un famoso río europeo.",
      "Es el monumento más visitado de París.",
    ],
    difficulty: "easy",
  },
  {
    answer: "El piano",
    clues: [
      "Se inventó en Italia a principios del siglo XVIII.",
      "Tiene teclas blancas y negras.",
      "Beethoven y Mozart lo tocaban.",
      "Es un instrumento de cuerda percutida con teclado.",
    ],
    difficulty: "easy",
  },
  {
    answer: "El Amazonas",
    clues: [
      "Atraviesa varios países de Sudamérica.",
      "Es el más caudaloso del mundo.",
      "Su cuenca contiene la mayor selva tropical.",
      "Nace en Perú y desemboca en el Atlántico.",
    ],
    difficulty: "medium",
  },
  {
    answer: "Leonardo da Vinci",
    clues: [
      "Nació en Italia en el siglo XV.",
      "Diseñó máquinas voladoras siglos antes de los aviones.",
      "Pintó la Última Cena en Milán.",
      "Es el autor de la Mona Lisa.",
    ],
    difficulty: "medium",
  },
  {
    answer: "El ajedrez",
    clues: [
      "Se originó en la India hace más de mil años.",
      "Se juega en un tablero de 64 casillas.",
      "El objetivo es dar jaque mate.",
      "Tiene piezas como la torre, el alfil y el caballo.",
    ],
    difficulty: "easy",
  },
  {
    answer: "Marie Curie",
    clues: [
      "Nació en Polonia en 1867.",
      "Fue la primera persona en ganar dos premios Nobel.",
      "Investigó la radiactividad junto a su marido.",
      "Descubrió el polonio y el radio.",
    ],
    difficulty: "hard",
  },
  {
    answer: "El Coliseo de Roma",
    clues: [
      "Se construyó en el siglo I después de Cristo.",
      "Podía albergar a más de 50 000 espectadores.",
      "Es una de las siete maravillas del mundo moderno.",
      "Los gladiadores luchaban en su arena.",
    ],
    difficulty: "medium",
  },
  {
    answer: "El chocolate",
    clues: [
      "Los aztecas lo preparaban como bebida amarga.",
      "Los españoles lo llevaron a Europa en el siglo XVI.",
      "Suiza y Bélgica son famosas por su producción.",
      "Se obtiene del cacao y se consume como tableta o bebida.",
    ],
    difficulty: "easy",
  },
  {
    answer: "Miguel de Cervantes",
    clues: [
      "Nació en Alcalá de Henares en 1547.",
      "Participó en la batalla de Lepanto.",
      "Le llamaban el Manco de Lepanto.",
      "Escribió Don Quijote de la Mancha.",
    ],
    difficulty: "medium",
  },
  {
    answer: "La Gran Muralla China",
    clues: [
      "Su construcción duró más de dos mil años.",
      "Mide miles de kilómetros de longitud.",
      "Se construyó para defenderse de invasiones del norte.",
      "Es visible desde la órbita terrestre baja.",
    ],
    difficulty: "easy",
  },
  {
    answer: "Cleopatra",
    clues: [
      "Fue la última gobernante de una dinastía fundada por un general de Alejandro Magno.",
      "Hablaba nueve idiomas.",
      "Tuvo una relación con Julio César y Marco Antonio.",
      "Fue la última reina del antiguo Egipto.",
    ],
    difficulty: "hard",
  },
  {
    answer: "El telescopio",
    clues: [
      "Se inventó en los Países Bajos a principios del siglo XVII.",
      "Galileo lo perfeccionó para observar el cielo.",
      "Con él se descubrieron las lunas de Júpiter.",
      "Sirve para ver objetos muy lejanos más grandes.",
    ],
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
];

export type RareWord = { word: string; definition: string; difficulty: Difficulty };

export const rareWords: RareWord[] = [
  { word: "Petricor", definition: "Olor que produce la lluvia al caer sobre tierra seca.", difficulty: "easy" },
  { word: "Serendipia", definition: "Hallazgo valioso que se produce de manera accidental.", difficulty: "easy" },
  { word: "Resiliencia", definition: "Capacidad de adaptarse y recuperarse ante la adversidad.", difficulty: "easy" },
  { word: "Efímero", definition: "Que dura muy poco tiempo.", difficulty: "easy" },
  { word: "Acendrado", definition: "Puro, depurado, sin mancha ni defecto.", difficulty: "medium" },
  { word: "Sempiterno", definition: "Que durará siempre, que no tendrá fin.", difficulty: "medium" },
  { word: "Baladí", definition: "De poca importancia, insignificante.", difficulty: "medium" },
  { word: "Lóbrego", definition: "Oscuro, sombrío, que causa tristeza.", difficulty: "medium" },
  { word: "Próvido", definition: "Previsor, que se adelanta a las necesidades futuras.", difficulty: "hard" },
  { word: "Acrisolado", definition: "Probado y purificado, de virtud intachable.", difficulty: "hard" },
  { word: "Nictálope", definition: "Que ve mejor de noche o con poca luz que de día.", difficulty: "hard" },
  { word: "Jitanjáfora", definition: "Enunciado sin sentido cuyo valor está en la sonoridad.", difficulty: "hard" },
  { word: "Ataraxia", definition: "Estado de serenidad y ausencia de turbación.", difficulty: "medium" },
  { word: "Sibilino", definition: "Misterioso, oscuro, con intención oculta.", difficulty: "medium" },
  { word: "Mendaz", definition: "Que miente o contiene mentira.", difficulty: "hard" },
  { word: "Vesania", definition: "Locura, demencia, furia extrema.", difficulty: "hard" },
];

export type MovieEmoji = { emojis: string; title: string; difficulty: Difficulty };

export const movieEmojis: MovieEmoji[] = [
  { emojis: "🦁👑", title: "El Rey León", difficulty: "easy" },
  { emojis: "🧊🚢💔", title: "Titanic", difficulty: "easy" },
  { emojis: "🧸🚀🌍", title: "Toy Story", difficulty: "easy" },
  { emojis: "⚡🧙‍♂️🏰", title: "Harry Potter", difficulty: "easy" },
  { emojis: "🐠🔍🌊", title: "Buscando a Nemo", difficulty: "easy" },
  { emojis: "❄️👸⛄", title: "Frozen", difficulty: "easy" },
  { emojis: "🧟‍♂️🌍🔫", title: "Guerra mundial Z", difficulty: "medium" },
  { emojis: "🕷️🦸‍♂️🏙️", title: "Spider-Man", difficulty: "easy" },
  { emojis: "🏴‍☠️🚢💀", title: "Piratas del Caribe", difficulty: "easy" },
  { emojis: "🐉👧🛤️", title: "El viaje de Chihiro", difficulty: "medium" },
  { emojis: "🧪💊🔴🔵", title: "Matrix", difficulty: "medium" },
  { emojis: "🦖🏝️⚡", title: "Jurassic Park", difficulty: "easy" },
  { emojis: "👽📞🏠🚲", title: "E.T.", difficulty: "medium" },
  { emojis: "🏃‍♂️🍫🪶", title: "Forrest Gump", difficulty: "medium" },
  { emojis: "⭐⚔️🌌", title: "Star Wars", difficulty: "easy" },
  { emojis: "🐀👨‍🍳🇫🇷", title: "Ratatouille", difficulty: "medium" },
  { emojis: "🤖❤️🌱", title: "WALL-E", difficulty: "medium" },
  { emojis: "🏠🎈👴", title: "Up", difficulty: "medium" },
  { emojis: "🧛‍♂️🩸🏰", title: "Drácula", difficulty: "medium" },
  { emojis: "🦈🏖️😱", title: "Tiburón", difficulty: "medium" },
  { emojis: "🐒👑🌴", title: "Tarzán", difficulty: "hard" },
  { emojis: "🐘🎪✈️", title: "Dumbo", difficulty: "hard" },
  { emojis: "🌹🐺🏰", title: "La Bella y la Bestia", difficulty: "hard" },
  { emojis: "🧞‍♂️🏜️🕌", title: "Aladdín", difficulty: "hard" },
];

export type MovieTitle = { latinoamericano: string; espanol: string; difficulty: Difficulty };

export const movieTitlePairs: MovieTitle[] = [
  { latinoamericano: "Rápidos y furiosos", espanol: "A todo gas", difficulty: "easy" },
  { latinoamericano: "Lluvia de hamburguesas", espanol: "Bienvenidos a Bellolandia", difficulty: "medium" },
  { latinoamericano: "Enredados", espanol: "Rapunzel", difficulty: "easy" },
  { latinoamericano: "Un amigo para Frank", espanol: "Robot & Frank", difficulty: "hard" },
  { latinoamericano: "Intensa-mente", espanol: "Del revés", difficulty: "easy" },
  { latinoamericano: "Los increíbles", espanol: "Los Increíbles", difficulty: "easy" },
  { latinoamericano: "Mi villano favorito", espanol: "Gru, mi villano favorito", difficulty: "easy" },
  { latinoamericano: "Valiente", espanol: "Brave (Indomable)", difficulty: "medium" },
  { latinoamericano: "Coco", espanol: "Coco", difficulty: "easy" },
  { latinoamericano: "Zootopia", espanol: "Zootrópolis", difficulty: "medium" },
  { latinoamericano: "Moana", espanol: "Vaiana", difficulty: "easy" },
  { latinoamericano: "Ratatouille", espanol: "Ratatouille", difficulty: "easy" },
  { latinoamericano: "Cómo entrenar a tu dragón", espanol: "Cómo entrenar a tu dragón", difficulty: "easy" },
  { latinoamericano: "Buscando a Dory", espanol: "Buscando a Dory", difficulty: "easy" },
  { latinoamericano: "Ralph el demoledor", espanol: "¡Rompe Ralph!", difficulty: "medium" },
  { latinoamericano: "Monsters Inc.", espanol: "Monstruos, S.A.", difficulty: "medium" },
  { latinoamericano: "Cars", espanol: "Cars", difficulty: "easy" },
  { latinoamericano: "Lilo y Stitch", espanol: "Lilo & Stitch", difficulty: "easy" },
  { latinoamericano: "Kung Fu Panda", espanol: "Kung Fu Panda", difficulty: "easy" },
  { latinoamericano: "El origen de los guardianes", espanol: "El origen de los guardianes", difficulty: "medium" },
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
