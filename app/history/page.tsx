"use client";

import { CalendarSearch, CheckCircle2, Clock3, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/ui";
import { useTracker } from "@/hooks/use-tracker";
import { parseDate, periodRecords } from "@/lib/tracker";
import type { Period } from "@/types/tracker";

export default function HistoryPage() {
  const { data, today } = useTracker();
  const [period, setPeriod] = useState<Period>("day");
  const [search, setSearch] = useState("");
  const records = periodRecords(data, period, today).filter(record => record.key.includes(search.trim()));
  return <div className="page">
    <PageHeader title="History" description="Weeks start on Monday. Tap a date to open its list." />
    <section className="card list-card">
      <div className="history-controls"><div className="segmented" role="group" aria-label="History period">{(["day", "week", "month"] as const).map(item => <button key={item} aria-pressed={period === item} onClick={() => setPeriod(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}</div>
        <label className="search-field"><Search size={16} /><span className="sr-only">Search by date in YYYY-MM-DD format</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search YYYY-MM-DD" /></label></div>
      {records.length ? <table><thead><tr><th>Date</th><th>Done</th><th>Progress</th><th>Status</th></tr></thead><tbody>{records.map(record => <tr key={record.key}><td><strong>{period !== "month" ? <Link className="row-link" href={period === "day" ? `/daily?date=${record.key}` : `/weekly?week=${record.key}`}>{`${period === "week" ? "Week of " : ""}${new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(parseDate(record.key))}`}</Link> : new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(parseDate(`${record.key}-01`))}</strong></td><td>{record.completed} of {record.target}</td><td><div className="table-progress"><div className="table-track"><div style={{ width: `${Math.min(100, record.percentage)}%` }} /></div><strong>{record.percentage}%</strong></div></td><td><span className={`status ${record.completed >= record.target ? "done" : ""}`}>{record.completed >= record.target ? <CheckCircle2 size={13} /> : <Clock3 size={13} />}{record.completed >= record.target ? "Completed" : "In progress"}</span></td></tr>)}</tbody></table>
        : <div className="empty-panel"><div className="badge-icon purple"><CalendarSearch size={23} /></div><h3>No history just yet</h3><p>{search ? "No entries match that date. Try another search." : "Your progress will appear here once you start tracking."}</p></div>}
    </section>
  </div>;
}
