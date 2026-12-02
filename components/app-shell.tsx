"use client";

import { motion } from "framer-motion";
import { BarChart3, CircleHelp, LayoutDashboard, Settings2, History, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/icons";
import { useTracker } from "@/hooks/use-tracker";

const navigation = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/statistics", label: "Statistics", icon: BarChart3 },
  { href: "/history", label: "History", icon: History },
  { href: "/settings", label: "Settings", icon: Settings2 },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { ready, storageError, toast } = useTracker();
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <aside className="sidebar">
        <Link href="/" className="brand" aria-label="Daymark home"><BrandMark /><span>day<span className="brand-accent">mark.</span><small>YOUR SPACE TO GROW</small></span></Link>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={`nav-link ${pathname === href ? "active" : ""}`} aria-label={label} aria-current={pathname === href ? "page" : undefined}>
              <Icon size={19} strokeWidth={1.8} /><span>{label}</span>{pathname === href && <span className="nav-indicator" />}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="side-note"><div className="side-note-icon"><Sparkles size={16} /></div><strong>Small steps, big things.</strong><p>A little progress each day adds up to something amazing.</p></div>
          <div className="side-footer"><CircleHelp size={16} /><span>Made for your momentum</span></div>
        </div>
      </aside>
      <div className="main-wrap">
        <header className="mobile-header"><Link href="/" className="brand"><BrandMark /><span>day<span className="brand-accent">mark.</span></span></Link><span>YOUR SPACE TO GROW</span></header>
        <main id="main-content" className="main-content">
          {storageError && <div className="storage-error" role="alert">{storageError}</div>}
          {ready ? <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>{children}</motion.div> : <div className="loading" aria-label="Loading your tracker"><div /><div /><div /></div>}
        </main>
      </div>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navigation.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={pathname === href ? "active" : ""} aria-current={pathname === href ? "page" : undefined}><Icon size={20} /><span>{label}</span></Link>)}
      </nav>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
