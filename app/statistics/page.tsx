"use client";

import { Award, CalendarCheck, Flame, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";
import { PageHeader, ProgressRing } from "@/components/ui";
import { useTracker } from "@/hooks/use-tracker";
import { parseDate, periodRecords, streaks } from "@/lib/tracker";
import type { PeriodRecord } from "@/types/tracker";

function average(records: PeriodRecord[]) {
  return records.length ? Math.round(records.reduce((sum, record) => sum + record.percentage, 0) / records.length) : 0;
}

function highest(records: PeriodRecord[]) {
  return records.length ? Math.max(...records.map(record => record.completed)) : 0;
}

export default function StatisticsPage() {
  const { data, today } = useTracker();
  const pastData = { ...data, entries: Object.fromEntries(Object.entries(data.entries).filter(([date]) => date <= today)) };
  const days = periodRecords(pastData, "day");
  const weeks = periodRecords(pastData, "week");
  const months = periodRecords(pastData, "month");
  const streak = streaks(pastData, today);
  const chartDays = Array.from({ length: 7 }, (_, index) => {
    const date = parseDate(today);
    date.setDate(date.getDate() - (6 - index));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    return { key, label: new Intl.DateTimeFormat("en", { weekday: "short" }).format(date), value: data.entries[key]?.completed ?? 0 };
  });
  const max = Math.max(1, ...chartDays.map(day => day.value));
  return <>
    <PageHeader eyebrow="YOUR PROGRESS, IN PERSPECTIVE" title="The numbers tell a story." description="A closer look at all the little steps adding up." />
    <div className="stats-summary">
      <Metric icon={<Flame size={19} />} label="Current streak" value={`${streak.current} days`} color="orange" />
      <Metric icon={<Award size={19} />} label="Longest streak" value={`${streak.longest} days`} color="purple" />
      <Metric icon={<CalendarCheck size={19} />} label="Days tracked" value={String(days.length)} color="green" />
      <Metric icon={<TrendingUp size={19} />} label="Highest day" value={String(highest(days))} color="blue" />
    </div>
    <div className="analytics-grid">
      <section className="card chart-card"><div className="card-heading"><div><h2>Your last 7 days</h2><p>Completed progress, day by day</p></div><span className="subtle-badge">LAST 7 DAYS</span></div>
        <div className="chart" aria-label="Progress over the last seven days">{chartDays.map(day => <div className="chart-column" key={day.key}><span className="chart-value">{day.value}</span><div className="chart-bar-wrap"><motion.div className="chart-bar" initial={{ height: 0 }} animate={{ height: `${day.value / max * 100}%` }} transition={{ duration: 0.6 }} title={`${day.key}: ${day.value}`} /></div><span>{day.label}</span></div>)}</div>
      </section>
      <section className="card averages-card"><div className="card-heading"><div><h2>Average completion</h2><p>Across tracked periods</p></div></div><div className="average-rings">{[["Daily", days], ["Weekly", weeks], ["Monthly", months]].map(([label, records]) => <div className="average-item" key={label as string}><ProgressRing value={average(records as PeriodRecord[])} target={100} size={92} stroke={7} /><strong>{label as string}</strong></div>)}</div><p className="footnote">Averages include periods with recorded progress, including the current period. Percentages can exceed 100%.</p></section>
    </div>
    <section className="card personal-bests"><div className="card-heading"><div><h2>Personal bests</h2><p>Little milestones worth celebrating</p></div><Award size={19} /></div><div className="bests-grid"><div><span>HIGHEST DAY</span><strong>{highest(days)}</strong><small>completed</small></div><div><span>HIGHEST WEEK</span><strong>{highest(weeks)}</strong><small>completed</small></div><div><span>HIGHEST MONTH</span><strong>{highest(months)}</strong><small>completed</small></div></div></section>
  </>;
}

function Metric({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  return <div className="card metric"><div className={`period-icon ${color}`}>{icon}</div><span>{label}</span><strong>{value}</strong></div>;
}
