"use client";

import { useState } from "react";
import { Download, Printer, X } from "lucide-react";
import { usePortal } from "@/components/portal-context";
import { Feedback, useResource } from "@/components/operations/shared";

type Subject = { name: string; total: number; grade: string; components?: {label: string; units: number; maxUnits: number}[]; average?: number; position?: number };
type Snapshot = { className?: string; average?: number; position?: number; promotion?: string | null; subjects?: Subject[]; attendance?: { subjectId: string | null; present: number; absent: number }[] };
type PreviousVersion = { snapshot?: Snapshot; comment?: string; principalComment?: string; changedAt: string; reason: string; version?: number };
type Card = { termId: string; snapshot?: Snapshot; updatedAt?: string; comment?: string; principalComment?: string; history?: PreviousVersion[] };
type Template = { template: "formal" | "editorial"; fields: string[] };
type Props = { student: string; identifier?: string; className?: string; reports: Card[] };
const defaultFields = ["subjects", "grades", "positions", "overallPosition", "attendance", "teacherComment", "principalComment", "promotion"];

export default function ReportCards({ student, identifier, className, reports }: Props) {
  const { school } = usePortal();
  const { category } = usePortal();
  const template = useResource<Template>(`/api/${category}/report-template`);
  const fields = template.data?.fields ?? defaultFields;
  const editorial = template.data?.template === "editorial";
  const [active, setActive] = useState<(Props["reports"][number] & { versionLabel?: string })>();
  function print() {
    window.setTimeout(() => window.print(), 80);
  }
  return <>
    <div className="space-y-3">
      {reports.map((report) => <article key={report.termId} className="rounded-xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-muted">Published report</p><h3 className="mt-1 font-semibold">Term record · {report.termId.slice(-6)}</h3><p className="mt-1 text-sm text-muted">Average {(report.snapshot?.average == null ? undefined : (report.snapshot.average / 100).toFixed(1)) ?? "—"}{report.snapshot?.promotion ? " · " + report.snapshot.promotion : ""}</p></div><button className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-tint" onClick={() => setActive({ ...report, versionLabel: "Current published version" })}><Download size={16} />Open report card</button></div>
        {report.history?.length ? <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3"><span className="mr-1 text-xs font-semibold text-muted">Previous versions</span>{report.history.map((version, index) => <button key={version.version ?? index} className="min-h-9 rounded-lg border border-border px-3 text-xs font-semibold hover:bg-tint" onClick={() => setActive({ ...report, ...version, versionLabel: "Archived version " + (version.version ?? index + 1) })}>Version {version.version ?? index + 1}</button>)}</div> : null}
      </article>)}
    </div>
    {active && <div className="fixed inset-0 z-[100] overflow-y-auto bg-black/50 p-3 sm:p-8" role="dialog" aria-modal="true" aria-label="Published report card">
      <div className="mx-auto max-w-4xl rounded-2xl bg-background shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 print:hidden"><div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Official school record</p><h2 className="mt-1 text-lg font-semibold">Report card preview</h2></div><div className="flex gap-2"><button className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-tint" onClick={print}><Printer size={16} />Print / save PDF</button><button aria-label="Close report" className="grid size-10 place-items-center rounded-lg border border-border hover:bg-tint" onClick={() => setActive(undefined)}><X size={18} /></button></div></div>
        <article id="report-print" className={`report-print p-6 sm:p-10 ${editorial ? "bg-tint/30" : ""}`}>
          <Feedback error={template.error} loading={template.loading} retry={template.reload} />
          <header className={`flex items-center gap-4 pb-6 ${editorial ? "border-l-4 border-primary bg-tint px-5 py-4" : "border-b-2 border-primary"}`}>
            {/* School logos are user-configured HTTPS URLs and are printed directly from their source. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {school?.logoUrl && <img src={school.logoUrl} alt="School logo" className="size-16 object-contain" />}
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[.2em] text-primary">Academic report</p>
              <h1 className="mt-1 text-2xl font-bold">{school?.name ?? "School"}</h1>
              {school?.motto && <p className="mt-1 text-sm text-muted">{school.motto}</p>}
            </div>
          </header>
          <div className="mt-7 flex flex-wrap justify-between gap-5"><div><h2 className="text-xl font-bold">{student}</h2><p className="mt-1 text-sm text-muted">{identifier ? "Student ID " + identifier : "Student"}{(active.snapshot?.className ?? className) ? " · " + (active.snapshot?.className ?? className) : ""}</p></div><div className="text-right"><p className="text-xs uppercase tracking-wider text-muted">Term record</p><p className="mt-1 font-semibold">{active.termId.slice(-8)}</p><p className="mt-1 text-xs text-primary">{active.versionLabel ?? "Published version"}</p></div></div>
          <div className="mt-7 grid gap-3 sm:grid-cols-4">{(fields.includes("subjects") || fields.includes("grades") || fields.includes("positions")) && <div className="rounded-xl border border-border bg-surface p-4"><p className="text-xs text-muted">Term average</p><p className="mt-1 text-2xl font-bold">{(active.snapshot?.average == null ? undefined : (active.snapshot.average / 100).toFixed(1)) ?? "—"}<span className="ml-1 text-sm font-medium text-muted">/ 100</span></p></div>}{fields.includes("overallPosition") && <div className="rounded-xl border border-border bg-surface p-4"><p className="text-xs text-muted">Overall class position</p><p className="mt-1 text-2xl font-bold">{active.snapshot?.position ?? "—"}</p></div>}{fields.includes("promotion") && <div className="rounded-xl border border-border bg-surface p-4"><p className="text-xs text-muted">Promotion outcome</p><p className="mt-1 text-lg font-bold capitalize">{active.snapshot?.promotion ?? "—"}</p></div>}{fields.includes("subjects") && <div className="rounded-xl border border-border bg-surface p-4"><p className="text-xs text-muted">Subjects recorded</p><p className="mt-1 text-2xl font-bold">{active.snapshot?.subjects?.length ?? 0}</p></div>}</div>
          {fields.includes("subjects") && <section className="mt-8"><h3 className="mb-3 text-sm font-bold uppercase tracking-wider">Subject results</h3><div className="overflow-hidden rounded-xl border border-border"><table className="w-full text-left text-sm"><thead className="bg-tint text-xs uppercase tracking-wide"><tr><th className="px-4 py-3">Subject</th><th className="px-4 py-3">Component marks</th><th className="px-4 py-3">Class average</th><th className="px-4 py-3">Score</th>{fields.includes("grades") && <th className="px-4 py-3">Grade</th>}{fields.includes("positions") && <th className="px-4 py-3">Position</th>}</tr></thead><tbody>{active.snapshot?.subjects?.map((subject) => <tr key={subject.name} className="border-t border-border"><td className="px-4 py-3 font-medium">{subject.name}</td><td className="px-4 py-3">{subject.components?.map((c, i) => <div key={i}>{c.label} {c.units / 100}/{c.maxUnits / 100}</div>)}</td><td className="px-4 py-3">{(subject.average == null ? undefined : (subject.average / 100).toFixed(1)) ?? "—"}</td><td className="px-4 py-3">{subject.total / 100}</td>{fields.includes("grades") && <td className="px-4 py-3">{subject.grade}</td>}{fields.includes("positions") && <td className="px-4 py-3">{subject.position ?? "—"}</td>}</tr>)}</tbody></table></div></section>}
          {fields.includes("attendance") && active.snapshot?.attendance && <section className="mt-7"><h3 className="mb-3 text-sm font-bold uppercase tracking-wider">Attendance</h3><div className="grid gap-3 sm:grid-cols-2">{active.snapshot.attendance.map((item) => <div key={item.subjectId ?? "class"} className="rounded-lg border border-border bg-surface p-3 text-sm"><span className="font-medium">{item.subjectId ? "Subject attendance" : "Class attendance"}</span><span className="float-right text-muted">{item.present} present · {item.absent} absent</span></div>)}</div></section>}
          {fields.includes("teacherComment") && active.comment && <section className="mt-7"><h3 className="text-xs font-bold uppercase tracking-wider text-muted">Class teacher comment</h3><p className="mt-2 whitespace-pre-wrap rounded-lg border border-border bg-surface p-4 text-sm leading-6">{active.comment}</p></section>}
          {fields.includes("principalComment") && active.principalComment && <section className="mt-4"><h3 className="text-xs font-bold uppercase tracking-wider text-muted">Principal comment</h3><p className="mt-2 whitespace-pre-wrap rounded-lg border border-border bg-surface p-4 text-sm leading-6">{active.principalComment}</p></section>}
          <footer className="mt-10 border-t border-border pt-4 text-xs text-muted"><p>{school?.contactEmail ?? ""}{school?.contactPhone ? " · " + school.contactPhone : ""}</p><p className="mt-1">This report reflects the published academic record available to this account.</p></footer>
        </article>
      </div>
    </div>}
  </>;
}

