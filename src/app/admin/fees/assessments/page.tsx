"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import Dialog from "@/components/dialog";
import { usePortal } from "@/components/portal-context";
import {
  AssessmentTable,
  type Assessment,
} from "@/components/operations/student-fees";
import {
  Feedback,
  Heading,
  Pagination,
  Select,
  SessionFields,
  useResource,
  type Catalog,
  type Page,
} from "@/components/operations/shared";
import { api, buttonClass, inputClass, secondaryClass } from "@/lib/api";
import { naira, parseKobo } from "@/lib/money";

type PaymentStudent = { _id: string; name: string; studentId: string; parents: { id: string; name: string; parentId?: string }[] };
function ManualPaymentDialog({ close, saved }: { close: () => void; saved: () => void }) {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<PaymentStudent[]>([]);
  const [student, setStudent] = useState<PaymentStudent>();
  const [options, setOptions] = useState<Assessment[]>([]);
  const [sessionId, setSessionId] = useState("");
  const [termId, setTermId] = useState("");
  const [amount, setAmount] = useState("");
  const [optionalItemNames, setOptionalItemNames] = useState<string[]>([]);
  const [method, setMethod] = useState<"cash" | "transfer">("cash");
  const [paidById, setPaidById] = useState("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (query.trim().length < 1 || student) return;
    const timer = setTimeout(() => {
      void api<PaymentStudent[]>(`/api/admin/fees/students/search?q=${encodeURIComponent(query.trim())}`)
        .then(setMatches).catch((issue) => setError((issue as Error).message));
    }, 250);
    return () => clearTimeout(timer);
  }, [query, student]);

  useEffect(() => {
    if (!student) return;
    let cancelled = false;
    void api<{ items: Assessment[] }>(`/api/admin/fees/assessments?studentId=${student._id}&page=1&pageSize=100`)
      .then((data) => { if (!cancelled) setOptions(data.items); })
      .catch((issue) => { if (!cancelled) setError((issue as Error).message); });
    return () => { cancelled = true; };
  }, [student]);

  const sessions = Array.from(new Map(options.map((item) => [item.sessionId, item.sessionName])).entries());
  const terms = options.filter((item) => item.sessionId === sessionId);
  const assessment = terms.find((item) => item.termId === termId);
  useEffect(() => {
    setOptionalItemNames(assessment?.optionalItemNames ?? []);
  }, [assessment?._id, assessment?.optionalItemsLocked]);
  const optionalItems = assessment?.items.filter((item) => item.optional) ?? [];
  const optionalTotalKobo = optionalItems.filter((item) => optionalItemNames.includes(item.name)).reduce((sum, item) => sum + item.amountKobo, 0);
  const dueKobo = assessment
    ? (assessment.balanceKobo ?? assessment.totalKobo ?? 0) + (assessment.optionalItemsLocked ? 0 : optionalTotalKobo)
    : 0;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!assessment) { setError("Choose a session and term."); return; }
    let amountKobo: number;
    try { amountKobo = parseKobo(amount); } catch (issue) { setError((issue as Error).message); return; }
    setError(""); setBusy(true);
    try {
      if (amountKobo > dueKobo) { setError("Amount exceeds the selected fees due."); return; }
      await api("/api/admin/fees/payments/manual", { method: "POST", body: JSON.stringify({ assessmentId: assessment._id, amountKobo, optionalItemNames, method, paidById, ...(method === "transfer" && reference ? { reference } : {}), ...(notes ? { notes } : {}) }) });
      saved();
    } catch (issue) { setError((issue as Error).message); }
    finally { setBusy(false); }
  }
  return (
    <Dialog label="Record manual payment" wide onClose={close}>
      <div className="space-y-4 p-5 sm:p-7">
        <h2 className="text-xl font-semibold">Record cash or transfer payment</h2>
        <label className="grid gap-1 text-sm font-medium">Search student ID
          <input className={inputClass} value={query} onChange={(event) => { setQuery(event.target.value); setStudent(undefined); setMatches([]); setOptions([]); setSessionId(""); setTermId(""); setError(""); }} placeholder="Start typing a student ID" autoComplete="off" />
        </label>
        {matches.length > 0 && <ul className="max-h-52 overflow-auto rounded-lg border border-border">{matches.map((item) => <li key={item._id}><button type="button" className="flex min-h-11 w-full justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-tint" onClick={() => { setStudent(item); setPaidById(item._id); setQuery(`${item.name} · ${item.studentId}`); setMatches([]); }}><span>{item.name}</span><span className="text-muted">{item.studentId}</span></button></li>)}</ul>}
        {student && <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <p className="text-sm text-muted sm:col-span-2">{student.name} · {student.studentId}</p>
          <label className="grid gap-1 text-sm font-medium sm:col-span-2">Paid by<select className={inputClass} value={paidById} required onChange={(event) => setPaidById(event.target.value)}><option value={student._id}>{student.name} (student)</option>{student.parents.map((parent) => <option key={parent.id} value={parent.id}>{parent.name}{parent.parentId ? ` · ${parent.parentId}` : ""} (parent)</option>)}</select></label>
          <label className="grid gap-1 text-sm font-medium">Session<select className={inputClass} value={sessionId} required onChange={(event) => { setSessionId(event.target.value); setTermId(""); }}><option value="">Choose session</option>{sessions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
          <label className="grid gap-1 text-sm font-medium">Term and fees<select className={inputClass} value={termId} required onChange={(event) => setTermId(event.target.value)} disabled={!sessionId}><option value="">Choose term</option>{terms.map((item) => <option key={item._id} value={item.termId} disabled={item.status !== "configured" || ((item.balanceKobo ?? 0) <= 0 && (item.optionalItemsLocked || !item.items.some((line) => line.optional)))}>{item.termName} · {naira(item.totalKobo ?? 0)} assessed · {naira(item.balanceKobo ?? 0)} due</option>)}</select></label>
        {assessment && <p className="text-sm text-muted sm:col-span-2">Paid {naira(assessment.paidKobo ?? 0)} of {naira(assessment.totalKobo ?? 0)} · Balance {naira(assessment.balanceKobo ?? 0)}</p>}
        {assessment && optionalItems.length > 0 && <fieldset className="space-y-2 rounded-lg border border-border p-3 sm:col-span-2"><legend className="px-1 text-sm font-semibold">Optional fee items</legend>{optionalItems.map((item) => <label key={item.name} className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 size-4 accent-primary" checked={optionalItemNames.includes(item.name)} disabled={assessment.optionalItemsLocked} onChange={(event) => setOptionalItemNames((current) => event.target.checked ? [...current, item.name] : current.filter((name) => name !== item.name))} /><span className="flex-1">{item.name}<span className="float-right font-medium">{naira(item.amountKobo)}</span>{item.description && <span className="mt-0.5 block text-xs text-muted">{item.description}</span>}</span></label>)}{assessment.optionalItemsLocked && <p className="text-xs text-muted">These choices were fixed when the first payment was started or recorded.</p>}</fieldset>}
        {assessment && <p className="text-sm font-medium sm:col-span-2">Selected fees due: {naira(dueKobo)}</p>}
          <label className="grid gap-1 text-sm font-medium">Amount (₦)<input className={inputClass} required value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" /></label>
          <label className="grid gap-1 text-sm font-medium">Method<select className={inputClass} value={method} onChange={(event) => setMethod(event.target.value as "cash" | "transfer")}><option value="cash">Cash</option><option value="transfer">Bank transfer</option></select></label>
          {method === "transfer" && <label className="grid gap-1 text-sm font-medium">Transfer reference (optional)<input className={inputClass} value={reference} onChange={(event) => setReference(event.target.value)} /></label>}
          <label className="grid gap-1 text-sm font-medium">Notes<input className={inputClass} value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
          {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300 sm:col-span-2">{error}</p>}
          <button className={buttonClass} disabled={busy || !assessment}>{busy ? "Saving…" : "Record payment"}</button>
        </form>}
        {!student && error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      </div>
    </Dialog>
  );
}

export default function FeeAssessmentsPage() {
  const { account } = usePortal();
  const allowed = account.role === "finance" || account.role === "superadmin";
  const catalog = useResource<Catalog>(allowed ? "/api/admin/academics" : null);
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [termId, setTermId] = useState<string | undefined>();
  const [className, setClassName] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [manualPayment, setManualPayment] = useState(false);
  const selectedSessionId = sessionId ?? catalog.data?.school?.activeSessionId ?? "";
  const selectedTermId = termId ?? catalog.data?.school?.activeTermId ?? "";
  const query = new URLSearchParams({ sessionId: selectedSessionId, termId: selectedTermId, className, page: String(page), pageSize: String(pageSize) });
  const assessments = useResource<Page<Assessment> & { classes: string[] }>(
    allowed && catalog.data ? `/api/admin/fees/assessments?${query}` : null,
  );
  if (!allowed) return <Feedback error="Finance access is required." />;
  return (
    <div className="space-y-5">
      <Heading
        title="Student fee assessments"
        action={
          <div className="flex flex-wrap gap-2">
            <Link className={secondaryClass} href="/admin/fees">Fee structures</Link>
            <button className={buttonClass} onClick={() => setManualPayment(true)}>Record payment</button>
          </div>
        }
      >
        Review the fee schedule applied to each enrolled student when a term
        becomes active.
      </Heading>
      <Feedback
        error={catalog.error || assessments.error}
        loading={catalog.loading || assessments.loading}
        retry={() => {
          catalog.reload();
          assessments.reload();
        }}
      />
      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        {catalog.data && (
          <div className="flex flex-wrap gap-3 p-4">
            <SessionFields
              sessions={catalog.data.sessions}
              sessionId={selectedSessionId}
              termId={selectedTermId}
              all
              update={(session, term) => {
                setSessionId(session);
                setTermId(term);
                setClassName("");
                setPage(1);
              }}
            />
            <Select label="Class" value={className} onChange={(value) => { setClassName(value); setPage(1); }}>
              <option value="">All classes</option>
              {(assessments.data?.classes ?? []).map((value) => <option key={value} value={value}>{value}</option>)}
            </Select>
          </div>
        )}
        {assessments.data && (
          <>
            <AssessmentTable items={assessments.data.items} showStudent />
            <Pagination data={assessments.data} update={setPage} pageSize={pageSize} changePageSize={(value) => { setPageSize(value); setPage(1); }} />
          </>
        )}
      </section>
      {manualPayment && <ManualPaymentDialog close={() => setManualPayment(false)} saved={() => { setManualPayment(false); assessments.reload(); }} />}
    </div>
  );
}
