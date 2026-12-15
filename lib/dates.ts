// Calendar days are local "YYYY-MM-DD" strings; noon avoids DST edges and UTC is never used.
export function dateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function parseDate(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

export function isValidDate(key: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(key) && dateKey(parseDate(key)) === key;
}

export function addDays(key: string, days: number): string {
  const date = parseDate(key);
  date.setDate(date.getDate() + days);
  return dateKey(date);
}

export function weekKey(key: string): string {
  return addDays(key, -((parseDate(key).getDay() + 6) % 7));
}

export function monthKey(key: string): string {
  return key.slice(0, 7);
}

export function addMonths(month: string, months: number): string {
  const date = parseDate(`${month}-01`);
  date.setMonth(date.getMonth() + months);
  return dateKey(date).slice(0, 7);
}

export function isoWeek(key: string): number {
  const thursday = parseDate(addDays(weekKey(key), 3));
  const start = new Date(thursday.getFullYear(), 0, 1, 12);
  return Math.floor(Math.round((thursday.getTime() - start.getTime()) / 86_400_000) / 7) + 1;
}

export function formatDate(key: string, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }): string {
  return new Intl.DateTimeFormat("en", options).format(parseDate(key));
}

export function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}
