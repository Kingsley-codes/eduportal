"use client";

import { ResponsiveTable, TableCell } from "./responsive-table";
import { useEffect, useState } from "react";
import Dialog from "@/components/dialog";
import { PersonName, RecordRow } from "./record-table";
import { api, buttonClass, inputClass, secondaryClass } from "@/lib/api";
import { naira, parseKobo } from "@/lib/money";
import { Feedback, Heading, Pagination, Select, useResource, type Page } from "./shared";

export type FeeStudent = {
  _id: string;
  firstName: string;
  lastName: string;
  email?: string;
  StudentID?: string;
  studentID?: string;
};
export type Assessment = {
  _id: string;
  studentId: string;
  sessionId: string;
  termId: string;
  sessionName: string;
  termName: string;
  className: string;
  classLevelName?: string;
  classDetailName?: string;
  items: { name: string; description?: string; amountKobo: number; optional?: boolean }[];
  totalKobo?: number;
  optionalItemNames?: string[];
  optionalItemsLocked?: boolean;
  paidKobo?: number;
  balanceKobo?: number;
  paymentStatus?: string;
  payments?: { _id: string; kind: string; status: string; provider: string; amountKobo: number; createdAt: string; verifiedAt?: string; providerReference?: string; txRef?: string; reason?: string }[];
  status: "configured" | "not_configured";
  student?: FeeStudent;
};

function downloadReceipt(assessment: Assessment, entry: NonNullable<Assessment["payments"]>[number]) {
  const receiptWindow = window.open("", "_blank", "width=720,height=800");
  if (!receiptWindow) return;
  const escape = (value: string) => value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[character]!);
  const name = assessment.student ? `${assessment.student.firstName} ${assessment.student.lastName}` : "Student";
  const number = `EPR-${entry._id.slice(-10).toUpperCase()}`;
  receiptWindow.document.write(`<!doctype html><html><head><title>Receipt ${number}</title><style>body{font:16px Arial,sans-serif;color:#172033;margin:48px}header{border-bottom:3px solid #3756c8;padding-bottom:18px}h1{color:#3756c8}main{margin-top:32px}p{padding:12px 0;border-bottom:1px solid #ddd}.amount{font-size:24px;font-weight:bold;color:#176b51}@media print{button{display:none}}</style></head><body><header><h1>Payment receipt</h1><strong>EduPortal School</strong></header><main><p><b>Receipt number</b><br>${escape(number)}</p><p><b>Student</b><br>${escape(name)}</p><p><b>Assessment</b><br>${escape(`${assessment.className} · ${assessment.sessionName} · ${assessment.termName}`)}</p><p class="amount">Amount paid: ${escape(naira(entry.amountKobo))}</p><p><b>Payment method</b><br>${escape(entry.kind)}</p><p><b>Reference</b><br>${escape(entry.providerReference ?? entry.txRef ?? entry._id)}</p><p><b>Payment date</b><br>${escape(new Date(entry.verifiedAt ?? entry.createdAt).toLocaleString())}</p><p>Payment status: Successful</p></main><button onclick="window.print()">Download PDF</button></body></html>`);
  receiptWindow.document.close();
  setTimeout(() => receiptWindow.print(), 150);
}

export function AssessmentTable({
  items,
  showStudent = false,
  allowPayment = false,
  paymentPath = "/api/parent/fees/payments",
}: {
  items: Assessment[];
  showStudent?: boolean;
  allowPayment?: boolean;
  paymentPath?: string;
}) {
  const [detail, setDetail] = useState<Assessment>();
  const [receipt, setReceipt] = useState<NonNullable<Assessment["payments"]>[number]>();
  if (!items.length)
    return (
      <p className="p-4 text-sm text-muted">
        No fee assessments for this selection.
      </p>
    );
  return (
    <>
      <ResponsiveTable label="Fee assessments">
        <thead role="rowgroup" className="bg-tint">
          <tr role="row">
            {showStudent && <th role="columnheader" scope="col">Student ID</th>}
            {showStudent && <th role="columnheader" scope="col">Student</th>}
            <th role="columnheader" scope="col">Session and term</th>
            <th role="columnheader" scope="col">Class</th>
            <th role="columnheader" scope="col">Assessed fees</th>
            {(showStudent || allowPayment) && <th role="columnheader" scope="col">Paid</th>}
            <th role="columnheader" scope="col">Actions</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {items.map((item) => (
            <RecordRow
              key={item._id}
              hideHeading={!showStudent}
              id={
                showStudent
                  ? (item.student?.StudentID ?? item.student?.studentID)
                  : undefined
              }
              heading={undefined}
              label={
                item.student
                  ? `${item.student.firstName} ${item.student.lastName}`
                  : `${item.sessionName} ${item.termName}`
              }
              onView={() => setDetail(item)}
            >
              {showStudent && (
                <TableCell label="Student">
                  {item.student ? (
                    <PersonName
                      name={`${item.student.firstName} ${item.student.lastName}`}
                      email={item.student.email}
                    />
                  ) : (
                    "—"
                  )}
                </TableCell>
              )}
              {showStudent && (
                <TableCell label="Session and term">
                  <span className="block font-medium">{item.termName}</span>
                  <span className="block text-xs text-muted">{item.sessionName}</span>
                </TableCell>
              )}
              {!showStudent && (
                <TableCell label="Session and term">
                  <span className="block font-medium">{item.termName}</span>
                  <span className="block text-xs text-muted">{item.sessionName}</span>
                </TableCell>
              )}
              <TableCell label="Class">
                <span className="block font-medium">{item.classLevelName ?? item.className}</span>
                {item.classDetailName && <span className="block text-xs text-muted">{item.classDetailName}</span>}
              </TableCell>
              <TableCell label="Assessed fees">
                {item.totalKobo === undefined
                  ? "Fee structure unavailable"
                  : naira(item.totalKobo)}
              </TableCell>
              {(showStudent || allowPayment) && (
                <TableCell label="Paid">
                  {item.totalKobo === undefined ? "—" : naira(item.paidKobo ?? 0)}
                </TableCell>
              )}
            </RecordRow>
          ))}
        </tbody>
      </ResponsiveTable>
      {detail && (
        <Dialog
          label="Student fee assessment"
          onClose={() => setDetail(undefined)}
        >
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">
              {detail.sessionName} · {detail.termName}
            </h2>
            {showStudent && detail.student && (
              <PersonName
                name={`${detail.student.firstName} ${detail.student.lastName}`}
                email={detail.student.email}
              />
            )}
            {detail.totalKobo === undefined ? (
              <p className="text-sm text-muted">
                No approved fee structure applied to this enrollment when the
                term became active.
              </p>
            ) : (
              <>
                <ul className="divide-y divide-border">
                  {detail.items.map((line) => (
                    <li
                      key={line.name}
                      className="flex justify-between gap-3 py-2 text-sm"
                    >
                      <div className="font-medium">
                        {line.name}
                        {line.description && (
                          <p className="text-xs font-normal text-muted">
                            {line.description}
                          </p>
                        )}
                        {line.optional && <p className="mt-1 text-xs font-semibold text-primary">Optional</p>}
                      </div>
                      <span>{naira(line.amountKobo)}</span>
                    </li>
                  ))}
                </ul>
                <p className="font-semibold">
                  Assessed total · {naira(detail.totalKobo)}
                </p>
                {detail.optionalItemsLocked && detail.optionalItemNames?.length ? <p className="text-sm text-muted">Optional items selected: {detail.optionalItemNames.join(", ")}</p> : null}
                <p className="text-sm text-muted">Paid · {naira(detail.paidKobo ?? 0)} · Balance · {naira(detail.balanceKobo ?? detail.totalKobo)}</p>
                {detail.payments?.length ? <div><h3 className="text-sm font-semibold">Payment history</h3><ul className="mt-1 divide-y divide-border">{detail.payments.map((entry) => <li key={entry._id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"><span>{entry.kind} · {entry.status} · {new Date(entry.createdAt).toLocaleDateString()} · {naira(entry.amountKobo)} {entry.providerReference ? `· ${entry.providerReference}` : ""}</span>{entry.status === "successful" && ["online", "cash", "transfer"].includes(entry.kind) && <button type="button" onClick={() => setReceipt(entry)} className="text-primary underline">View receipt</button>}</li>)}</ul></div> : null}
                {showStudent && detail.payments?.some((entry) => entry.status === "successful" && ["online", "cash", "transfer"].includes(entry.kind)) && <FinanceAdjustment payments={detail.payments.filter((entry) => entry.status === "successful" && ["online", "cash", "transfer"].includes(entry.kind))} />}
                {allowPayment && ((detail.balanceKobo ?? detail.totalKobo ?? 0) > 0 || (!detail.optionalItemsLocked && detail.items.some((item) => item.optional))) && <PayFee assessment={detail} paymentPath={paymentPath} />}
              </>
            )}
            <button
              className={secondaryClass}
              onClick={() => setDetail(undefined)}
            >
              Close
            </button>
          </div>
        </Dialog>
      )}
      {detail && receipt && <Dialog label="Payment receipt" onClose={() => setReceipt(undefined)}><article className="space-y-5"><header className="border-b border-border pb-4"><p className="text-sm font-medium text-muted">EduPortal payment receipt</p><h2 className="mt-1 text-2xl font-bold">{naira(receipt.amountKobo)}</h2><p className="mt-1 text-sm text-muted">Receipt EPR-{receipt._id.slice(-10).toUpperCase()}</p></header><dl className="grid gap-3 text-sm"><div><dt className="text-muted">Student</dt><dd className="font-medium">{detail.student ? `${detail.student.firstName} ${detail.student.lastName}` : "Student"}</dd></div><div><dt className="text-muted">Assessment</dt><dd>{detail.className} · {detail.sessionName} · {detail.termName}</dd></div><div><dt className="text-muted">Paid on</dt><dd>{new Date(receipt.verifiedAt ?? receipt.createdAt).toLocaleString()}</dd></div><div><dt className="text-muted">Method</dt><dd className="capitalize">{receipt.kind}</dd></div><div><dt className="text-muted">Reference</dt><dd className="break-all">{receipt.providerReference ?? receipt.txRef ?? receipt._id}</dd></div><div><dt className="text-muted">Status</dt><dd className="font-semibold text-emerald-700">Successful</dd></div></dl><button type="button" className={buttonClass} onClick={() => downloadReceipt(detail, receipt)}>Download PDF</button></article></Dialog>}
    </>
  );
}

function FinanceAdjustment({ payments }: { payments: NonNullable<Assessment["payments"]> }) {
  const [entryId, setEntryId] = useState(payments[0]?._id ?? "");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function refund() {
    const selected = payments.find((item) => item._id === entryId);
    let amountKobo: number;
    try { amountKobo = parseKobo(amount); } catch (issue) { setError((issue as Error).message); return; }
    if (!selected || amountKobo <= 0 || !reason.trim()) { setError("Choose a payment, amount and reason."); return; }
    setBusy(true); setError("");
    try {
      await api(`/api/admin/fees/refunds/${selected.provider === "flutterwave" ? "online" : "manual"}`, { method: "POST", body: JSON.stringify({ entryId, amountKobo, reason }) });
      setAmount("");
    } catch (issue) { setError((issue as Error).message); }
    finally { setBusy(false); }
  }
  return <div className="grid gap-2 border-t border-border pt-3 sm:grid-cols-2">
    <h3 className="font-semibold sm:col-span-2">Record a refund</h3>
    <label className="grid gap-1 text-sm">Original payment amount<select className={inputClass} value={entryId} onChange={(event) => setEntryId(event.target.value)}>{payments.map((item) => <option key={item._id} value={item._id}>{naira(item.amountKobo)}</option>)}</select></label>
    <label className="grid gap-1 text-sm">Amount (₦)<input className={inputClass} inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
    <label className="grid gap-1 text-sm sm:col-span-2">Reason<input className={inputClass} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
    {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300 sm:col-span-2">{error}</p>}
    <button className={secondaryClass} onClick={refund} disabled={busy}>{busy ? "Saving…" : "Initiate refund"}</button>
  </div>;
}

function PayFee({ assessment, paymentPath }: { assessment: Assessment; paymentPath: string }) {
  const baseBalance = assessment.balanceKobo ?? assessment.totalKobo ?? 0;
  const optionalItems = assessment.items.filter((item) => item.optional);
  const [selectedOptional, setSelectedOptional] = useState(assessment.optionalItemNames ?? []);
  const [amount, setAmount] = useState((baseBalance / 100).toFixed(2));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const selectedOptionalTotal = optionalItems
    .filter((item) => selectedOptional.includes(item.name))
    .reduce((sum, item) => sum + item.amountKobo, 0);
  const balance = baseBalance + (assessment.optionalItemsLocked ? 0 : selectedOptionalTotal);
  function toggleOptional(name: string, checked: boolean) {
    const next = checked
      ? [...selectedOptional, name]
      : selectedOptional.filter((item) => item !== name);
    setSelectedOptional(next);
    const extra = optionalItems.filter((item) => next.includes(item.name)).reduce((sum, item) => sum + item.amountKobo, 0);
    setAmount(((baseBalance + (assessment.optionalItemsLocked ? 0 : extra)) / 100).toFixed(2));
  }
  async function pay() {
    const amountKobo = Math.round(Number(amount) * 100);
    if (!Number.isSafeInteger(amountKobo) || amountKobo <= 0 || amountKobo > balance) {
      setError("Enter a valid amount within the outstanding balance.");
      return;
    }
    setBusy(true); setError("");
    try {
      const result = await api<{ paymentUrl: string }>(paymentPath, { method: "POST", body: JSON.stringify({ assessmentId: assessment._id, amountKobo, optionalItemNames: selectedOptional }) });
      window.location.assign(result.paymentUrl);
    } catch (issue) { setError((issue as Error).message); setBusy(false); }
  }
  return <div className="grid gap-2 sm:max-w-sm">
    {optionalItems.length > 0 && <fieldset className="space-y-2 rounded-lg border border-border p-3"><legend className="px-1 text-sm font-semibold">Optional fee items</legend>{optionalItems.map((item) => <label key={item.name} className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 size-4 accent-primary" checked={selectedOptional.includes(item.name)} disabled={assessment.optionalItemsLocked} onChange={(event) => toggleOptional(item.name, event.target.checked)} /><span className="flex-1">{item.name}<span className="float-right font-medium">{naira(item.amountKobo)}</span>{item.description && <span className="mt-0.5 block text-xs text-muted">{item.description}</span>}</span></label>)}{assessment.optionalItemsLocked && <p className="text-xs text-muted">These choices were fixed when the first payment was started or recorded.</p>}</fieldset>}
    <p className="text-sm text-muted">Amount due with selected optional items: {naira(balance)}</p>
    <label className="grid gap-1 text-sm font-medium">Amount to pay (₦)<input className="min-h-11 rounded-lg border border-border bg-surface px-3" type="number" min="1" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
    {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    <button className={buttonClass} disabled={busy} onClick={pay}>{busy ? "Opening Flutterwave…" : "Pay with Flutterwave"}</button>
  </div>;
}

export function StudentFees({ category }: { category: "student" | "parent" }) {
  const [sessionId, setSessionId] = useState("");
  const [termId, setTermId] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [defaultFiltersSet, setDefaultFiltersSet] = useState(false);
  const feeQuery = new URLSearchParams({ page: String(page), pageSize: String(pageSize), ...(defaultFiltersSet ? { sessionId, termId } : {}) });
  const resource = useResource<Page<Assessment> & {
    items: Assessment[];
    students: FeeStudent[];
    sessions?: { _id: string; name: string; terms: { _id: string; name: string }[] }[];
    activeSessionId?: string;
    activeTermId?: string;
  }>(category === "parent" ? `/api/parent/fees?${feeQuery}` : "/api/student/fees");
  useEffect(() => {
    if (category === "parent" && resource.data && !defaultFiltersSet) {
      void Promise.resolve().then(() => {
        setDefaultFiltersSet(true);
        setSessionId(resource.data?.activeSessionId ?? "");
        setTermId(resource.data?.activeTermId ?? "");
      });
    }
  }, [category, resource.data, defaultFiltersSet]);
  return (
    <div className="space-y-5">
      <Heading title="Term fees">
        Review itemized term fees, payment history, and outstanding balances.
      </Heading>
      <Feedback
        error={resource.error}
        loading={resource.loading}
        retry={resource.reload}
      />
      {resource.data && (
        <section className="overflow-hidden rounded-xl border border-border bg-surface">
          {category === "parent" && resource.data.sessions && (
            <div className="flex flex-wrap gap-3 p-4">
              <Select label="Session" value={sessionId} onChange={(value) => { setSessionId(value); setTermId(""); setPage(1); }}>
                <option value="">All sessions</option>
                {resource.data.sessions.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
              </Select>
              <Select label="Term" value={termId} onChange={(value) => { setTermId(value); setPage(1); }}>
                <option value="">All terms</option>
                {resource.data.sessions.find((item) => item._id === sessionId)?.terms.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
              </Select>
            </div>
          )}
          <AssessmentTable items={resource.data.items} showStudent={category === "parent"} allowPayment paymentPath={category === "parent" ? "/api/parent/fees/payments" : "/api/student/fees/payments"} />
          {category === "parent" && <Pagination data={resource.data} update={setPage} pageSize={pageSize} changePageSize={(value) => { setPageSize(value); setPage(1); }} />}
        </section>
      )}
    </div>
  );
}
