import type { Currency, ExpenseEntry, Period, PeriodRecord, Settings, Suggestion, TrackerData } from "../types/tracker.ts";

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
  return { version: 1, settings: { ...DEFAULT_SETTINGS }, entries: {}, weeklyTargets: {}, monthlyTargets: {}, expenses: [] };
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

export function dateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function parseDate(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

export function weekKey(key: string): string {
  const date = parseDate(key);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return dateKey(date);
}

export function monthKey(key: string): string {
  return key.slice(0, 7);
}

export function percentage(completed: number, target: number): number {
  return target > 0 ? Math.round((completed / target) * 100) : 0;
}

export function periodRecords(data: TrackerData, period: Period): PeriodRecord[] {
  const grouped = new Map<string, PeriodRecord>();
  for (const [date, entry] of Object.entries(data.entries).sort(([a], [b]) => a.localeCompare(b))) {
    const key = period === "day" ? date : period === "week" ? weekKey(date) : monthKey(date);
    const target = period === "day" ? entry.target : period === "week"
      ? data.weeklyTargets[key] ?? data.settings.weeklyTarget
      : data.monthlyTargets[key] ?? data.settings.monthlyTarget;
    const record = grouped.get(key) ?? { key, target, completed: 0, percentage: 0 };
    record.completed += entry.completed;
    record.percentage = percentage(record.completed, record.target);
    grouped.set(key, record);
  }
  return [...grouped.values()].sort((a, b) => b.key.localeCompare(a.key));
}

export function currentProgress(data: TrackerData, today: string) {
  const week = weekKey(today);
  const month = monthKey(today);
  const daily = data.entries[today]?.completed ?? 0;
  let weekly = 0;
  let monthly = 0;
  for (const [date, entry] of Object.entries(data.entries)) {
    if (date > today) continue;
    if (weekKey(date) === week) weekly += entry.completed;
    if (monthKey(date) === month) monthly += entry.completed;
  }
  return { daily, weekly, monthly };
}

export function setProgress(data: TrackerData, today: string, value: number): TrackerData {
  return {
    ...data,
    entries: { ...data.entries, [today]: { completed: Math.max(0, value), target: data.settings.dailyTarget } },
    weeklyTargets: { ...data.weeklyTargets, [weekKey(today)]: data.settings.weeklyTarget },
    monthlyTargets: { ...data.monthlyTargets, [monthKey(today)]: data.settings.monthlyTarget },
  };
}

export function updateSettings(data: TrackerData, settings: Settings, today: string): TrackerData {
  const week = weekKey(today);
  const month = monthKey(today);
  return {
    ...data,
    settings,
    entries: data.entries[today]
      ? { ...data.entries, [today]: { ...data.entries[today], target: settings.dailyTarget } }
      : data.entries,
    weeklyTargets: week in data.weeklyTargets ? { ...data.weeklyTargets, [week]: settings.weeklyTarget } : data.weeklyTargets,
    monthlyTargets: month in data.monthlyTargets ? { ...data.monthlyTargets, [month]: settings.monthlyTarget } : data.monthlyTargets,
  };
}

export function streaks(data: TrackerData, today: string) {
  const completed = Object.entries(data.entries)
    .filter(([date, entry]) => date <= today && entry.completed >= entry.target)
    .map(([date]) => date).sort();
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

export function suggestions(settings: Settings): Suggestion[] {
  const { dailyTarget: daily, weeklyTarget: weekly, monthlyTarget: monthly } = settings;
  const result: Suggestion[] = [];
  if (daily > weekly) result.push({ severity: "critical", title: "Daily exceeds weekly", message: "Your daily goal exceeds your weekly goal. Consider adjusting them." });
  if (weekly > monthly) result.push({ severity: "critical", title: "Weekly exceeds monthly", message: "Your weekly goal exceeds your monthly goal. Consider adjusting them." });
  if (weekly > daily * 7) result.push({ severity: "warning", title: "An ambitious week", message: "Your weekly goal exceeds seven daily goals. You'll need to go beyond your daily target to reach it." });
  if (monthly > daily * 31 || monthly > weekly * 5) result.push({ severity: "warning", title: "A big monthly stretch", message: "Your monthly goal is much higher than your daily or weekly pace. Consider a more sustainable increase." });
  if (monthly < daily * 7 || monthly < weekly * 2) result.push({ severity: "warning", title: "A small monthly target", message: "Your monthly goal may be too low compared to your daily and weekly targets." });
  else if (monthly < weekly * 3) result.push({ severity: "warning", title: "Check your monthly pace", message: "Your monthly goal is low compared to your weekly target. Check that the time periods scale as intended." });
  if (!result.length) result.push({ severity: "good", title: "Looking good!", message: "Your goals look well balanced. Keep showing up, one day at a time." });
  return result;
}

function validDate(key: string, monthOnly = false): boolean {
  if (!(monthOnly ? /^\d{4}-\d{2}$/ : /^\d{4}-\d{2}-\d{2}$/).test(key)) return false;
  const date = parseDate(monthOnly ? `${key}-01` : key);
  return !Number.isNaN(date.getTime()) && dateKey(date) === (monthOnly ? `${key}-01` : key);
}

function validTarget(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 1 && value <= 1000000;
}

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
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
      (s.currency !== undefined && !["USD", "CAD", "AUD", "GBP", "EUR"].includes(String(s.currency)))) return false;
  return Object.entries(value.entries).every(([key, entry]) =>
    validDate(key) && object(entry) && validTarget(entry.target) &&
    typeof entry.completed === "number" && Number.isSafeInteger(entry.completed) && entry.completed >= 0 && entry.completed <= 1000000
  ) && Object.entries(weeklyTargets).every(([key, target]) => validDate(key) && weekKey(key) === key && validTarget(target)) &&
    Object.entries(monthlyTargets).every(([key, target]) => validDate(key, true) && validTarget(target)) &&
    Object.keys(value.entries).every(key => weekKey(key) in weeklyTargets && monthKey(key) in monthlyTargets) &&
    (value.expenses === undefined || (Array.isArray(value.expenses) && value.expenses.length <= 10000 && value.expenses.every(expense =>
      object(expense) && typeof expense.id === "string" && expense.id.trim().length > 0 && expense.id.length <= 100 &&
      typeof expense.date === "string" && validDate(expense.date) &&
      typeof expense.amountCents === "number" && Number.isSafeInteger(expense.amountCents) &&
      expense.amountCents > 0 && expense.amountCents <= 100_000_000 &&
      typeof expense.note === "string" && expense.note.length <= 80
    )));
}
