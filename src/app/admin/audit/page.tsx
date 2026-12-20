"use client";

import { useState } from "react";
import Dialog from "@/components/dialog";
import {
  RecordRow,
  recordReference,
} from "@/components/operations/record-table";
import { usePortal } from "@/components/portal-context";
import { secondaryClass } from "@/lib/api";
import {
  Feedback,
  Field,
  Heading,
  Pagination,
  tableClass,
  useResource,
  type Page,
} from "@/components/operations/shared";

type AuditEvent = {
  _id: string;
  action: string;
  timestamp: string;
  targetType?: string;
  targetId?: string;
  userId?: string;
  admin?: {
    _id: string;
    firstName: string;
    lastName: string;
    adminID?: string;
  } | null;
  details?: Record<string, unknown>;
};

function actor(event: AuditEvent) {
  if (event.admin) return `${event.admin.firstName} ${event.admin.lastName}`;
  if (event.userId) return "Account holder";
  return "System";
}

function DateTime({ timestamp }: { timestamp: string }) {
  return (
    <time dateTime={timestamp}>
      {timestamp.slice(0, 10)} {timestamp.slice(11, 19)} UTC
    </time>
  );
}

function EventDetail({ id, close }: { id: string; close: () => void }) {
  const resource = useResource<AuditEvent>(`/api/admin/audit/${id}`);
  const event = resource.data;
  const { before, after, ...metadata } = event?.details ?? {};
  return (
    <Dialog label="Audit event details" wide onClose={close}>
      <div className="space-y-5 p-5 sm:p-7">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="text-xl font-semibold capitalize">
            {event?.action ?? "Audit event"}
          </h2>
          <button className={secondaryClass} onClick={close}>
            Close
          </button>
        </header>
        <Feedback
          error={resource.error}
          loading={resource.loading}
          retry={resource.reload}
        />
        {event && (
          <>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted">Actor</dt>
                <dd>
                  {actor(event)}
                  {event.admin?.adminID && ` · ${event.admin.adminID}`}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Recorded at</dt>
                <dd>
                  <DateTime timestamp={event.timestamp} />
                </dd>
              </div>
              <div>
                <dt className="text-muted">Record</dt>
                <dd>{event.targetType ?? "—"}</dd>
                <dd className="break-all font-mono text-xs">
                  {event.targetId}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Event ID</dt>
                <dd className="break-all font-mono text-xs">{event._id}</dd>
              </div>
            </dl>
            {(before !== undefined || after !== undefined) && (
              <div className="grid gap-3 md:grid-cols-2">
                {(
                  [
                    ["Before", before],
                    ["After", after],
                  ] as const
                ).map(([label, value]) => (
                  <section key={label} className="min-w-0 space-y-2">
                    <h3 className="font-semibold">{label}</h3>
                    <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-border bg-tint p-3 text-xs">
                      {JSON.stringify(value ?? null, null, 2)}
                    </pre>
                  </section>
                ))}
              </div>
            )}
            {Object.keys(metadata).length > 0 && (
              <section className="space-y-2">
                <h3 className="font-semibold">Event information</h3>
                <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-border bg-tint p-3 text-xs">
                  {JSON.stringify(metadata, null, 2)}
                </pre>
              </section>
            )}
            {!event.details && (
              <p className="text-sm text-muted">
                This event has no additional recorded details.
              </p>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}

export default function AuditPage() {
  const { account } = usePortal();
  const allowed = account.role === "superadmin";
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string>();
  const query = new URLSearchParams({ ...filters, page: String(page) });
  const events = useResource<Page<AuditEvent>>(
    allowed ? `/api/admin/audit?${query}` : null,
  );
  if (!allowed) return <Feedback error="Super Admin access is required." />;
  return (
    <div className="space-y-5">
      <Heading title="Audit logs">
        Review account, admissions, academic and fee activity.
      </Heading>
      <Feedback
        error={events.error}
        loading={events.loading}
        retry={events.reload}
      />
      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        <form
          className="flex flex-wrap items-end gap-3 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            setFilters(
              Object.fromEntries(
                [...new FormData(event.currentTarget)].map(([key, value]) => [
                  key,
                  String(value).trim(),
                ]),
              ),
            );
            setPage(1);
          }}
        >
          <Field
            label="Action, actor or record type"
            name="q"
            maxLength={100}
            type="search"
          />
          <Field label="From (UTC)" name="from" type="date" />
          <Field label="Through (UTC)" name="to" type="date" />
          <Field label="Record ID" name="target" maxLength={24} />
          <button className={secondaryClass}>Apply filters</button>
        </form>
        {events.data && (
          <>
            <div className="overflow-x-auto">
              <table className={tableClass}>
                <thead className="bg-tint">
                  <tr>
                    <th>Event ID</th>
                    <th>Action</th>
                    <th>Actor</th>
                    <th>Record</th>
                    <th>Date and time</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {events.data.items.map((event) => (
                    <RecordRow
                      key={event._id}
                      id={recordReference("AUD", event._id)}
                      label={event.action}
                      onView={() => setSelected(event._id)}
                    >
                      <td className="font-medium capitalize">{event.action}</td>
                      <td>{actor(event)}</td>
                      <td>{event.targetType ?? "—"}</td>
                      <td>
                        <DateTime timestamp={event.timestamp} />
                      </td>
                    </RecordRow>
                  ))}
                </tbody>
              </table>
            </div>
            {!events.data.items.length && (
              <p className="p-4 text-sm text-muted">
                No matching audit events.
              </p>
            )}
            <Pagination data={events.data} update={setPage} />
          </>
        )}
      </section>
      {selected && (
        <EventDetail id={selected} close={() => setSelected(undefined)} />
      )}
    </div>
  );
}
