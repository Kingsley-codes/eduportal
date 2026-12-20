"use client";

import Link from "next/link";
import { useState } from "react";
import { usePortal } from "@/components/portal-context";
import {
  AssessmentTable,
  type Assessment,
} from "@/components/operations/student-fees";
import {
  Feedback,
  Heading,
  Pagination,
  SessionFields,
  useResource,
  type Catalog,
  type Page,
} from "@/components/operations/shared";
import { secondaryClass } from "@/lib/api";

export default function FeeAssessmentsPage() {
  const { account } = usePortal();
  const allowed = account.role === "finance" || account.role === "superadmin";
  const catalog = useResource<Catalog>(allowed ? "/api/admin/academics" : null);
  const [sessionId, setSessionId] = useState("");
  const [termId, setTermId] = useState("");
  const [page, setPage] = useState(1);
  const query = new URLSearchParams({ sessionId, termId, page: String(page) });
  const assessments = useResource<Page<Assessment>>(
    allowed ? `/api/admin/fees/assessments?${query}` : null,
  );
  if (!allowed) return <Feedback error="Finance access is required." />;
  return (
    <div className="space-y-5">
      <Heading
        title="Student fee assessments"
        action={
          <Link className={secondaryClass} href="/admin/fees">
            Fee structures
          </Link>
        }
      >
        Review the fee schedule applied to each enrolled student when a term
        becomes active.
      </Heading>
      <Feedback
        error={catalog.error || assessments.error}
        loading={catalog.loading || assessments.loading}
        retry={() => {
          catalog.reload();
          assessments.reload();
        }}
      />
      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        {catalog.data && (
          <div className="flex flex-wrap gap-3 p-4">
            <SessionFields
              sessions={catalog.data.sessions}
              sessionId={sessionId}
              termId={termId}
              all
              update={(session, term) => {
                setSessionId(session);
                setTermId(term);
                setPage(1);
              }}
            />
          </div>
        )}
        {assessments.data && (
          <>
            <AssessmentTable items={assessments.data.items} showStudent />
            <Pagination data={assessments.data} update={setPage} />
          </>
        )}
      </section>
    </div>
  );
}
