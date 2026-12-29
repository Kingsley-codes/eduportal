"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

export default function InstallPortal() {
  const [install, setInstall] = useState<InstallEvent>();
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    const receive = (event: Event) => { event.preventDefault(); setInstall(event as InstallEvent); };
    window.addEventListener("beforeinstallprompt", receive);
    return () => window.removeEventListener("beforeinstallprompt", receive);
  }, []);
  if (!install || hidden) return null;
  return <aside className="fixed bottom-4 left-4 right-4 z-50 mx-auto flex max-w-xl items-center gap-3 rounded-xl border border-border bg-surface p-3 shadow-xl sm:bottom-6"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-tint text-primary"><Download size={18} /></span><div className="min-w-0 flex-1"><p className="text-sm font-semibold">Install your school portal</p><p className="text-xs text-muted">Keep your school workspace one tap away.</p></div><button className="min-h-10 rounded-lg bg-primary px-3 text-xs font-semibold text-background" onClick={async () => { await install.prompt(); await install.userChoice; setInstall(undefined); }}>Install</button><button aria-label="Dismiss install prompt" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-tint" onClick={() => setHidden(true)}><X size={16} /></button></aside>;
}

