"use client";

import { useState, type FormEvent } from "react";
import { BellRing, ChevronDown } from "lucide-react";
import Dialog from "@/components/dialog";
import { api, buttonClass, inputClass, secondaryClass } from "@/lib/api";
import { usePortal } from "@/components/portal-context";

const choices = ["parents", "students", "teachers"] as const;
export default function AdminNotificationsPage() {
  const { account } = usePortal();
  const [targets, setTargets] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{ title: string; body: string; emails: string[] }>();
  if (!["superadmin", "admissions", "records"].includes(account.role ?? "")) return <p role="alert">You do not have access to create notifications.</p>;
  return <main className="mx-auto max-w-3xl space-y-6">
    <header className="rounded-2xl border border-border border-l-4 border-l-primary bg-surface p-6 sm:p-8"><div className="flex items-center gap-3"><span className="grid size-12 place-items-center rounded-xl bg-tint text-primary"><BellRing /></span><div><h1 className="text-3xl font-bold tracking-tight">Notifications</h1><p className="mt-1 text-sm text-muted">Send a school update to selected account groups by email.</p></div></div></header>
    <form className="space-y-5 rounded-2xl border border-border bg-surface p-5 sm:p-7" onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); setError(""); const form = new FormData(event.currentTarget); setPreview({ emails: String(form.get("emails") ?? "").split(",").map((email) => email.trim()).filter(Boolean), title: String(form.get("title") ?? ""), body: String(form.get("body") ?? "") }); }}>
      <div className="grid gap-2 text-sm font-semibold"><span>Recipients</span><p className="text-xs font-normal text-muted">Choose one or more groups.</p><details className="group relative"><summary className={`${inputClass} flex cursor-pointer list-none items-center justify-between`}><span className="truncate font-normal capitalize">{targets.length ? targets.join(", ") : "Select recipients"}</span><ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" /></summary><div className="absolute z-20 mt-1 w-full rounded-xl border border-border bg-surface p-2 shadow-xl">{choices.map((choice) => <label key={choice} className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 font-normal capitalize hover:bg-tint"><input type="checkbox" checked={targets.includes(choice)} onChange={(event) => setTargets((current) => event.target.checked ? [...current, choice] : current.filter((item) => item !== choice))} className="size-4 accent-primary" />{choice}</label>)}</div></details></div>
      <label className="grid gap-2 text-sm font-medium">Individual email addresses (optional, comma separated)<input name="emails" type="email" multiple className={inputClass} /></label>
      <label className="grid gap-2 text-sm font-medium">Subject<input className={inputClass} name="title" required maxLength={120} /></label>
      <label className="grid gap-2 text-sm font-medium">Message<textarea className={inputClass} name="body" required maxLength={5000} rows={7} /></label>
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}{message && <p role="status" className="text-sm text-primary">{message}</p>}
      <button className={buttonClass} disabled={busy || targets.length === 0}>Review notification</button>
    </form>
    {preview && <Dialog label="Review notification" onClose={() => { if (!busy) setPreview(undefined); }}><div className="space-y-5"><div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Final review</p><h2 className="mt-2 text-xl font-semibold">Queue this notification?</h2><p className="mt-2 text-sm text-muted">Review the selected audience and message before delivery.</p></div><div className="rounded-xl border border-border bg-background p-4"><p className="text-xs font-semibold uppercase text-muted">Recipients</p><p className="mt-1 font-medium capitalize">{preview.emails.length ? preview.emails.join(", ") : targets.join(", ")}</p><div className="my-4 h-px bg-border" /><p className="text-xs font-semibold uppercase text-muted">Subject</p><p className="mt-1 font-semibold">{preview.title}</p><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted">{preview.body}</p></div><div className="flex justify-end gap-2"><button type="button" className={secondaryClass} disabled={busy} onClick={() => setPreview(undefined)}>Continue editing</button><button type="button" className={buttonClass} disabled={busy} onClick={() => { setBusy(true); void api<{ recipients: number }>("/api/admin/notifications", { method: "POST", body: JSON.stringify({ targets, emails: preview.emails.length ? preview.emails : undefined, title: preview.title, body: preview.body }) }).then((result) => { setMessage(`Notification queued for ${result.recipients} recipients.`); setPreview(undefined); }).catch((reason: Error) => setError(reason.message)).finally(() => setBusy(false)); }}>{busy ? "Queueing…" : "Confirm and queue"}</button></div></div></Dialog>}
  </main>;
}
