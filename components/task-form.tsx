"use client";

import { useState } from "react";
import { Modal } from "@/components/modal";
import { useTracker } from "@/hooks/use-tracker";
import { formatDate, isValidDate, isoWeek, weekKey } from "@/lib/dates";
import { requestReminderPermission } from "@/lib/reminders";
import { saveTask, STATUS_LABEL } from "@/lib/tasks";
import type { Task, TaskStatus } from "@/types/tracker";

export function TaskForm({ task, onClose }: { task: Task; onClose: () => void }) {
  const { update, notify } = useTracker();
  const [draft, setDraft] = useState(task);
  const set = (patch: Partial<Task>) => setDraft(previous => ({ ...previous, ...patch }));
  const weekly = task.period === "week";

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const title = draft.title.trim();
    if (!title || !isValidDate(draft.date)) return;
    const date = weekly ? weekKey(draft.date) : draft.date;
    const remindAt = weekly ? undefined : draft.remindAt || undefined;
    if (remindAt && typeof Notification !== "undefined") {
      void requestReminderPermission(Notification).then(permission => {
        if (permission !== "granted") notify("Notifications are off, so this reminder only shows while Daymark is on screen.");
      });
    }
    update(data => saveTask(data, { ...draft, title, note: draft.note.trim(), date, remindAt }), date === task.date ? undefined : `Moved to ${weekly ? "the week of " : ""}${formatDate(date)}.`);
    onClose();
  }

  return <Modal title={task.title ? "Edit target" : "New target"} onClose={onClose}>
    <form onSubmit={submit}>
      <label className="field">Title<input required autoFocus maxLength={200} value={draft.title} onChange={event => set({ title: event.target.value })} /></label>
      <label className="field">Note<textarea rows={3} maxLength={1000} value={draft.note} onChange={event => set({ note: event.target.value })} /></label>
      <div className="chips" role="radiogroup" aria-label="Status">{(Object.keys(STATUS_LABEL) as TaskStatus[]).map(status => <button type="button" role="radio" key={status} aria-checked={draft.status === status} className="chip" onClick={() => set({ status })}>{STATUS_LABEL[status]}</button>)}</div>
      <label className="field">{weekly ? "Week (pick any day)" : "Day"}<input type="date" required value={draft.date} onChange={event => set({ date: event.target.value })} />
        {weekly && isValidDate(draft.date) && <small>Week {isoWeek(draft.date)}, starting {formatDate(weekKey(draft.date))}</small>}
      </label>
      {!weekly && <label className="field">Reminder time (optional)<input type="time" value={draft.remindAt ?? ""} onChange={event => set({ remindAt: event.target.value })} /></label>}
      <div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button type="submit" className="button primary">Save</button></div>
    </form>
  </Modal>;
}
