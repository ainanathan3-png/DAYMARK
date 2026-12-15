"use client";

import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { useTracker } from "@/hooks/use-tracker";
import { saveTask, STATUS_LABEL } from "@/lib/tasks";
import type { Task } from "@/types/tracker";

export function TaskRow({ task, onOpen, children }: { task: Task; onOpen?: () => void; children?: ReactNode }) {
  const { update } = useTracker();
  const done = task.status === "done";
  const toggle = () => update(data => saveTask(data, { ...task, status: done ? "todo" : "done" }));
  return <li className={`task-row ${task.status}`}>
    <button className="task-check" onClick={toggle} aria-pressed={done} aria-label={`${done ? "Reopen" : "Complete"} ${task.title}`}><i>{done && <Check size={14} strokeWidth={3} />}</i></button>
    <div className="task-copy">
      {onOpen ? <button className="task-title" onClick={onOpen}>{task.title}</button> : <span className="task-title">{task.title}</span>}
      {task.note && <p>{task.note}</p>}
      {task.status === "doing" && <span className="tag warn">{STATUS_LABEL.doing}</span>}
    </div>
    {children}
  </li>;
}
