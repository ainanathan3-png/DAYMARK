"use client";

import { Bell, CalendarPlus } from "lucide-react";
import { useTracker } from "@/hooks/use-tracker";
import { dateKey } from "@/lib/dates";
import { showNotification } from "@/lib/notify";
import { buildCalendar, DEFAULT_SLOTS, resolveReminderToggle } from "@/lib/reminders";
import type { ReminderSlot, Settings, SlotSetting } from "@/types/tracker";

const SLOT_COPY: Record<ReminderSlot, [string, string]> = {
  morning: ["Morning plan", "Set your targets for the day."],
  weekly: ["Sunday review", "Look back at the week and plan the next."],
  expenses: ["Spending log", "Only if nothing is logged that day."],
};

export function ReminderSettings() {
  const { data, saveSettings, notify } = useTracker();
  const settings = data.settings;
  const slots = { ...DEFAULT_SLOTS, ...settings.slots };
  const update = (patch: Partial<Settings>) => saveSettings({ ...settings, ...patch });
  const setSlot = (name: ReminderSlot, patch: Partial<SlotSetting>) => update({ slots: { ...slots, [name]: { ...slots[name], ...patch } } });

  /** Resolves to whether the reminder may be switched on, explaining why when it may not. */
  async function allow(enabled: boolean): Promise<boolean> {
    const result = await resolveReminderToggle(enabled, enabled && typeof Notification !== "undefined" ? Notification : undefined);
    if (!enabled) return false;
    if (result.enabled) return true;
    notify(result.permission === "unsupported" ? "Notifications aren't supported by this browser. You can still use Daymark without reminders."
      : result.permission === "denied" ? "Notifications are blocked. Allow them in your browser's site settings, then try again."
      : result.permission === "error" ? "Couldn't request notification permission. Try again from this browser."
      : "Notification permission wasn't granted, so the reminder remains off.");
    return false;
  }

  async function toggle(enabled: boolean, apply: (on: boolean) => void) {
    const on = await allow(enabled);
    if (on || !enabled) apply(on);
  }

  async function test() {
    if (!await allow(true)) return;
    if (!await showNotification("Daymark test", "Reminders are working.", "daymark-test", "/")) notify("Couldn't show a notification. Check your browser and system settings.");
  }

  function exportCalendar() {
    const url = URL.createObjectURL(new Blob([buildCalendar(data, new Date())], { type: "text/calendar" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `daymark-reminders-${dateKey()}.ics`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("Calendar file downloaded. Import it into your calendar app.");
  }

  const row = (id: string, label: string, hint: string, time: string, enabled: boolean, onTime: (value: string) => void, onToggle: (on: boolean) => void) =>
    <div className="setting-row" key={id}>
      <div><label htmlFor={`${id}-on`}>{label}</label><p>{hint}</p></div>
      <div className="reminder-controls">
        <input type="time" aria-label={`${label} time`} value={time} onChange={event => { if (event.target.value) onTime(event.target.value); }} />
        <input id={`${id}-on`} className="switch" type="checkbox" checked={enabled} onChange={event => { void toggle(event.target.checked, onToggle); }} />
      </div>
    </div>;

  return <section id="reminders" className="card settings-card" tabIndex={-1}>
    <div className="settings-heading"><div className="badge-icon orange"><Bell size={19} /></div><div><h2>Reminders</h2><p>Gentle check-ins, on your schedule.</p></div></div>
    {row("evening", "Daily check-in", "Skipped once today's targets are all done.", settings.reminderTime || "18:00", settings.notifications, value => update({ reminderTime: value }), on => update({ notifications: on }))}
    {(Object.keys(SLOT_COPY) as ReminderSlot[]).map(name => row(name, SLOT_COPY[name][0], SLOT_COPY[name][1], slots[name].time, slots[name].enabled, time => setSlot(name, { time }), on => setSlot(name, { enabled: on })))}
    <div className="list-actions"><button className="button secondary" onClick={() => void test()}><Bell size={15} /> Send a test</button><button className="button secondary" onClick={exportCalendar}><CalendarPlus size={15} /> Calendar file</button></div>
    <p className="reminder-limit">Reminders only appear while Daymark is open. For alerts when it&apos;s closed, import the calendar file.</p>
  </section>;
}
