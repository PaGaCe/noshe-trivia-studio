import type { Difficulty } from "./model";

export const peopleBank: readonly { name: string; difficulty: Difficulty; young: string; later: string }[] = [
  { name: "Taylor Swift", difficulty: "easy", young: "f9820c8fe4bc", later: "882c7f64747e" },
  { name: "Justin Bieber", difficulty: "easy", young: "df7602132f2a", later: "514bc5bd1120" },
  { name: "Selena Gomez", difficulty: "medium", young: "2cf1da5781c5", later: "aa8288d9cfdf" },
  { name: "Miley Cyrus", difficulty: "medium", young: "ccf0b8d0f6da", later: "f7e67b0e5f64" },
  { name: "Demi Lovato", difficulty: "hard", young: "a6755c432463", later: "99627d977ad8" },
];
