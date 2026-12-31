"use client";

import { ResponsiveTable, TableCell } from "@/components/operations/responsive-table";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { usePortal } from "@/components/portal-context";
import Dialog from "@/components/dialog";
import { RecordDetails, RecordRow } from "@/components/operations/record-table";
import StaffStatus from "@/app/admin/staff/staff-status";
import { buttonClass, inputClass, secondaryClass } from "@/lib/api";
import { decimalNaira, naira, parseKobo } from "@/lib/money";
import {
  actionLink,
  Feedback,
  Field,
  formGrid,
  Heading,
  Pagination,
  Select,
  send,
  SessionFields,
  useAction,
  useResource,
  type Catalog,
  type Page,
} from "@/components/operations/shared";

type FeeLine = { name: string; description: string; amountKobo: number; optional?: boolean };
type Fee = {
  _id: string;
  sessionId: string;
  termId: string;
  levelId: string;
  armId?: string;
  departmentId?: string;
  status: "draft" | "submitted" | "approved" | "rejected" | "superseded";
  scopeLabel: string;
  items: FeeLine[];
  totalKobo: number;
  version: number;
  reason?: string;
  reviewedAt?: string;
  replaces?: string;
};
const statuses = ["draft", "submitted", "approved", "rejected", "superseded"];

function canEditTerm(
  catalog: Catalog,
  sessionId: string,
  termId: string,
  revision = false,
) {
  const session = catalog.sessions.find((item) => item._id === sessionId);
  const termIndex =
    session?.terms.findIndex((item) => item._id === termId) ?? -1;
  const term = session?.terms[termIndex];
  if (!session || !term || session.status === "closed") return false;
  const activeIndex =
    sessionId === catalog.school?.activeSessionId
      ? session.terms.findIndex(
          (item) => item._id === catalog.school?.activeTermId,
        )
      : -1;
  if (termIndex === activeIndex) return !revision;
  const date = new Intl.DateTimeFormat("en", {
    timeZone: catalog.school?.timezone ?? "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const today = ["year", "month", "day"]
    .map((key) => date.find((entry) => entry.type === key)?.value)
    .join("-");
  return termIndex > activeIndex && term.end >= today;
}

function FeeEditor({
  catalog,
  source,
  revise,
  close,
  saved,
}: {
  catalog: Catalog;
  source?: Fee;
  revise?: boolean;
  close: () => void;
  saved: (count: number) => void;
}) {
  const action = useAction();
  const [sessionId, setSessionId] = useState(source?.sessionId ?? "");
  const [termId, setTermId] = useState(source?.termId ?? "");
  const [levelIds, setLevelIds] = useState(source ? [source.levelId] : []);
  const [armId, setArmId] = useState(source?.armId ?? "");
  const [departmentId, setDepartmentId] = useState(source?.departmentId ?? "");
  const [lines, setLines] = useState(
    source?.items.map((item, index) => ({
      key: String(index),
      name: item.name,
      description: item.description,
      amount: decimalNaira(item.amountKobo),
      optional: item.optional ?? false,
    })) ?? [{ key: "first", name: "", description: "", amount: "", optional: false }],
  );
  const isRevision = Boolean(revise || source?.replaces);
  const levelId = levelIds.length === 1 ? levelIds[0] : "";
  const level = catalog.levels.find(({ _id }) => _id === levelId);
  const levels = catalog.levels.filter(
    (item) => item.active || item._id === levelId,
  );

  function changeLevels(next: string[]) {
    setLevelIds(next);
    setDepartmentId("");
    setArmId("");
  }

  let total = 0;
  try {
    total = lines.reduce(
      (sum, item) => sum + (item.amount ? parseKobo(item.amount) : 0),
      0,
    );
  } catch {
    /* Invalid values are validated on submit. */
  }
  function change(
    key: string,
    field: "name" | "description" | "amount",
    value: string,
  ) {
    setLines((items) =>
      items.map((item) =>
        item.key === key ? { ...item, [field]: value } : item,
      ),
    );
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void action.run(async () => {
      const existing = source && !revise ? source : undefined;
      await send(
        `/api/admin/fees${existing ? `/${existing._id}` : ""}`,
        existing ? "PATCH" : "POST",
        {
          sessionId,
          termId,
          ...(levelIds.length > 1
            ? { levelIds }
            : { levelId, armId, departmentId }),
          items: lines.map(({ name, description, amount, optional }) => ({
            name,
            description,
            amountKobo: parseKobo(amount),
            optional: optional ?? false,
          })),
          ...(existing ? { version: existing.version } : {}),
          ...(revise && source
            ? { replaces: source._id }
            : source?.replaces
              ? { replaces: source.replaces }
              : {}),
        },
      );
      saved(levelIds.length);
    });
  }
  const canSave = canEditTerm(catalog, sessionId, termId, isRevision);
  return (
    <Dialog label="Fee structure editor" wide onClose={close}>
      <div className="space-y-4 p-5 sm:p-7">
        <h2 className="text-xl font-semibold">
          {revise
            ? "Revise an approved fee"
            : source
              ? "Edit fee structure"
              : "Create fee structure"}
        </h2>
        <form onSubmit={submit} className="space-y-4">
          {isRevision ? (
            <p className="text-sm text-muted">
              Scope · {source?.scopeLabel}. The approved fee remains in effect
              until the revision is approved.
            </p>
          ) : (
            <div className={formGrid}>
              <SessionFields
                sessions={catalog.sessions}
                sessionId={sessionId}
                termId={termId}
                update={(session, term) => {
                  setSessionId(session);
                  setTermId(term);
                }}
                required
              />
              {source ? (
                <Select
                  label="Class level"
                  value={levelId}
                  onChange={(id) => changeLevels(id ? [id] : [])}
                  required
                >
                  <option value="">Select level</option>
                  {levels.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.name}
                      {item.active ? "" : " (inactive)"}
                    </option>
                  ))}
                </Select>
              ) : (
                <fieldset className="space-y-2 rounded-lg border border-border p-3 sm:col-span-2">
                  <legend className="px-2 text-sm font-medium">
                    Class levels
                  </legend>
                  {levels.length ? (
                    <div className="grid gap-2 sm:grid-cols-3">
                      {levels.map(({ _id, name }) => (
                        <label
                          key={_id}
                          className="flex items-center gap-2 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={levelIds.includes(_id)}
                            onChange={(event) =>
                              changeLevels(
                                event.target.checked
                                  ? [...levelIds, _id]
                                  : levelIds.filter((id) => id !== _id),
                              )
                            }
                          />
                          {name}
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted">
                      No active class levels.
                    </p>
                  )}
                  {levelIds.length > 1 && (
                    <p className="text-sm text-muted">
                      A draft will be created for each selected level, covering
                      all class arms and departments.
                    </p>
                  )}
                </fieldset>
              )}
              {level?.usesDepartments && (
                <Select
                  label="Department (optional)"
                  value={departmentId}
                  onChange={(id) => {
                    setDepartmentId(id);
                    if (
                      id &&
                      catalog.arms.find(({ _id }) => _id === armId)
                        ?.departmentId !== id
                    )
                      setArmId("");
                  }}
                >
                  <option value="">All departments</option>
                  {catalog.departments
                    .filter(
                      (item) =>
                        item.levelIds.includes(levelId) &&
                        (item.active || item._id === departmentId),
                    )
                    .map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.name}
                      </option>
                    ))}
                </Select>
              )}
              {level && (
                <Select
                  label="Class arm (optional)"
                  value={armId}
                  onChange={setArmId}
                >
                  <option value="">All class arms</option>
                  {catalog.arms
                    .filter(
                      (item) =>
                        item.active &&
                        item.levelId === levelId &&
                        (!departmentId || item.departmentId === departmentId),
                    )
                    .map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.name}
                      </option>
                    ))}
                </Select>
              )}
            </div>
          )}
          {lines.map((line, index) => (
            <fieldset
              key={line.key}
              className="space-y-3 rounded-lg border border-border p-3"
            >
              <legend className="px-2 font-medium">Fee item {index + 1}</legend>
              <div className={formGrid}>
                <Field
                  label="Item name"
                  value={line.name}
                  maxLength={100}
                  onChange={(event) =>
                    change(line.key, "name", event.target.value)
                  }
                  required
                />
                <Field
                  label="Amount in naira"
                  inputMode="decimal"
                  value={line.amount}
                  onChange={(event) =>
                    change(line.key, "amount", event.target.value)
                  }
                  required
                />
              </div>
              <Field
                label="Description (optional)"
                maxLength={300}
                value={line.description}
                onChange={(event) =>
                  change(line.key, "description", event.target.value)
                }
              />
              <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={line.optional} onChange={(event) => setLines(lines.map((item) => item.key === line.key ? { ...item, optional: event.target.checked } : item))} className="mt-1 size-4 accent-primary" /><span><span className="font-medium">Optional fee</span><span className="mt-0.5 block text-xs text-muted">Students or parents can choose this item when making their first payment.</span></span></label>
              {lines.length > 1 && (
                <button
                  type="button"
                  className={actionLink}
                  onClick={() =>
                    setLines(lines.filter((item) => item.key !== line.key))
                  }
                >
                  Remove item
                </button>
              )}
            </fieldset>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              className={secondaryClass}
              disabled={lines.length >= 50}
              onClick={() =>
                setLines([
                  ...lines,
                  {
                    key: crypto.randomUUID(),
                    name: "",
                    description: "",
                    amount: "",
                    optional: false,
                  },
                ])
              }
            >
              Add item
            </button>
            <p className="font-semibold">
              Total ·{" "}
              {Number.isSafeInteger(total)
                ? naira(total)
                : "Amount exceeds limit"}
            </p>
          </div>
          {termId && !canSave && (
            <p role="status" className="text-sm text-muted">
              {isRevision
                ? "Fee revisions are available before the term is activated."
                : "Choose an upcoming term or the active term to save a fee structure."}
            </p>
          )}
          {termId && termId === catalog.school?.activeTermId && canSave && (
            <p className="text-sm text-muted">
              During the active term, add fees for classes that are missing an
              approved structure.
            </p>
          )}
          <Feedback error={action.error} />
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <button type="button" className={secondaryClass} onClick={close}>
              Cancel
            </button>
            <button
              className={buttonClass}
              disabled={action.busy || !canSave || !levelIds.length}
            >
              {action.busy
                ? "Saving…"
                : levelIds.length > 1
                  ? "Save drafts"
                  : "Save draft"}
            </button>
          </div>
        </form>
      </div>
    </Dialog>
  );
}

function FeeDetails({
  item,
  catalog,
  superAdmin,
  close,
  edit,
  changed,
}: {
  item: Fee;
  catalog: Catalog;
  superAdmin: boolean;
  close: () => void;
  edit: (revision: boolean) => void;
  changed: (message: string) => void;
}) {
  const action = useAction();
  const [decision, setDecision] = useState<"submit" | "approve" | "reject">();
  const [lineDetail, setLineDetail] = useState<FeeLine>();
  const session = catalog.sessions.find(
    (entry) => entry._id === item.sessionId,
  );
  const term = session?.terms.find((entry) => entry._id === item.termId);
  const editable = canEditTerm(
    catalog,
    item.sessionId,
    item.termId,
    Boolean(item.replaces),
  );
  const canRevise = canEditTerm(catalog, item.sessionId, item.termId, true);
  const canReview =
    item.status === "submitted" &&
    superAdmin &&
    canEditTerm(catalog, item.sessionId, item.termId);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (decision)
      void action.run(async () => {
        await send(`/api/admin/fees/${item._id}/${decision}`, "POST", {
          version: item.version,
          ...(decision === "reject" ? { reason: form.get("reason") } : {}),
        });
        changed(
          {
            submit: "Fee submitted for Super Admin review.",
            approve: "Fee structure approved.",
            reject: "Fee structure rejected.",
          }[decision],
        );
      });
  }
  return (
    <Dialog label="Fee structure details" wide onClose={close}>
      <div className="space-y-4 p-5 sm:p-7">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">{item.scopeLabel}</h2>
            <p className="text-sm text-muted">
              {session?.name} · {term?.name}
              {editable ? "" : " · Read-only term"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <StaffStatus status={item.status} />
            <button className={secondaryClass} onClick={close}>
              Close
            </button>
          </div>
        </header>
        <ResponsiveTable label="Fee items" className="rounded-lg border border-border">
          <thead role="rowgroup" className="bg-tint">
            <tr role="row">
              <th role="columnheader" scope="col">Item</th>
              <th role="columnheader" scope="col">Description</th>
              <th role="columnheader" scope="col">Amount</th>
              <th role="columnheader" scope="col">Actions</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {item.items.map((line) => (
              <RecordRow
                key={line.name}
                heading={line.name}
                label={line.name}
                onView={() => setLineDetail(line)}
              >
                <TableCell label="Description">{line.description || "—"}{line.optional && <span className="ml-2 rounded-full bg-tint px-2 py-0.5 text-xs font-semibold text-primary">Optional</span>}</TableCell>
                <TableCell label="Amount">{naira(line.amountKobo)}</TableCell>
              </RecordRow>
            ))}
          </tbody>
        </ResponsiveTable>
        {lineDetail && (
          <RecordDetails
            title={lineDetail.name}
            close={() => setLineDetail(undefined)}
            fields={[
              ["Type", lineDetail.optional ? "Optional" : "Required"],
              ["Amount", naira(lineDetail.amountKobo)],
              ["Description", lineDetail.description || undefined],
            ]}
          />
        )}
        <p className="font-semibold">Total · {naira(item.totalKobo)}</p>
        {item.reason && (
          <p className="text-sm">Rejection reason · {item.reason}</p>
        )}
        {(editable || canReview) && (
          <div className="flex flex-wrap gap-2">
            {editable &&
              (item.status === "draft" || item.status === "rejected") && (
                <button className={secondaryClass} onClick={() => edit(false)}>
                  Edit draft
                </button>
              )}
            {item.status === "approved" && canRevise && (
              <button className={secondaryClass} onClick={() => edit(true)}>
                Create revision
              </button>
            )}
            {item.status === "draft" && editable && (
              <button
                className={secondaryClass}
                onClick={() => setDecision("submit")}
              >
                Submit for review
              </button>
            )}
            {canReview && (
              <>
                {editable && (
                  <button
                    className={secondaryClass}
                    onClick={() => setDecision("approve")}
                  >
                    Approve
                  </button>
                )}
                <button
                  className={secondaryClass}
                  onClick={() => setDecision("reject")}
                >
                  Reject
                </button>
              </>
            )}
          </div>
        )}
        {decision && (
          <form
            onSubmit={submit}
            className="space-y-3 rounded-lg border border-border p-4"
          >
            {decision === "reject" ? (
              <label className="grid gap-2 text-sm font-medium">
                Rejection reason
                <textarea
                  name="reason"
                  className={inputClass}
                  required
                  maxLength={500}
                  rows={3}
                />
              </label>
            ) : (
              <p className="text-sm">
                {decision === "submit"
              ? "Send this draft for finance review."
                  : "Publish the fee structure for the selected term and class scope."}
              </p>
            )}
            <Feedback error={action.error} />
            <button className={buttonClass} disabled={action.busy}>
              {action.busy ? "Saving…" : `Confirm ${decision}`}
            </button>
          </form>
        )}
      </div>
    </Dialog>
  );
}

export default function FeesPage() {
  const { account } = usePortal();
  const allowed = account.role === "finance" || account.role === "superadmin";
  const [session, setSession] = useState("");
  const [term, setTerm] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState("");
  const [detail, setDetail] = useState<Fee>();
  const [editor, setEditor] = useState<{ source?: Fee; revise?: boolean }>();
  const filters = new URLSearchParams({
    page: String(page),
    sessionId: session,
    termId: term,
    status,
  });
  const catalog = useResource<Catalog>(allowed ? "/api/admin/academics" : null);
  const fees = useResource<Page<Fee>>(
    allowed ? `/api/admin/fees?${filters}` : null,
  );
  if (!allowed) return <Feedback error="Finance access is required." />;
  function refresh(message: string) {
    setEditor(undefined);
    setDetail(undefined);
    setNotice(message);
    fees.reload();
  }
  return (
    <div className="space-y-5">
      <Heading
        title="School fees"
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/fees/assessments" className={secondaryClass}>
              Student fee assessments
            </Link>
            <button
              className={buttonClass}
              disabled={!catalog.data}
              onClick={() => setEditor({})}
            >
              Create fee structure
            </button>
          </div>
        }
      >
        Itemize fees by term and class and submit them for approval.
      </Heading>
      <Feedback
        error={catalog.error || fees.error}
        loading={catalog.loading || fees.loading}
        retry={() => {
          catalog.reload();
          fees.reload();
        }}
        notice={notice}
      />
      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="flex flex-wrap items-end gap-3 p-4">
          {catalog.data && (
            <SessionFields
              sessions={catalog.data.sessions}
              sessionId={session}
              termId={term}
              all
              update={(next, selected) => {
                setSession(next);
                setTerm(selected);
                setPage(1);
              }}
            />
          )}
          <Select
            label="Status"
            value={status}
            onChange={(value) => {
              setPage(1);
              setStatus(value);
            }}
          >
            <option value="">All statuses</option>
            {statuses.map((value) => (
              <option value={value} key={value}>
                {value}
              </option>
            ))}
          </Select>
        </div>
        {fees.data && (
          <>
            <ResponsiveTable label="Fee structures">
              <thead role="rowgroup" className="bg-tint">
                <tr role="row">
                  <th role="columnheader" scope="col">Class scope</th>
                  <th role="columnheader" scope="col">Session and term</th>
                  <th role="columnheader" scope="col">Total</th>
                  <th role="columnheader" scope="col">Status</th>
                  <th role="columnheader" scope="col">Actions</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {fees.data.items.map((item) => {
                  const session = catalog.data?.sessions.find(
                    (entry) => entry._id === item.sessionId,
                  );
                  const revise = item.status === "approved";
                  const editable =
                    catalog.data &&
                    canEditTerm(
                      catalog.data,
                      item.sessionId,
                      item.termId,
                      revise || Boolean(item.replaces),
                    );
                  return (
                    <RecordRow
                      key={item._id}
                      heading={item.scopeLabel}
                      label={item.scopeLabel}
                      onView={() => setDetail(item)}
                      actions={
                        editable &&
                        (revise ||
                          item.status === "draft" ||
                          item.status === "rejected")
                          ? [
                              {
                                label: revise
                                  ? "Create revision"
                                  : "Edit draft",
                                run: () =>
                                  setEditor({ source: item, revise }),
                              },
                            ]
                          : []
                      }
                    >
                      <TableCell label="Session and term">
                        {session?.name} ·{" "}
                        {
                          session?.terms.find(
                            (entry) => entry._id === item.termId,
                          )?.name
                        }
                      </TableCell>
                      <TableCell label="Total">{naira(item.totalKobo)}</TableCell>
                      <TableCell label="Status">
                        <StaffStatus status={item.status} />
                      </TableCell>
                    </RecordRow>
                  );
                })}
              </tbody>
            </ResponsiveTable>
            {!fees.data.items.length && (
              <p className="p-4 text-sm text-muted">
                No matching fee structures.
              </p>
            )}
            <Pagination data={fees.data} update={setPage} />
          </>
        )}
      </section>
      {detail && catalog.data && (
        <FeeDetails
          item={detail}
          catalog={catalog.data}
          superAdmin={account.role === "superadmin"}
          close={() => setDetail(undefined)}
          edit={(revise) => {
            setEditor({ source: detail, revise });
            setDetail(undefined);
          }}
          changed={refresh}
        />
      )}
      {editor && catalog.data && (
        <FeeEditor
          catalog={catalog.data}
          source={editor.source}
          revise={editor.revise}
          close={() => setEditor(undefined)}
          saved={(count) =>
            refresh(
              count === 1 ? "Fee draft saved." : `${count} fee drafts saved.`,
            )
          }
        />
      )}
    </div>
  );
}
