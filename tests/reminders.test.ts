import { strict as assert } from "node:assert";
import { test } from "node:test";
import { buildCalendar, dueReminders, resolveReminderToggle } from "../lib/reminders.ts";
import { newData } from "../lib/tracker.ts";

test("enabling requests notification permission only when permission is undecided", async () => {
  let requests = 0;
  const api = {
    permission: "default" as const,
    async requestPermission() {
      requests++;
      return "granted" as const;
    },
  };
  assert.deepEqual(await resolveReminderToggle(true, api), { enabled: true, permission: "granted" });
  assert.equal(requests, 1);
  assert.deepEqual(await resolveReminderToggle(true, { ...api, permission: "granted" as const }), { enabled: true, permission: "granted" });
  assert.deepEqual(await resolveReminderToggle(true, { ...api, permission: "denied" as const }), { enabled: false, permission: "denied" });
  assert.equal(requests, 1);
});

test("disabling a reminder does not request browser permission", async () => {
  let requests = 0;
  const api = {
    permission: "default" as const,
    async requestPermission() {
      requests++;
      return "granted" as const;
    },
  };
  assert.deepEqual(await resolveReminderToggle(false, api), { enabled: false, permission: null });
  assert.equal(requests, 0);
});

test("unsupported and failed permission requests remain disabled", async () => {
  assert.deepEqual(await resolveReminderToggle(true, undefined), { enabled: false, permission: "unsupported" });
  assert.deepEqual(await resolveReminderToggle(true, {
    permission: "default",
    async requestPermission() { return "default"; },
  }), { enabled: false, permission: "default" });
  assert.deepEqual(await resolveReminderToggle(true, {
    permission: "default",
    async requestPermission() { throw new Error("blocked"); },
  }), { enabled: false, permission: "error" });
});

const at = (hour: number, minute = 0, day = 7) => new Date(2026, 11, day, hour, minute);
const ids = (data: ReturnType<typeof newData>, now: Date) => dueReminders(data, now).map(item => item.id.split(":")[0]);

test("a reminder is due from its time until three hours later", () => {
  const data = newData();
  data.settings.notifications = true;
  assert.deepEqual(ids(data, at(17, 59)), []);
  assert.deepEqual(ids(data, at(18)), ["evening"]);
  assert.deepEqual(ids(data, at(21)), ["evening"]);
  assert.deepEqual(ids(data, at(21, 1)), []);
});

test("the evening reminder is skipped only once everything listed is done", () => {
  const data = newData();
  data.settings.notifications = true;
  assert.deepEqual(ids(data, at(18)), ["evening"]);
  data.tasks = [{ id: "a", period: "day", date: "2026-12-07", title: "Read", note: "", status: "todo", remindAt: "18:00", createdAt: "" }];
  assert.deepEqual(ids(data, at(18)), ["evening", "task"]);
  data.tasks[0].status = "done";
  assert.deepEqual(ids(data, at(18)), []);
});

test("weekly fires only on Sunday and the expense nudge only when nothing is logged", () => {
  const data = newData();
  data.settings.slots = { morning: { enabled: false, time: "08:00" }, weekly: { enabled: true, time: "21:00" }, expenses: { enabled: true, time: "21:00" } };
  assert.deepEqual(ids(data, at(21)), ["expenses"]);
  assert.deepEqual(ids(data, at(21, 0, 13)), ["weekly", "expenses"]);
  data.expenses = [{ id: "e", date: "2026-12-07", amountCents: 100, note: "" }];
  assert.deepEqual(ids(data, at(21)), []);
});

test("calendar export escapes text, repeats slots and uses CRLF", () => {
  const data = newData();
  data.settings.notifications = true;
  data.tasks = [{ id: "a", period: "day", date: "2026-12-09", title: "Call, then; write", note: "", status: "todo", remindAt: "09:30", createdAt: "" }];
  const calendar = buildCalendar(data, at(12));
  assert.ok(calendar.includes("RRULE:FREQ=DAILY\r\n"));
  assert.ok(calendar.includes("DTSTART:20261209T093000\r\n"));
  assert.ok(calendar.includes("SUMMARY:Call\\, then\\; write\r\n"));
});
