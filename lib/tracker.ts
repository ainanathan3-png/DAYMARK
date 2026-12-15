import { dateKey, isValidDate, monthKey, parseDate, weekKey } from "./dates.ts";
import { CATEGORIES, CURRENCIES, MAX_AMOUNT_CENTS } from "./expenses.ts";
import type { Currency, ExpenseEntry, Period, PeriodRecord, Settings, TrackerData } from "../types/tracker.ts";

export { dateKey, monthKey, parseDate, weekKey };

export const STORAGE_KEY = "target-tracker-next-v1";

export const DEFAULT_SETTINGS: Settings = {
  name: "",
  dailyTarget: 5,
  weeklyTarget: 25,
  monthlyTarget: 100,
  theme: "system",
  notifications: false,
  reminderTime: "18:00",
  currency: "USD",
};

export function newData(): TrackerData {
  return { version: 1, settings: { ...DEFAULT_SETTINGS }, entries: {}, weeklyTargets: {}, monthlyTargets: {}, expenses: [], tasks: [] };
}

export function addExpense(data: TrackerData, expense: ExpenseEntry): TrackerData {
  return { ...data, expenses: [...(data.expenses ?? []), expense] };
}

export function removeExpense(data: TrackerData, id: string): TrackerData {
  return { ...data, expenses: (data.expenses ?? []).filter(expense => expense.id !== id) };
}

export function monthlyExpenses(data: TrackerData, month: string): ExpenseEntry[] {
  return [...(data.expenses ?? [])]
    .filter(expense => monthKey(expense.date) === month)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export function formatCurrency(amountCents: number, currency: Currency = "USD"): string {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amountCents / 100);
}

export function percentage(completed: number, target: number): number {
  return target > 0 ? Math.round((completed / target) * 100) : 0;
}

const periodKey = (date: string, period: Period) => period === "day" ? date : period === "week" ? weekKey(date) : monthKey(date);

function add(records: Map<string, PeriodRecord>, key: string, completed: number, target: number) {
  const record = records.get(key) ?? { key, target: 0, completed: 0, percentage: 0 };
  record.completed += completed;
  record.target += target;
  record.percentage = percentage(record.completed, record.target);
  records.set(key, record);
}

/** Numbers recorded by the old manual counter, measured against the goals saved at the time. */
function counterRecords(data: TrackerData, period: Period): PeriodRecord[] {
  const records = new Map<string, PeriodRecord>();
  for (const [date, entry] of Object.entries(data.entries)) {
    const key = periodKey(date, period);
    const goal = period === "day" ? entry.target : period === "week"
      ? data.weeklyTargets[key] ?? data.settings.weeklyTarget
      : data.monthlyTargets[key] ?? data.settings.monthlyTarget;
    add(records, key, entry.completed, records.has(key) ? 0 : goal);
  }
  return [...records.values()];
}

/**
 * Progress is completed out of listed targets: a day uses its daily list, a week its weekly list and a month both.
 * A past period with nothing listed falls back to its old counter numbers.
 */
export function periodRecords(data: TrackerData, period: Period, today: string): PeriodRecord[] {
  const current = periodKey(today, period);
  const records = new Map<string, PeriodRecord>();
  for (const task of data.tasks ?? []) {
    // Targets planned for later don't count against this month until their day arrives.
    if ((period !== "month" && task.period !== period) || task.date > today) continue;
    add(records, periodKey(task.date, period), task.status === "done" ? 1 : 0, 1);
  }
  for (const record of counterRecords(data, period)) {
    if (record.key < current && !records.has(record.key)) records.set(record.key, record);
  }
  return [...records.values()].sort((a, b) => b.key.localeCompare(a.key));
}

export function currentProgress(data: TrackerData, today: string) {
  const find = (period: Period) => periodRecords(data, period, today).find(record => record.key === periodKey(today, period))
    ?? { key: periodKey(today, period), target: 0, completed: 0, percentage: 0 };
  return { daily: find("day"), weekly: find("week"), monthly: find("month") };
}

export function saveExpense(data: TrackerData, expense: ExpenseEntry): TrackerData {
  const rest = (data.expenses ?? []).filter(item => item.id !== expense.id);
  return { ...data, expenses: [...rest, expense] };
}

export function streaks(data: TrackerData, today: string) {
  const completed = periodRecords(data, "day", today)
    .filter(record => record.completed >= record.target)
    .map(record => record.key).sort();
  let longest = 0;
  let run = 0;
  let previous = "";
  for (const date of completed) {
    const prior = parseDate(date);
    prior.setDate(prior.getDate() - 1);
    run = previous === dateKey(prior) ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = date;
  }
  const yesterday = parseDate(today);
  yesterday.setDate(yesterday.getDate() - 1);
  let current = 0;
  if (previous === today || previous === dateKey(yesterday)) {
    for (let i = completed.length - 1; i >= 0; i--) {
      if (i < completed.length - 1) {
        const nextDay = parseDate(completed[i]);
        nextDay.setDate(nextDay.getDate() + 1);
        if (dateKey(nextDay) !== completed[i + 1]) break;
      }
      current++;
    }
  }
  return { current, longest };
}

function validDate(key: string, monthOnly = false): boolean {
  return isValidDate(monthOnly ? `${key}-01` : key);
}

function validTarget(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 1 && value <= 1000000;
}

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validAmount(value: unknown): boolean {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value <= MAX_AMOUNT_CENTS;
}

function validTime(value: unknown): boolean {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function validSlots(value: unknown): boolean {
  return object(value) && ["morning", "weekly", "expenses"].every(name => {
    const slot = value[name];
    return object(slot) && typeof slot.enabled === "boolean" && validTime(slot.time);
  });
}

function validTask(task: unknown): boolean {
  return object(task) && typeof task.id === "string" && task.id.length > 0 && task.id.length <= 100 &&
    (task.period === "day" || task.period === "week") && typeof task.date === "string" && validDate(task.date) &&
    (task.period === "day" || weekKey(task.date) === task.date) &&
    typeof task.title === "string" && task.title.trim().length > 0 && task.title.length <= 200 &&
    typeof task.note === "string" && task.note.length <= 1000 &&
    ["todo", "doing", "done"].includes(String(task.status)) &&
    (task.remindAt === undefined || validTime(task.remindAt)) && typeof task.createdAt === "string";
}

export function validateData(value: unknown): value is TrackerData {
  if (!object(value) || value.version !== 1 || !object(value.settings) || !object(value.entries) ||
      !object(value.weeklyTargets) || !object(value.monthlyTargets)) return false;
  const s = value.settings;
  const weeklyTargets = value.weeklyTargets;
  const monthlyTargets = value.monthlyTargets;
  if (typeof s.name !== "string" || s.name.length > 50 || !validTarget(s.dailyTarget) ||
      !validTarget(s.weeklyTarget) || !validTarget(s.monthlyTarget) ||
      !["light", "dark", "system"].includes(String(s.theme)) || typeof s.notifications !== "boolean" ||
      (s.reminderTime !== undefined && (typeof s.reminderTime !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(s.reminderTime))) ||
      (s.currency !== undefined && !Object.hasOwn(CURRENCIES, String(s.currency))) ||
      (s.monthlyBudgetCents !== undefined && !validAmount(s.monthlyBudgetCents)) ||
      (s.slots !== undefined && !validSlots(s.slots))) return false;
  if (value.tasks !== undefined && !(Array.isArray(value.tasks) && value.tasks.length <= 10000 && value.tasks.every(validTask))) return false;
  return Object.entries(value.entries).every(([key, entry]) =>
    validDate(key) && object(entry) && validTarget(entry.target) &&
    typeof entry.completed === "number" && Number.isSafeInteger(entry.completed) && entry.completed >= 0 && entry.completed <= 1000000
  ) && Object.entries(weeklyTargets).every(([key, target]) => validDate(key) && weekKey(key) === key && validTarget(target)) &&
    Object.entries(monthlyTargets).every(([key, target]) => validDate(key, true) && validTarget(target)) &&
    Object.keys(value.entries).every(key => weekKey(key) in weeklyTargets && monthKey(key) in monthlyTargets) &&
    (value.expenses === undefined || (Array.isArray(value.expenses) && value.expenses.length <= 10000 && value.expenses.every(expense =>
      object(expense) && typeof expense.id === "string" && expense.id.trim().length > 0 && expense.id.length <= 100 &&
      typeof expense.date === "string" && validDate(expense.date) &&
      validAmount(expense.amountCents) &&
      (expense.category === undefined || Object.hasOwn(CATEGORIES, String(expense.category))) &&
      typeof expense.note === "string" && expense.note.length <= 80
    )));
}

export function parseSaved(raw: string): TrackerData | null {
  try {
    const value: unknown = JSON.parse(raw);
    return validateData(value) ? value : null;
  } catch {
    return null;
  }
}
