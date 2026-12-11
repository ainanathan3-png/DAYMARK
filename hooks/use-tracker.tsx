"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { addExpense as addExpenseToData, dateKey, newData, removeExpense as removeExpenseFromData, setProgress, updateSettings, validateData } from "@/lib/tracker";
import { nextReminderAt, shouldSendReminder } from "@/lib/reminders";
import type { ExpenseEntry, Settings, TrackerData } from "@/types/tracker";

const STORAGE_KEY = "target-tracker-next-v1";

interface TrackerContextValue {
  data: TrackerData;
  today: string;
  ready: boolean;
  storageError: string;
  toast: string;
  changeProgress: (delta: number | "reset") => void;
  recordExpense: (expense: ExpenseEntry) => void;
  removeExpense: (id: string) => void;
  saveSettings: (settings: Settings) => void;
  resetAll: () => void;
  importData: (value: unknown) => boolean;
  notify: (message: string) => void;
}

const TrackerContext = createContext<TrackerContextValue | null>(null);

export function TrackerProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<TrackerData>(newData);
  const [today, setToday] = useState("");
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [storageBlocked, setStorageBlocked] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    setToday(dateKey());
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (!validateData(parsed)) throw new Error("Invalid saved data");
        setData(parsed);
      }
    } catch {
      setStorageBlocked(true);
      setStorageError("We couldn't read your saved data. Import a valid backup or reset all data to continue saving.");
    }
    setReady(true);
    const timer = window.setInterval(() => setToday(dateKey()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!ready || storageBlocked) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      setStorageError("");
    } catch {
      setStorageError("Changes could not be saved to this browser. Check your browser storage settings.");
    }
  }, [data, ready, storageBlocked]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      document.documentElement.classList.toggle("dark", data.settings.theme === "dark" || (data.settings.theme === "system" && query.matches));
    };
    applyTheme();
    query.addEventListener("change", applyTheme);
    return () => query.removeEventListener("change", applyTheme);
  }, [data.settings.theme]);

  const notify = useCallback((message: string) => setToast(message), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!ready || !data.settings.notifications || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const reminderTime = data.settings.reminderTime || "18:00";
    let timer: number | undefined;
    let cancelled = false;

    const schedule = () => {
      const next = nextReminderAt(new Date(), reminderTime);
      if (!next) return;
      const delay = Math.min(next.getTime() - Date.now(), 2_147_000_000);
      timer = window.setTimeout(async () => {
        if (cancelled) return;
        const todayKey = dateKey();
        try {
          const lastSentDate = localStorage.getItem("daymark.reminder.last-sent-date");
          if (shouldSendReminder({
            enabled: data.settings.notifications,
            permission: Notification.permission,
            visible: document.visibilityState === "visible",
            today: todayKey,
            lastSentDate,
          })) {
            const registration = "serviceWorker" in navigator
              ? await navigator.serviceWorker.getRegistration()
              : undefined;
            if (cancelled) return;
            if (registration) {
              await registration.showNotification("A little progress adds up", {
                body: "Take a moment to check in with today's goal.",
                icon: "/icons/icon-192.png",
                tag: "daymark-daily-reminder",
              });
            } else {
              new Notification("A little progress adds up", {
                body: "Take a moment to check in with today's goal.",
                icon: "/icons/icon-192.png",
                tag: "daymark-daily-reminder",
              });
            }
            localStorage.setItem("daymark.reminder.last-sent-date", todayKey);
          }
        } catch {
          notify("Daymark couldn't show the reminder. Check your browser's notification settings.");
        }
        if (!cancelled) schedule();
      }, Math.max(0, delay));
    };

    schedule();
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [ready, data.settings.notifications, data.settings.reminderTime, today, notify]);

  const changeProgress = useCallback((delta: number | "reset") => {
    const now = dateKey();
    setToday(now);
    setData(previous => {
      const current = previous.entries[now]?.completed ?? 0;
      return setProgress(previous, now, delta === "reset" ? 0 : Math.min(1_000_000, Math.max(0, current + delta)));
    });
    notify(delta === "reset" ? "Today's progress has been reset." : delta > 0 ? "Progress added. Nice work!" : "Progress updated.");
  }, [notify]);

  const recordExpense = useCallback((expense: ExpenseEntry) => {
    setData(previous => addExpenseToData(previous, expense));
    notify("Expense added.");
  }, [notify]);

  const removeExpense = useCallback((id: string) => {
    setData(previous => removeExpenseFromData(previous, id));
    notify("Expense removed.");
  }, [notify]);

  const saveSettings = useCallback((settings: Settings) => {
    const now = dateKey();
    setToday(now);
    setData(previous => updateSettings(previous, settings, now));
    notify("Settings saved automatically.");
  }, [notify]);

  const resetAll = useCallback(() => {
    setData(newData());
    setStorageBlocked(false);
    notify("All data has been reset.");
  }, [notify]);

  const importData = useCallback((value: unknown) => {
    if (!validateData(value)) {
      notify("That backup is invalid or unsupported.");
      return false;
    }
    setData(value);
    setStorageBlocked(false);
    notify("Your backup has been imported.");
    return true;
  }, [notify]);

  const context = useMemo(() => ({
    data, today, ready, storageError, toast, changeProgress, recordExpense, removeExpense, saveSettings, resetAll, importData, notify,
  }), [data, today, ready, storageError, toast, changeProgress, recordExpense, removeExpense, saveSettings, resetAll, importData, notify]);
  return <TrackerContext.Provider value={context}>{children}</TrackerContext.Provider>;
}

export function useTracker() {
  const context = useContext(TrackerContext);
  if (!context) throw new Error("useTracker must be used within TrackerProvider");
  return context;
}
