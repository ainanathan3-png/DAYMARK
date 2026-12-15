import { strict as assert } from "node:assert";
import { test } from "node:test";
import { addExpense, saveExpense, currentProgress, formatCurrency, monthlyExpenses, newData, periodRecords, removeExpense, streaks, validateData, weekKey } from "../lib/tracker.ts";
import type { Task } from "../types/tracker.ts";

const task = (date: string, status: Task["status"] = "done", period: Task["period"] = "day"): Task => ({ id: `${period}-${date}-${status}`, period, date, title: "t", note: "", status, createdAt: "" });

/** Data as the old manual counter saved it. */
function counted(entries: Record<string, number>) {
  const data = newData();
  for (const [date, completed] of Object.entries(entries)) {
    data.entries[date] = { completed, target: 5 };
    data.weeklyTargets[weekKey(date)] = 25;
    data.monthlyTargets[date.slice(0, 7)] = 100;
  }
  return data;
}

test("progress is completed out of listed targets for the day, week and month", () => {
  const data = newData();
  data.tasks = [task("2026-03-02"), task("2026-03-02", "todo"), task("2026-03-03"), task("2026-03-02", "doing", "week"), task("2026-03-09")];
  const { daily, weekly, monthly } = currentProgress(data, "2026-03-02");
  assert.deepEqual([daily.completed, daily.target, daily.percentage], [1, 2, 50]);
  assert.deepEqual([weekly.completed, weekly.target], [0, 1]);
  // Targets on 3 and 9 March are still in the future on the 2nd, so they don't count yet.
  assert.deepEqual([monthly.completed, monthly.target], [1, 3]);
  assert.deepEqual(currentProgress(data, "2026-03-03").monthly.target, 4);
  assert.equal(periodRecords(data, "day", "2026-03-02").length, 1);
});

test("old counter numbers show only for past periods with nothing listed", () => {
  const data = counted({ "2026-02-27": 4, "2026-03-02": 3, "2026-03-03": 2 });
  data.tasks = [task("2026-03-03")];
  assert.deepEqual(periodRecords(data, "day", "2026-03-09").map(record => [record.key, record.completed, record.target]),
    [["2026-03-03", 1, 1], ["2026-03-02", 3, 5], ["2026-02-27", 4, 5]]);
  assert.deepEqual(periodRecords(data, "week", "2026-03-09").map(record => [record.completed, record.target]), [[5, 25], [4, 25]]);
  assert.equal(currentProgress(data, "2026-03-02").daily.target, 0);
});

test("streaks need every listed target done and survive an unfinished current day", () => {
  const data = counted({ "2026-03-01": 5 });
  data.tasks = [task("2026-03-02"), task("2026-03-03", "todo")];
  assert.deepEqual(streaks(data, "2026-03-03"), { current: 2, longest: 2 });
  assert.deepEqual(streaks(data, "2026-03-04"), { current: 0, longest: 2 });
});

test("backup validation rejects malformed dates and missing target snapshots", () => {
  const data = counted({ "2026-03-02": 3 });
  assert.equal(validateData(data), true);
  assert.equal(validateData({ ...data, entries: { "2026-02-30": { completed: 3, target: 5 } } }), false);
  assert.equal(validateData({ ...data, weeklyTargets: {} }), false);
  assert.equal(validateData({ ...data, settings: { ...data.settings, dailyTarget: 0 } }), false);
  assert.equal(validateData({ ...data, settings: { ...data.settings, reminderTime: "25:90" } }), false);
  const { reminderTime: _legacyReminderTime, ...legacySettings } = data.settings;
  assert.equal(validateData({ ...data, settings: legacySettings }), true);
});

test("expenses are grouped by calendar month, sorted newest-first, and removable", () => {
  let data = newData();
  data = addExpense(data, { id: "a", date: "2026-02-28", amountCents: 1250, note: "Coffee" });
  data = addExpense(data, { id: "b", date: "2026-03-01", amountCents: 5000, note: "Books" });
  data = addExpense(data, { id: "c", date: "2026-03-03", amountCents: 250, note: "" });
  assert.deepEqual(monthlyExpenses(data, "2026-03").map(expense => expense.id), ["c", "b"]);
  assert.deepEqual(monthlyExpenses(data, "2026-02").map(expense => expense.id), ["a"]);
  assert.deepEqual(monthlyExpenses(removeExpense(data, "b"), "2026-03").map(expense => expense.id), ["c"]);
  assert.ok(formatCurrency(1250, "USD").includes("$"));
  assert.ok(formatCurrency(1250, "EUR").includes("€"));
});

test("expense backup data is validated and older backups remain accepted", () => {
  const data = addExpense(newData(), { id: "expense-1", date: "2026-03-03", amountCents: 1234, note: "Lunch" });
  assert.equal(validateData(data), true);
  assert.equal(validateData({ ...data, expenses: [{ ...data.expenses?.[0], amountCents: 0 }] }), false);
  assert.equal(validateData({ ...data, expenses: [{ ...data.expenses?.[0], date: "2026-02-30" }] }), false);
  assert.equal(validateData({ ...data, expenses: [{ ...data.expenses?.[0], note: "x".repeat(81) }] }), false);
  const { expenses: _expenses, ...oldData } = data;
  const { currency: _currency, ...oldSettings } = oldData.settings;
  assert.equal(validateData({ ...oldData, settings: oldSettings }), true);
});

test("saved data accepts the new optional fields and rejects malformed ones", () => {
  const data = saveExpense(newData(), { id: "e", date: "2026-03-02", amountCents: 500, note: "", category: "food" });
  data.settings.currency = "NGN";
  data.tasks = [{ id: "t", period: "week", date: "2026-03-02", title: "Plan", note: "", status: "todo", createdAt: "" }];
  assert.equal(validateData(data), true);
  assert.equal(validateData({ ...data, tasks: [{ ...data.tasks[0], date: "2026-03-03" }] }), false);
  assert.equal(validateData({ ...data, expenses: [{ ...data.expenses![0], category: "toString" }] }), false);
  const { tasks: _tasks, ...older } = data;
  assert.equal(validateData(older), true);
});
