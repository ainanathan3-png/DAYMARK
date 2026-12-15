import { addDays, dateKey, parseDate } from "./dates.ts";
import { tasksFor } from "./tasks.ts";
import type { ReminderSlot, SlotSetting, TrackerData } from "../types/tracker.ts";

export type NotificationPermissionState = "default" | "granted" | "denied";
export type ReminderPermissionResult = NotificationPermissionState | "unsupported" | "error";

export interface NotificationPermissionApi {
  permission: NotificationPermissionState;
  requestPermission: () => Promise<NotificationPermissionState>;
}

export async function requestReminderPermission(
  api: NotificationPermissionApi | undefined,
): Promise<ReminderPermissionResult> {
  if (!api || typeof api.requestPermission !== "function") return "unsupported";
  if (api.permission === "granted" || api.permission === "denied") return api.permission;
  try {
    return await api.requestPermission();
  } catch {
    return "error";
  }
}

export async function resolveReminderToggle(
  enabled: boolean,
  api: NotificationPermissionApi | undefined,
): Promise<{ enabled: boolean; permission: ReminderPermissionResult | null }> {
  if (!enabled) return { enabled: false, permission: null };
  const permission = await requestReminderPermission(api);
  return { enabled: permission === "granted", permission };
}

export const DEFAULT_SLOTS: Record<ReminderSlot, SlotSetting> = {
  morning: { enabled: false, time: "08:00" },
  weekly: { enabled: false, time: "18:00" },
  expenses: { enabled: false, time: "21:00" },
};

const LATE_MINUTES = 180;

export interface DueReminder {
  id: string;
  title: string;
  body: string;
  url: string;
}

function isDue(now: Date, time: string): boolean {
  const [hours, minutes] = time.split(":").map(Number);
  const late = now.getHours() * 60 + now.getMinutes() - (hours * 60 + minutes);
  return late >= 0 && late <= LATE_MINUTES;
}

export function dueReminders(data: TrackerData, now: Date): DueReminder[] {
  const { settings } = data;
  const slots = { ...DEFAULT_SLOTS, ...settings.slots };
  const today = dateKey(now);
  const listed = tasksFor(data, "day", today);
  const open = listed.filter(task => task.status !== "done");
  const due: DueReminder[] = [];
  const add = (id: string, time: string, title: string, body: string, url: string) => {
    if (isDue(now, time)) due.push({ id: `${id}:${today}`, title, body, url });
  };
  if (slots.morning.enabled) add("morning", slots.morning.time, "Good morning", "Set your intentions for today.", "/daily");
  // Still sent when nothing is listed, as a prompt to plan the day.
  if (settings.notifications && (!listed.length || open.length)) {
    add("evening", settings.reminderTime || "18:00", "A little progress adds up", "Take a moment to check in with today's targets.", "/");
  }
  if (slots.weekly.enabled && now.getDay() === 0) add("weekly", slots.weekly.time, "Review your week", "See how this week went and plan the next one.", "/weekly");
  if (slots.expenses.enabled && !(data.expenses ?? []).some(expense => expense.date === today)) {
    add("expenses", slots.expenses.time, "Log today's spending", "Add anything you spent today.", "/expenses");
  }
  for (const task of open) {
    if (task.remindAt) add(`task:${task.id}:${task.remindAt}`, task.remindAt, task.title, "Still on today's list.", "/daily");
  }
  return due;
}

const escapeText = (text: string) => text.replaceAll("\\", "\\\\").replaceAll(";", "\\;").replaceAll(",", "\\,").replace(/\r?\n/g, "\\n");

// Calendar lines are limited to 75 octets; 60 code points leaves room for multi-byte text.
const fold = (line: string) => (Array.from(line).join("").match(/.{1,60}/gu) ?? [""]).join("\r\n ");

const stamp = (date: string, time: string) => `${date.replaceAll("-", "")}T${time.replace(":", "")}00`;

/** Floating local times, so events fire at the same wall-clock time wherever the calendar is opened. */
export function buildCalendar(data: TrackerData, now: Date): string {
  const { settings } = data;
  const slots = { ...DEFAULT_SLOTS, ...settings.slots };
  const today = dateKey(now);
  const sunday = addDays(today, (7 - parseDate(today).getDay()) % 7);
  const events: string[][] = [];
  const add = (uid: string, title: string, date: string, time: string, rule?: string) => events.push([
    "BEGIN:VEVENT", `UID:${uid}@daymark`, `DTSTAMP:${stamp(today, "00:00")}`, `DTSTART:${stamp(date, time)}`, "DURATION:PT10M",
    ...(rule ? [`RRULE:${rule}`] : []), `SUMMARY:${escapeText(title)}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escapeText(title)}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT",
  ]);
  if (slots.morning.enabled) add("morning", "Daymark: plan your day", today, slots.morning.time, "FREQ=DAILY");
  if (settings.notifications) add("evening", "Daymark: daily check-in", today, settings.reminderTime || "18:00", "FREQ=DAILY");
  if (slots.weekly.enabled) add("weekly", "Daymark: review your week", sunday, slots.weekly.time, "FREQ=WEEKLY;BYDAY=SU");
  if (slots.expenses.enabled) add("expenses", "Daymark: log spending", today, slots.expenses.time, "FREQ=DAILY");
  for (const task of data.tasks ?? []) {
    if (task.period === "day" && task.date >= today && task.status !== "done" && task.remindAt) add(task.id, task.title, task.date, task.remindAt);
  }
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Daymark//EN", ...events.flat(), "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
