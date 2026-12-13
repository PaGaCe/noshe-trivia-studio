import type { Difficulty } from "./model";

type LogoPair = {
  brand: string;
  difficulty: Difficulty;
  mystery: string;
  solution: string;
};

// Los créditos y las dos fuentes de cada pareja se conservan en BANCO_LOGOS.md.
export const logoBank: readonly LogoPair[] = [
  { brand: "Spotify", difficulty: "easy", mystery: "30b1ef1099ca", solution: "972003e6dcaf" },
  { brand: "YouTube", difficulty: "easy", mystery: "54c9aa4eb0b6", solution: "20c0763314d9" },
  { brand: "Microsoft", difficulty: "medium", mystery: "c18e6820c0fc", solution: "16c4e0004bda" },
  { brand: "Mastercard", difficulty: "medium", mystery: "7ca7d15e8a62", solution: "3e20c9d9f8d2" },
  { brand: "Dropbox", difficulty: "hard", mystery: "61b501db1f86", solution: "60583cb13506" },
];
