import type { Category, Currency, ExpenseEntry } from "../types/tracker.ts";

export const CATEGORIES: Record<Category, string> = {
  food: "Food", transport: "Transport", bills: "Bills", shopping: "Shopping", health: "Health", fun: "Fun", other: "Other",
};

export const CURRENCIES: Record<Currency, string> = {
  USD: "US Dollar", EUR: "Euro", GBP: "British Pound", NGN: "Nigerian Naira", CAD: "Canadian Dollar",
  AUD: "Australian Dollar", NZD: "New Zealand Dollar", JPY: "Japanese Yen", CNY: "Chinese Yuan", INR: "Indian Rupee",
  CHF: "Swiss Franc", ZAR: "South African Rand", KES: "Kenyan Shilling", GHS: "Ghanaian Cedi", BRL: "Brazilian Real",
};

export const MAX_AMOUNT_CENTS = 100_000_000;

export function categoryOf(expense: ExpenseEntry): Category {
  return expense.category ?? "other";
}

export function sumCents(expenses: ExpenseEntry[]): number {
  return expenses.reduce((sum, expense) => sum + expense.amountCents, 0);
}

export function byCategory(expenses: ExpenseEntry[]): { category: Category; cents: number }[] {
  return (Object.keys(CATEGORIES) as Category[])
    .map(category => ({ category, cents: sumCents(expenses.filter(expense => categoryOf(expense) === category)) }))
    .filter(item => item.cents > 0)
    .sort((a, b) => b.cents - a.cents);
}

/** Expects newest-first input and keeps that order. */
export function byDay(expenses: ExpenseEntry[]): { date: string; items: ExpenseEntry[] }[] {
  const days = new Map<string, ExpenseEntry[]>();
  for (const expense of expenses) days.set(expense.date, [...(days.get(expense.date) ?? []), expense]);
  return [...days].map(([date, items]) => ({ date, items }));
}

export function parseAmount(value: string): number | null {
  const text = value.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const cents = Math.round(Number(text) * 100);
  return cents >= 1 && cents <= MAX_AMOUNT_CENTS ? cents : null;
}

// A leading =, +, - or @ would run as a formula when the file is opened in a spreadsheet.
const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;

export function toCsv(expenses: ExpenseEntry[]): string {
  const rows = expenses.map(expense => [expense.date, categoryOf(expense), cell(expense.note), (expense.amountCents / 100).toFixed(2)].join(","));
  return ["date,category,note,amount", ...rows].join("\r\n");
}
