"use client";

import { useState } from "react";
import { CalendarCheck } from "lucide-react";
import { api, inputClass } from "@/lib/api";
import { Feedback, useResource, type Catalog } from "@/components/operations/shared";

type Register = { _id: string; date: string; className: string; subjectName: string; present: number; absent: number; entries: { name: string; admissionNumber?: string; present: boolean }[] };
export default function AdminAttendancePage() {
  const catalog = useResource<Catalog>("/api/admin/academics");
  const [termId, setTermId] = useState("");
  const [armId, setArmId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [items, setItems] = useState<Register[]>([]);
  const [error, setError] = useState("");
  async function load() {
    setError("");
    try { const result = await api<{ items: Register[] }>(`/api/admin/attendance?${new URLSearchParams({ ...(termId && { termId }), ...(armId && { armId }), ...(subjectId && { subjectId }) })}`); setItems(result.items); }
    catch (reason) { setError((reason as Error).message); }
  }
  return <main className="space-y-5"><header className="rounded-2xl bg-linear-to-r from-emerald-500/15 via-primary/10 to-sky-500/15 p-6"><div className="flex items-center gap-3"><span className="grid size-12 place-items-center rounded-xl bg-emerald-600 text-white"><CalendarCheck /></span><div><h1 className="text-3xl font-bold">Attendance</h1><p className="mt-1 text-sm text-muted">Review class and subject registers across the school.</p></div></div></header>
    {catalog.error && <Feedback error={catalog.error} retry={catalog.reload} />}
    <section className="grid gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-4"><select className={inputClass} aria-label="Term" value={termId} onChange={(event) => setTermId(event.target.value)}><option value="">All terms</option>{catalog.data?.sessions.flatMap((session) => session.terms.map((term) => <option key={term._id} value={term._id}>{session.name} · {term.name}</option>))}</select><select className={inputClass} aria-label="Class" value={armId} onChange={(event) => setArmId(event.target.value)}><option value="">All classes</option>{catalog.data?.arms.map((arm) => <option key={arm._id} value={arm._id}>{catalog.data?.levels.find((level) => level._id === arm.levelId)?.name} {arm.name}</option>)}</select><select className={inputClass} aria-label="Subject" value={subjectId} onChange={(event) => setSubjectId(event.target.value)}><option value="">Class and subject registers</option>{catalog.data?.subjects.map((subject) => <option key={subject._id} value={subject._id}>{subject.name}</option>)}</select><button type="button" onClick={() => void load()} className="rounded-lg bg-primary px-4 py-2 font-semibold text-background">View attendance</button></section>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}{items.length === 0 ? <p className="rounded-xl border border-border bg-surface p-6 text-sm text-muted">Choose filters and view attendance registers.</p> : <div className="grid gap-4 md:grid-cols-2">{items.map((item) => <article key={item._id} className="rounded-xl border border-border bg-surface p-4"><div className="flex flex-wrap justify-between gap-2"><div><h2 className="font-semibold">{item.className} · {item.subjectName}</h2><p className="text-xs text-muted">{item.date}</p></div><p className="text-sm"><span className="font-semibold text-emerald-700">{item.present} present</span> · <span className="font-semibold text-rose-700">{item.absent} absent</span></p></div><ul className="mt-3 grid gap-1 border-t border-border pt-3 text-sm sm:grid-cols-2">{item.entries.map((student) => <li key={`${item._id}/${student.admissionNumber ?? student.name}`} className="flex justify-between gap-2"><span>{student.name}</span><span className={student.present ? "text-emerald-700" : "text-rose-700"}>{student.present ? "Present" : "Absent"}</span></li>)}</ul></article>)}</div>}</main>;
}
