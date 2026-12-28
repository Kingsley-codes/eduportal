"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { buttonClass, secondaryClass } from "@/lib/api";
import {
  Feedback,
  Field,
  Heading,
  panel,
  send,
  useAction,
} from "@/components/operations/shared";

type Status = {
  status: "pending" | "active" | "rejected" | "suspended" | "expelled" | "graduated" | "transferred";
  submittedAt: string;
  admissionNumber?: string;
  rejectionReason?: string;
};

export default function StudentAccountStatus() {
  const action = useAction();
  const [result, setResult] = useState<Status>();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setResult(undefined);
    void action.run(async () =>
      setResult(
        await send<Status>(
          "/api/student/application/status",
          "POST",
          Object.fromEntries(data),
        ),
      ),
    );
  }
  return (
    <main id="main" className="mx-auto max-w-lg space-y-5 p-5 sm:py-12">
      <Link
        href="/student/login"
        className="text-sm font-semibold text-primary hover:underline"
      >
        Back to student sign in
      </Link>
      <Heading title="Check account status">
        Use the email and password from student registration.
      </Heading>
      <form className={`${panel} space-y-4`} onSubmit={submit}>
        <Field
          label="Email address"
          name="email"
          type="email"
          autoComplete="username"
          required
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        <button disabled={action.busy} className={buttonClass}>
          {action.busy ? "Checking…" : "Check status"}
        </button>
        <Feedback error={action.error} />
      </form>
      {result && (
        <section className={`${panel} space-y-3`} aria-live="polite">
          <h2 className="text-lg font-semibold">
            {result.status === "pending"
              ? "Awaiting activation"
              : result.status === "active"
                ? "Account active"
                : result.status === "rejected"
                  ? "Application rejected"
                : result.status === "suspended"
                  ? "Account suspended"
                  : "Account unavailable"}
          </h2>
          <p className="text-sm text-muted">
            Submitted {result.submittedAt.slice(0, 10)}
          </p>
          {result.status === "rejected" && <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">{result.rejectionReason ? `Reason: ${result.rejectionReason}` : "Your application was rejected. You may submit a new application with updated information."} You may reapply using the student registration form.</p>}
          {result.admissionNumber && (
            <p className="text-sm font-semibold">
              Admission number · {result.admissionNumber}
            </p>
          )}
          {result.status === "active" && (
            <Link href="/student/login" className={buttonClass}>
              Continue to sign in
            </Link>
          )}
        </section>
      )}
      <Link href="/student/register" className={secondaryClass}>
        Register as a student
      </Link>
    </main>
  );
}
