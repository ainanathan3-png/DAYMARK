export type Theme = "light" | "dark" | "system";
export type Period = "day" | "week" | "month";
export type Currency = "USD" | "CAD" | "AUD" | "GBP" | "EUR";

export interface Settings {
  name: string;
  dailyTarget: number;
  weeklyTarget: number;
  monthlyTarget: number;
  theme: Theme;
  notifications: boolean;
  reminderTime: string;
  currency: Currency;
}

export interface DayEntry {
  completed: number;
  target: number;
}

export interface TrackerData {
  version: 1;
  settings: Settings;
  entries: Record<string, DayEntry>;
  weeklyTargets: Record<string, number>;
  monthlyTargets: Record<string, number>;
  expenses?: ExpenseEntry[];
}

export interface ExpenseEntry {
  id: string;
  date: string;
  amountCents: number;
  note: string;
}

export interface PeriodRecord {
  key: string;
  target: number;
  completed: number;
  percentage: number;
}

export interface Suggestion {
  severity: "good" | "warning" | "critical";
  title: string;
  message: string;
}
