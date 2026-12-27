"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle, ShieldCheck } from "lucide-react";
import Dialog from "@/components/dialog";
import { ResponsiveTable, TableCell } from "@/components/operations/responsive-table";
import { RecordRow } from "@/components/operations/record-table";
import { usePortal } from "@/components/portal-context";
import { naira } from "@/lib/money";
import { api, buttonClass, secondaryClass } from "@/lib/api";
import {
  Feedback,
  Field,
  Heading,
  Pagination,
  Select,
  useResource,
  type Catalog,
  type Page,
} from "@/components/operations/shared";

type Transaction = {
  _id: string;
  transactionId?: string;
  txRef?: string;
  providerReference?: string;
  kind: string;
  status: string;
  provider: string;
  method?: string;
  amountKobo: number;
  createdAt: string;
  notes?: string;
  reason?: string;
  paidBy?: { type: "student" | "parent"; id?: string; name?: string };
  student?: { firstName: string; lastName: string; StudentID?: string; studentID?: string };
  assessment?: { sessionName: string; termName: string; className: string; totalKobo: number };
};

type VerificationResult = {
  transaction: { id?: string | number; reference?: string; status: string; currency?: string; amount?: number; message?: string };
  reconciliation: { matched: boolean; updated: boolean; ledgerStatus: string | null };
};

const periods = [
  ["today", "Today"], ["yesterday", "Yesterday"], ["this-week", "This week"],
  ["last-week", "Last week"], ["this-month", "This month"], ["last-month", "Last month"], ["custom", "Custom"],
] as const;

function periodBounds(period: string) {
  const today = new Date();
  const date = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const monday = new Date(date);
  monday.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  const start = new Date(date);
  const end = new Date(date);
  if (period === "yesterday") {
    start.setUTCDate(start.getUTCDate() - 1);
    end.setTime(start.getTime());
  }
  if (period === "this-week") {
    start.setTime(monday.getTime());
    end.setUTCDate(monday.getUTCDate() + 6);
  }
  if (period === "last-week") {
    end.setUTCDate(monday.getUTCDate() - 1);
    start.setUTCDate(monday.getUTCDate() - 7);
  }
  if (period === "this-month") {
    start.setUTCDate(1);
    end.setUTCMonth(end.getUTCMonth() + 1, 0);
  }
  if (period === "last-month") {
    start.setUTCMonth(start.getUTCMonth() - 1, 1);
    end.setUTCDate(0);
  }
  return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
}

export default function TransactionsPage() {
  const { account } = usePortal();
  const allowed = account.role === "superadmin" || account.role === "finance";
  const catalog = useResource<Catalog>(allowed ? "/api/admin/academics" : null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [period, setPeriod] = useState("today");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("");
  const [method, setMethod] = useState("");
  const [search, setSearch] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [termId, setTermId] = useState("");
  const [selected, setSelected] = useState<Transaction>();
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [flutterwaveId, setFlutterwaveId] = useState("");
  const [verification, setVerification] = useState<VerificationResult>();
  const [verifyError, setVerifyError] = useState("");
  const [verifying, setVerifying] = useState(false);
  const bounds = period === "custom" ? { from, to } : periodBounds(period);
  const invalidRange = period === "custom" && Boolean(from && to && from > to);
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize), status, method, sessionId, termId, q: search, ...bounds });
  const resource = useResource<Page<Transaction>>(allowed && !invalidRange ? `/api/admin/fees/ledger?${query}` : null);
  function resetPage() { setPage(1); }
  async function verifyTransaction(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const transactionId = flutterwaveId.trim();
    if (!transactionId || verifying) return;
    setVerifying(true);
    setVerification(undefined);
    setVerifyError("");
    try {
      setVerification(await api<VerificationResult>("/api/admin/fees/payments/verify", { method: "POST", body: JSON.stringify({ transactionId }) }));
      resource.reload();
    } catch (error) {
      setVerifyError(error instanceof Error ? error.message : "Unable to verify this transaction.");
    } finally {
      setVerifying(false);
    }
  }
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><Heading title="Transactions">Review fee payments and refunds.</Heading>{allowed && <button type="button" className={buttonClass} onClick={() => { setVerifyOpen(true); setVerification(undefined); setVerifyError(""); }}><ShieldCheck size={17} aria-hidden="true" />Verify transaction</button>}</div>
      <Feedback error={invalidRange ? "The end date must be on or after the start date." : resource.error} loading={resource.loading} retry={resource.reload} />
      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="flex flex-wrap items-end gap-3 p-4">
          <Field label="Student or student ID" type="search" value={search} onChange={(event) => { setSearch(event.target.value); resetPage(); }} />
          {catalog.data && <>
            <Select label="Session" value={sessionId} onChange={(value) => { setSessionId(value); setTermId(""); resetPage(); }}><option value="">All sessions</option>{catalog.data.sessions.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</Select>
            <Select label="Term" value={termId} onChange={(value) => { setTermId(value); resetPage(); }}><option value="">All terms</option>{catalog.data.sessions.find((item) => item._id === sessionId)?.terms.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</Select>
          </>}
          <Select label="Period" value={period} onChange={(value) => { setPeriod(value); resetPage(); }}>
            {periods.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          {period === "custom" && <><Field label="From (UTC)" type="date" value={from} onChange={(event) => { setFrom(event.target.value); resetPage(); }} /><Field label="Through (UTC)" type="date" value={to} onChange={(event) => { setTo(event.target.value); resetPage(); }} /></>}
          <Select label="Status" value={status} onChange={(value) => { setStatus(value); resetPage(); }}>
            <option value="">All statuses</option><option value="successful">Successful</option><option value="pending">Pending</option><option value="failed">Failed</option><option value="reversed">Reversed</option>
          </Select>
          <Select label="Payment method" value={method} onChange={(value) => { setMethod(value); resetPage(); }}>
            <option value="">All methods</option><option value="flutterwave">Flutterwave</option><option value="manual">Cash or transfer</option>
          </Select>
        </div>
        {resource.data && <>
          <ResponsiveTable label="Transactions">
            <thead role="rowgroup" className="bg-tint"><tr role="row"><th role="columnheader" scope="col">Transaction ID</th><th role="columnheader" scope="col">Student</th><th role="columnheader" scope="col">Amount</th><th role="columnheader" scope="col">Payment method</th><th role="columnheader" scope="col">Status</th><th role="columnheader" scope="col">Date</th><th role="columnheader" scope="col">Actions</th></tr></thead>
            <tbody role="rowgroup">{resource.data.items.map((item) => <RecordRow key={item._id} heading={item.transactionId ?? item._id} id={item.transactionId ?? item._id} label={item.transactionId ?? item._id} onView={() => setSelected(item)}><TableCell label="Student">{item.student ? <><span className="block font-medium">{item.student.firstName} {item.student.lastName}</span><span className="text-xs text-muted">{item.student.StudentID ?? item.student.studentID ?? ""}</span></> : "Unavailable"}</TableCell><TableCell label="Amount">{naira(item.amountKobo)}</TableCell><TableCell label="Payment method" className="capitalize">{item.method ?? (item.provider === "flutterwave" ? "Online Â· Flutterwave" : item.provider)}</TableCell><TableCell label="Status" className="capitalize">{item.status}</TableCell><TableCell label="Date"><time dateTime={item.createdAt} className="block">{new Date(item.createdAt).toLocaleDateString()}</time><span className="text-xs text-muted">{new Date(item.createdAt).toLocaleTimeString()}</span></TableCell></RecordRow>)}</tbody>
          </ResponsiveTable>
          {!resource.data.items.length && <p className="p-4 text-sm text-muted">No transactions match these filters.</p>}
          <Pagination data={resource.data} update={setPage} pageSize={pageSize} changePageSize={(value) => { setPageSize(value); setPage(1); }} />
        </>}
      </section>
      {verifyOpen && <Dialog label="Verify Flutterwave transaction" onClose={() => { if (!verifying) setVerifyOpen(false); }}>
        <div className="space-y-5 pt-7">
          <div className="flex items-start gap-3 pr-16"><span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><ShieldCheck size={22} aria-hidden="true" /></span><div><h2 className="text-xl font-semibold">Verify a payment</h2><p className="mt-1 text-sm leading-6 text-muted">Check the transaction directly with Flutterwave. A successful payment is matched to its fee record and reconciled automatically.</p></div></div>
          <form className="space-y-4" onSubmit={verifyTransaction}>
            <label className="block space-y-1.5 text-sm font-medium" htmlFor="flutterwave-transaction-id">Flutterwave transaction ID<input id="flutterwave-transaction-id" autoFocus required maxLength={100} value={flutterwaveId} onChange={(event) => { setFlutterwaveId(event.target.value); setVerification(undefined); setVerifyError(""); }} placeholder="Enter the transaction ID from Flutterwave" className="mt-1.5 min-h-12 w-full rounded-lg border border-border bg-surface px-3.5 text-sm font-normal outline-none transition placeholder:text-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/15" /></label>
            <p className="text-xs leading-5 text-muted">Use the Flutterwave transaction ID. The payment reference is checked against the fee ledger automatically.</p>
            {verifyError && <div role="alert" className="flex gap-2 rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-700 dark:text-red-300"><AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" /><span>{verifyError}</span></div>}
            {verification && <div aria-live="polite" className={`rounded-xl border p-4 ${verification.transaction.status === "successful" ? "border-emerald-500/30 bg-emerald-500/5" : "border-border bg-tint"}`}><div className="flex items-center gap-2 font-semibold">{verification.transaction.status === "successful" ? <CheckCircle2 size={19} className="text-emerald-600" aria-hidden="true" /> : <AlertCircle size={19} className="text-amber-600" aria-hidden="true" />}<span className="capitalize">Flutterwave status: {verification.transaction.status}</span></div><p className="mt-2 text-sm text-muted">{verification.transaction.message}</p><dl className="mt-3 grid gap-2 border-t border-border/70 pt-3 text-sm sm:grid-cols-2"><div><dt className="text-xs text-muted">Payment reference</dt><dd className="mt-0.5 break-all font-medium">{verification.transaction.reference ?? "Not provided"}</dd></div><div><dt className="text-xs text-muted">Amount</dt><dd className="mt-0.5 font-medium">{verification.transaction.amount != null ? `${verification.transaction.currency ?? ""} ${verification.transaction.amount.toLocaleString()}` : "Not provided"}</dd></div><div className="sm:col-span-2"><dt className="text-xs text-muted">Fee reconciliation</dt><dd className="mt-0.5 font-medium">{verification.reconciliation.updated ? "Payment recorded and student fee balance reconciled." : verification.reconciliation.ledgerStatus === "successful" ? "Fee ledger was already up to date." : verification.reconciliation.matched ? `No ledger update was needed. Current status: ${verification.reconciliation.ledgerStatus ?? "unknown"}.` : "No matching fee ledger entry was found."}</dd></div></dl></div>}
            <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end"><button type="button" className={secondaryClass} disabled={verifying} onClick={() => setVerifyOpen(false)}>Close</button><button type="submit" className={buttonClass} disabled={verifying || !flutterwaveId.trim()}>{verifying ? <><LoaderCircle size={17} className="animate-spin" aria-hidden="true" />Checking with Flutterwave…</> : "Verify transaction"}</button></div>
          </form>
        </div>
      </Dialog>}      {selected && <Dialog label="Transaction details" wide onClose={() => setSelected(undefined)}><div className="space-y-4 p-5 pt-16 sm:p-7 sm:pt-16"><h2 className="text-xl font-semibold">{selected.transactionId ?? selected._id} Â· {naira(selected.amountKobo)}</h2><dl className="grid gap-3 text-sm sm:grid-cols-2"><div><dt className="text-muted">Status</dt><dd className="capitalize">{selected.status}</dd></div><div><dt className="text-muted">Method</dt><dd>{selected.method ?? selected.provider}</dd></div><div><dt className="text-muted">Reference</dt><dd className="break-all">{selected.providerReference ?? selected.txRef ?? "â€”"}</dd></div><div><dt className="text-muted">Student</dt><dd>{selected.student?.firstName} {selected.student?.lastName} Â· {selected.student?.StudentID ?? selected.student?.studentID}</dd></div><div><dt className="text-muted">Paid by</dt><dd>{selected.paidBy?.name ?? "â€”"} {selected.paidBy?.type ? `(${selected.paidBy.type})` : ""}</dd></div><div><dt className="text-muted">Class</dt><dd>{selected.assessment?.className}</dd></div><div><dt className="text-muted">Session</dt><dd>{selected.assessment?.sessionName}</dd></div><div><dt className="text-muted">Term</dt><dd>{selected.assessment?.termName}</dd></div><div><dt className="text-muted">Recorded</dt><dd>{new Date(selected.createdAt).toLocaleString()}</dd></div>{selected.reason && <div><dt className="text-muted">Reason</dt><dd>{selected.reason}</dd></div>}{selected.notes && <div className="sm:col-span-2"><dt className="text-muted">Notes</dt><dd>{selected.notes}</dd></div>}</dl><div className="flex justify-end"><button type="button" className={secondaryClass} onClick={() => setSelected(undefined)}>Close</button></div></div></Dialog>}
    </div>
  );
}
