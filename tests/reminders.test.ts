import { strict as assert } from "node:assert";
import { test } from "node:test";
import { nextReminderAt, resolveReminderToggle, shouldSendReminder } from "../lib/reminders.ts";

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

test("reminder time schedules the next local occurrence and rejects invalid values", () => {
  const now = new Date(2026, 11, 6, 17, 30, 0);
  assert.equal(nextReminderAt(now, "18:15")?.getTime(), new Date(2026, 11, 6, 18, 15).getTime());
  assert.equal(nextReminderAt(now, "17:30")?.getTime(), new Date(2026, 11, 7, 17, 30).getTime());
  assert.equal(nextReminderAt(now, "25:00"), null);
});

test("a reminder is sent only once per day while enabled, permitted, and visible", () => {
  const base = { enabled: true, permission: "granted" as const, visible: true, today: "2026-12-06", lastSentDate: null };
  assert.equal(shouldSendReminder(base), true);
  assert.equal(shouldSendReminder({ ...base, enabled: false }), false);
  assert.equal(shouldSendReminder({ ...base, permission: "denied" }), false);
  assert.equal(shouldSendReminder({ ...base, visible: false }), false);
  assert.equal(shouldSendReminder({ ...base, lastSentDate: "2026-12-06" }), false);
});
