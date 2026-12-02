import type { LucideIcon } from "lucide-react";
import {
  FolderOpen,
  Home,
  Image,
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
    description: "Una edición llena de sorpresas y espíritu navideño.",
    tests: 24,
    status: "Borrador",
    category: "Especial",
    color: "bg-[#E77D62]",
    icon: "🎄",
  },
  {
    id: 2,
    name: "Noche de cine",
    description: "Películas, bandas sonoras y personajes inolvidables.",
    tests: 30,
    status: "Publicado",
    category: "Cine",
    color: "bg-[#D9B65D]",
    icon: "🍿",
  },
  {
    id: 3,
    name: "Especial videojuegos",
    description: "Una competición para auténticos jugones.",
    tests: 18,
    status: "Borrador",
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

export function participationModeLabel(mode: ParticipationMode | "") {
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
    duration: "5",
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
    name: "Adivina la película",
    type: "Emojis",
    icon: "🎬",
    description: "",
    duration: "5",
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
];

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
  { label: "Laboratorio IA", icon: Sparkles },
  { label: "Plantillas", icon: LayoutTemplate },
  { label: "Recursos multimedia", icon: Image },
];
