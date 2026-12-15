import { strict as assert } from "node:assert";
import { test } from "node:test";
import { addMonths, isoWeek, weekKey } from "../lib/dates.ts";
import { parseAmount, toCsv } from "../lib/expenses.ts";
import { copyCandidates, saveTask } from "../lib/tasks.ts";
import { newData } from "../lib/tracker.ts";
import type { Task } from "../types/tracker.ts";

const task = (id: string, date: string, title: string, status: Task["status"] = "todo"): Task => ({ id, period: "day", date, title, note: "", status, createdAt: "" });

test("copy over offers unfinished tasks not already present, ignoring case", () => {
  let data = newData();
  for (const item of [task("1", "2026-03-01", "Read"), task("2", "2026-03-01", "Run"), task("3", "2026-03-01", "Done", "done"), task("4", "2026-03-02", "read")]) data = saveTask(data, item);
  assert.deepEqual(copyCandidates(data, "day", "2026-03-02").map(item => item.title), ["Run"]);
});

test("ISO week numbers and month steps cross year boundaries", () => {
  assert.equal(isoWeek("2026-01-01"), 1);
  assert.equal(isoWeek("2027-01-01"), 53);
  assert.equal(weekKey("2027-01-01"), "2026-12-28");
  assert.equal(addMonths("2026-01", -1), "2025-12");
});

test("amounts are parsed strictly and CSV neutralises formulas", () => {
  assert.equal(parseAmount("12,50"), 1250);
  assert.equal(parseAmount("0"), null);
  assert.equal(parseAmount("1e3"), null);
  const csv = toCsv([{ id: "e", date: "2026-03-02", amountCents: 500, note: '=SUM("A1")' }]);
  assert.equal(csv.split("\r\n")[1], '2026-03-02,other,"\'=SUM(""A1"")",5.00');
});
