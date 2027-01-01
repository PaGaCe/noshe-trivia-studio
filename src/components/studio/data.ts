import { generatorSection } from "@/lib/contest-generator/model";
import type { LucideIcon } from "lucide-react";
import {
  FolderOpen,
  Home,
  LayoutTemplate,
  Library,
  Sparkles,
} from "lucide-react";
import type { ParticipationMode } from "@/lib/domain";
import type {
  Contest,
  Template,
  Test,
  TestParticipationMode,
} from "./types";

export const initialContests: Contest[] = [
  {
    id: 1,
    name: "Especial Navidad",
    subtitle: "Una edición llena de sorpresas y espíritu navideño.",
    tests: 24,
    status: "draft",
    category: "Especial",
    color: "bg-[#E77D62]",
    icon: "🎄",
  },
  {
    id: 2,
    name: "Noche de cine",
    subtitle: "Películas, bandas sonoras y personajes inolvidables.",
    tests: 30,
    status: "published",
    category: "Cine",
    color: "bg-[#D9B65D]",
    icon: "🍿",
  },
  {
    id: 3,
    name: "Especial videojuegos",
    subtitle: "Una competición para auténticos jugones.",
    tests: 18,
    status: "draft",
    category: "Videojuegos",
    color: "bg-[#829F91]",
    icon: "🎮",
  },
];

export const testParticipationOptions: {
  value: TestParticipationMode;
  label: string;
  icon: string;
  description: string;
}[] = [
  {
    value: "",
    label: "Según el concurso",
    icon: "🔗",
    description: "Usa la modalidad general configurada en Participantes.",
  },
  {
    value: "team",
    label: "Por equipos",
    icon: "👥",
    description: "Los jugadores responden junto a su equipo.",
  },
  {
    value: "individual",
    label: "Individual",
    icon: "🙋",
    description: "Cada jugador responde por su cuenta.",
  },
  {
    value: "oral",
    label: "Oral / manual",
    icon: "🎤",
    description: "La prueba se resuelve oralmente sin respuesta en el móvil.",
  },
];

export function participationModeLabel(mode: ParticipationMode | "inherit" | "") {
  return (
    testParticipationOptions.find((option) => option.value === mode)?.label ||
    "Según el concurso"
  );
}

export function readTestParticipationMode(
  value: unknown,
): TestParticipationMode {
  return value === "team" || value === "individual" || value === "oral"
    ? value
    : "";
}

export const initialTests: Test[] = [
  {
    id: 1,
    name: "Tu logo me suena",
    type: "Imágenes",
    icon: "🏷️",
    description: "",
    duration: "0",
    points: 1,
    content: "",
    solution: "",
  },
  {
    id: 2,
    name: "Tiene los ojos de la madre",
    type: "Fotografías",
    icon: "👶",
    description: "",
    duration: "5",
    points: 1,
    content: "",
    solution: "",
  },
  {
    id: 3,
    name: "Emojio engañao",
    type: "Emojis",
    icon: "🎬",
    description: "",
    duration: "0",
    points: 1,
    content: "",
    solution: "",
  },
  {
    id: 4,
    name: "Reacción en cadena",
    type: "Palabras",
    icon: "🔗",
    description: "",
    duration: "5",
    points: 1,
    content: "",
    solution: "",
  },
  {
    id: 5,
    name: "El orden de los factores",
    type: "Ordenar",
    icon: "📅",
    description: "",
    duration: "5",
    points: 1,
    content: "",
    solution: "",
  },
  {
    id: 6,
    name: "¿Cómo decIA?",
    type: "Música",
    icon: "🎵",
    description: "",
    duration: "5",
    points: 2,
    content: "",
    solution: "",
  },
  {
    id: 7,
    name: "Alto el lápiz",
    type: "Palabras",
    icon: "✏️",
    description: "",
    duration: "0",
    points: 2,
    content: "",
    solution: "",
  },
  {
    id: 8,
    name: "¿Qué pasará?",
    type: "Vídeo",
    icon: "🎞️",
    description: "",
    duration: "5",
    points: 1,
    content: "",
    solution: "",
  },
  {
    id: 9,
    name: "La palabreja",
    type: "Anagramas",
    icon: "🔤",
    description:
      "Ordena las letras para encontrar la palabra. Si nadie lo consigue, puntúa la palabra válida más larga que pueda formarse con esas letras.",
    duration: "2",
    points: 2,
    content: "",
    solution: "",
  },
  {
    id: 10,
    name: "Cinéfilos",
    type: "Cine",
    icon: "🎞️",
    description:
      "Identifica la película de cada fragmento. Se resta un acierto por cada respuesta incorrecta.",
    duration: "5",
    points: 3,
    content: "",
    solution: "",
  },
  {
    id: 11,
    name: "Esta se las tRAE",
    type: "Definiciones",
    icon: "📖",
    description: "Define la palabra extraña que aparece en pantalla.",
    duration: "5",
    points: 1,
    content: "",
    solution: "",
  },
  {
    id: 12,
    name: "De sentido común",
    type: "Lógica",
    icon: "🧠",
    description: "Resuelve una pregunta difícil de lógica.",
    duration: "5",
    points: 3,
    content: "",
    solution: "",
  },
  {
    id: 13,
    name: "La peruanada",
    type: "Cine y localización",
    icon: "🎬",
    description:
      "Escribe el título usado en España para la película cuyo título latinoamericano aparece en pantalla.",
    duration: "5",
    points: 1,
    content: "",
    solution: "",
  },
  {
    id: 14,
    name: "Mil ojos quiero",
    type: "Vídeo y atención",
    icon: "👀",
    description:
      "Mira el vídeo y responde por separado a dos preguntas sobre lo que ocurre. El presentador puede otorgar hasta dos puntos.",
    duration: "5",
    points: 2,
    content: "",
    solution: "",
  },
  {
    id: 15,
    name: "La lista",
    type: "Categorías",
    icon: "📝",
    description:
      "Durante un minuto, el anfitrión del equipo añade el máximo de palabras posibles sobre una temática.",
    duration: "1",
    points: 1,
    content: "",
    solution: "",
  },
  {
    id: 16,
    name: "Batidora musical",
    type: "Música",
    icon: "🎶",
    description: "Escucha un fragmento de audio e identifica la canción.",
    duration: "5",
    points: 1,
    content: "",
    solution: "",
  },
  {
    id: 17,
    name: "Culturetas",
    type: "Cultura general",
    icon: "📚",
    description: "Responde una pregunta abierta de cultura general.",
    duration: "5",
    points: 1,
    content: "",
    solution: "",
  },
  {
    id: 18,
    name: "Al pie de la letra",
    type: "Música y memoria",
    icon: "🎤",
    description:
      "Mira un fragmento de vídeo, completa la frase siguiente y descubre la solución antes del vídeo completo.",
    duration: "5",
    points: 1,
    content: "",
    solution: "",
  },
  {
    id: 19,
    name: "La unión",
    type: "Relacionar",
    icon: "🔗",
    description:
      "Relaciona las letras A–E con los números 1–5. Cada pareja de la misma fila forma una unión.",
    duration: "0",
    points: 1,
    content: "Relaciona cada letra con el número correspondiente.",
    solution: "",
  },
  {
    id: 20,
    name: "Pasito a pasito",
    type: "Pistas progresivas",
    icon: "👣",
    description:
      "Adivina de quién o de qué se habla. Al cerrar cada pista se muestran las respuestas. Si hay aciertos, todos los que acertaron en esa pista puntúan. Si nadie acierta, se pasa a la siguiente pista.",
    duration: "0",
    points: 4,
    content: "",
    solution: "",
  },
  {
    id: 21,
    name: "GEOGUESSR",
    type: "Geografía",
    icon: "🌍",
    mechanicId: "geo_pin",
    participationMode: "team",
    description:
      "Observa la foto y marca el lugar en el mapa. Gana el equipo más cercano.",
    duration: "0",
    points: 3,
    content: "",
    solution: "",
  },
  {
    id: 22,
    name: "Uno arriba uno abajo",
    type: "Cálculo",
    icon: "🔢",
    description:
      "Resuelve la pregunta numérica: el resultado exacto vale 3 puntos y el inmediatamente anterior o posterior vale 2.",
    duration: "5",
    points: 3,
    numericScoringVersion: 2,
    content: "",
    solution: "",
  },
  {
    id: 23,
    name: "El precio justo",
    type: "Estimación",
    icon: "🛒",
    description:
      "Estima el precio total de los productos. Gana la cifra más alta que no supere el total.",
    duration: "0",
    points: 2,
    content: "",
    solution: "",
  },
  {
    id: 24,
    name: "Fake news",
    type: "Noticias",
    icon: "🗞️",
    mechanicId: "multiple_choice",
    participationMode: "team",
    description: "Tres noticias son reales y una es falsa. Elige la falsa entre A, B, C y D.",
    duration: "",
    points: 1,
    content: JSON.stringify({ question: "¿Qué noticia es falsa?" }),
    solution: "",
  },
  {
    id: 25,
    name: "Among us",
    type: "El intruso",
    icon: "🔍",
    mechanicId: "multiple_choice",
    participationMode: "team",
    description: "Observa las cuatro opciones y encuentra la que no encaja.",
    duration: "",
    points: 1,
    content: JSON.stringify({ question: "¿Cuál es el intruso?" }),
    solution: "",
  },
  {
    id: 26,
    name: "Adivina adivinanza",
    type: "Adivinanzas",
    icon: "💭",
    mechanicId: "riddle",
    description: "Mira la adivinanza en la pantalla y escribe tu respuesta.",
    duration: "",
    points: 2,
    content: "",
    solution: "",
  },
  {
    id: 27,
    name: "La vuelta al cole",
    type: "Cálculo mental",
    icon: "📐",
    mechanicId: "number",
    description: "Tienes 4 minutos para resolver el problema sin calculadora.",
    duration: "4",
    points: 3,
    content: "",
    solution: "",
  },
  {
    id: 28,
    name: "A lo Picasso",
    type: "Dibujo",
    icon: "🎨",
    mechanicId: "drawing",
    participationMode: "oral",
    description: "Una persona por equipo dibuja en su móvil. ¡Adivinad en voz alta tantas palabras como podáis antes de que se agote el tiempo!",
    duration: "",
    points: 1,
    content: "",
    solution: "",
  },
  {
    id: 29,
    name: "Cine para sordos",
    type: "Mímica",
    icon: "🎬",
    mechanicId: "mime",
    participationMode: "oral",
    description: "Una persona por equipo tiene 90 segundos para representar una película con mímica. Los demás responden en voz alta.",
    duration: "1.5",
    points: 1,
    content: "",
    solution: "",
  },
  {
    id: 30,
    name: "Yo a ti te conozco",
    type: "Pistas visuales",
    icon: "👤",
    mechanicId: "silhouette",
    participationMode: "team",
    description: "Identifica la silueta para ganar 2 puntos o espera a la imagen borrosa para ganar 1.",
    duration: "",
    points: 2,
    content: "",
    solution: "",
  },
  {
    id: 31,
    name: "Top 10",
    type: "Listas",
    icon: "🏅",
    mechanicId: "top_ten",
    participationMode: "team",
    description: "Añade nombres del Top 10. Diez aciertos dan 3 puntos. Si nadie llega a diez, el mejor resultado suma 2 puntos.",
    duration: "1.5",
    points: 3,
    topTenScoringVersion: 2,
    content: "",
    solution: "",
  },
  { id: 32, name: "Tabú", type: "Palabras", icon: "🤫", mechanicId: "taboo", participationMode: "oral", description: "Explica la palabra a tu equipo evitando las palabras prohibidas.", duration: "", points: 1, content: "", solution: "" },
  { id: 33, name: "La subasta", type: "Listas", icon: "🔨", mechanicId: "auction", participationMode: "team", description: "Puja por cuántas respuestas podéis dar en 30 segundos. Si cumples la puja, ganas los puntos. Si fallas, los pierdes.", duration: "", points: 2, content: "", solution: "" },
  { id: 34, name: "La patata caliente", type: "Turnos", icon: "🥔", mechanicId: "hot_potato", participationMode: "oral", description: "Da una respuesta válida y pasa la patata. El equipo que la tenga cuando explote pierde un punto.", duration: "", points: 1, potatoRulesVersion: 2, content: "", solution: "" },
  { id: 35, name: "La conexión oculta", type: "Palabras", icon: "🧩", mechanicId: "connections", participationMode: "team", description: "Encuentra los tres grupos de cuatro palabras. Puntúa quien complete los tres.", duration: "2", points: 2, content: "", solution: "" },
  { id: 36, name: "El código secreto", type: "Acertijos", icon: "🔐", mechanicId: "secret_code", participationMode: "team", description: "Resuelve cuatro acertijos en 120 segundos. Gana el primer equipo que envíe el código correcto.", duration: "2", points: 2, content: "", solution: "" },
  { id: 37, name: "Publicidad encubierta", type: "Vídeo", icon: "📺", mechanicId: "hidden_ad", participationMode: "team", description: "Observa el anuncio e identifica qué marca se anunciaba.", duration: "", points: 1, content: "", solution: "" },
  { id: 38, name: "Teléfono roto dibujado", type: "Turnos", icon: "☎️", mechanicId: "drawing_telephone",
    participationMode: "individual", description: "Dibuja lo que lees, escribe lo que ves y pasa el turno. Al final veremos cuánto cambió la palabra inicial.",
    duration: "", points: 0, content: "", solution: "" },
  { id: 39, name: "El último en pie", type: "Turnos", icon: "⏱️", mechanicId: "last_standing",
    participationMode: "oral", description: "Adivina la imagen en voz alta. Cada equipo conserva su tiempo y un fallo elimina a quien responde y descuenta dos segundos.",
    duration: "1.5", points: 1, content: "[]", solution: "" },
];

export function readTestName(name: string) {
  return name.trim().toLocaleLowerCase("es") === "adivina la película" ? "Emojio engañao" : name;
}

export function readMechanicTitle(value: unknown, name: string, libraryId?: unknown) {
  if (typeof value === "string" && value.trim()) return readTestName(value);
  return initialTests.find((test) => test.id === libraryId)?.name ?? readTestName(name);
}

export function isCatalogTestInContest(
  catalogTest: Test,
  contestTests: Test[],
): boolean {
  return contestTests.some((test) => {
    if (test.libraryId !== undefined) {
      return test.libraryId === (catalogTest.libraryId ?? catalogTest.id);
    }

    return (
      test.name.trim().toLocaleLowerCase() ===
        catalogTest.name.trim().toLocaleLowerCase() &&
      test.type.trim().toLocaleLowerCase() ===
        catalogTest.type.trim().toLocaleLowerCase()
    );
  });
}

export const templates: Template[] = [
  {
    id: 1,
    name: "Noche de trivia clásica",
    description:
      "Un recorrido equilibrado por cultura general, imágenes y palabras.",
    icon: "🎉",
    tests: [initialTests[0], initialTests[2], initialTests[3]],
  },
  {
    id: 2,
    name: "Cine y series",
    description:
      "Una sesión temática para cinéfilos con pistas visuales y emojis.",
    icon: "🎬",
    tests: [
      initialTests[2],
      { ...initialTests[0], name: "Banda sonora" },
      { ...initialTests[4], name: "Ordena los estrenos" },
    ],
  },
  {
    id: 3,
    name: "Reto por equipos",
    description:
      "Pruebas rápidas y variadas pensadas para competir en grupo.",
    icon: "🏆",
    tests: [
      initialTests[3],
      initialTests[4],
      { ...initialTests[1], name: "La respuesta más cercana" },
    ],
  },
];

export const navigation: { label: string; icon: LucideIcon }[] = [
  { label: "Inicio", icon: Home },
  { label: "Mis concursos", icon: FolderOpen },
  { label: "Biblioteca de pruebas", icon: Library },
  { label: generatorSection, icon: Sparkles },
  { label: "Laboratorio IA", icon: Sparkles },
  { label: "Plantillas", icon: LayoutTemplate },
];
