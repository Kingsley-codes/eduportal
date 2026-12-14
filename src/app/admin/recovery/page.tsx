"use client";
import { useState } from "react";
import { Mail, ShieldCheck } from "lucide-react";
import { usePortal } from "@/components/portal-context";
import { api, inputClass, buttonClass } from "@/lib/api";
export default function Recovery() {
  const { category } = usePortal();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setDone(false);
    const form = new FormData(event.currentTarget);
    try {
      await api("/api/admin/accounts/reset", {
        method: "POST",
        body: JSON.stringify({
          category: form.get("category"),
          email: form.get("email"),
        }),
      });
      setDone(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (category !== "admin")
    return (
      <p role="alert">Account recovery is managed by school administrators.</p>
    );
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">
        Accounts / Recovery
      </p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight">
        Help someone get back in.
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
        Send a secure password reset link to a school account. The account
        holder chooses their own new password.
      </p>
      <section className="mt-8 max-w-2xl rounded-xl border border-border bg-surface p-6 sm:p-8">
        <Mail className="mb-6 text-primary" size={28} />
        <form onSubmit={submit} className="space-y-5">
          <label className="block text-sm font-medium">
            Account category
            <select name="category" className={`mt-2 ${inputClass}`}>
              {["teacher", "parent", "student", "admin"].map((value) => (
                <option key={value} value={value}>
                  {value[0].toUpperCase() + value.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Account email
            <input
              name="email"
              type="email"
              required
              autoComplete="off"
              className={`mt-2 ${inputClass}`}
              placeholder="Account holder’s email address"
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          {done && (
            <p
              role="status"
              className="rounded-lg bg-tint p-4 text-sm leading-6"
            >
              If an eligible active account exists, a reset link has been queued
              for Gmail delivery. The link expires in one hour.
            </p>
          )}
          <button disabled={busy} className={buttonClass}>
            {busy ? "Queuing reset link…" : "Send password reset link"}
          </button>
        </form>
        <div className="mt-7 flex gap-3 border-t border-border pt-6 text-xs leading-6 text-muted">
          <ShieldCheck size={19} className="mt-1 shrink-0 text-primary" />
          <p>
            Reset links are single-use. Password changes revoke existing
            sessions. Pending staff should receive a new invitation from the
            staff directory.
          </p>
        </div>
      </section>
    </>
  );
}
