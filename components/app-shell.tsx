"use client";

import { motion } from "framer-motion";
import { BarChart3, CalendarDays, CalendarRange, LayoutDashboard, Receipt, Settings2, History } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/icons";
import { useTracker } from "@/hooks/use-tracker";

const navigation = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/daily", label: "Daily", icon: CalendarDays },
  { href: "/weekly", label: "Weekly", icon: CalendarRange },
  { href: "/expenses", label: "Expenses", icon: Receipt },
  { href: "/statistics", label: "Statistics", icon: BarChart3 },
  { href: "/history", label: "History", icon: History },
  { href: "/settings", label: "Settings", icon: Settings2 },
];

// Five tabs fit a phone; the rest sit in the mobile header.
const headerOnly = ["/statistics", "/settings"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { ready, storageError, toast, dismissToast } = useTracker();
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <aside className="sidebar">
        <Link href="/" className="brand" aria-label="Daymark home"><BrandMark /><span>day<span className="brand-accent">mark.</span></span></Link>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={`nav-link ${pathname === href ? "active" : ""}`} aria-label={label} title={label} aria-current={pathname === href ? "page" : undefined}>
              <Icon size={19} strokeWidth={1.8} /><span>{label}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <div className="main-wrap">
        <header className="mobile-header"><Link href="/" className="brand"><BrandMark /><span>day<span className="brand-accent">mark.</span></span></Link><div className="header-links">{navigation.filter(item => headerOnly.includes(item.href)).map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={pathname === href ? "active" : ""} aria-label={label} aria-current={pathname === href ? "page" : undefined}><Icon size={20} /></Link>)}</div></header>
        <main id="main-content" className="main-content">
          {storageError && <div className="storage-error" role="alert">{storageError}</div>}
          {ready ? <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>{children}</motion.div> : <div className="loading" aria-label="Loading your tracker"><div /><div /><div /></div>}
        </main>
      </div>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navigation.filter(item => !headerOnly.includes(item.href)).map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={pathname === href ? "active" : ""} aria-current={pathname === href ? "page" : undefined}><Icon size={20} /><span>{label}</span></Link>)}
      </nav>
      {toast && <div className="toast" role="status"><span>{toast.message}</span>{toast.action && <button onClick={() => { toast.action?.run(); dismissToast(); }}>{toast.action.label}</button>}</div>}
    </div>
  );
}
