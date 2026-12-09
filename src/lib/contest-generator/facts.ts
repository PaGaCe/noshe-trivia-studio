import type { Difficulty, FactTopic, Source } from "./model";

type Fact = {
  id: string;
  topic: FactTopic;
  difficulty: Difficulty;
  question: string;
  answer: string;
  aliases?: string[];
  distractors: string[];
  explanation: string;
  source: Source;
};

const nasa = { name: "NASA · Planetas del sistema solar", url: "https://science.nasa.gov/solar-system/planets/" };
const nistSI = { name: "NIST · Unidades básicas del SI", url: "https://www.nist.gov/si-redefinition/definitions-si-base-units" };
const nistElements = {
  name: "NIST · Tabla periódica de los elementos",
  url: "https://www.nist.gov/pml/periodic-table-elements", referenceDate: "2024-06",
};

const planets = ["Mercurio", "Venus", "Tierra", "Marte", "Júpiter", "Saturno", "Urano", "Neptuno"];
const ordinals = ["primera", "segunda", "tercera", "cuarta", "quinta", "sexta", "séptima", "octava"];

const units = [
  ["longitud", "metro", "m"], ["masa", "kilogramo", "kg"], ["tiempo", "segundo", "s"],
  ["corriente eléctrica", "amperio", "A"], ["temperatura termodinámica", "kelvin", "K"],
  ["cantidad de sustancia", "mol", "mol"], ["intensidad luminosa", "candela", "cd"],
];

const elements = [
  ["Hidrógeno", "H"], ["Helio", "He"], ["Litio", "Li"], ["Berilio", "Be"], ["Boro", "B"],
  ["Carbono", "C"], ["Nitrógeno", "N"], ["Oxígeno", "O"], ["Flúor", "F"], ["Neón", "Ne"],
  ["Sodio", "Na"], ["Magnesio", "Mg"], ["Aluminio", "Al"], ["Silicio", "Si"], ["Fósforo", "P"],
  ["Azufre", "S"], ["Cloro", "Cl"], ["Argón", "Ar"], ["Potasio", "K"], ["Calcio", "Ca"],
  ["Escandio", "Sc"], ["Titanio", "Ti"], ["Vanadio", "V"], ["Cromo", "Cr"], ["Manganeso", "Mn"],
  ["Hierro", "Fe"], ["Cobalto", "Co"], ["Níquel", "Ni"], ["Cobre", "Cu"], ["Zinc", "Zn"],
];

export const factBank: Fact[] = [
  ...planets.map((answer, index): Fact => ({
    id: "planet-order-" + (index + 1), topic: "astronomy", difficulty: index === 0 || index === 2 ? "easy" : "medium",
    question: `¿Qué planeta ocupa la ${ordinals[index]} posición desde el Sol?`,
    answer, aliases: index === 2 ? ["La Tierra"] : [],
    distractors: planets.filter(name => name !== answer),
    explanation: `El orden de los planetas desde el Sol sitúa a ${answer} en la ${ordinals[index]} posición.`,
    source: nasa,
  })),
  ...units.map(([quantity, answer, symbol], index): Fact => ({
    id: "si-base-" + symbol, topic: "science", difficulty: index < 3 ? "easy" : index < 5 ? "medium" : "hard",
    question: `¿Cuál es la unidad básica de ${quantity} en el Sistema Internacional?`,
    answer, aliases: answer === "amperio" ? [symbol, "ampere"] : [symbol],
    distractors: units.map(unit => unit[1]).filter(unit => unit !== answer),
    explanation: `La unidad básica de ${quantity} es el ${answer}, con símbolo ${symbol}.`,
    source: nistSI,
  })),
  ...elements.map(([answer, symbol], index): Fact => ({
    id: "element-number-" + (index + 1), topic: "science",
    difficulty: [0, 1, 5, 6, 7].includes(index) ? "easy" : index < 20 ? "medium" : "hard",
    question: `¿Qué elemento químico tiene número atómico ${index + 1}?`,
    answer, aliases: answer === "Zinc" ? [symbol, "Cinc"] : [symbol],
    distractors: elements.map(element => element[0]).filter(element => element !== answer),
    explanation: `El número atómico ${index + 1} corresponde a ${answer} (${symbol}).`,
    source: nistElements,
  })),
];

export const topTenBank = Array.from({ length: 3 }, (_, group) => {
  const offset = group * 10;
  return {
    id: "atomic-number-" + (offset + 1) + "-" + (offset + 10),
    question: `Indica los diez elementos con número atómico del ${offset + 1} al ${offset + 10}, en cualquier orden.`,
    solution: elements.slice(offset, offset + 10).map(([element, symbol]) =>
      element === "Zinc" ? [element, symbol, "Cinc"].join("|") : [element, symbol].join("|")).join("\n"),
    explanation: "La clasificación sigue el número atómico, de menor a mayor.",
    source: nistElements,
  };
});
