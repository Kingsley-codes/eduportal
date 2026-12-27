"use client";

import { useState, type FormEvent } from "react";
import { BellRing } from "lucide-react";
import { api, buttonClass, inputClass } from "@/lib/api";
import { usePortal } from "@/components/portal-context";

const choices = ["parents", "students", "teachers"] as const;
export default function AdminNotificationsPage() {
  const { account } = usePortal();
  const [targets, setTargets] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!["superadmin", "admissions", "records"].includes(account.role ?? "")) return <p role="alert">You do not have access to create notifications.</p>;
  return <main className="mx-auto max-w-3xl space-y-6">
    <header className="rounded-2xl bg-linear-to-br from-primary/15 via-sky-500/10 to-violet-500/15 p-6 sm:p-8"><div className="flex items-center gap-3"><span className="grid size-12 place-items-center rounded-xl bg-primary text-background"><BellRing /></span><div><h1 className="text-3xl font-bold tracking-tight">Notifications</h1><p className="mt-1 text-sm text-muted">Send a school update to selected account groups by email.</p></div></div></header>
    <form className="space-y-5 rounded-2xl border border-border bg-surface p-5 sm:p-7" onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); setError(""); setBusy(true); const form = new FormData(event.currentTarget); void api<{ recipients: number }>("/api/admin/notifications", { method: "POST", body: JSON.stringify({ targets, title: form.get("title"), body: form.get("body") }) }).then((result) => setMessage(`Notification queued for ${result.recipients} recipients.`)).catch((reason: Error) => setError(reason.message)).finally(() => setBusy(false)); }}>
      <label className="grid gap-2 text-sm font-semibold">Recipients <span className="text-xs font-normal text-muted">Choose one or more groups.</span><select multiple size={3} aria-label="Notification recipients" value={targets} onChange={(event) => setTargets(Array.from(event.target.selectedOptions, (option) => option.value))} className={`${inputClass} min-h-28 capitalize`}>{choices.map((choice) => <option key={choice} value={choice} className="p-2 capitalize">{choice}</option>)}</select></label>
      <label className="grid gap-2 text-sm font-medium">Subject<input className={inputClass} name="title" required maxLength={120} /></label>
      <label className="grid gap-2 text-sm font-medium">Message<textarea className={inputClass} name="body" required maxLength={5000} rows={7} /></label>
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}{message && <p role="status" className="text-sm text-primary">{message}</p>}
      <button className={buttonClass} disabled={busy || targets.length === 0}>{busy ? "Queueing…" : "Send notification"}</button>
    </form>
  </main>;
}
