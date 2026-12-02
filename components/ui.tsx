"use client";

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { AlertCircle, Check, Lightbulb, Sparkles } from "lucide-react";
import { useEffect } from "react";
import type { Suggestion } from "@/types/tracker";
import { percentage } from "@/lib/tracker";

export function AnimatedNumber({ value }: { value: number }) {
  const reducedMotion = useReducedMotion();
  const source = useMotionValue(value);
  const spring = useSpring(source, { stiffness: 90, damping: 22 });
  const displayed = useTransform(spring, latest => String(Math.round(latest)));
  useEffect(() => {
    if (reducedMotion) spring.jump(value);
    else source.set(value);
  }, [value, reducedMotion, source, spring]);
  return <motion.span>{displayed}</motion.span>;
}

export function ProgressBar({ value, target, color = "purple" }: { value: number; target: number; color?: "purple" | "green" | "orange" }) {
  const percent = percentage(value, target);
  return <div className={`progress-track ${color}`} role="progressbar" aria-label="Goal progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(percent, 100)} aria-valuetext={`${percent}% complete`}>
    <motion.div className="progress-fill" initial={{ width: 0 }} animate={{ width: `${Math.min(percent, 100)}%` }} transition={{ duration: 0.65, ease: "easeOut" }} />
  </div>;
}

export function ProgressRing({ value, target, size = 160, stroke = 11 }: { value: number; target: number; size?: number; stroke?: number }) {
  const percent = percentage(value, target);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  return <div className="ring" style={{ width: size, height: size }} role="img" aria-label={`${percent}% complete`}>
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle className="ring-track" cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} />
      <motion.circle className="ring-fill" cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={circumference} initial={{ strokeDashoffset: circumference }} animate={{ strokeDashoffset: circumference * (1 - Math.min(percent, 100) / 100) }} transition={{ duration: 0.8, ease: "easeOut" }} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
    <div className="ring-label"><strong>{percent}<span>%</span></strong><small>COMPLETE</small></div>
  </div>;
}

export function RecommendationCard({ items }: { items: Suggestion[] }) {
  const severity = items.some(item => item.severity === "critical") ? "critical" : items.some(item => item.severity === "warning") ? "warning" : "good";
  return <section className={`card recommendation ${severity}`}>
    <div className="section-title"><div className="title-icon"><Lightbulb size={18} /></div><div><h2>Smart suggestions</h2><p>A little perspective on your goals</p></div><Sparkles className="title-end" size={17} /></div>
    <div className="suggestion-list">
      {items.map(item => <div className={`suggestion ${item.severity}`} key={item.title}>
        <span className="suggestion-icon">{item.severity === "good" ? <Check size={15} /> : <AlertCircle size={15} />}</span>
        <div><strong>{item.title}</strong><p>{item.message}</p></div>
      </div>)}
    </div>
  </section>;
}

export function PageHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="page-heading"><div className="eyebrow"><span />{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>;
}
