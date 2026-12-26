"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, buttonClass, secondaryClass } from "@/lib/api";

type Receipt = { status: string; receipt?: { amountKobo: number; verifiedAt?: string; txRef?: string } };

export function PaymentReturn({ category }: { category: "parent" | "student" }) {
  const search = useSearchParams();
  const reference = search.get("tx_ref") ?? "";
  const transactionId = search.get("transaction_id") ?? "";
  const [result, setResult] = useState<Receipt>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const verify = useCallback(async () => {
    if (!reference) { setError("The payment reference is missing."); return; }
    setBusy(true); setError("");
    try {
      setResult(await api<Receipt>(`/api/${category}/fees/payments/${encodeURIComponent(reference)}/verify?transaction_id=${encodeURIComponent(transactionId)}`));
    } catch (issue) { setError((issue as Error).message); }
    finally { setBusy(false); }
  }, [category, reference, transactionId]);
  useEffect(() => { void Promise.resolve().then(verify); }, [verify]);
  return <section className="mx-auto max-w-xl space-y-5 rounded-xl border border-border bg-surface p-6">
    <h1 className="text-2xl font-bold">Payment confirmation</h1>
    {busy && <p role="status" className="text-sm text-muted">Verifying the payment with Flutterwave…</p>}
    {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    {result?.status === "successful" && <div className="space-y-2"><p className="font-semibold text-primary">Payment verified</p><p>Amount: ₦{((result.receipt?.amountKobo ?? 0) / 100).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</p><p className="text-sm text-muted">Reference: {result.receipt?.txRef}</p></div>}
    {result && result.status !== "successful" && <p className="text-sm text-muted">Payment is not confirmed yet. You can check again shortly.</p>}
    {error && <button className={buttonClass} onClick={() => void verify()} disabled={busy}>Check again</button>}
    <Link className={secondaryClass} href={`/${category}/fees`}>Return to term fees</Link>
  </section>;
}
