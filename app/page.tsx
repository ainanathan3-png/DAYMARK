"use client";

import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, CalendarDays, Check, ChevronRight, Flame, Minus, Plus, RotateCcw, Sparkles, Target, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AnimatedNumber, ProgressBar, ProgressRing, RecommendationCard } from "@/components/ui";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ExpenseWidget } from "@/components/expense-widget";
import { useTracker } from "@/hooks/use-tracker";
import { currentProgress, parseDate, percentage, streaks, suggestions } from "@/lib/tracker";

const formatDate = (key: string) => new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(parseDate(key));

export default function Dashboard() {
  const { data, today, changeProgress } = useTracker();
  const [confirmReset, setConfirmReset] = useState(false);
  const now = new Date();
  const greeting = now.getHours() < 12 ? "Good morning" : now.getHours() < 17 ? "Good afternoon" : "Good evening";
  const progress = currentProgress(data, today);
  const streak = streaks(data, today).current;
  const recent = Object.entries(data.entries).filter(([date]) => date <= today).sort(([a], [b]) => b.localeCompare(a)).slice(0, 3);
  const needsGoalSetup = Object.keys(data.entries).length === 0;

  return <>
    <div className="dashboard-header">
      <div><div className="eyebrow"><span /> YOUR PERSONAL DASHBOARD</div><h1>{greeting}{data.settings.name ? `, ${data.settings.name}` : ""} <span className="greeting-sparkle">✳</span></h1><p>Let&apos;s make today count. You&apos;ve got this.</p></div>
      <div className="date-pill"><CalendarDays size={16} /><span>{formatDate(today)}</span></div>
    </div>

    {needsGoalSetup && <section className="goal-setup card" aria-labelledby="goal-setup-title">
      <div className="goal-setup-icon"><Target size={19} /></div>
      <div className="goal-setup-copy">
        <h2 id="goal-setup-title">Start with goals that fit you</h2>
        <p>Personalize your daily, weekly, and monthly targets. Daily progress adds up toward your bigger goals.</p>
        <div className="goal-setup-defaults" aria-label="Current starting targets">
          <span><strong>{data.settings.dailyTarget}</strong> daily</span>
          <span><strong>{data.settings.weeklyTarget}</strong> weekly</span>
          <span><strong>{data.settings.monthlyTarget}</strong> monthly</span>
        </div>
      </div>
      <Link className="goal-setup-link" href="/settings#targets">Personalize goals <ChevronRight size={16} /></Link>
    </section>}

    <div className="dashboard-layout">
      <div className="dashboard-primary">
        <motion.section id="daily-progress" className="hero-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
          <div className="hero-decoration hero-decoration-one" /><div className="hero-decoration hero-decoration-two" />
          <div className="hero-top"><span className="hero-tag"><Sparkles size={13} /> YOUR DAILY FOCUS</span><span className="hero-date">TODAY&apos;S PROGRESS</span></div>
          <div className="hero-content">
            <div className="hero-copy"><h2>Every step<br />moves you forward<span>.</span></h2><p>Keep the momentum going.<br />Your future self will thank you.</p>
              <div className="hero-stats"><div><strong><AnimatedNumber value={data.settings.dailyTarget} /></strong><span>Daily goal</span></div><div><strong><AnimatedNumber value={progress.daily} /></strong><span>Completed</span></div><div><strong><AnimatedNumber value={Math.max(0, data.settings.dailyTarget - progress.daily)} /></strong><span>Remaining</span></div></div>
            </div>
            <ProgressRing value={progress.daily} target={data.settings.dailyTarget} size={178} stroke={12} />
          </div>
          <div className="hero-progress"><ProgressBar value={progress.daily} target={data.settings.dailyTarget} /></div>
          <div className="hero-bottom">
            <div><span className="hero-bottom-label">MAKE IT COUNT</span><p>Track your progress for today</p></div>
            <div className="progress-actions">
              <motion.button whileTap={{ scale: 0.94 }} className="hero-icon-button" onClick={() => changeProgress(-1)} disabled={progress.daily === 0} aria-label="Remove one from today's progress" title="Remove one"><Minus size={17} /></motion.button>
              <motion.button whileTap={{ scale: 0.96 }} className="hero-add" onClick={() => changeProgress(1)} disabled={progress.daily >= 1000000}><Plus size={17} /> Add progress</motion.button>
              <button className="hero-icon-button" onClick={() => setConfirmReset(true)} disabled={progress.daily === 0} aria-label="Reset today's progress" title="Reset today's progress"><RotateCcw size={16} /></button>
            </div>
          </div>
        </motion.section>

        <div className="section-header"><div><div className="eyebrow"><span /> THE BIGGER PICTURE</div><h2>Keep your rhythm</h2></div><Link href="/statistics">View statistics <ChevronRight size={15} /></Link></div>
        <div className="period-grid">
          <PeriodCard title="This week" subtitle="Your weekly progress" value={progress.weekly} target={data.settings.weeklyTarget}           color="green" icon={<TrendingUp size={19} />} action={{ href: "#daily-progress", label: "Log today" }} />
                    <PeriodCard title="This month" subtitle="Your monthly progress" value={progress.monthly} target={data.settings.monthlyTarget} color="orange" icon={<CalendarDays size={19} />} action={{ href: "/settings#targets", label: "Adjust goals" }} />
        </div>
        <section className="card activity-card">
          <div className="card-heading"><div><h2>Recent activity</h2><p>Your progress, one day at a time</p></div><Link href="/history">View all <ChevronRight size={15} /></Link></div>
          {recent.length ? <div className="activity-list">{recent.map(([date, entry]) => <div className="activity-row" key={date}><div className="activity-icon"><Check size={15} /></div><div className="activity-name"><strong>{date === today ? "Today" : new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(parseDate(date))}</strong><span>{entry.completed >= entry.target ? "Daily goal reached" : "Progress tracked"}</span></div><span className="activity-value">{entry.completed} <small>/ {entry.target}</small></span><span className="activity-percent">{percentage(entry.completed, entry.target)}%</span></div>)}</div> : <div className="activity-empty"><span className="empty-mini"><Sparkles size={18} /></span><div><strong>Your story starts here</strong><p>Add your first bit of progress to see it here.</p></div></div>}
        </section>
      </div>
      <div className="dashboard-secondary">
        <section className="card streak-card"><div className="streak-top"><div className="streak-icon"><Flame size={20} /></div><span>YOUR STREAK</span><ArrowUpRight size={17} /></div><div className="streak-number">{streak} <span>{streak === 1 ? "day" : "days"}</span></div><p>{streak ? "You're building something great. Keep it up!" : "Complete your daily goal to start a streak."}</p><div className="streak-divider" /><div className="streak-foot"><span>Consistency is the key</span><span>✦</span></div></section>
        <RecommendationCard items={suggestions(data.settings)} />
        <ExpenseWidget />
        <section className="quote-card"><span className="quote-mark">“</span><p>It always seems impossible until it&apos;s done.</p><div><span /> A LITTLE REMINDER</div><Sparkles className="quote-sparkle" size={24} /></section>
      </div>
    </div>
    <ConfirmDialog open={confirmReset} title="Reset today's progress?" description="This will set today's completed amount to zero. Your other history will stay as it is." confirmLabel="Reset progress" onCancel={() => setConfirmReset(false)} onConfirm={() => { changeProgress("reset"); setConfirmReset(false); }} />
  </>;
}

function PeriodCard({ title, subtitle, value, target, color, icon, action }: { title: string; subtitle: string; value: number; target: number; color: "green" | "orange"; icon: React.ReactNode; action: { href: string; label: string } }) {
  const percent = percentage(value, target);
  return <motion.section className="card period-card" whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
    <div className="period-top"><div className={`period-icon ${color}`}>{icon}</div><ArrowDownRight className="period-arrow" size={18} /></div>
    <h3>{title}</h3><p>{subtitle}</p>
    <div className="period-numbers"><strong><AnimatedNumber value={value} /></strong><span> / {target} completed</span><b>{percent}%</b></div>
    <ProgressBar value={value} target={target} color={color} />
    <div className="period-footer"><span><Target size={13} /> {target} goal</span><span>{Math.max(0, target - value)} remaining</span></div>
        <Link className="period-action" href={action.href}>{action.label} <ChevronRight size={14} /></Link>
  </motion.section>;
}
