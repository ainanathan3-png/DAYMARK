"use client";

import { Database, Download, RotateCcw, Upload, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { LAST_BACKUP_KEY } from "@/components/dashboard-extras";
import { InstallApp } from "@/components/install-app";
import { ReminderSettings } from "@/components/reminder-settings";
import { PageHeader } from "@/components/ui";
import { useTracker } from "@/hooks/use-tracker";
import { CURRENCIES, parseAmount } from "@/lib/expenses";
import type { Currency, Settings, Theme } from "@/types/tracker";

export default function SettingsPage() {
  const { data, saveSettings, resetAll, importData, notify } = useTracker();
  const [confirmReset, setConfirmReset] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const settings = data.settings;
  const update = (patch: Partial<Settings>) => saveSettings({ ...settings, ...patch });

  function exportData() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `daymark-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    localStorage.setItem(LAST_BACKUP_KEY, new Date().toISOString());
    notify("Your backup has been exported.");
  }

  async function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 5_000_000) {
      notify("That backup is too large (maximum 5 MB).");
      return;
    }
    try {
      const value: unknown = JSON.parse(await file.text());
      importData(value);
    } catch {
      notify("Couldn't read that file. Choose a valid JSON backup.");
    }
  }

  return <div className="list-page">
    <PageHeader title="Settings" description="Changes save automatically." />
      <section className="card settings-card"><div className="settings-heading"><div className="badge-icon green"><UserRound size={19} /></div><div><h2>Personalize</h2><p>The little details make it yours.</p></div></div>
        <div className="setting-row"><div><label htmlFor="greeting-name">Greeting name</label><p>How should we greet you?</p></div><input id="greeting-name" className="text-input" maxLength={50} placeholder="Your name" value={settings.name} onChange={event => update({ name: event.target.value })} /></div>
        <div className="setting-row"><div><strong>Appearance</strong><p>Light, dark, or match your device.</p></div><div className="segmented" role="group" aria-label="Appearance">{(["system", "light", "dark"] as Theme[]).map(theme => <button key={theme} aria-pressed={settings.theme === theme} onClick={() => update({ theme })}>{theme[0].toUpperCase() + theme.slice(1)}</button>)}</div></div>
        <div className="setting-row"><div><label htmlFor="currency">Expense currency</label><p>Used to display your expense totals.</p></div><select id="currency" className="currency-select" value={settings.currency ?? "USD"} onChange={event => update({ currency: event.target.value as Currency })}>{(Object.keys(CURRENCIES) as Currency[]).map(code => <option key={code} value={code}>{code} — {CURRENCIES[code]}</option>)}</select></div>
        <BudgetField value={settings.monthlyBudgetCents} onChange={monthlyBudgetCents => update({ monthlyBudgetCents })} />
      </section>
      <ReminderSettings />
      <section id="backup" className="card settings-card" tabIndex={-1}><div className="settings-heading"><div className="badge-icon orange"><Database size={19} /></div><div><h2>Your data</h2><p>It stays on this device, under your control.</p></div></div>
        <div className="setting-row"><div><strong>Back up your progress</strong><p>Export a JSON backup or import one to replace your data.</p></div><div className="data-actions"><button className="button secondary" onClick={exportData}><Download size={15} /> Export</button><button className="button secondary" onClick={() => inputRef.current?.click()}><Upload size={15} /> Import</button><input ref={inputRef} className="sr-only" type="file" accept=".json,application/json" onChange={handleImport} aria-label="Import backup file" /></div></div>
        <div className="setting-row"><div><strong>Reset all data</strong><p>Permanently remove progress, history, and settings.</p></div><button className="button reset-button" onClick={() => setConfirmReset(true)}><RotateCcw size={15} /> Reset all</button></div>
      </section>
      <InstallApp />
    <ConfirmDialog open={confirmReset} title="Reset everything?" description="This permanently removes all your targets, progress, history, and settings from this browser. Export a backup first if you want to keep them." confirmLabel="Reset all data" onCancel={() => setConfirmReset(false)} onConfirm={() => { resetAll(); setConfirmReset(false); }} />
  </div>;
}

function BudgetField({ value, onChange }: { value?: number; onChange: (value?: number) => void }) {
  const [draft, setDraft] = useState(value ? String(value / 100) : "");
  useEffect(() => setDraft(current => (parseAmount(current) ?? undefined) === value ? current : value ? String(value / 100) : ""), [value]);
  const invalid = draft !== "" && parseAmount(draft) === null;
  return <div className="setting-row"><div><label htmlFor="budget">Monthly budget</label><p>Optional. Leave empty for no budget.</p></div><div className="budget-input"><input id="budget" inputMode="decimal" value={draft} aria-invalid={invalid} onChange={event => { const next = event.target.value; setDraft(next); if (next === "") onChange(undefined); else { const cents = parseAmount(next); if (cents !== null) onChange(cents); } }} />{invalid && <small>Enter an amount up to 1,000,000.</small>}</div></div>;
}
