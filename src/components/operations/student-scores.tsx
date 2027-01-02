"use client";

import { useState } from "react";
import { ResponsiveTable, TableCell } from "./responsive-table";
import { Feedback, useResource } from "./shared";
import { secondaryClass } from "@/lib/api";

type Score = {
  componentId: string;
  subject: string;
  assessment: string;
  kind: "assignment" | "test" | "exam";
  units: number;
  maxUnits: number;
};

export default function StudentScores() {
  const scores = useResource<Score[]>("/api/student/scores");
  const [subject, setSubject] = useState("all");
  const subjects = [...new Set((scores.data ?? []).map((item) => item.subject))].sort((a, b) => a.localeCompare(b));
  const visibleScores = (scores.data ?? []).filter((item) => subject === "all" || item.subject === subject);
  return (
    <section
      className="mb-8 overflow-hidden rounded-xl border border-border bg-surface"
      aria-labelledby="published-scores"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 sm:px-6">
        <div>
          <h2 id="published-scores" className="font-semibold">
            Published scores
          </h2>
          <p className="mt-1 text-sm text-muted">
            Assignment, test and exam marks for the current term.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
        {subjects.length > 0 && <label className="grid gap-1 text-sm font-medium">Filter by subject<select aria-label="Filter published scores by subject" className="min-h-10 rounded-lg border border-border bg-background px-3 text-sm font-normal" value={subject} onChange={(event) => setSubject(event.target.value)}><option value="all">All subjects</option>{subjects.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>}
        <button
          type="button"
          className={secondaryClass}
          onClick={scores.reload}
          disabled={scores.loading}
        >
          Refresh scores
        </button>
        </div>
      </header>
      {(scores.error || scores.loading) && (
        <div className="px-4 py-3 sm:px-6">
          <Feedback
            error={scores.error}
            loading={scores.loading}
            retry={scores.reload}
          />
        </div>
      )}
      {scores.data?.length && visibleScores.length ? (
        <ResponsiveTable label="Published scores">
          <thead role="rowgroup" className="bg-tint">
            <tr role="row">
              <th role="columnheader" scope="col">
                Subject
              </th>
              <th role="columnheader" scope="col">
                Assessment
              </th>
              <th role="columnheader" scope="col">
                Type
              </th>
              <th role="columnheader" scope="col">
                Score
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {visibleScores.map((item) => (
              <tr role="row" key={item.componentId}>
                <th role="rowheader" scope="row" className="font-medium">
                  {item.subject}
                </th>
                <TableCell label="Assessment">{item.assessment}</TableCell>
                <TableCell label="Type" className="capitalize">
                  {item.kind}
                </TableCell>
                <TableCell label="Score" className="font-semibold tabular-nums">
                  {item.units / 100} / {item.maxUnits / 100}
                </TableCell>
              </tr>
            ))}
          </tbody>
        </ResponsiveTable>
      ) : scores.data?.length ? (
        <p className="p-4 text-sm text-muted sm:px-6">No published scores for this subject.</p>
      ) : (
        scores.data && (
          <p className="p-4 text-sm text-muted sm:px-6">
            Your published scores will appear here.
          </p>
        )
      )}
    </section>
  );
}
