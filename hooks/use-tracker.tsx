"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { dateKey, newData, setProgress, updateSettings, validateData } from "@/lib/tracker";
import type { Settings, TrackerData } from "@/types/tracker";

const STORAGE_KEY = "target-tracker-next-v1";

interface TrackerContextValue {
  data: TrackerData;
  today: string;
  ready: boolean;
  storageError: string;
  toast: string;
  changeProgress: (delta: number | "reset") => void;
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

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const notify = useCallback((message: string) => setToast(message), []);
  const changeProgress = useCallback((delta: number | "reset") => {
    const now = dateKey();
    setToday(now);
    setData(previous => {
      const current = previous.entries[now]?.completed ?? 0;
      return setProgress(previous, now, delta === "reset" ? 0 : Math.min(1_000_000, Math.max(0, current + delta)));
    });
    notify(delta === "reset" ? "Today's progress has been reset." : delta > 0 ? "Progress added. Nice work!" : "Progress updated.");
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
    data, today, ready, storageError, toast, changeProgress, saveSettings, resetAll, importData, notify,
  }), [data, today, ready, storageError, toast, changeProgress, saveSettings, resetAll, importData, notify]);
  return <TrackerContext.Provider value={context}>{children}</TrackerContext.Provider>;
}

export function useTracker() {
  const context = useContext(TrackerContext);
  if (!context) throw new Error("useTracker must be used within TrackerProvider");
  return context;
}
