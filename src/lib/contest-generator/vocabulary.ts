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
