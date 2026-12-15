"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { dateKey, newData, parseSaved, STORAGE_KEY, validateData } from "@/lib/tracker";
import type { Settings, TrackerData } from "@/types/tracker";

interface TrackerContextValue {
  data: TrackerData;
  today: string;
  ready: boolean;
  storageError: string;
  toast: Toast | null;
  dismissToast: () => void;
  update: (recipe: (data: TrackerData) => TrackerData, message?: string, undo?: (data: TrackerData) => TrackerData) => void;
  saveSettings: (settings: Settings) => void;
  resetAll: () => void;
  importData: (value: unknown) => boolean;
  notify: Notify;
}

type Notify = (message: string, action?: Toast["action"]) => void;

export interface Toast {
  message: string;
  action?: { label: string; run: () => void };
}

const TrackerContext = createContext<TrackerContextValue | null>(null);

export function TrackerProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<TrackerData>(newData);
  const [today, setToday] = useState("");
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [storageBlocked, setStorageBlocked] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  // Data received from another tab is already stored; writing it back could overwrite a newer change there.
  const fromOtherTab = useRef<TrackerData | null>(null);

  useEffect(() => {
    setToday(dateKey());
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = parseSaved(saved);
        if (!parsed) throw new Error("Invalid saved data");
        setData(parsed);
      }
    } catch {
      setStorageBlocked(true);
      setStorageError("We couldn't read your saved data. Import a valid backup or reset all data to continue saving.");
    }
    setReady(true);
    // Asks the browser not to evict local data under storage pressure.
    void navigator.storage?.persist?.();
    const timer = window.setInterval(() => setToday(dateKey()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      const parsed = parseSaved(event.newValue);
      if (!parsed) return;
      fromOtherTab.current = parsed;
      setData(parsed);
      setStorageBlocked(false);
      setStorageError("");
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!ready || storageBlocked || data === fromOtherTab.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      setStorageError("");
    } catch {
      setStorageError("Changes could not be saved to this browser. Check your browser storage settings.");
    }
  }, [data, ready, storageBlocked]);

  useEffect(() => {
    // Before saved data loads, the pre-paint script's choice must stay in place.
    if (!ready) return;
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      document.documentElement.classList.toggle("dark", data.settings.theme === "dark" || (data.settings.theme === "system" && query.matches));
    };
    applyTheme();
    query.addEventListener("change", applyTheme);
    return () => query.removeEventListener("change", applyTheme);
  }, [ready, data.settings.theme]);

  const notify = useCallback<Notify>((message, action) => setToast({ message, action }), []);
  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.action ? 5000 : 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const update = useCallback<TrackerContextValue["update"]>((recipe, message, undo) => {
    setData(recipe);
    if (message) notify(message, undo && { label: "Undo", run: () => setData(undo) });
  }, [notify]);

  const saveSettings = useCallback((settings: Settings) => {
    setData(previous => ({ ...previous, settings }));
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
    data, today, ready, storageError, toast, dismissToast, update, saveSettings, resetAll, importData, notify,
  }), [data, today, ready, storageError, toast, dismissToast, update, saveSettings, resetAll, importData, notify]);
  return <TrackerContext.Provider value={context}>{children}</TrackerContext.Provider>;
}

export function useTracker() {
  const context = useContext(TrackerContext);
  if (!context) throw new Error("useTracker must be used within TrackerProvider");
  return context;
}
