"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import {
  LA_UNION_LETTERS,
  LA_UNION_NUMBERS,
  readLaUnionPairs,
  readLaUnionLabels,
  writeLaUnionPairs,
} from "@/lib/domain";

type LaUnionInputProps = {
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
};

export function LaUnionInput({
  value,
  disabled = false,
  onChange,
}: LaUnionInputProps) {
  const orderedNumbers = useMemo(() => {
    const parsed = readLaUnionPairs(value);
    const assigned = LA_UNION_LETTERS.map((letter) => parsed[letter]);
    const missing = LA_UNION_NUMBERS.filter((number) => !assigned.includes(number));
    return assigned.map(
      (number) => number || missing.shift() || LA_UNION_NUMBERS[0],
    );
  }, [value]);
  const labels = readLaUnionLabels(value);
  const orderedNumbersRef = useRef(orderedNumbers);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const rowNumbers = ["#E77D62", "#70A6D8", "#E8BE50", "#B08BC7", "#78A985"];
  useEffect(() => {
    orderedNumbersRef.current = orderedNumbers;
  }, [orderedNumbers]);

  function moveNumber(from: number, to: number) {
    const updated = [...orderedNumbersRef.current];
    if (to < 0 || to >= updated.length || from === to) return;
    const [number] = updated.splice(from, 1);
    updated.splice(to, 0, number);
    orderedNumbersRef.current = updated;
    setDragIndex(to);
    setDraggingIndex(to);
    onChange(
      writeLaUnionPairs({
        A: updated[0],
        B: updated[1],
        C: updated[2],
        D: updated[3],
        E: updated[4],
      }),
    );
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, index: number) {
    if (disabled) return;
    event.preventDefault();
    pointerIdRef.current = event.pointerId;
    setDragIndex(index);
    setDraggingIndex(index);
    setDropIndex(index);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function continueDrag(event: PointerEvent<HTMLButtonElement>) {
    if (pointerIdRef.current !== event.pointerId || dragIndex === null) return;
    const target = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>("[data-union-index]");
    const to = Number(target?.dataset.unionIndex);
    if (Number.isInteger(to)) {
      setDropIndex(to);
      if (to !== dragIndex) moveNumber(dragIndex, to);
    }
  }

  function finishDrag(event: PointerEvent<HTMLButtonElement>) {
    if (pointerIdRef.current !== event.pointerId) return;
    pointerIdRef.current = null;
    setDragIndex(null);
    setDraggingIndex(null);
    setDropIndex(null);
  }

  return (
    <div className="space-y-2" role="list" aria-label="Relaciona cada letra con un número">
      {LA_UNION_LETTERS.map((letter, index) => (
        <div
          key={letter}
          data-union-index={index}
          role="listitem"
          className={`flex items-center gap-3 rounded-xl border p-2 transition-all duration-150 ${
            dropIndex === index && draggingIndex !== null
              ? "scale-[1.02] border-[#E8BE50] bg-[#F7EBCB] ring-2 ring-[#E8BE50]"
              : "border-transparent bg-white/70"
          }`}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#173F32] text-xl font-black text-white">
            {labels.letters[letter] || letter}
          </span>
          <span className="flex-1 text-center text-sm font-bold text-[#829487]">
            une con
          </span>
          <button
            type="button"
            disabled={disabled}
            onPointerDown={(event) => startDrag(event, index)}
            onPointerMove={continueDrag}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            className={`flex h-14 min-w-16 touch-none select-none items-center justify-center rounded-xl text-xl font-black text-[#173F32] shadow-sm transition-all duration-150 active:scale-110 active:shadow-lg disabled:opacity-50 ${draggingIndex === index ? "z-10 scale-110 -rotate-2 cursor-grabbing shadow-xl ring-4 ring-[#173F32]/25" : "cursor-grab"}`}
            style={{ backgroundColor: rowNumbers[index], WebkitTouchCallout: "none" }}
            aria-label={`Arrastra ${labels.numbers[orderedNumbers[index]]} para relacionarlo con ${labels.letters[letter]}`}
          >
            {labels.numbers[orderedNumbers[index]] || orderedNumbers[index]}
          </button>
          <div className="flex flex-col">
            <button
              type="button"
              onClick={() => moveNumber(index, index - 1)}
              disabled={disabled || index === 0}
              className="px-2 font-black disabled:opacity-25"
              aria-label={`Mover el número ${orderedNumbers[index]} arriba`}
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => moveNumber(index, index + 1)}
              disabled={disabled || index === LA_UNION_LETTERS.length - 1}
              className="px-2 font-black disabled:opacity-25"
              aria-label={`Mover el número ${orderedNumbers[index]} abajo`}
            >
              ↓
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
