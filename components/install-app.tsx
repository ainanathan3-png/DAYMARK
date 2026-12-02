"use client";

import { Download } from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const InstallContext = createContext<{
  prompt: InstallPromptEvent | null;
  installed: boolean;
  message: string;
  install: () => Promise<void>;
} | null>(null);

export function InstallProvider({ children }: { children: ReactNode }) {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)");
    const updateInstalled = () => setInstalled(standalone.matches || ("standalone" in navigator && navigator.standalone === true));
    const capturePrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPrompt(null);
      setMessage("Daymark has been installed.");
    };
    updateInstalled();
    standalone.addEventListener("change", updateInstalled);
    window.addEventListener("beforeinstallprompt", capturePrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      standalone.removeEventListener("change", updateInstalled);
      window.removeEventListener("beforeinstallprompt", capturePrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!prompt) return;
    setPrompt(null);
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === "dismissed") setMessage("Installation was cancelled. Use your browser's install menu to try again.");
    } catch {
      setMessage("Couldn't open the install prompt. Use your browser's install menu instead.");
    }
  }

  return <InstallContext.Provider value={{ prompt, installed, message, install }}>{children}</InstallContext.Provider>;
}

export function InstallApp() {
  const context = useContext(InstallContext);
  if (!context) throw new Error("InstallApp must be used within InstallProvider");
  const { prompt, installed, message, install } = context;
  return <section className="card settings-card">
    <div className="settings-heading"><div className="period-icon purple"><Download size={19} /></div><div><h2>Install Daymark</h2><p>Keep your tracker close on your phone or computer.</p></div></div>
    <div className="install-content">
      {installed ? <p>Daymark is running as an installed app.</p> : <>
        {prompt && <button className="button install-button" onClick={install}><Download size={15} /> Install app</button>}
        <p>On iPhone or iPad, open in Safari, tap Share, then Add to Home Screen. On Android or desktop, use your browser&apos;s Install app or Add to Home screen menu.</p>
        <p>Your data stays on this device. Some browsers keep installed-app data separate from browser data; export a backup before switching.</p>
      </>}
      {message && <p role="status">{message}</p>}
    </div>
  </section>;
}
