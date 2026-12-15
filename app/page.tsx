"use client";

import { motion } from "framer-motion";
import { ChevronRight, Flame } from "lucide-react";
import Link from "next/link";
import { ProgressRing } from "@/components/ui";
import { Nudges, TaskCard } from "@/components/dashboard-extras";
import { ExpenseWidget } from "@/components/expense-widget";
import { useTracker } from "@/hooks/use-tracker";
import { formatDate } from "@/lib/dates";
import { currentProgress, periodRecords, streaks } from "@/lib/tracker";

function headline(listed: number, remaining: number) {
  if (!listed) return "What will you get done today?";
  if (!remaining) return "Everything is done for today";
  return `${remaining} ${remaining === 1 ? "target" : "targets"} left today`;
}

export default function Dashboard() {
  const { data, today } = useTracker();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const { daily, weekly, monthly } = currentProgress(data, today);
  const streak = streaks(data, today).current;
  const recent = periodRecords(data, "day", today).slice(0, 5);
  return <>
    <header className="page-heading">
      <p>{formatDate(today, { weekday: "long", month: "long", day: "numeric" })}</p>
      <h1>{greeting}{data.settings.name ? `, ${data.settings.name}` : ""}</h1>
    </header>

    <Nudges />

    <div className="dashboard-layout">
      <div className="dashboard-primary">
        <motion.section className="hero-card" aria-label="Your progress" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <ProgressRing value={daily.completed} target={daily.target} size={132} stroke={11} />
          <div>
            <h2>{headline(daily.target, daily.target - daily.completed)}</h2>
            <p>{daily.target ? `${daily.completed} of ${daily.target} completed` : "Add a target below to start tracking."}</p>
          </div>
          <div className="hero-stats">
            <Link href="/statistics"><strong><Flame size={18} aria-hidden="true" />{streak}</strong><span>Day streak</span></Link>
            <Link href="/weekly"><strong>{weekly.completed}/{weekly.target}</strong><span>This week</span></Link>
            <Link href="/history"><strong>{monthly.completed}/{monthly.target}</strong><span>This month</span></Link>
          </div>
        </motion.section>

        <TaskCard period="day" title="Today's targets" href="/daily" />
        <TaskCard period="week" title="This week's targets" href="/weekly" />
      </div>
      <div className="dashboard-secondary">
        <ExpenseWidget />
        {recent.length > 0 && <section className="card list-card">
          <h2>Recent days</h2>
          <ul className="activity-list">{recent.map(record => <li className="activity-row" key={record.key}>
            <Link className="row-link" href={`/daily?date=${record.key}`}>{record.key === today ? "Today" : formatDate(record.key)}</Link>
            <div className="progress-track green" aria-hidden="true"><div className="progress-fill" style={{ width: `${Math.min(100, record.percentage)}%` }} /></div>
            <span>{record.completed}/{record.target}</span>
          </li>)}</ul>
          <Link className="text-link" href="/history">View history <ChevronRight size={15} /></Link>
        </section>}
      </div>
    </div>
  </>;
}
