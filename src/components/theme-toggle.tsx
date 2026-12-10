"use client";
import { useEffect, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
function subscribe(callback: () => void) {
  window.addEventListener("eduportal-theme", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("eduportal-theme", callback);
    window.removeEventListener("storage", callback);
  };
}
export default function ThemeToggle() {
  const dark = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem("eduportal-theme") === "dark",
    () => false,
  );
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  function toggle() {
    const value = !dark;
    document.documentElement.classList.toggle("dark", value);
    localStorage.setItem("eduportal-theme", value ? "dark" : "light");
    window.dispatchEvent(new Event("eduportal-theme"));
  }
  return (
    <button
      onClick={toggle}
      aria-label={dark ? "Use light theme" : "Use dark theme"}
      className="inline-flex size-11 items-center justify-center rounded-lg border border-border bg-surface hover:bg-tint"
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
