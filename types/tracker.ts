export type Theme = "light" | "dark" | "system";
export type Period = "day" | "week" | "month";

export interface Settings {
  name: string;
  dailyTarget: number;
  weeklyTarget: number;
  monthlyTarget: number;
  theme: Theme;
  notifications: boolean;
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
