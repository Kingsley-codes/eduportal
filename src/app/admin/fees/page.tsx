"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { usePortal } from "@/components/portal-context";
import Dialog from "@/components/dialog";
import {
  RecordDetails,
  RecordRow,
  recordReference,
} from "@/components/operations/record-table";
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
  PlacementFields,
  Select,
  send,
  SessionFields,
  tableClass,
  useAction,
  useResource,
  type Catalog,
  type Page,
} from "@/components/operations/shared";

type FeeLine = { name: string; description: string; amountKobo: number };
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
  saved: () => void;
}) {
  const action = useAction();
  const [sessionId, setSessionId] = useState(source?.sessionId ?? "");
  const [termId, setTermId] = useState(source?.termId ?? "");
  const [placement, setPlacement] = useState({
    levelId: source?.levelId ?? "",
    armId: source?.armId ?? "",
    departmentId: source?.departmentId ?? "",
  });
  const [lines, setLines] = useState(
    source?.items.map((item, index) => ({
      key: String(index),
      name: item.name,
      description: item.description,
      amount: decimalNaira(item.amountKobo),
    })) ?? [{ key: "first", name: "", description: "", amount: "" }],
  );
  const isRevision = Boolean(revise || source?.replaces);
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
          ...placement,
          items: lines.map(({ name, description, amount }) => ({
            name,
            description,
            amountKobo: parseKobo(amount),
          })),
          ...(existing ? { version: existing.version } : {}),
          ...(revise && source
            ? { replaces: source._id }
            : source?.replaces
              ? { replaces: source.replaces }
              : {}),
        },
      );
      saved();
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
              <PlacementFields
                catalog={catalog}
                value={placement}
                update={(value) => {
                  const arm = catalog.arms.find(
                    ({ _id }) => _id === value.armId,
                  );
                  setPlacement(
                    value.departmentId &&
                      arm?.departmentId !== value.departmentId
                      ? { ...value, armId: "" }
                      : value,
                  );
                }}
                includeArm={false}
                departmentOptional
              />
              <Select
                label="Class arm (optional)"
                value={placement.armId}
                onChange={(armId) => setPlacement({ ...placement, armId })}
              >
                <option value="">All class arms</option>
                {catalog.arms
                  .filter(
                    (item) =>
                      item.active &&
                      item.levelId === placement.levelId &&
                      (!placement.departmentId ||
                        item.departmentId === placement.departmentId),
                  )
                  .map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.name}
                    </option>
                  ))}
              </Select>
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
            <button className={buttonClass} disabled={action.busy || !canSave}>
              {action.busy ? "Saving…" : "Save draft"}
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
  const [lineDetail, setLineDetail] = useState<{ line: FeeLine; id: string }>();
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
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className={tableClass}>
            <thead className="bg-tint">
              <tr>
                <th>Item ID</th>
                <th>Item</th>
                <th>Description</th>
                <th>Amount</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {item.items.map((line, index) => {
                const id = `${recordReference("FEE", item._id)}-${index + 1}`;
                return (
                  <RecordRow
                    key={line.name}
                    id={id}
                    label={line.name}
                    onView={() => setLineDetail({ line, id })}
                  >
                    <td>{line.name}</td>
                    <td>{line.description || "—"}</td>
                    <td>{naira(line.amountKobo)}</td>
                  </RecordRow>
                );
              })}
            </tbody>
          </table>
        </div>
        {lineDetail && (
          <RecordDetails
            title={lineDetail.line.name}
            close={() => setLineDetail(undefined)}
            fields={[
              ["Item ID", lineDetail.id],
              ["Amount", naira(lineDetail.line.amountKobo)],
              ["Description", lineDetail.line.description || undefined],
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
                  ? "Send this draft to the Super Admin for review."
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
            <div className="overflow-x-auto">
              <table className={tableClass}>
                <thead className="bg-tint">
                  <tr>
                    <th>Fee ID</th>
                    <th>Class scope</th>
                    <th>Session and term</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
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
                        id={recordReference("FEE", item._id)}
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
                        <td className="font-medium">{item.scopeLabel}</td>
                        <td>
                          {session?.name} ·{" "}
                          {
                            session?.terms.find(
                              (entry) => entry._id === item.termId,
                            )?.name
                          }
                        </td>
                        <td>{naira(item.totalKobo)}</td>
                        <td>
                          <StaffStatus status={item.status} />
                        </td>
                      </RecordRow>
                    );
                  })}
                </tbody>
              </table>
            </div>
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
          saved={() => refresh("Fee draft saved.")}
        />
      )}
    </div>
  );
}
