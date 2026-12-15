"use client";

import { motion } from "framer-motion";
import { percentage } from "@/lib/tracker";

export function ProgressBar({ value, target, color = "purple" }: { value: number; target: number; color?: "purple" | "green" }) {
  const percent = percentage(value, target);
  return <div className={`progress-track ${color}`} role="progressbar" aria-label="Goal progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(percent, 100)} aria-valuetext={`${percent}% complete`}>
    <motion.div className="progress-fill" initial={{ width: 0 }} animate={{ width: `${Math.min(percent, 100)}%` }} transition={{ duration: 0.65, ease: "easeOut" }} />
  </div>;
}

export function ProgressRing({ value, target, size = 160, stroke = 11 }: { value: number; target: number; size?: number; stroke?: number }) {
  const percent = percentage(value, target);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  return <div className="progress-ring" style={{ width: size, height: size }} role="img" aria-label={`${percent}% complete`}>
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle className="ring-track" cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} />
      <motion.circle className="ring-fill" cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={circumference} initial={{ strokeDashoffset: circumference }} animate={{ strokeDashoffset: circumference * (1 - Math.min(percent, 100) / 100) }} transition={{ duration: 0.8, ease: "easeOut" }} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
    <div className="ring-label"><strong>{percent}<span>%</span></strong></div>
  </div>;
}

export function PageHeader({ title, description }: { title: string; description: string }) {
  return <header className="page-heading"><h1>{title}</h1><p>{description}</p></header>;
}
