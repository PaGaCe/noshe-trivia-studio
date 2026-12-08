"use client";

import { LA_UNION_LETTERS, LA_UNION_NUMBERS, readLaUnionPairs, writeLaUnionPairs } from "@/lib/domain";

type LaUnionInputProps = {
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
};

export function LaUnionInput({ value, disabled = false, onChange }: LaUnionInputProps) {
  const pairs = readLaUnionPairs(value);
  const assigned = new Set(Object.values(pairs));

  return (
    <fieldset disabled={disabled} className="space-y-2">
      <legend className="sr-only">Relaciona cada letra con un número</legend>
      {LA_UNION_LETTERS.map((letter) => (
        <label key={letter} className="flex items-center gap-3 rounded-xl bg-white/70 p-2">
          <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#173F32] text-xl font-black text-white">
            {letter}
          </span>
          <span className="sr-only">Número para la letra {letter}</span>
          <select
            required
            value={pairs[letter]}
            onChange={(event) => {
              const number = LA_UNION_NUMBERS.find((option) => option === event.target.value) || "";
              if (!number || number === pairs[letter] || !assigned.has(number)) {
                onChange(writeLaUnionPairs({ ...pairs, [letter]: number }));
              }
            }}
            className="min-h-11 w-full rounded-lg border border-[#173F32]/20 bg-white px-3 text-base font-bold text-[#173F32] disabled:opacity-50"
          >
            <option value="">Elige un número</option>
            {LA_UNION_NUMBERS.map((number) => (
              <option key={number} value={number} disabled={number !== pairs[letter] && assigned.has(number)}>
                {number}
              </option>
            ))}
          </select>
        </label>
      ))}
    </fieldset>
  );
}
