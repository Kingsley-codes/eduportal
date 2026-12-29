"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Search, UsersRound } from "lucide-react";
import { inputClass } from "@/lib/api";
import { Feedback, useResource, type Catalog, type Page } from "@/components/operations/shared";
import { usePortal } from "@/components/portal-context";

type Student = { _id: string; firstName: string; lastName: string; StudentID?: string; studentID?: string; status: string; currentEnrollment?: { className: string; departmentName?: string; sessionId: string; termId: string } | null };

export default function AcademicRecordsPage() {
  const { account } = usePortal();
  const allowed = account.role === "superadmin" || account.role === "records";
  const catalog = useResource<Catalog>(allowed ? "/api/admin/academics" : null);
  const [search, setSearch] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [armId, setArmId] = useState("");
  const [page, setPage] = useState(1);
  const query = new URLSearchParams({ q: search, page: String(page), pageSize: "20", ...(sessionId ? { sessionId } : {}), ...(armId ? { armId } : {}) });
  const records = useResource<Page<Student>>(allowed ? "/api/admin/academic-records/students?" + query : null);
  if (!allowed) return <Feedback error="Records access is required." />;
  const pages = Math.max(1, Math.ceil((records.data?.total ?? 0) / 20));
  return <main className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">Records administration</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Academic records</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Review a student’s enrolment history, published and pending reports, scores, and attendance. Staff access is not gated by student fee status.</p></div><div className="rounded-xl border border-border bg-surface px-4 py-3"><p className="text-xs text-muted">Matching records</p><p className="text-xl font-bold">{records.data?.total ?? "—"}</p></div></header>
    <section className="grid gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-[minmax(15rem,1.4fr)_minmax(12rem,1fr)_minmax(12rem,1fr)]">
      <label className="grid gap-1.5 text-xs font-semibold text-muted">Search students<div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" /><input className={inputClass + " pl-9"} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Name or admission number" /></div></label>
      <label className="grid gap-1.5 text-xs font-semibold text-muted">Session<select className={inputClass} value={sessionId} onChange={(event) => { setSessionId(event.target.value); setPage(1); }}><option value="">All sessions</option>{catalog.data?.sessions.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select></label>
      <label className="grid gap-1.5 text-xs font-semibold text-muted">Class<select className={inputClass} value={armId} onChange={(event) => { setArmId(event.target.value); setPage(1); }}><option value="">All classes</option>{catalog.data?.arms.map((arm) => <option key={arm._id} value={arm._id}>{catalog.data?.levels.find((level) => level._id === arm.levelId)?.name} {arm.name}</option>)}</select></label>
    </section>
    <Feedback error={catalog.error || records.error} loading={catalog.loading || records.loading} retry={() => { catalog.reload(); records.reload(); }} />
    {records.data?.items.length ? <section className="overflow-hidden rounded-2xl border border-border bg-surface"><div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(8rem,.7fr)_minmax(8rem,.7fr)_auto] gap-4 border-b border-border bg-tint/60 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-muted sm:grid"><span>Student</span><span>Admission number</span><span>Current class</span><span>Account status</span></div><ul className="divide-y divide-border">{records.data.items.map((student) => <li key={student._id}><Link href={"/admin/academic-records/" + student._id} className="group grid gap-2 p-4 transition hover:bg-tint/40 sm:grid-cols-[minmax(0,1.4fr)_minmax(8rem,.7fr)_minmax(8rem,.7fr)_auto] sm:items-center sm:gap-4 sm:px-5"><span><span className="block font-semibold">{student.firstName} {student.lastName}</span><span className="mt-1 block text-xs text-muted sm:hidden">{student.StudentID ?? student.studentID ?? "ID pending"} · {student.currentEnrollment?.className ?? "No current placement"}</span></span><span className="hidden text-sm sm:block">{student.StudentID ?? student.studentID ?? "ID pending"}</span><span className="hidden text-sm text-muted sm:block">{student.currentEnrollment?.className ?? "No current placement"}</span><span className="flex items-center justify-between gap-3"><span className="rounded-full bg-tint px-2.5 py-1 text-xs font-semibold capitalize text-primary">{student.status}</span><ArrowUpRight size={17} className="text-primary transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span></Link></li>)}</ul><footer className="flex items-center justify-between border-t border-border px-4 py-3 text-sm"><span className="text-muted">Page {page} of {pages}</span><div className="flex gap-2"><button className="min-h-10 rounded-lg border border-border px-3 font-medium disabled:opacity-40" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button className="min-h-10 rounded-lg border border-border px-3 font-medium disabled:opacity-40" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></div></footer></section> : records.data && <section className="grid min-h-56 place-items-center rounded-2xl border border-dashed border-border bg-surface p-8 text-center"><div><UsersRound className="mx-auto text-muted" size={26} /><h2 className="mt-3 font-semibold">No student records found</h2><p className="mt-1 text-sm text-muted">Adjust the search or choose a different class or session.</p></div></section>}
  </main>;
}

