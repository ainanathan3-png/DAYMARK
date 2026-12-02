import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/app-shell";
import { TrackerProvider } from "@/hooks/use-tracker";
import { ServiceWorker } from "@/components/service-worker";
import { InstallProvider } from "@/components/install-app";
import "./globals.css";

export const metadata: Metadata = {
  title: "Daymark — make progress every day",
  description: "A little space to track your goals and build momentum.",
  appleWebApp: { capable: true, title: "Daymark", statusBarStyle: "default" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#7960d8" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><body><ServiceWorker /><InstallProvider><TrackerProvider><AppShell>{children}</AppShell></TrackerProvider></InstallProvider></body></html>;
}
