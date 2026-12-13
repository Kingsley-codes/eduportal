"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Send, ShieldCheck } from "lucide-react";
import { usePortal } from "@/components/portal-context";
import {
  api,
  buttonClass,
  inputClass,
  secondaryClass,
  roleLabel,
  type Account,
} from "@/lib/api";
type Detail = {
  account: Account;
  history: {
    _id: string;
    status: string;
    previousStatus?: string;
    reason: string;
    createdAt: string;
  }[];
  delivery: { status: string; error?: string; createdAt: string } | null;
};
export default function StaffDetail({
  params,
}: {
  params: Promise<{ category: string; id: string }>;
}) {
  const { category, id } = use(params);
  const portal = usePortal();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const permitted =
    portal.category === "admin" && portal.account.role === "superadmin";
  const base = `/api/admin/staff/${category}/${id}`;
  useEffect(() => {
    if (!permitted) return;
    let active = true;
    api<Detail>(base)
      .then((value) => {
        if (active) setDetail(value);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [base, reload, permitted]);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const form = new FormData(event.currentTarget);
    try {
      await api(base, {
        method: "PATCH",
        body: JSON.stringify({
          firstName: form.get("firstName"),
          lastName: form.get("lastName"),
          ...(form.get("phone") ? { phone: form.get("phone") } : {}),
          ...(category === "admin" ? { role: form.get("role") } : {}),
          ...(form.get("status") !== detail!.account.status
            ? { status: form.get("status") }
            : {}),
          reason: form.get("reason"),
          version: detail!.account.__v,
        }),
      });
      setNotice("Staff account updated. Existing sessions were revoked.");
      setDetail(null);
      setReload((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function resend() {
    setBusy(true);
    setError("");
    try {
      await api(base + "/invite", { method: "POST", body: "{}" });
      setNotice(
        "New invitation queued. All previous invitation links are invalid.",
      );
      setReload((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!permitted)
    return <p role="alert">Only the Super Admin can access staff details.</p>;
  return (
    <>
      <Link
        href="/admin/staff"
        className="inline-flex items-center gap-2 text-sm text-muted"
      >
        <ArrowLeft size={16} /> Back to staff
      </Link>
      {error && (
        <p
          role="alert"
          className="my-5 rounded-lg bg-red-50 p-4 text-sm text-red-800"
        >
          {error}{" "}
          <button onClick={() => setReload((v) => v + 1)} className="underline">
            Reload
          </button>
        </p>
      )}
      {notice && (
        <p role="status" className="my-5 rounded-lg bg-tint p-4 text-sm">
          {notice}
        </p>
      )}
      {!detail ? (
        <p role="status" className="py-12 text-muted">
          Loading staff account…
        </p>
      ) : (
        <>
          <div className="mt-7 flex items-center gap-4">
            <span className="flex size-16 items-center justify-center rounded-xl bg-tint text-xl font-bold text-primary">
              {detail.account.firstName[0]}
              {detail.account.lastName[0]}
            </span>
            <div>
              <h1 className="text-2xl font-bold">
                {detail.account.firstName} {detail.account.lastName}
              </h1>
              <p className="mt-2 text-sm text-muted">
                {roleLabel(detail.account.role)} · {detail.account.email}
              </p>
              <p className="mt-2 text-sm text-muted">
                {category === "admin" ? "Admin ID" : "Teacher ID"}{" "}
                <span className="font-mono">
                  {(category === "admin"
                    ? detail.account.adminID
                    : detail.account.teacherID) ?? "Pending assignment"}
                </span>
              </p>
            </div>
          </div>
          <div className="mt-8 grid items-start gap-6 xl:grid-cols-[1.3fr_1fr]">
            <form
              key={detail.account.__v}
              onSubmit={save}
              className="space-y-5 rounded-xl border border-border bg-surface p-6"
            >
              <h2 className="text-lg font-semibold">Profile & access</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium">
                  First name
                  <input
                    name="firstName"
                    required
                    defaultValue={detail.account.firstName}
                    className={`mt-2 ${inputClass}`}
                  />
                </label>
                <label className="text-sm font-medium">
                  Last name
                  <input
                    name="lastName"
                    required
                    defaultValue={detail.account.lastName}
                    className={`mt-2 ${inputClass}`}
                  />
                </label>
              </div>
              <label className="block text-sm font-medium">
                Phone number
                <input
                  name="phone"
                  type="tel"
                  defaultValue={detail.account.phone}
                  className={`mt-2 ${inputClass}`}
                />
              </label>
              {category === "admin" && (
                <label className="block text-sm font-medium">
                  Administrator role
                  <select
                    name="role"
                    defaultValue={detail.account.role}
                    className={`mt-2 ${inputClass}`}
                  >
                    {["superadmin", "finance", "admissions", "records"].map(
                      (role) => (
                        <option key={role} value={role}>
                          {roleLabel(role)}
                        </option>
                      ),
                    )}
                  </select>
                </label>
              )}
              <label className="block text-sm font-medium">
                Account status
                <select
                  name="status"
                  defaultValue={detail.account.status}
                  disabled={detail.account.status === "expelled"}
                  className={`mt-2 ${inputClass}`}
                >
                  {["pending", "active", "suspended", "expelled"].map(
                    (status) => (
                      <option
                        key={status}
                        value={status}
                        disabled={
                          status === "pending" &&
                          detail.account.status !== "pending"
                        }
                      >
                        {status[0].toUpperCase() + status.slice(1)}
                      </option>
                    ),
                  )}
                </select>
                {detail.account.status === "expelled" && (
                  <input type="hidden" name="status" value="expelled" />
                )}
              </label>
              <p className="text-xs leading-5 text-muted">
                Status and role changes revoke access immediately. Expulsion is
                permanent. At least one active Super Admin must remain.
              </p>
              <label className="block text-sm font-medium">
                Reason for this change
                <textarea
                  name="reason"
                  required
                  maxLength={500}
                  rows={3}
                  className={`mt-2 ${inputClass}`}
                  placeholder="Explain why this change is needed"
                />
              </label>
              <label className="flex items-start gap-2 text-xs leading-5 text-muted">
                <input
                  type="checkbox"
                  required
                  className="mt-1 size-4 shrink-0 accent-primary"
                />
                I have reviewed these changes and understand that existing
                sessions will be revoked.
              </label>
              <button disabled={busy} className={buttonClass}>
                {busy ? "Saving…" : "Save changes"}
              </button>
            </form>
            <div className="space-y-6">
              <section className="rounded-xl border border-border bg-surface p-6">
                <h2 className="flex items-center gap-2 font-semibold">
                  <Send size={17} className="text-primary" /> Invitation &
                  delivery
                </h2>
                <p className="mt-4 text-sm capitalize">
                  Account: <strong>{detail.account.status}</strong>
                </p>
                <p className="mt-2 text-sm capitalize text-muted">
                  Latest email:{" "}
                  {detail.delivery?.status ?? "No delivery recorded"}
                </p>
                {detail.delivery?.error && (
                  <p
                    role="alert"
                    className="mt-3 text-xs leading-5 text-red-700"
                  >
                    {detail.delivery.error}
                  </p>
                )}
                {detail.account.status === "pending" && (
                  <button
                    onClick={resend}
                    disabled={busy}
                    className={`mt-5 ${secondaryClass}`}
                  >
                    Resend invitation
                  </button>
                )}
                <button
                  onClick={() => setReload((v) => v + 1)}
                  className="ml-3 mt-4 text-xs font-semibold text-primary underline"
                >
                  Refresh status
                </button>
              </section>
              <section className="rounded-xl border border-border bg-surface p-6">
                <h2 className="flex items-center gap-2 font-semibold">
                  <ShieldCheck size={17} className="text-primary" /> Status
                  history
                </h2>
                {detail.history.length === 0 ? (
                  <p className="mt-4 text-sm text-muted">
                    No status changes recorded.
                  </p>
                ) : (
                  <ol className="mt-5 space-y-5">
                    {detail.history.map((event) => (
                      <li
                        key={event._id}
                        className="border-l-2 border-border pl-4"
                      >
                        <p className="text-sm font-semibold capitalize">
                          {event.previousStatus
                            ? `${event.previousStatus} → `
                            : ""}
                          {event.status}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {new Date(event.createdAt).toLocaleString("en-NG", {
                            timeZone: "Africa/Lagos",
                          })}
                        </p>
                        <p className="mt-2 text-sm leading-6 text-muted">
                          {event.reason}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </div>
          </div>
        </>
      )}
    </>
  );
}
