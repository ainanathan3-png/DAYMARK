"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

export function PeriodNav({ label, isCurrent, currentLabel, onStep, onCurrent, picker }: {
  label: string;
  isCurrent: boolean;
  currentLabel: string;
  onStep: (direction: -1 | 1) => void;
  onCurrent: () => void;
  picker: { type: "date" | "month"; value: string; onPick: (value: string) => void };
}) {
  return <div className="period-nav">
    <button className="button secondary" onClick={() => onStep(-1)} aria-label="Previous"><ChevronLeft size={16} /></button>
    <strong aria-live="polite">{label}</strong>
    <button className="button secondary" onClick={() => onStep(1)} aria-label="Next"><ChevronRight size={16} /></button>
    <div className="period-jump">
      <input type={picker.type} value={picker.value} onChange={event => picker.onPick(event.target.value)} aria-label="Jump to" />
    <button className="button secondary" onClick={onCurrent} disabled={isCurrent}>{currentLabel}</button>
    </div>
  </div>;
}
