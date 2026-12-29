"use client";

import { ResponsiveTable, TableCell } from "@/components/operations/responsive-table";
import { useState } from "react";
import Dialog from "@/components/dialog";
import { Download } from "lucide-react";
import { RecordRow } from "@/components/operations/record-table";
import { usePortal } from "@/components/portal-context";
import { api, secondaryClass } from "@/lib/api";
import {
  Feedback,
  Field,
  Heading,
  Pagination,
  Select,
  useResource,
  type Page,
} from "@/components/operations/shared";

type AuditEvent = {
  _id: string;
  customId: string;
  action: string;
  timestamp: string;
  targetType?: string;
  targetId?: string;
  userId?: string;
  teacher?: {
    firstName: string;
    lastName: string;
    teacherID?: string;
  };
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
  if (event.teacher) return `${event.teacher.firstName} ${event.teacher.lastName}`;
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
                  {event.teacher?.teacherID && ` · ${event.teacher.teacherID}`}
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
                <dd className="break-all font-mono text-xs">
                  {event.customId}
                </dd>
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

const periods = [
  ["today", "Today"],
  ["yesterday", "Yesterday"],
  ["this-week", "This week"],
  ["last-week", "Last week"],
  ["this-month", "This month"],
  ["last-month", "Last month"],
  ["custom", "Custom"],
] as const;

export default function AuditPage() {
  const { account } = usePortal();
  const allowed = account.role === "superadmin";
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    period: "today",
    targetType: "",
    action: "",
    from: "",
    to: "",
  });
  const [selected, setSelected] = useState<string>();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const { period, targetType, action, from, to } = filters;
  const custom = period === "custom";
  const invalidRange = custom && Boolean(from && to && from > to);
  const query = new URLSearchParams({
    period,
    targetType,
    action,
    page: String(page),
    ...(custom ? { from, to } : {}),
  });
  const options = useResource<{ actions: string[]; records: string[] }>(
    allowed ? "/api/admin/audit/filters" : null,
  );
  const events = useResource<Page<AuditEvent>>(
    allowed && !invalidRange ? `/api/admin/audit?${query}` : null,
  );
  function setFilter(key: keyof typeof filters, value: string) {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  }
  async function exportAudit() {
    setExporting(true);
    setExportError("");
    try {
      const all: AuditEvent[] = [];
      let pageNumber = 1;
      let total = 0;
      do {
        const params = new URLSearchParams({ period, targetType, action, page: String(pageNumber), ...(custom ? { from, to } : {}) });
        const result = await api<Page<AuditEvent>>(`/api/admin/audit?${params}`);
        all.push(...result.items);
        total = result.total;
        pageNumber += 1;
      } while (all.length < total && pageNumber <= 100000);
      const quote = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
      const rows = [["Event ID", "Action", "Actor", "Record type", "Record ID", "Timestamp UTC"], ...all.map((event) => [event.customId, event.action, actor(event), event.targetType, event.targetId, event.timestamp])];
      const csv = rows.map((row) => row.map(quote).join(",")).join("\r\n");
      const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `eduportal-audit-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setExportError((error as Error).message);
    } finally {
      setExporting(false);
    }
  }
  if (!allowed) return <Feedback error="Super Admin access is required." />;
  return (
    <div className="space-y-5">
      <Heading title="Audit logs" action={<button type="button" className={secondaryClass} onClick={() => void exportAudit()} disabled={exporting || events.loading || invalidRange}><Download size={16} />{exporting ? "Preparing export…" : "Export CSV"}</button>}>
        Review account, admissions, academic and fee activity.
      </Heading>
      <Feedback
        error={
          invalidRange
            ? "The end date must be on or after the start date."
            : events.error
        }
        loading={events.loading}
        retry={events.reload}
      />
      <Feedback error={exportError} />
      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="flex flex-wrap items-end gap-3 p-4">
          <Select
            label="Period"
            value={period}
            onChange={(value) => setFilter("period", value)}
          >
            {periods.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Select
            label="Record"
            value={targetType}
            onChange={(value) => setFilter("targetType", value)}
            disabled={!options.data}
          >
            <option value="">All records</option>
            {options.data?.records.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
          <Select
            label="Action"
            value={action}
            onChange={(value) => setFilter("action", value)}
            disabled={!options.data}
          >
            <option value="">All actions</option>
            {options.data?.actions.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
          {custom && (
            <>
              <Field
                label="From (UTC)"
                type="date"
                value={from}
                onChange={(event) => setFilter("from", event.target.value)}
              />
              <Field
                label="Through (UTC)"
                type="date"
                value={to}
                onChange={(event) => setFilter("to", event.target.value)}
              />
            </>
          )}
        </div>
        <Feedback error={options.error} retry={options.reload} />
        {events.data && (
          <>
            <ResponsiveTable label="Audit events">
              <thead role="rowgroup" className="bg-tint">
                <tr role="row">
                  <th role="columnheader" scope="col">Event ID</th>
                  <th role="columnheader" scope="col">Action</th>
                  <th role="columnheader" scope="col">Actor</th>
                  <th role="columnheader" scope="col">Record</th>
                  <th role="columnheader" scope="col">Date and time</th>
                  <th role="columnheader" scope="col">Actions</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {events.data.items.map((event) => (
                  <RecordRow
                    key={event._id}
                    id={event.customId}
                    label={event.action}
                    onView={() => setSelected(event._id)}
                  >
                    <TableCell label="Action" className="font-medium capitalize">{event.action}</TableCell>
                    <TableCell label="Actor">{actor(event)}</TableCell>
                    <TableCell label="Record">{event.targetType ?? "—"}</TableCell>
                    <TableCell label="Date and time">
                      <DateTime timestamp={event.timestamp} />
                    </TableCell>
                  </RecordRow>
                ))}
              </tbody>
            </ResponsiveTable>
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
