"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { orderingLetters, readLetterSequence } from "@/lib/domain";

type LetterOrderInputProps = {
  value: string;
  disabled?: boolean;
  onOrderChange: (value: string) => void;
};

export function LetterOrderInput({
  value,
  disabled = false,
  onOrderChange,
}: LetterOrderInputProps) {
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const dragIndexRef = useRef<number | null>(null);
  const letters = useMemo(() => {
    const sequence = readLetterSequence(value);
    return [
      ...sequence,
      ...orderingLetters.filter((letter) => !sequence.includes(letter)),
    ];
  }, [value]);
  const lettersRef = useRef(letters);
  useEffect(() => {
    lettersRef.current = letters;
  }, [letters]);
  const dragPointerIdRef = useRef<number | null>(null);
  const letterColors: Record<(typeof orderingLetters)[number], string> = {
    A: "#E77D62",
    B: "#70A6D8",
    C: "#E8BE50",
    D: "#B08BC7",
    E: "#78A985",
  };

  function moveLetter(from: number, to: number) {
    const currentLetters = lettersRef.current;
    if (to < 0 || to >= currentLetters.length || from === to) return;

    const updated = [...currentLetters];
    const [letter] = updated.splice(from, 1);
    updated.splice(to, 0, letter);
    lettersRef.current = updated;
    onOrderChange(updated.join("-"));
    dragIndexRef.current = to;
    setDraggingIndex(to);
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, index: number) {
    if (disabled) return;
    event.preventDefault();
    dragIndexRef.current = index;
    dragPointerIdRef.current = event.pointerId;
    setDraggingIndex(index);
    setDropIndex(index);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function continueDrag(event: PointerEvent<HTMLButtonElement>) {
    if (dragPointerIdRef.current !== event.pointerId) return;
    const from = dragIndexRef.current;
    if (from === null) return;

    const target = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>("[data-letter-index]");
    const to = Number(target?.dataset.letterIndex);
    if (Number.isInteger(to)) {
      setDropIndex(to);
      if (to !== from) moveLetter(from, to);
    }
  }

  function finishDrag(event: PointerEvent<HTMLButtonElement>) {
    if (dragPointerIdRef.current !== event.pointerId) return;
    dragPointerIdRef.current = null;
    dragIndexRef.current = null;
    setDraggingIndex(null);
    setDropIndex(null);
  }

  return (
    <div className="space-y-2" role="list" aria-label="Ordena las cinco letras">
      {letters.map((letter, index) => (
        <div
          key={letter}
          data-letter-index={index}
          role="listitem"
          className={`flex items-center gap-2 rounded-xl border-2 p-2 transition-all duration-150 ${
            dropIndex === index && draggingIndex !== null
              ? "scale-[1.02] border-[#E8BE50] bg-[#E8BE50]/20 ring-2 ring-[#E8BE50]"
              : "border-white/25 bg-white/15"
          }`}
        >
          <button
            type="button"
            disabled={disabled}
            onPointerDown={(event) => startDrag(event, index)}
            onPointerMove={continueDrag}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            className={`flex min-h-14 min-w-0 flex-1 touch-none select-none cursor-grab items-center gap-3 rounded-lg px-3 text-left transition-all duration-150 active:cursor-grabbing disabled:opacity-50 ${draggingIndex === index ? "z-10 scale-105 -rotate-1 bg-white/25 shadow-xl ring-2 ring-[#E8BE50]" : "active:bg-white/15"}`}
            aria-label={`Arrastra la letra ${letter} para cambiar su posición`}
          >
            <span className="text-xl text-[#E8BE50]" aria-hidden="true">⠿</span>
            <span
              className="flex h-9 w-9 items-center justify-center rounded-lg text-lg font-black text-[#173F32]"
              style={{ backgroundColor: letterColors[letter] }}
            >
              {letter}
            </span>
            <span className="text-sm font-bold text-white/80">
              Posición {index + 1}
            </span>
          </button>
          <div className="flex flex-col">
            <button
              type="button"
              onClick={() => moveLetter(index, index - 1)}
              disabled={disabled || index === 0}
              className="rounded px-2 py-1 font-black text-white disabled:opacity-25"
              aria-label={`Mover ${letter} hacia arriba`}
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => moveLetter(index, index + 1)}
              disabled={disabled || index === letters.length - 1}
              className="rounded px-2 py-1 font-black text-white disabled:opacity-25"
              aria-label={`Mover ${letter} hacia abajo`}
            >
              ↓
            </button>
          </div>
        </div>
      ))}
      <p className="sr-only" aria-live="polite">
        Orden actual: {letters.join(", ")}
      </p>
    </div>
  );
}
