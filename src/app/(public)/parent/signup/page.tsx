"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, buttonClass, inputClass } from "@/lib/api";
import ThemeToggle from "@/components/theme-toggle";

export default function ParentSignup() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    if (form.get("password") !== form.get("confirmation")) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    form.delete("confirmation");
    const account = Object.fromEntries(form);
    try {
      await api("/api/auth/parent/signup", {
        method: "POST",
        body: JSON.stringify(account),
      });
      setCreated(true);
      await api("/api/auth/parent/login", {
        method: "POST",
        body: JSON.stringify({
          email: String(account.email).trim().toLowerCase(),
          password: account.password,
        }),
      });
      router.replace("/parent/children");
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main id="main" className="mx-auto max-w-xl px-5 py-8 sm:py-14">
      <div className="mb-7 flex items-center justify-between gap-4">
        <Link
          href="/parent/login"
          className="text-sm font-semibold text-primary hover:underline"
        >
          Back to parent sign in
        </Link>
        <ThemeToggle />
      </div>
      <section className="rounded-xl border border-border bg-surface p-6 sm:p-8">
        <h1 className="text-3xl font-bold tracking-tight">
          Create a parent account
        </h1>
        <p className="mb-6 mt-3 text-sm text-muted">
          You can request to link your children after creating your account.
        </p>
        {error && (
          <p
            role="alert"
            className="mb-4 text-sm text-red-700 dark:text-red-300"
          >
            {error}
          </p>
        )}
        {created ? (
          <p role="status" className="text-sm">
            Your account is ready.{" "}
            <Link
              href="/parent/login"
              className="font-semibold text-primary underline"
            >
              Sign in
            </Link>{" "}
            to continue.
          </p>
        ) : (
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium">
              First name
              <input
                name="firstName"
                autoComplete="given-name"
                maxLength={100}
                className={inputClass}
                required
              />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Last name
              <input
                name="lastName"
                autoComplete="family-name"
                maxLength={100}
                className={inputClass}
                required
              />
            </label>
            <label className="grid gap-2 text-sm font-medium sm:col-span-2">
              Email address
              <input
                name="email"
                autoComplete="email"
                type="email"
                maxLength={254}
                className={inputClass}
                required
              />
            </label>
            <label className="grid gap-2 text-sm font-medium sm:col-span-2">
              Phone number (optional)
              <input
                name="phone"
                autoComplete="tel"
                type="tel"
                maxLength={25}
                className={inputClass}
              />
            </label>
            <label className="grid gap-2 text-sm font-medium sm:col-span-2">
              Password
              <input
                name="password"
                autoComplete="new-password"
                type="password"
                minLength={12}
                className={inputClass}
                required
              />
              <span className="text-xs text-muted">
                Use at least 12 characters.
              </span>
            </label>
            <label className="grid gap-2 text-sm font-medium sm:col-span-2">
              Confirm password
              <input
                name="confirmation"
                autoComplete="new-password"
                type="password"
                minLength={12}
                className={inputClass}
                required
              />
            </label>
            <button disabled={busy} className={`${buttonClass} sm:col-span-2`}>
              {busy ? "Creating account…" : "Create account"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
