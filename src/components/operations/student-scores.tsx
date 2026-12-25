"use client";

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
        <button
          type="button"
          className={secondaryClass}
          onClick={scores.reload}
          disabled={scores.loading}
        >
          Refresh scores
        </button>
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
      {scores.data?.length ? (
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
            {scores.data.map((item) => (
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
