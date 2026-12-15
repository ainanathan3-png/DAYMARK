"use client";

import { ChevronRight, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { QuickAdd } from "@/components/quick-add";
import { TaskRow } from "@/components/task-row";
import { useTracker } from "@/hooks/use-tracker";
import { parseDate, weekKey } from "@/lib/dates";
import { tasksFor } from "@/lib/tasks";
import type { TaskPeriod } from "@/types/tracker";

export const LAST_BACKUP_KEY = "daymark.last-backup";
const NUDGE_KEY = "daymark.reminder-nudge-dismissed";
const BACKUP_AGE_MS = 14 * 86_400_000;

export function Nudges() {
  const { data, today } = useTracker();
  // Dashboard pages only render in the browser, after saved data has loaded.
  const [lastBackup] = useState(() => localStorage.getItem(LAST_BACKUP_KEY));
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(NUDGE_KEY) === "1");
  const hasData = Object.keys(data.entries).length > 0 || Boolean(data.tasks?.length) || Boolean(data.expenses?.length);
  const backupDue = hasData && (!lastBackup || parseDate(today).getTime() - new Date(lastBackup).getTime() > BACKUP_AGE_MS);
  const noReminders = !data.settings.notifications && !Object.values(data.settings.slots ?? {}).some(slot => slot.enabled);
  const suggestReminders = noReminders && !dismissed;
  if (!backupDue && !suggestReminders) return null;

  return <div className="nudges">
    {backupDue && <div className="nudge"><span>{lastBackup ? "Your last backup is over two weeks old." : "Your data lives only in this browser and isn't backed up yet."}</span><Link href="/settings#backup">Back up</Link></div>}
    {suggestReminders && <div className="nudge"><span>Want a nudge to check in?</span><Link href="/settings#reminders">Set reminders</Link><button className="icon-button" aria-label="Dismiss" onClick={() => { localStorage.setItem(NUDGE_KEY, "1"); setDismissed(true); }}><X size={16} /></button></div>}
  </div>;
}

/** How many open targets a dashboard card lists before linking to the full page. */
const PREVIEW = 5;

export function TaskCard({ period, title, href }: { period: TaskPeriod; title: string; href: string }) {
  const { data, today } = useTracker();
  const date = period === "day" ? today : weekKey(today);
  const tasks = tasksFor(data, period, date);
  const open = tasks.filter(task => task.status !== "done");
  return <section className="card list-card">
    <div className="list-summary"><h2>{title}</h2><span className="list-count">{tasks.length - open.length} of {tasks.length} done</span></div>
    <QuickAdd period={period} date={date} />
    {open.length ? <ul className="task-list">{open.slice(0, PREVIEW).map(task => <TaskRow key={task.id} task={task} />)}</ul> : <p className="list-empty">{tasks.length ? "All done. Nice work." : "Nothing listed yet. Add your first one above."}</p>}
    <Link className="text-link" href={href}>{open.length > PREVIEW ? `+ ${open.length - PREVIEW} more` : "Open full list"} <ChevronRight size={15} /></Link>
  </section>;
}
