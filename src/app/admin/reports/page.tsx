"use client";

import { useState, type FormEvent } from "react";
import Dialog from "@/components/dialog";
import { usePortal } from "@/components/portal-context";
import {
  ReportSummary,
  type Report,
} from "@/components/operations/report-summary";
import {
  Feedback,
  Field,
  Heading,
  Pagination,
  panel,
  send,
  useAction,
  useResource,
  type Page,
} from "@/components/operations/shared";
import { buttonClass, inputClass, secondaryClass } from "@/lib/api";

function Review({ report, changed }: { report: Report; changed: () => void }) {
  const action = useAction();
  const [returning, setReturning] = useState(false);
  const [revisionOpen, setRevisionOpen] = useState(false);
  function update(decision: string, reason?: FormDataEntryValue | null) {
    void action.run(async () => {
      await send(`/api/admin/reports/${report._id}`, "PATCH", {
        decision,
        reason,
        version: report.version,
      });
      changed();
    });
  }
  return (
    <article className={`${panel} space-y-3`}>
      <p className="text-sm font-medium capitalize text-primary">
        {report.status}
      </p>
      <ReportSummary data={report.snapshot} />
      <p className="whitespace-pre-wrap text-sm">{report.comment}</p>
      {report.principalComment && <p className="rounded-lg border border-primary/20 bg-tint p-3 text-sm"><span className="block text-xs font-semibold uppercase tracking-wide text-primary">Principal comment</span><span className="mt-1 block whitespace-pre-wrap">{report.principalComment}</span></p>}
      {report.reviewNote && (
        <p className="rounded-lg bg-tint p-3 text-sm">
          Reviewer feedback · {report.reviewNote}
        </p>
      )}
      {(report.status === "submitted" || report.status === "approved") && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={secondaryClass}
            onClick={() => setReturning(!returning)}
            disabled={action.busy}
          >
            Return for changes
          </button>
          {report.status === "submitted" ? (
            <button
              className={buttonClass}
              disabled={action.busy}
              onClick={() => update("approve")}
            >
              Approve
            </button>
          ) : (
            <button
              className={buttonClass}
              disabled={action.busy}
              onClick={() => {
                if (window.confirm("Publish this report and lock its scores?"))
                  update("publish");
              }}
            >
              Publish report
            </button>
          )}
        </div>
      )}
      {report.status === "published" && report.pendingRevision && <section className="space-y-3 rounded-xl border border-amber-400/50 bg-amber-50/60 p-4 dark:bg-amber-950/20"><div><p className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">Score correction awaiting republication</p><p className="mt-1 text-sm">The published report remains available until this revised version is confirmed.</p></div><ReportSummary data={report.pendingRevision.snapshot} /><p className="rounded-lg bg-surface p-3 text-sm">Correction reason: {report.pendingRevision.reason}</p><button type="button" className={buttonClass} disabled={action.busy} onClick={() => setRevisionOpen(true)}>Review and publish revised report</button></section>}
      {returning && (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            update("return", new FormData(event.currentTarget).get("reason"));
          }}
        >
          <Field
            name="reason"
            label="Return reason"
            required
            maxLength={1000}
          />
          <button className={buttonClass} disabled={action.busy}>
            Confirm return
          </button>
        </form>
      )}
      <Feedback error={action.error} />
      {revisionOpen && report.pendingRevision && <Dialog label="Publish corrected report" onClose={() => { if (!action.busy) setRevisionOpen(false); }}><div className="space-y-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Versioned report correction</p><h3 className="mt-1 text-xl font-semibold">Publish the revised report?</h3><p className="mt-2 text-sm text-muted">The previous published snapshot will be retained in report history. This revision becomes the current report for subsequent eligible reads.</p></div><ReportSummary data={report.pendingRevision.snapshot} /><Feedback error={action.error} /><div className="flex justify-end gap-2"><button type="button" className={secondaryClass} disabled={action.busy} onClick={() => setRevisionOpen(false)}>Keep current report</button><button type="button" className={buttonClass} disabled={action.busy} onClick={() => void action.run(async () => { await send(`/api/admin/reports/${report._id}/revision/publish`, "POST", { version: report.version, reason: report.pendingRevision?.reason }); setRevisionOpen(false); changed(); })}>{action.busy ? "Publishing…" : "Confirm revised publication"}</button></div></div></Dialog>}
    </article>
  );
}

type GradingScale = {
  version: number;
  bands: { minimum: number; label: string }[];
};

function GradeForm({
  scale,
  reload,
}: {
  scale: GradingScale | null;
  reload: () => void;
}) {
  const action = useAction();
  const [rows, setRows] = useState(
    () =>
      scale?.bands.map((item) => ({
        key: String(item.minimum),
        minimum: String(item.minimum / 100),
        label: item.label,
      })) ?? [{ key: "first", minimum: "0", label: "" }],
  );
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void action.run(async () => {
      await send("/api/admin/grading-scale", "PATCH", {
        version: scale?.version ?? 0,
        bands: rows.map(({ minimum, label }) => ({ minimum, label })),
      });
      reload();
    });
  }
  return (
    <form className="mt-3 space-y-3" onSubmit={submit}>
      <p className="text-sm text-muted">
        Each grade applies from its minimum score until the next threshold.
        Include a threshold of 0.
      </p>
      {rows.map((row) => (
        <div
          key={row.key}
          className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto]"
        >
          <Field
            label="Grade"
            value={row.label}
            required
            maxLength={20}
            onChange={(event) =>
              setRows(
                rows.map((item) =>
                  item.key === row.key
                    ? { ...item, label: event.target.value }
                    : item,
                ),
              )
            }
          />
          <Field
            label="Minimum percentage"
            type="number"
            value={row.minimum}
            required
            min="0"
            max="100"
            step=".01"
            onChange={(event) =>
              setRows(
                rows.map((item) =>
                  item.key === row.key
                    ? { ...item, minimum: event.target.value }
                    : item,
                ),
              )
            }
          />
          <button
            className={secondaryClass}
            type="button"
            disabled={rows.length < 2}
            onClick={() => setRows(rows.filter(({ key }) => key !== row.key))}
          >
            Remove
          </button>
        </div>
      ))}
      <Feedback error={action.error} />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={secondaryClass}
          disabled={rows.length >= 20}
          onClick={() =>
            setRows([
              ...rows,
              { key: crypto.randomUUID(), minimum: "", label: "" },
            ])
          }
        >
          Add grade
        </button>
        <button className={buttonClass} disabled={action.busy}>
          Save grading scale
        </button>
      </div>
    </form>
  );
}

type TemplateSettings = { template: "formal" | "editorial"; fields: string[] };
const reportFieldOptions = [
  ["subjects", "Subject results", "The student’s term results by subject"],
  ["grades", "Grades", "Grade labels beside each score"],
  ["positions", "Subject positions", "Position within each subject cohort"],
  ["overallPosition", "Overall class position", "Rank by total scores across all subjects offered"],
  ["attendance", "Attendance", "Class and subject register totals"],
  ["teacherComment", "Class teacher comment", "Teacher’s narrative comment"],
  ["principalComment", "Principal comment", "Super Admin’s principal comment"],
  ["promotion", "Promotion outcome", "Promoted or repeat decision"],
] as const;

function TemplateEditor({ settings, reload }: { settings: TemplateSettings; reload: () => void }) {
  const [layout, setLayout] = useState(settings.template);
  const [fields, setFields] = useState(settings.fields);
  const action = useAction();
  function toggle(key: string) {
    setFields((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key]);
  }
  return <form className="mt-4 space-y-5" onSubmit={(event) => { event.preventDefault(); void action.run(async () => { await send("/api/admin/report-template", "PATCH", { template: layout, fields }); reload(); }); }}>
    <div className="grid gap-3 sm:grid-cols-2">
      {(["formal", "editorial"] as const).map((value) => <button type="button" key={value} aria-pressed={layout === value} onClick={() => setLayout(value)} className={`rounded-xl border p-4 text-left transition ${layout === value ? "border-primary bg-tint ring-1 ring-primary" : "border-border bg-surface hover:border-primary/50"}`}><span className="block text-xs font-semibold uppercase tracking-wider text-primary">{value === "formal" ? "Layout 01" : "Layout 02"}</span><span className="mt-1 block font-semibold">{value === "formal" ? "Formal record" : "Editorial report"}</span><span className="mt-1 block text-xs leading-5 text-muted">{value === "formal" ? "Structured header, clear sections and a traditional results table." : "A prominent identity panel with a more contemporary report hierarchy."}</span><div className={`mt-4 rounded-lg border border-slate-200 bg-white p-3 text-slate-900 ${value === "editorial" ? "border-l-4 border-l-violet-600 bg-violet-50" : ""}`}><div className="flex items-center justify-between border-b border-slate-200 pb-2"><span className="text-[9px] font-bold uppercase tracking-widest text-violet-700">Academic report</span><span className="text-[8px] text-slate-500">2025 / 2026 · Term 1</span></div><div className="mt-3 flex items-center justify-between"><div><div className="text-[10px] font-bold">Amara Okafor</div><div className="mt-1 text-[8px] text-slate-500">JSS 2 · Student ID 02481</div></div><div className="rounded bg-violet-100 px-2 py-1 text-right"><div className="text-[7px] uppercase text-slate-500">Class position</div><div className="text-[10px] font-bold">3rd of 28</div></div></div><div className="mt-3 grid grid-cols-3 gap-1 text-center text-[8px]"><div className="rounded bg-slate-100 p-1.5"><span className="block text-slate-500">Average</span><b>82.4</b></div><div className="rounded bg-slate-100 p-1.5"><span className="block text-slate-500">Total score</span><b>577</b></div><div className="rounded bg-slate-100 p-1.5"><span className="block text-slate-500">Subjects</span><b>7</b></div></div><div className="mt-3 space-y-1">{["English language", "Mathematics", "Basic science"].map((subject, index) => <div key={subject} className="flex justify-between border-b border-slate-100 py-1 text-[8px]"><span>{subject}</span><span className="font-semibold">{[88, 84, 79][index]} <span className="text-slate-400">{["1st", "3rd", "5th"][index]}</span></span></div>)}</div></div></button>)}
    </div>
    <fieldset><legend className="text-sm font-semibold">Report sections</legend><p className="mt-1 text-xs text-muted">Choose which available sections appear in the report preview and printed PDF.</p><div className="mt-3 grid gap-2 sm:grid-cols-2">{reportFieldOptions.map(([key, title, description]) => <label key={key} className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 hover:bg-tint/40"><input type="checkbox" checked={fields.includes(key)} onChange={() => toggle(key)} className="mt-1 size-4 accent-primary" /><span><span className="block text-sm font-semibold">{title}</span><span className="mt-0.5 block text-xs leading-5 text-muted">{description}</span></span></label>)}</div></fieldset>
    <Feedback error={action.error} />
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><p className="text-xs text-muted">Changes apply to future report previews and downloads. Published academic snapshots remain unchanged.</p><button className={buttonClass} disabled={action.busy || fields.length === 0}>{action.busy ? "Saving template…" : "Save report template"}</button></div>
  </form>;
}

function PrincipalComments({ reports, reload }: { reports: Report[]; reload: () => void }) {
  const { account } = usePortal();
  const eligible = reports.filter((report) => report.status === "submitted" || report.status === "approved");
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const action = useAction();
  if (account.role !== "superadmin") return null;
  function toggle(id: string) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }
  return <section className={`${panel} space-y-4`}><header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Super Admin · Principal function</p><h2 className="mt-1 text-lg font-semibold">Principal comments</h2><p className="mt-1 text-sm text-muted">Write one report comment, or apply the same comment to a selected group before publication.</p></div><span className="rounded-full bg-tint px-3 py-1 text-xs font-semibold text-primary">{selected.length} selected</span></header>{eligible.length ? <><div className="flex flex-wrap gap-2"><button type="button" className={secondaryClass} onClick={() => setSelected(selected.length === eligible.length ? [] : eligible.map((report) => report._id))}>{selected.length === eligible.length ? "Clear selection" : "Select all ready reports on this page"}</button><span className="self-center text-xs text-muted">Only submitted or approved reports can be changed here.</span></div><div className="max-h-64 divide-y divide-border overflow-y-auto rounded-xl border border-border">{eligible.map((report) => <label key={report._id} className="flex cursor-pointer items-start gap-3 p-3 hover:bg-tint/40"><input type="checkbox" checked={selected.includes(report._id)} onChange={() => toggle(report._id)} className="mt-1 size-4 accent-primary" /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{report.snapshot?.name ?? "Student report"}</span><span className="mt-0.5 block text-xs text-muted">{report.snapshot?.admissionNumber} · {report.snapshot?.className} · {report.status}</span></span>{report.principalComment && <span className="text-xs font-medium text-primary">Comment saved</span>}</label>)}</div><form className="space-y-3" onSubmit={(event) => { event.preventDefault(); const form = event.currentTarget; const comment = String(new FormData(form).get("comment") ?? "").trim(); setNotice(""); void action.run(async () => { const result = await send<{ updated: number }>("/api/admin/reports/principal-comments", "POST", { reportIds: selected, comment }); setNotice(`Principal comment saved to ${result.updated} report${result.updated === 1 ? "" : "s"}.`); setSelected([]); form.reset(); reload(); }); }}><label className="grid gap-1.5 text-sm font-medium">Principal comment<textarea className={`${inputClass} min-h-24 resize-y`} name="comment" maxLength={2000} required placeholder="Write an individual comment or a shared comment for the selected reports." /></label><Feedback error={action.error} notice={notice} /><div className="flex justify-end"><button className={buttonClass} disabled={action.busy || selected.length === 0}>{action.busy ? "Saving comments…" : selected.length === 1 ? "Save individual comment" : "Save comment to selected reports"}</button></div></form></> : <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted">No submitted or approved reports are available for a principal comment.</p>}</section>;
}

export default function AdminReports() {
  const { account } = usePortal();
  const allowed = account.role === "superadmin" || account.role === "records";
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const reports = useResource<Page<Report>>(
    allowed ? `/api/admin/reports?page=${page}&pageSize=${pageSize}` : null,
    true,
  );
  const scale = useResource<GradingScale | null>(
    allowed ? "/api/admin/grading-scale" : null,
  );
  const template = useResource<TemplateSettings>(allowed ? "/api/admin/report-template" : null);
  if (!allowed) return <Feedback error="Records access is required." />;
  return (
    <div className="space-y-5">
      <Heading title="Report cards">
        Review reports submitted by class teachers.
      </Heading>
      <details className={panel}>
        <summary className="cursor-pointer font-semibold">
          School grading scale
        </summary>
        <Feedback
          error={scale.error}
          loading={scale.loading}
          retry={scale.reload}
        />
        {scale.data !== undefined && (
          <GradeForm
            key={scale.data?.version ?? 0}
            scale={scale.data}
            reload={scale.reload}
          />
        )}
      </details>
      <details className={panel} open><summary className="cursor-pointer font-semibold">Report card templates</summary><p className="mt-2 text-sm text-muted">Choose a predefined layout and control which existing report fields appear.</p><Feedback error={template.error} loading={template.loading} retry={template.reload} />{template.data && <TemplateEditor key={`${template.data.template}/${template.data.fields.join("|")}`} settings={template.data} reload={template.reload} />}</details>
      {reports.data && <PrincipalComments reports={reports.data.items} reload={reports.reload} />}
      <Feedback
        error={reports.error}
        loading={reports.loading}
        retry={reports.reload}
      />
      {reports.data?.items.map((item) => (
        <Review
          key={`${item._id}-${item.version}`}
          report={item}
          changed={reports.reload}
        />
      ))}
      {reports.data?.items.length === 0 && (
        <p className={panel}>No reports have been submitted.</p>
      )}
      {reports.data && <Pagination data={reports.data} update={setPage} pageSize={pageSize} changePageSize={(value) => { setPageSize(value); setPage(1); }} />}
    </div>
  );
}
