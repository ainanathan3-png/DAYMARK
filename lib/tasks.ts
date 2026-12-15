import { addDays, newId } from "./dates.ts";
import type { Task, TaskPeriod, TaskStatus, TrackerData } from "../types/tracker.ts";

export const STATUS_LABEL: Record<TaskStatus, string> = { todo: "To do", doing: "In progress", done: "Done" };

export function tasksFor(data: TrackerData, period: TaskPeriod, date: string): Task[] {
  return (data.tasks ?? []).filter(task => task.period === period && task.date === date);
}

export function blankTask(period: TaskPeriod, date: string, title: string): Task {
  return { id: newId(), period, date, title, note: "", status: "todo", createdAt: new Date().toISOString() };
}

/** Adds the task, or replaces the one with the same id. */
export function saveTask(data: TrackerData, task: Task): TrackerData {
  const tasks = data.tasks ?? [];
  return { ...data, tasks: tasks.some(item => item.id === task.id) ? tasks.map(item => item.id === task.id ? task : item) : [...tasks, task] };
}

export function removeTask(data: TrackerData, id: string): TrackerData {
  return { ...data, tasks: (data.tasks ?? []).filter(task => task.id !== id) };
}

export function periodStep(period: TaskPeriod): number {
  return period === "day" ? 1 : 7;
}

/** Unfinished tasks from the previous period whose titles are not already in this one. */
export function copyCandidates(data: TrackerData, period: TaskPeriod, date: string): Task[] {
  const taken = new Set(tasksFor(data, period, date).map(task => task.title.toLowerCase()));
  return tasksFor(data, period, addDays(date, -periodStep(period))).filter(task => {
    const title = task.title.toLowerCase();
    if (task.status === "done" || taken.has(title)) return false;
    taken.add(title);
    return true;
  });
}
