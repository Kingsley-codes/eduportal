"use client";
import { useState } from "react";
import { usePortal } from "@/components/portal-context";
import {
  accountIdFields,
  api,
  buttonClass,
  inputClass,
  roleLabel,
} from "@/lib/api";
export default function Profile() {
  const { account, category, reloadAccount } = usePortal();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const form = new FormData(event.currentTarget);
    try {
      await api(`/api/${category}/profile/${category}`, {
        method: "PATCH",
        body: JSON.stringify({
          firstName: form.get("firstName"),
          lastName: form.get("lastName"),
          ...(form.get("phone") ? { phone: form.get("phone") } : {}),
        }),
      });
      await reloadAccount();
      setNotice("Your profile has been updated.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <p className="text-xs uppercase tracking-[.18em] text-primary">Account</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight">My profile</h1>
      <p className="mt-3 text-sm text-muted">
        Keep your contact details current. Your school manages your role and
        account access.
      </p>
      <section className="mt-8 max-w-3xl rounded-xl border border-border bg-surface p-6 sm:p-8">
        <div className="mb-8 flex items-center gap-4">
          <span className="flex size-16 items-center justify-center rounded-xl bg-tint text-xl font-bold text-primary">
            {account.firstName[0]}
            {account.lastName[0]}
          </span>
          <div>
            <h2 className="text-lg font-semibold">
              {account.firstName} {account.lastName}
            </h2>
            <p className="mt-1 text-sm capitalize text-muted">
              {category === "admin" ? roleLabel(account.role) : category}
            </p>
          </div>
        </div>
        <form onSubmit={save} className="space-y-5 border-t border-border pt-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-medium">
              First name
              <input
                name="firstName"
                defaultValue={account.firstName}
                required
                maxLength={100}
                className={`mt-2 ${inputClass}`}
              />
            </label>
            <label className="text-sm font-medium">
              Last name
              <input
                name="lastName"
                defaultValue={account.lastName}
                required
                maxLength={100}
                className={`mt-2 ${inputClass}`}
              />
            </label>
          </div>
          <label className="block text-sm font-medium">
            Phone number
            <input
              name="phone"
              type="tel"
              defaultValue={account.phone}
              className={`mt-2 ${inputClass}`}
            />
          </label>
          <dl className="grid gap-6 py-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted">
                <span className="capitalize">{category}</span> ID
              </dt>
              <dd className="mt-2 break-words font-mono text-sm">
                {account[accountIdFields[category]] ?? "Pending assignment"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Email address</dt>
              <dd className="mt-2 break-words text-sm">{account.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Account status</dt>
              <dd className="mt-2 text-sm capitalize">{account.status}</dd>
            </div>
          </dl>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="text-sm text-primary">
              {notice}
            </p>
          )}
          <button disabled={busy} className={buttonClass}>
            {busy ? "Saving…" : "Save profile"}
          </button>
        </form>
        <p className="mt-7 border-t border-border pt-6 text-xs leading-6 text-muted">
          For a password reset or email address correction, contact your school
          administrator.
        </p>
      </section>
    </>
  );
}
