import { strict as assert } from "node:assert";
import { test } from "node:test";
import { addExpense, currentProgress, formatCurrency, monthlyExpenses, newData, periodRecords, removeExpense, setProgress, streaks, suggestions, updateSettings, validateData, weekKey } from "../lib/tracker.ts";

test("daily entries aggregate into Monday-based weeks and calendar months", () => {
  let data = newData();
  data = setProgress(data, "2026-03-01", 3);
  data = setProgress(data, "2026-03-02", 4);
  data = setProgress(data, "2026-03-08", 2);
  data = setProgress(data, "2026-03-09", 8);
  assert.equal(weekKey("2026-03-01"), "2026-02-23");
  assert.deepEqual(currentProgress(data, "2026-03-08"), { daily: 2, weekly: 6, monthly: 9 });
  assert.equal(periodRecords(data, "week").find(record => record.key === "2026-03-02")?.completed, 6);
  assert.equal(periodRecords(data, "month")[0].completed, 17);
});

test("settings changes update current targets without rewriting old history", () => {
  let data = setProgress(newData(), "2026-02-28", 2);
  data = setProgress(data, "2026-03-02", 3);
  data = updateSettings(data, { ...data.settings, dailyTarget: 8, weeklyTarget: 30, monthlyTarget: 120 }, "2026-03-02");
  assert.equal(data.entries["2026-02-28"].target, 5);
  assert.equal(data.entries["2026-03-02"].target, 8);
  assert.equal(data.weeklyTargets["2026-02-23"], 25);
  assert.equal(data.weeklyTargets["2026-03-02"], 30);
  assert.equal(data.monthlyTargets["2026-02"], 100);
});

test("streak allows an unfinished today but breaks after a missed day", () => {
  let data = newData();
  data = setProgress(data, "2026-03-01", 5);
  data = setProgress(data, "2026-03-02", 5);
  data = setProgress(data, "2026-03-03", 2);
  assert.deepEqual(streaks(data, "2026-03-03"), { current: 2, longest: 2 });
  assert.deepEqual(streaks(data, "2026-03-04"), { current: 0, longest: 2 });
});

test("suggestions identify incompatible and aggressive targets", () => {
  const defaults = newData().settings;
  assert.equal(suggestions(defaults)[0].severity, "good");
  assert.ok(suggestions({ ...defaults, dailyTarget: 100, weeklyTarget: 20 }).some(item => item.severity === "critical"));
  assert.ok(suggestions({ ...defaults, dailyTarget: 5, weeklyTarget: 50, monthlyTarget: 300 }).some(item => item.title === "An ambitious week"));
  assert.ok(suggestions({ ...defaults, dailyTarget: 50, weeklyTarget: 100, monthlyTarget: 120 }).some(item => item.title === "A small monthly target"));
});

test("backup validation rejects malformed dates and missing target snapshots", () => {
  const data = setProgress(newData(), "2026-03-02", 3);
  assert.equal(validateData(data), true);
  assert.equal(validateData({ ...data, entries: { "2026-02-30": { completed: 3, target: 5 } } }), false);
  assert.equal(validateData({ ...data, weeklyTargets: {} }), false);
  assert.equal(validateData({ ...data, settings: { ...data.settings, dailyTarget: 0 } }), false);
  assert.equal(validateData({ ...data, settings: { ...data.settings, reminderTime: "25:90" } }), false);
  const { reminderTime: _legacyReminderTime, ...legacySettings } = data.settings;
  assert.equal(validateData({ ...data, settings: legacySettings }), true);
});

test("reminder settings persist without rewriting existing progress", () => {
  const data = setProgress(newData(), "2026-03-02", 3);
  const updated = updateSettings(data, {
    ...data.settings,
    notifications: true,
    reminderTime: "20:45",
  }, "2026-03-02");
  assert.equal(updated.settings.notifications, true);
  assert.equal(updated.settings.reminderTime, "20:45");
  assert.equal(updated.entries["2026-03-02"].completed, 3);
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
