"use client";

import { Download, Moon, RotateCcw, Settings2, SlidersHorizontal, Sun, Upload, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { InstallApp } from "@/components/install-app";
import { PageHeader, RecommendationCard } from "@/components/ui";
import { useTracker } from "@/hooks/use-tracker";
import { suggestions } from "@/lib/tracker";
import type { Settings, Theme } from "@/types/tracker";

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

  return <>
    <PageHeader eyebrow="MAKE IT YOURS" title="A space that fits you." description="Set your intentions and make Daymark feel like home." />
    <div className="settings-layout"><div className="settings-main">
      <InstallApp />
      <section className="card settings-card"><div className="settings-heading"><div className="period-icon purple"><SlidersHorizontal size={19} /></div><div><h2>Your targets</h2><p>Choose goals that feel right for your rhythm.</p></div><span className="autosave"><span /> AUTO-SAVED</span></div>
        <div className="settings-fields"><TargetField label="Daily target" description="What you'd like to complete each day" value={settings.dailyTarget} onChange={value => update({ dailyTarget: value })} /><TargetField label="Weekly target" description="Your goal for the week, starting Monday" value={settings.weeklyTarget} onChange={value => update({ weeklyTarget: value })} /><TargetField label="Monthly target" description="The bigger picture for the month" value={settings.monthlyTarget} onChange={value => update({ monthlyTarget: value })} /></div>
      </section>
      <section className="card settings-card"><div className="settings-heading"><div className="period-icon green"><UserRound size={19} /></div><div><h2>Personalize</h2><p>The little details make it yours.</p></div></div>
        <div className="setting-row"><div><label htmlFor="greeting-name">Greeting name</label><p>How should we greet you?</p></div><input id="greeting-name" className="text-input" maxLength={50} placeholder="Your name" value={settings.name} onChange={event => update({ name: event.target.value })} /></div>
        <div className="setting-row theme-row"><div><label htmlFor="theme">Appearance</label><p>Choose the look you love.</p></div><div className="select-wrap"><Sun size={16} /><select id="theme" value={settings.theme} onChange={event => update({ theme: event.target.value as Theme })}><option value="system">System default</option><option value="light">Light</option><option value="dark">Dark</option></select><Moon size={15} /></div></div>
        <div className="setting-row"><div><label htmlFor="notifications">Notifications <span className="coming-soon">COMING SOON</span></label><p>Placeholder only; reminders are not sent yet.</p></div><input id="notifications" className="switch" type="checkbox" checked={settings.notifications} onChange={event => update({ notifications: event.target.checked })} /></div>
      </section>
      <section className="card settings-card"><div className="settings-heading"><div className="period-icon orange"><Settings2 size={19} /></div><div><h2>Your data</h2><p>It stays on this device, under your control.</p></div></div>
        <div className="setting-row"><div><strong>Back up your progress</strong><p>Export a JSON backup or import one to replace your data.</p></div><div className="data-actions"><button className="button secondary" onClick={exportData}><Download size={15} /> Export</button><button className="button secondary" onClick={() => inputRef.current?.click()}><Upload size={15} /> Import</button><input ref={inputRef} className="sr-only" type="file" accept=".json,application/json" onChange={handleImport} aria-label="Import backup file" /></div></div>
        <div className="setting-row"><div><strong>Reset all data</strong><p>Permanently remove progress, history, and settings.</p></div><button className="button reset-button" onClick={() => setConfirmReset(true)}><RotateCcw size={15} /> Reset all</button></div>
      </section>
    </div><aside className="settings-aside"><RecommendationCard items={suggestions(settings)} /><div className="settings-tip"><SparkleTip /></div></aside></div>
    <ConfirmDialog open={confirmReset} title="Reset everything?" description="This permanently removes all your targets, progress, history, and settings from this browser. Export a backup first if you want to keep them." confirmLabel="Reset all data" onCancel={() => setConfirmReset(false)} onConfirm={() => { resetAll(); setConfirmReset(false); }} />
  </>;
}

function TargetField({ label, description, value, onChange }: { label: string; description: string; value: number; onChange: (value: number) => void }) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const valid = /^\d+$/.test(draft) && Number(draft) >= 1 && Number(draft) <= 1_000_000;
  return <div className="setting-row"><div><label htmlFor={label}>{label}</label><p>{description}</p></div><div className="target-input-wrap"><input id={label} type="number" min="1" max="1000000" step="1" value={draft} aria-invalid={!valid} aria-describedby={!valid ? `${label}-error` : undefined} onChange={event => { const next = event.target.value; setDraft(next); const number = Number(next); if (/^\d+$/.test(next) && Number.isSafeInteger(number) && number >= 1 && number <= 1_000_000) onChange(number); }} /><span>units</span>{!valid && <small id={`${label}-error`}>Enter a whole number from 1 to 1,000,000.</small>}</div></div>;
}

function SparkleTip() {
  return <><span>✦</span><strong>Make it sustainable</strong><p>The best goal is one you can come back to. Start small and grow at your own pace.</p></>;
}
