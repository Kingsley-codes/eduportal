"use client";

import { useState, type FormEvent } from "react";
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
import { buttonClass, secondaryClass } from "@/lib/api";

function Review({ report, changed }: { report: Report; changed: () => void }) {
  const action = useAction();
  const [returning, setReturning] = useState(false);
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
