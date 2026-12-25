"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { usePortal } from "@/components/portal-context";
import {
  AssessmentTable,
  type Assessment,
} from "@/components/operations/student-fees";
import {
  Feedback,
  Heading,
  Pagination,
  SessionFields,
  useResource,
  type Catalog,
  type Page,
} from "@/components/operations/shared";
import { api, buttonClass, inputClass, secondaryClass } from "@/lib/api";
import { parseKobo } from "@/lib/money";

export default function FeeAssessmentsPage() {
  const { account } = usePortal();
  const allowed = account.role === "finance" || account.role === "superadmin";
  const catalog = useResource<Catalog>(allowed ? "/api/admin/academics" : null);
  const [sessionId, setSessionId] = useState("");
  const [termId, setTermId] = useState("");
  const [page, setPage] = useState(1);
  const [paymentAssessment, setPaymentAssessment] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [paymentBusy, setPaymentBusy] = useState(false);
  const query = new URLSearchParams({ sessionId, termId, page: String(page) });
  const assessments = useResource<Page<Assessment>>(
    allowed ? `/api/admin/fees/assessments?${query}` : null,
  );
  if (!allowed) return <Feedback error="Finance access is required." />;
  async function recordPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amountKobo = parseKobo(paymentAmount);
    if (!amountKobo || !paymentAssessment) { setPaymentError("Choose a student assessment and enter a valid amount."); return; }
    setPaymentBusy(true); setPaymentError("");
    try {
      await api("/api/admin/fees/payments/manual", { method: "POST", body: JSON.stringify({ assessmentId: paymentAssessment, amountKobo, method: paymentMethod, ...(paymentReference ? { reference: paymentReference } : {}), ...(paymentNote ? { notes: paymentNote } : {}) }) });
      setPaymentAmount(""); setPaymentReference(""); setPaymentNote(""); assessments.reload();
    } catch (issue) { setPaymentError((issue as Error).message); }
    finally { setPaymentBusy(false); }
  }
  return (
    <div className="space-y-5">
      <Heading
        title="Student fee assessments"
        action={
          <Link className={secondaryClass} href="/admin/fees">
            Fee structures
          </Link>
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
              sessionId={sessionId}
              termId={termId}
              all
              update={(session, term) => {
                setSessionId(session);
                setTermId(term);
                setPage(1);
              }}
            />
          </div>
        )}
        {assessments.data && (
          <>
            <AssessmentTable items={assessments.data.items} showStudent />
            <Pagination data={assessments.data} update={setPage} />
          </>
        )}
      </section>
      <section className="rounded-xl border border-border bg-surface p-5">
        <h2 className="font-semibold">Record cash or transfer payment</h2>
        <form onSubmit={recordPayment} className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium">Student assessment<select className={inputClass} required value={paymentAssessment} onChange={(event) => setPaymentAssessment(event.target.value)}><option value="">Choose assessment</option>{assessments.data?.items.map((item) => <option key={item._id} value={item._id}>{item.student?.firstName} {item.student?.lastName} · {item.sessionName} {item.termName} · balance ₦{((item.balanceKobo ?? item.totalKobo ?? 0) / 100).toFixed(2)}</option>)}</select></label>
          <label className="grid gap-1 text-sm font-medium">Amount (₦)<input className={inputClass} required value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} inputMode="decimal" /></label>
          <label className="grid gap-1 text-sm font-medium">Method<select className={inputClass} value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}><option value="cash">Cash</option><option value="transfer">Bank transfer</option></select></label>
          <label className="grid gap-1 text-sm font-medium">Reference<input className={inputClass} value={paymentReference} onChange={(event) => setPaymentReference(event.target.value)} /></label>
          <label className="grid gap-1 text-sm font-medium sm:col-span-2">Notes<input className={inputClass} value={paymentNote} onChange={(event) => setPaymentNote(event.target.value)} /></label>
          {paymentError && <p role="alert" className="text-sm text-red-700 dark:text-red-300 sm:col-span-2">{paymentError}</p>}
          <button className={buttonClass} disabled={paymentBusy}>{paymentBusy ? "Saving…" : "Record payment"}</button>
        </form>
      </section>
    </div>
  );
}
