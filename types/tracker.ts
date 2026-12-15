export type Theme = "light" | "dark" | "system";
export type Period = "day" | "week" | "month";
export type Currency = "USD" | "EUR" | "GBP" | "NGN" | "CAD" | "AUD" | "NZD" | "JPY" | "CNY" | "INR" | "CHF" | "ZAR" | "KES" | "GHS" | "BRL";
export type Category = "food" | "transport" | "bills" | "shopping" | "health" | "fun" | "other";
export type TaskPeriod = "day" | "week";
export type TaskStatus = "todo" | "doing" | "done";
export type ReminderSlot = "morning" | "weekly" | "expenses";

export interface SlotSetting {
  enabled: boolean;
  time: string;
}

export interface Task {
  id: string;
  period: TaskPeriod;
  /** The day, or the Monday of the week. */
  date: string;
  title: string;
  note: string;
  status: TaskStatus;
  remindAt?: string;
  createdAt: string;
}

export interface Settings {
  name: string;
  dailyTarget: number;
  weeklyTarget: number;
  monthlyTarget: number;
  theme: Theme;
  notifications: boolean;
  reminderTime: string;
  currency: Currency;
  monthlyBudgetCents?: number;
  slots?: Record<ReminderSlot, SlotSetting>;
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
  tasks?: Task[];
}

export interface ExpenseEntry {
  id: string;
  date: string;
  amountCents: number;
  note: string;
  category?: Category;
}

export interface PeriodRecord {
  key: string;
  target: number;
  completed: number;
  percentage: number;
}
