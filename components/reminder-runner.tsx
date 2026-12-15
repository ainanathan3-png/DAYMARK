"use client";

import { useEffect, useRef } from "react";
import { useTracker } from "@/hooks/use-tracker";
import { dateKey } from "@/lib/dates";
import { dueReminders } from "@/lib/reminders";
import { showNotification } from "@/lib/notify";

const FIRED_KEY = "daymark.reminder.fired";

function readFired(day: string): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(FIRED_KEY) ?? "null") as { day?: string; ids?: string[] } | null;
    return saved?.day === day && Array.isArray(saved.ids) ? saved.ids : [];
  } catch {
    return [];
  }
}

const writeFired = (day: string, ids: string[]) => localStorage.setItem(FIRED_KEY, JSON.stringify({ day, ids }));

export function ReminderRunner() {
  const { data, ready, notify } = useTracker();
  const latest = useRef(data);
  latest.current = data;

  useEffect(() => {
    if (!ready) return;
    async function tick() {
      const now = new Date();
      const day = dateKey(now);
      for (const reminder of dueReminders(latest.current, now)) {
        const fired = readFired(day);
        if (fired.includes(reminder.id)) continue;
        // Marked before showing so a second tab or tick does not repeat it.
        writeFired(day, [...fired, reminder.id]);
        if (await showNotification(reminder.title, reminder.body, reminder.id, reminder.url)) continue;
        if (document.visibilityState === "visible") notify(`${reminder.title}: ${reminder.body}`);
        else writeFired(day, readFired(day).filter(id => id !== reminder.id));
      }
    }
    void tick();
    const timer = window.setInterval(() => void tick(), 20_000);
    const onVisible = () => void tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [ready, notify]);

  return null;
}
