"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { api, buttonClass, inputClass, secondaryClass } from "@/lib/api";
import { isRecentLinkRequest } from "@/lib/family-links";
import Dialog from "@/components/dialog";

type Child = {
  _id: string;
  firstName: string;
  lastName: string;
  class: string;
  StudentID?: string;
  studentID?: string;
  status?: string;
};
type Search = { name: string; admissionNumber: string };
type Family = { children: Child[]; pendingCount: number; requests?: { status: "pending" | "approved" | "rejected"; requestedAt?: string; reviewedAt?: string; child?: Child | null }[] };

export default function ChildrenPage() {
  const [family, setFamily] = useState<Family>();
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<{ child: Child; search: Search }[]>(
    [],
  );
  const [match, setMatch] = useState<{ child: Child; search: Search }>();
  const [name, setName] = useState("");
  const [admissionNumber, setAdmissionNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api<Family>("/api/parent/children", { signal: controller.signal })
      .then(setFamily)
      .catch((error: Error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      });
    return () => controller.abort();
  }, [reload]);

  async function findChild(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMatch(undefined);
    const search = { name, admissionNumber };
    try {
      const child = await api<Child>("/api/parent/children/lookup", {
        method: "POST",
        body: JSON.stringify(search),
      });
      setMatch({ child, search });
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function submitRequests() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api("/api/parent/children", {
        method: "POST",
        body: JSON.stringify({
          children: selected.map(({ search }) => search),
        }),
      });
      setSelected([]);
      setNotice("Your requests were sent to the school for review.");
      setShowLinkForm(false);
      setLoadError("");
      setReload((value) => value + 1);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">My children</h1>
        <p className="mt-2 text-sm text-muted">
          Review your linked children or request a link for another child.
        </p>
      </header>
      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="font-semibold">Linked children</h2>
        {loadError && (
          <p
            role="alert"
            className="mt-3 text-sm text-red-700 dark:text-red-300"
          >
            {loadError}{" "}
            <button
              className="underline"
              onClick={() => {
                setLoadError("");
                setReload((value) => value + 1);
              }}
            >
              Try again
            </button>
          </p>
        )}
        {!family && !loadError && (
          <p role="status" className="mt-3 text-sm text-muted">
            Loading children…
          </p>
        )}
        {family && (
          <>
            {family.children.length === 0 && (
              <p className="mt-3 text-sm text-muted">
                You have no linked students yet.
              </p>
            )}
            {family.children.length > 0 && (
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {family.children.map((child) => (
                  <li
                    key={child._id}
                    className="rounded-lg border border-border p-4"
                  >
                    <p className="font-medium">
                      {child.firstName} {child.lastName}
                    </p>
                    <p className="text-sm text-muted">
                      {child.class}
                      {child.StudentID && ` · ${child.StudentID}`}
                    </p>
                    <Link className="mt-3 inline-flex text-sm font-semibold text-primary underline" href={`/parent/children/${child._id}`}>View academics, attendance and reports</Link>
                    {child.status === "pending" && (
                      <p className="mt-1 text-xs text-muted">Student invitation pending</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {family.requests?.some(isRecentLinkRequest) && <div className="mt-4"><h3 className="text-sm font-semibold">Pending and rejected requests</h3><ul className="mt-2 divide-y divide-border">{family.requests.filter(isRecentLinkRequest).map((request, index) => <li key={`${request.child?._id ?? index}/${index}`} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><span><span className="font-medium">{request.child ? `${request.child.firstName} ${request.child.lastName}` : "Student details unavailable"}</span>{request.child && <span className="ml-2 text-muted">ID: {request.child.StudentID ?? request.child.studentID ?? "—"}</span>}</span><span className={`rounded-full px-2 py-1 text-xs ${request.status === "rejected" ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200" : "bg-primary/10 text-primary"}`}>{request.status === "pending" ? "Pending review" : "Rejected"}</span></li>)}</ul></div>}
          </>
        )}
      </section>
      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Find and link a child</h2>
            <p className="mt-1 text-sm text-muted">Request a link to another student.</p>
          </div>
          <button type="button" className={buttonClass} onClick={() => setShowLinkForm(true)}>
            Find and link a child
          </button>
        </div>
        {notice && <p role="status" className="mt-3 text-sm text-primary">{notice}</p>}
      </section>
      {showLinkForm && <Dialog label="Find and link a child" onClose={() => setShowLinkForm(false)}>
        <div className="space-y-4">
        <div>
          <h2 className="font-semibold">Find and link a child</h2>
        <p className="mt-2 text-sm text-muted">
          Enter the name and admission number the school has on file. The school
          will confirm the relationship before the child appears in your linked
          list.
        </p>
        </div>
        <form
          onSubmit={findChild}
          className="mt-4 grid items-end gap-3 md:grid-cols-[1fr_1fr_auto]"
        >
          <label className="grid gap-2 text-sm font-medium">
            Student full name
            <input
              required
              value={name}
              maxLength={201}
              onChange={(event) => {
                setName(event.target.value);
                setMatch(undefined);
              }}
              className={inputClass}
            />
          </label>
          <label className="grid gap-2 text-sm font-medium">
            Admission number
            <input
              required
              value={admissionNumber}
              maxLength={100}
              onChange={(event) => {
                setAdmissionNumber(event.target.value);
                setMatch(undefined);
              }}
              className={inputClass}
            />
          </label>
          <button disabled={busy} className={secondaryClass}>
            Find child
          </button>
        </form>
        {error && (
          <p
            role="alert"
            className="mt-3 text-sm text-red-700 dark:text-red-300"
          >
            {error}
          </p>
        )}
        {match && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3">
            <p className="text-sm">
              <strong>
                {match.child.firstName} {match.child.lastName}
              </strong>{" "}
              · {match.child.class} · {match.child.StudentID}
            </p>
            <button
              className={secondaryClass}
              disabled={
                busy ||
                selected.length >= 20 ||
                selected.some(({ child }) => child._id === match.child._id) ||
                family?.children.some((child) => child._id === match.child._id)
              }
              onClick={() => {
                setSelected([...selected, match]);
                setMatch(undefined);
                setName("");
                setAdmissionNumber("");
              }}
            >
              Select child
            </button>
          </div>
        )}
        {selected.length > 0 && (
          <>
            <ul className="my-4 divide-y divide-border rounded-lg border border-border">
              {selected.map(({ child }) => (
                <li
                  key={child._id}
                  className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                >
                  <span>
                    {child.firstName} {child.lastName} · {child.StudentID}
                  </span>
                  <button
                    disabled={busy}
                    className="min-h-10 font-medium text-primary underline"
                    aria-label={`Remove ${child.firstName} ${child.lastName}`}
                    onClick={() =>
                      setSelected(
                        selected.filter((item) => item.child._id !== child._id),
                      )
                    }
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
            <button
              disabled={busy}
              className={buttonClass}
              onClick={submitRequests}
            >
              Request links
            </button>
          </>
        )}
        <div className="flex justify-end">
          <button type="button" className={secondaryClass} onClick={() => setShowLinkForm(false)}>Close</button>
        </div>
        </div>
      </Dialog>}
      <Link href="/parent/dashboard" className={secondaryClass}>
        Go to dashboard
      </Link>
    </div>
  );
}
