"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";

const groupColors = ["bg-[#E8BE50]", "bg-[#B9D2AC]", "bg-[#BFD9E9]", "bg-[#E3CBE1]"];

export function ConnectionGrouping({ board, disabled, buttonClass, onChange }: {
  board: string[];
  disabled: boolean;
  buttonClass: string;
  onChange: (value: string) => void;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const [groups, setGroups] = useState<number[][]>([]);

  function save(nextGroups: number[][]) {
    setGroups(nextGroups);
    setSelected([]);
    onChange((board.length === 12 || board.length === 16) && nextGroups.length === board.length / 4
      ? nextGroups.map(group => group.map(index => index.toString(16)).join("")).join("-") : "");
  }

  return <>
    <p className="text-sm font-bold">Selecciona cuatro palabras que tengan algo en común y forma un grupo.</p>
    <div className="grid grid-cols-4 gap-1.5">
      {board.map((word, index) => {
        const grouped = groups.findIndex(group => group.includes(index));
        const picked = selected.includes(index);
        return <button type="button" key={word} aria-pressed={picked} disabled={disabled || grouped >= 0}
          aria-label={grouped < 0 ? undefined : word + ", grupo " + (grouped + 1)}
          onClick={() => setSelected(previous => previous.includes(index)
            ? previous.filter(item => item !== index) : previous.length < 4 ? [...previous, index] : previous)}
          className={"min-h-12 min-w-0 break-words rounded-lg border px-1 py-2 text-xs font-black " +
            (grouped >= 0 ? groupColors[grouped] + " text-[#173F32]" : picked ? "bg-[#173F32] text-white" : "bg-white text-[#173F32]")}>{word}</button>;
      })}
    </div>
    <div className="flex flex-wrap gap-2">
      <button type="button" className={buttonClass} disabled={disabled || selected.length !== 4}
          onClick={() => save([...groups, selected])}>Formar grupo ({groups.length}/{board.length / 4})</button>
      {groups.length > 0 && <button type="button" aria-label="Deshacer último grupo" className={buttonClass} disabled={disabled}
        onClick={() => save(groups.slice(0, -1))}><RotateCcw size={16} /></button>}
    </div>
  </>;
}

export function ConnectionBoard({ board, groups }: { board: string[]; groups?: { label: string; words: string[] }[] }) {
  return groups ? <div className="grid gap-3 md:grid-cols-2" aria-label="Solución de La conexión oculta">
    {groups.map(({ label, words }, index) => <div key={label} className={"rounded-2xl p-3 text-[#173F32] " + groupColors[index]}>
      <p className="text-lg font-black md:text-2xl">{label}</p><p className="mt-1 text-sm font-bold md:text-lg">{words.join(" · ")}</p>
    </div>)}
  </div> : <div className="grid grid-cols-4 gap-1.5 md:gap-3" aria-label="Tablero de La conexión oculta">
    {board.map(word => <p key={word} className="grid min-h-12 min-w-0 place-items-center break-words rounded-lg bg-[#E4DFC9] p-1.5 text-xs font-black text-[#173F32] md:min-h-16 md:text-2xl">{word}</p>)}
  </div>;
}
