"use client";

import { CalendarSearch, CheckCircle2, Clock3, Search } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/ui";
import { useTracker } from "@/hooks/use-tracker";
import { parseDate, periodRecords } from "@/lib/tracker";
import type { Period } from "@/types/tracker";

export default function HistoryPage() {
  const { data } = useTracker();
  const [period, setPeriod] = useState<Period>("day");
  const [search, setSearch] = useState("");
  const records = periodRecords(data, period).filter(record => record.key.includes(search.trim()));
  return <>
    <PageHeader eyebrow="EVERY STEP COUNTS" title="Your journey so far." description="Look back at the progress you've made along the way." />
    <section className="card history-card">
      <div className="history-toolbar"><div><h2>Progress history</h2><p>Browse your tracked days, weeks, and months.</p></div>
        <div className="history-controls"><div className="segmented" role="group" aria-label="History period">{(["day", "week", "month"] as const).map(item => <button key={item} className={period === item ? "selected" : ""} aria-pressed={period === item} onClick={() => setPeriod(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}</div>
          <label className="search-field"><Search size={16} /><span className="sr-only">Search by date in YYYY-MM-DD format</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search YYYY-MM-DD" /></label></div>
      </div>
      <p className="history-hint">Weeks start on Monday. Search by date using YYYY-MM-DD; weekly results use the week&apos;s start date.</p>
      {records.length ? <div className="table-scroll"><table><thead><tr><th>Date</th><th>Target</th><th>Completed</th><th>Progress</th><th>Status</th></tr></thead><tbody>{records.map(record => <tr key={record.key}><td><strong>{period === "month" ? new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(parseDate(`${record.key}-01`)) : `${period === "week" ? "Week of " : ""}${new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(parseDate(record.key))}`}</strong></td><td>{record.target}</td><td>{record.completed}</td><td><div className="table-progress"><div className="table-track"><div style={{ width: `${Math.min(100, record.percentage)}%` }} /></div><strong>{record.percentage}%</strong></div></td><td><span className={`status ${record.completed >= record.target ? "done" : ""}`}>{record.completed >= record.target ? <CheckCircle2 size={13} /> : <Clock3 size={13} />}{record.completed >= record.target ? "Completed" : "In progress"}</span></td></tr>)}</tbody></table></div>
        : <div className="empty-panel"><div className="empty-icon"><CalendarSearch size={23} /></div><h3>No history just yet</h3><p>{search ? "No entries match that date. Try another search." : "Your progress will appear here once you start tracking."}</p></div>}
    </section>
  </>;
}
