"use client";

import { Plus, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { useTracker } from "@/hooks/use-tracker";
import { saveTask, blankTask } from "@/lib/tasks";
import type { Task, TaskPeriod } from "@/types/tracker";

export function QuickAdd({ period, date, onDetails }: { period: TaskPeriod; date: string; onDetails?: (task: Task) => void }) {
  const { update } = useTracker();
  const [title, setTitle] = useState("");

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    const task = blankTask(period, date, title.trim());
    update(previous => saveTask(previous, task));
    setTitle("");
  }

  return <form className="quick-add" onSubmit={submit}>
    <input value={title} maxLength={200} placeholder="Add a target…" aria-label={period === "day" ? "Add a daily target" : "Add a weekly target"} enterKeyHint="done" onChange={event => setTitle(event.target.value)} />
    <button type="submit" className="button primary" disabled={!title.trim()}><Plus size={18} /><span className="sr-only">Add</span></button>
    {onDetails && <button type="button" className="button secondary" aria-label="Add with details" title="Add with details" onClick={() => { onDetails(blankTask(period, date, title)); setTitle(""); }}><SlidersHorizontal size={17} /></button>}
  </form>;
}
