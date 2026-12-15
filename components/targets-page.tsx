"use client";

import { ArrowRight, Copy, Pencil, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PeriodNav } from "@/components/period-nav";
import { QuickAdd } from "@/components/quick-add";
import { TaskForm } from "@/components/task-form";
import { TaskRow } from "@/components/task-row";
import { PageHeader, ProgressBar } from "@/components/ui";
import { useTracker } from "@/hooks/use-tracker";
import { addDays, formatDate, isValidDate, isoWeek, weekKey } from "@/lib/dates";
import { blankTask, copyCandidates, periodStep, removeTask, saveTask, tasksFor } from "@/lib/tasks";
import { percentage } from "@/lib/tracker";
import type { Task, TaskPeriod } from "@/types/tracker";

const FILTERS = { all: "All", open: "To do", done: "Done" } as const;

export function TargetsPage({ period }: { period: TaskPeriod }) {
  const { data, today, update } = useTracker();
  const params = useSearchParams();
  const daily = period === "day";
  const param = params.get(daily ? "date" : "week");
  const current = daily ? today : weekKey(today);
  const date = param && isValidDate(param) ? (daily ? param : weekKey(param)) : current;
  const [filter, setFilter] = useState<keyof typeof FILTERS>("all");
  const [editing, setEditing] = useState<Task | null>(null);
  const [clock, setClock] = useState(() => new Date().toTimeString().slice(0, 5));
  const touch = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date().toTimeString().slice(0, 5)), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  function go(next: string) {
    if (!isValidDate(next)) return;
    const target = daily ? next : weekKey(next);
    window.history.pushState(null, "", target === current ? window.location.pathname : `?${daily ? "date" : "week"}=${target}`);
  }
  const step = (direction: -1 | 1) => go(addDays(date, direction * periodStep(period)));

  const tasks = tasksFor(data, period, date);
  const done = tasks.filter(task => task.status === "done").length;
  const shown = tasks.filter(task => filter === "all" || (filter === "done") === (task.status === "done"));
  const copies = copyCandidates(data, period, date);
  function copyOver() {
    const added = copies.map(task => ({ ...blankTask(period, date, task.title), note: task.note, remindAt: task.remindAt }));
    update(previous => added.reduce(saveTask, previous), `Copied ${added.length} unfinished.`);
  }

  function move(task: Task) {
    const next = addDays(task.date, periodStep(period));
    update(previous => saveTask(previous, { ...task, date: next }), `Moved to ${daily ? "" : "the week of "}${formatDate(next)}.`, previous => saveTask(previous, task));
  }

  return <div className="list-page"
    onTouchStart={event => { const point = event.touches[0]; touch.current = { x: point.clientX, y: point.clientY }; }}
    onTouchEnd={event => {
      const start = touch.current;
      touch.current = null;
      if (!start || editing) return;
      const x = event.changedTouches[0].clientX - start.x;
      const y = event.changedTouches[0].clientY - start.y;
      if (Math.abs(x) > 90 && Math.abs(y) < 50) step(x < 0 ? 1 : -1);
    }}>
    <PageHeader title={daily ? "Daily targets" : "Weekly targets"} description={daily ? "What do you want to finish?" : "Bigger things to finish this week."} />
      <PeriodNav label={daily ? formatDate(date, { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : `Week ${isoWeek(date)} · ${formatDate(date)} – ${formatDate(addDays(date, 6))}`}
        isCurrent={date === current} currentLabel={daily ? "Today" : "This week"} onStep={step} onCurrent={() => go(current)} picker={{ type: "date", value: date, onPick: go }} />

      {daily && <div className="week-strip">{Array.from({ length: 7 }, (_, index) => addDays(weekKey(date), index)).map(day => {
        const items = tasksFor(data, "day", day);
        const finished = items.filter(task => task.status === "done").length;
        return <button key={day} className={`card ${day === date ? "selected" : ""} ${day === today ? "today" : ""}`} onClick={() => go(day)} aria-pressed={day === date} aria-label={`${formatDate(day, { weekday: "long", month: "long", day: "numeric" })}, ${finished} of ${items.length} done`}>
          <span>{formatDate(day, { weekday: "narrow" })}</span><strong>{formatDate(day, { day: "numeric" })}</strong><small>{items.length ? `${finished}/${items.length}` : "–"}</small>
        </button>;
      })}</div>}

      <section className="card list-card">
        <div className="list-summary"><strong>{done} of {tasks.length} done</strong><span>{percentage(done, tasks.length)}%</span></div>
        <ProgressBar value={done} target={tasks.length} />
        {copies.length > 0 && <button className="button secondary copy-over" onClick={copyOver}><Copy size={14} /> Copy {copies.length} unfinished from {daily ? "the day before" : "last week"}</button>}
        <QuickAdd period={period} date={date} onDetails={setEditing} />
        <div className="chips" role="group" aria-label="Filter">{(Object.keys(FILTERS) as (keyof typeof FILTERS)[]).map(key => <button key={key} className="chip" aria-pressed={filter === key} onClick={() => setFilter(key)}>{FILTERS[key]} {key === "all" ? tasks.length : key === "done" ? done : tasks.length - done}</button>)}</div>
        {shown.length ? <ul className="task-list">{shown.map(task => <TaskRow key={task.id} task={task} onOpen={() => setEditing(task)}>
          {task.remindAt && task.status !== "done" && <span className={`tag ${date === today && task.remindAt < clock ? "danger-tag" : ""}`}>{task.remindAt}{date === today && task.remindAt < clock ? " · overdue" : ""}</span>}
          <div className="row-actions">
            {task.status === "todo" && <button className="chip" onClick={() => update(previous => saveTask(previous, { ...task, status: "doing" }))}>Start</button>}
            <button className="icon-button edit-action" onClick={() => setEditing(task)} aria-label={`Edit ${task.title}`} title="Edit"><Pencil size={17} /></button>
            <button className="icon-button" onClick={() => move(task)} aria-label={`Move ${task.title} to ${daily ? "the next day" : "next week"}`} title={daily ? "Move to next day" : "Move to next week"}><ArrowRight size={17} /></button>
            <button className="icon-button delete" onClick={() => update(previous => removeTask(previous, task.id), "Target deleted.", previous => saveTask(previous, task))} aria-label={`Delete ${task.title}`} title="Delete"><Trash2 size={17} /></button>
          </div>
        </TaskRow>)}</ul> : <p className="list-empty">{tasks.length ? "Nothing matches this filter." : "No targets yet. Add one above."}</p>}
      </section>
    {editing && <TaskForm task={editing} onClose={() => setEditing(null)} />}
  </div>;
}
