import { answerKey, connectionBoard } from "@/lib/advanced-rounds";
import type { Difficulty } from "./model";

const families = {
  music: {
    "Cuerda frotada": ["Violín", "Viola", "Violonchelo", "Contrabajo"],
    "Viento de madera con lengüeta": ["Clarinete", "Oboe", "Fagot", "Saxofón", "Corno inglés"],
    "Viento de metal": ["Trompeta", "Trombón", "Tuba", "Trompa", "Fliscorno"],
    "Percusión de membrana": ["Tambor", "Bombo", "Timbal", "Pandereta", "Conga"],
    "Cuerda pulsada": ["Arpa", "Laúd", "Guitarra", "Mandolina", "Ukelele"],
  },
  animals: {
    "Aves rapaces": ["Águila", "Halcón", "Búho", "Gavilán", "Milano"],
    "Felinos": ["León", "Jaguar", "Tigre", "Lince", "Leopardo"],
    "Peces de agua dulce": ["Carpa", "Barbo", "Lucio", "Tenca", "Perca"],
    "Cánidos": ["Lobo", "Chacal", "Coyote", "Zorro", "Dingo"],
    "Insectos": ["Hormiga", "Mariquita", "Libélula", "Mosquito", "Polilla"],
  },
  kitchen: {
    "Frutas cítricas": ["Limón", "Pomelo", "Mandarina", "Naranja", "Lima"],
    "Legumbres": ["Lenteja", "Garbanzo", "Soja", "Haba", "Alubia"],
    "Hierbas aromáticas": ["Albahaca", "Romero", "Tomillo", "Orégano", "Eneldo"],
    "Cereales": ["Avena", "Centeno", "Cebada", "Trigo", "Maíz"],
    "Quesos": ["Mozzarella", "Gouda", "Manchego", "Feta", "Camembert"],
  },
  travel: {
    "Transporte por vías": ["Tren", "Tranvía", "Metro", "Funicular", "Monorraíl"],
    "Embarcaciones impulsadas con remo o pala": ["Canoa", "Kayak", "Piragua", "Trainera", "Batel"],
    "Vehículos aéreos": ["Avioneta", "Helicóptero", "Planeador", "Dirigible", "Autogiro"],
    "Piezas de una bicicleta": ["Pedal", "Sillín", "Manillar", "Piñón", "Biela"],
    "Instrumentos de orientación": ["Brújula", "Sextante", "Astrolabio", "Girocompás", "Octante"],
  },
  sports: {
    "Deportes de raqueta": ["Tenis", "Bádminton", "Pádel", "Squash", "Frontón"],
    "Deportes acuáticos": ["Natación", "Waterpolo", "Surf", "Piragüismo", "Buceo"],
    "Artes marciales": ["Judo", "Kárate", "Taekwondo", "Aikido", "Esgrima"],
    "Deportes de equipo": ["Fútbol", "Baloncesto", "Voleibol", "Rugby", "Balonmano"],
    "Deportes de invierno": ["Esquí", "Patinaje", "Curling", "Biatlón", "Bobsleigh"],
  },
  geography: {
    "Capitales europeas": ["Madrid", "París", "Roma", "Berlín", "Lisboa"],
    "Ríos de Europa": ["Danubio", "Rin", "Támesis", "Sena", "Tíber"],
    "Desiertos": ["Sahara", "Gobi", "Atacama", "Kalahari", "Mojave"],
    "Mares": ["Mediterráneo", "Caribe", "Báltico", "Caspio", "Rojo"],
    "Cordilleras": ["Andes", "Alpes", "Himalaya", "Pirineos", "Atlas"],
  },
  culture: {
    "Pintores del Renacimiento": ["Miguel Ángel", "Rafael", "Botticelli", "Tiziano", "Giotto"],
    "Escritores en español": ["Cervantes", "Borges", "Lorca", "Neruda", "Machado"],
    "Géneros literarios": ["Novela", "Ensayo", "Poesía", "Teatro", "Fábula"],
    "Danzas del mundo": ["Flamenco", "Tango", "Samba", "Vals", "Polca"],
    "Juegos de mesa": ["Ajedrez", "Damas", "Dominó", "Backgammon", "Parchís"],
  },
  science: {
    "Planetas del sistema solar": ["Mercurio", "Venus", "Marte", "Júpiter", "Saturno"],
    "Huesos del cuerpo humano": ["Fémur", "Tibia", "Húmero", "Cúbito", "Peroné"],
    "Metales preciosos": ["Oro", "Plata", "Platino", "Paladio", "Rodio"],
    "Estados de la materia": ["Sólido", "Líquido", "Gaseoso", "Plasma", "Condensado"],
    "Inventos del siglo XX": ["Televisión", "Internet", "Penicilina", "Transistor", "Láser"],
  },
} satisfies Record<string, Record<string, string[]>>;

export const categoryFamilies = families;
const byFamily = Object.values(families).map(family => Object.entries(family));
const allCategories = byFamily.flat();

function sample<T>(pool: readonly T[], count: number, next: (limit: number) => number) {
  const available = [...pool];
  return Array.from({ length: count }, () => available.splice(next(available.length), 1)[0]);
}

function candidateMasks(board: string[]) {
  const indexes = new Map(board.map((word, index) => [answerKey(word), index]));
  const masks = new Set<number>();
  for (const [, words] of allCategories) {
    const present = words.flatMap(word => {
      const index = indexes.get(answerKey(word));
      return index === undefined ? [] : [index];
    });
    function collect(start: number, needed: number, mask: number) {
      if (!needed) { masks.add(mask); return; }
      for (let i = start; i <= present.length - needed; i++) collect(i + 1, needed - 1, mask | (1 << present[i]));
    }
    collect(0, 4, 0);
  }
  return [...masks];
}

export function hasUniqueConnectionPartition(board: string[]) {
  if (board.length !== 16 || new Set(board.map(answerKey)).size !== 16) return false;
  const masks = candidateMasks(board);
  function count(remaining: number): number {
    if (!remaining) return 1;
    const first = remaining & -remaining;
    let solutions = 0;
    for (const mask of masks) {
      if (!(mask & first) || (mask & remaining) !== mask) continue;
      solutions += count(remaining ^ mask);
      if (solutions > 1) break;
    }
    return solutions;
  }
  return count((1 << 16) - 1) === 1;
}

export function generateConnections(difficulty: Difficulty, next: (limit: number) => number) {
  const [first, second, third, fourth] = sample(byFamily, 4, next);
  const quotas = difficulty === "hard" ? [4, 0, 0, 0] : difficulty === "medium" ? [2, 1, 1, 0] : [1, 1, 1, 1];
  const solution = [first, second, third, fourth].flatMap((family, index) =>
    sample(family, quotas[index], next).map(([label, words]) => [label, ...sample(words, 4, next)].join("|"))).join("\n");
  const connections = connectionBoard(solution).map(({ word }) => word);
  return {
    public: { question: "Relaciona las dieciséis palabras en cuatro grupos de cuatro.", connections },
    solution,
    explanation: "Cada grupo comparte una categoría.",
  };
}
