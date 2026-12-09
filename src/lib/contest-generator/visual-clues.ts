import type { Difficulty, Round } from "./model";

type Drawing = {
  id: string;
  answer: string;
  aliases?: string[];
  outline: string;
  details: string;
};

const drawings: Drawing[] = [
  {
    id: "umbrella", answer: "Paraguas", aliases: ["Un paraguas"],
    outline: '<path d="M37 92C39 51 84 24 120 24s81 27 83 68c-14-14-28-14-42 0-14-14-27-14-41 0-14-14-27-14-41 0-14-14-28-14-42 0Z"/><path d="M120 21v113c0 20 29 20 29 1" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/>',
    details: '<path d="M79 92q7-49 41-68m41 68q-7-49-41-68" fill="none" stroke="#f8eecc" stroke-width="4"/>',
  },
  {
    id: "fish", answer: "Pez", aliases: ["Un pez", "Pescado"],
    outline: '<path d="M34 80c29-36 60-47 98-30l22-22 8 37 39-20-10 35 10 35-39-20-19 30-7-19c-39 19-74 7-102-26Z"/>',
    details: '<circle cx="66" cy="73" r="7" fill="#f8eecc"/><path d="M90 59q16 22 0 43m21-33q10 10 0 20m18-20q10 10 0 20" fill="none" stroke="#f8eecc" stroke-width="4" stroke-linecap="round"/>',
  },
  {
    id: "guitar", answer: "Guitarra", aliases: ["Guitarra acústica", "Una guitarra"],
    outline: '<path d="M26 112c-12-29 12-55 39-47 11 3 12 7 22-2l18-15c7-6 14-5 20-2l52-28 1-7 31-4 9 23-25 16-6-4-55 29c1 10-7 17-17 19-13 3-14 3-19 17-10 30-56 38-70 5Z"/>',
    details: '<circle cx="96" cy="78" r="15" fill="#f8eecc"/><path d="m51 108 146-81m-141 87 145-81" fill="none" stroke="#f8eecc" stroke-width="2.5"/><path d="m46 100 15 24" stroke="#f8eecc" stroke-width="6"/>',
  },
  {
    id: "key", answer: "Llave", aliases: ["Una llave"],
    outline: '<path fill-rule="evenodd" d="M34 84a38 38 0 1 1 73-16h97v18h-15v18h-18V88h-17v13h-20V86h-29A38 38 0 0 1 34 84Zm42-18a11 11 0 1 0 0 22 11 11 0 0 0 0-22Z"/>',
    details: '<path d="M111 75h81M52 59c6-11 20-15 32-11" fill="none" stroke="#f8eecc" stroke-width="4" stroke-linecap="round"/>',
  },
  {
    id: "rocket", answer: "Cohete", aliases: ["Un cohete", "Cohete espacial"],
    outline: '<path d="M120 12c-29 22-33 47-29 74L72 111l31-5 5 15h24l5-15 31 5-19-25c4-27 0-52-29-74Z"/><path d="M111 125h18l-9 24Z"/>',
    details: '<circle cx="120" cy="58" r="13" fill="#f8eecc"/><path d="M98 37h44m-38 62h32" fill="none" stroke="#f8eecc" stroke-width="4"/>',
  },
  {
    id: "telescope", answer: "Telescopio", aliases: ["Un telescopio", "Catalejo"],
    outline: '<path d="m61 76 101-49 8 17-104 47-9-3-7-9Zm97-57 18-9 19 41-17 9ZM114 81h12l34 60h-10l-24-33v33h-11v-33l-20 33H83Z"/>',
    details: '<path d="m71 76 80-38m19-8 9 18" fill="none" stroke="#f8eecc" stroke-width="3" stroke-linecap="round"/>',
  },
  {
    id: "locomotive", answer: "Locomotora", aliases: ["Una locomotora", "Tren", "Tren de vapor", "Máquina de tren"],
    outline: '<path d="M32 105h18V71h82V46h49v24h15v35h12v17H28v-11Zm26-56h18v23H58Zm75-18h53v15h-53Z"/><circle cx="68" cy="122" r="18"/><circle cx="107" cy="122" r="18"/><circle cx="165" cy="122" r="24"/>',
    details: '<path d="M145 55h24v24h-24Z" fill="#f8eecc"/><path d="M57 89h76m-65 33h39" stroke="#f8eecc" stroke-width="4"/><circle cx="165" cy="122" r="10" fill="#f8eecc"/>',
  },
  {
    id: "camera", answer: "Cámara de fotos", aliases: ["Cámara", "Cámara fotográfica", "Máquina de fotos"],
    outline: '<path d="M39 54h32l14-17h51l14 17h48c7 0 11 4 11 11v62c0 7-4 11-11 11H39c-7 0-11-4-11-11V65c0-7 4-11 11-11Z"/><path d="M160 46h24v10h-24Z"/>',
    details: '<circle cx="119" cy="96" r="29" fill="none" stroke="#f8eecc" stroke-width="6"/><circle cx="119" cy="96" r="17" fill="#f8eecc"/><rect x="174" y="68" width="21" height="13" rx="3" fill="#f8eecc"/>',
  },
];

function picture(drawing: Drawing, variant: "shadow" | "blur" | "reveal", alternate: boolean) {
  const muted = variant === "shadow";
  const fill = muted ? "#173f32" : "#c15e36";
  const background = alternate ? "#e5efd9" : "#f7e6bd";
  const transform = alternate ? ' transform="translate(240 0) scale(-1 1)"' : "";
  const filter = variant === "blur" ? ' filter="url(#soft)"' : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 240 160"><defs><filter id="soft"><feGaussianBlur stdDeviation="3.1"/></filter></defs><rect width="240" height="160" fill="${background}"/><g color="${fill}" fill="${fill}"${transform}${filter}>${drawing.outline}${muted ? "" : drawing.details}</g></svg>`;
  return "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
}

export function visualCandidates(difficulty: Difficulty) {
  if (difficulty === "easy") return drawings;
  if (difficulty === "hard") return [...drawings.slice(4), ...drawings.slice(0, 4)];
  return [drawings[2], drawings[5], drawings[6], drawings[7], ...drawings.slice(0, 2), drawings[3], drawings[4]];
}

export function buildVisualClue(drawing: Drawing, alternate: boolean): Pick<Round, "public" | "solution" | "explanation" | "aliases" | "factId" | "visual"> {
  return {
    public: { question: "¿Qué objeto se esconde en la ilustración?" },
    solution: drawing.answer,
    aliases: drawing.aliases ?? [],
    explanation: "La última imagen muestra la ilustración completa.",
    factId: "visual-object-" + drawing.id,
    visual: {
      silhouetteUrl: picture(drawing, "shadow", alternate),
      blurredUrl: picture(drawing, "blur", alternate),
      solutionUrl: picture(drawing, "reveal", alternate),
    },
  };
}
