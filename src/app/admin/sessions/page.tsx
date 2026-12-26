"use client";

import { ResponsiveTable, TableCell } from "@/components/operations/responsive-table";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { usePortal } from "@/components/portal-context";
import Dialog from "@/components/dialog";
import {
  PersonName,
  RecordDetails,
  RecordRow,
  recordReference,
} from "@/components/operations/record-table";
import StaffStatus from "@/app/admin/staff/staff-status";
import { buttonClass, inputClass, secondaryClass } from "@/lib/api";
import {
  actionLink,
  Feedback,
  Field,
  formGrid,
  Heading,
  Pagination,
  panel,
  PlacementFields,
  Select,
  send,
  useAction,
  useResource,
  type AcademicSession,
  type CalendarEntry,
  type Catalog,
  type Placement,
} from "@/components/operations/shared";

type DraftTerm = {
  key: string;
  id?: string;
  name: string;
  start: string;
  end: string;
  calendar: (CalendarEntry & { key: string })[];
};
const emptyTerm = { name: "", start: "", end: "", calendar: [] };
const calendarTypes = {
  resumption: "Resumption",
  instruction: "Class instruction",
  revision: "Revision",
  exam: "Examinations",
  holiday: "Holiday",
  closing: "Closing",
  extension: "Term extension",
  event: "School event",
};
type Enrollment = Placement & {
  _id: string;
  className: string;
  promotion?: Placement & { decision: "promote" | "repeat"; reason: string };
};
type Student = {
  _id: string;
  firstName: string;
  lastName: string;
  email?: string;
  StudentID?: string;
  studentID?: string;
  levelId?: string;
  armId?: string;
  enrollment: Enrollment | null;
};
type Plan = {
  fromSessionId: string;
  toSessionId: string;
  preview: string;
  blockers: string[];
  moves: {
    studentId: string;
    studentCode?: string;
    email?: string;
    name: string;
    fromClass: string;
    className: string;
    departmentName: string;
    decision: string;
  }[];
};

function SessionEditor({
  item,
  close,
  saved,
}: {
  item?: AcademicSession;
  close: () => void;
  saved: () => void;
}) {
  const action = useAction();
  const [terms, setTerms] = useState<DraftTerm[]>(
    item?.terms.map(({ _id, calendar, ...term }) => ({
      ...term,
      id: _id,
      key: _id,
      calendar: (calendar ?? []).map((entry, index) => ({
        ...entry,
        key: String(index),
      })),
    })) ?? [{ ...emptyTerm, key: "first" }],
  );
  function termChange(
    key: string,
    field: "name" | "start" | "end",
    value: string,
  ) {
    setTerms((list) =>
      list.map((term) =>
        term.key === key ? { ...term, [field]: value } : term,
      ),
    );
  }
  function calendarChange(
    key: string,
    update: (entries: DraftTerm["calendar"]) => DraftTerm["calendar"],
  ) {
    setTerms((terms) =>
      terms.map((term) =>
        term.key === key ? { ...term, calendar: update(term.calendar) } : term,
      ),
    );
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void action.run(async () => {
      await send(
        `/api/admin/academics/sessions${item ? `/${item._id}` : ""}`,
        item ? "PATCH" : "POST",
        {
          name: form.get("name"),
          start: form.get("start"),
          end: form.get("end"),
          terms: terms.map(({ id, name, start, end, calendar }) => ({
            ...(id ? { id } : {}),
            name,
            start,
            end,
            calendar: calendar.map(({ name, kind, start, end }) => ({
              name,
              kind,
              start,
              end,
            })),
          })),
          ...(item ? { version: item.revision } : {}),
        },
      );
      saved();
    });
  }
  return (
    <Dialog
      label={item ? "Edit academic session" : "Create academic session"}
      wide
      onClose={close}
    >
      <div className="p-5 sm:p-7">
        <h2 className="mb-5 text-xl font-semibold">
          {item ? `Edit ${item.name}` : "Create academic session"}
        </h2>
        <form className="space-y-4" onSubmit={submit}>
          <Field
            label="Session name"
            name="name"
            defaultValue={item?.name}
            required
          />
          <div className={formGrid}>
            <Field
              type="date"
              label="Session start"
              name="start"
              defaultValue={item?.start}
              required
            />
            <Field
              type="date"
              label="Session end"
              name="end"
              defaultValue={item?.end}
              required
            />
          </div>
          <p className="text-sm text-muted">
            Terms must fit inside the session without overlapping. The last term
            by date is the final term.
          </p>
          {terms.map((term, index) => (
            <fieldset
              key={term.key}
              className="space-y-3 rounded-lg border border-border p-3"
            >
              <legend className="px-2 font-medium">Term {index + 1}</legend>
              <Field
                label="Term name"
                value={term.name}
                onChange={(event) =>
                  termChange(term.key, "name", event.target.value)
                }
                required
              />
              <div className={formGrid}>
                <Field
                  type="date"
                  label="Term start"
                  value={term.start}
                  onChange={(event) =>
                    termChange(term.key, "start", event.target.value)
                  }
                  required
                />
                <Field
                  type="date"
                  label="Term end"
                  value={term.end}
                  onChange={(event) =>
                    termChange(term.key, "end", event.target.value)
                  }
                  required
                />
              </div>
              <details className="rounded-lg border border-border p-3">
                <summary className="cursor-pointer text-sm font-medium">
                  Term calendar · {term.calendar.length} entries
                </summary>
                <div className="mt-3 space-y-3">
                  {term.calendar.map((entry) => {
                    const update = (changes: Partial<CalendarEntry>) =>
                      calendarChange(term.key, (items) =>
                        items.map((item) =>
                          item.key === entry.key
                            ? { ...item, ...changes }
                            : item,
                        ),
                      );
                    return (
                      <div
                        key={entry.key}
                        className="space-y-2 border-b border-border pb-3"
                      >
                        <div className={formGrid}>
                          <Select
                            label="Calendar entry type"
                            value={entry.kind}
                            onChange={(kind) => update({ kind })}
                          >
                            {Object.entries(calendarTypes).map(
                              ([kind, label]) => (
                                <option key={kind} value={kind}>
                                  {label}
                                </option>
                              ),
                            )}
                          </Select>
                          <Field
                            label="Entry name"
                            value={entry.name}
                            maxLength={100}
                            onChange={(event) =>
                              update({ name: event.target.value })
                            }
                          />
                          <Field
                            label="Entry start"
                            type="date"
                            value={entry.start}
                            onChange={(event) =>
                              update({ start: event.target.value })
                            }
                          />
                          <Field
                            label="Entry end"
                            type="date"
                            value={entry.end}
                            onChange={(event) =>
                              update({ end: event.target.value })
                            }
                          />
                        </div>
                        <button
                          type="button"
                          className={actionLink}
                          onClick={() =>
                            calendarChange(term.key, (items) =>
                              items.filter((item) => item.key !== entry.key),
                            )
                          }
                        >
                          Remove entry
                        </button>
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    disabled={term.calendar.length >= 50}
                    className={secondaryClass}
                    onClick={() =>
                      calendarChange(term.key, (items) => [
                        ...items,
                        {
                          key: crypto.randomUUID(),
                          name: "",
                          kind: "holiday",
                          start: "",
                          end: "",
                        },
                      ])
                    }
                  >
                    Add calendar entry
                  </button>
                </div>
              </details>
              {terms.length > 1 && (
                <button
                  type="button"
                  className={actionLink}
                  onClick={() =>
                    setTerms((list) =>
                      list.filter((entry) => entry.key !== term.key),
                    )
                  }
                >
                  Remove term
                </button>
              )}
            </fieldset>
          ))}
          <button
            type="button"
            className={secondaryClass}
            disabled={terms.length >= 8}
            onClick={() =>
              setTerms([...terms, { ...emptyTerm, key: crypto.randomUUID() }])
            }
          >
            Add term
          </button>
          <Feedback error={action.error} />
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <button type="button" className={secondaryClass} onClick={close}>
              Cancel
            </button>
            <button className={buttonClass} disabled={action.busy}>
              {action.busy ? "Saving…" : "Save session"}
            </button>
          </div>
        </form>
      </div>
    </Dialog>
  );
}

function ProgressionEditor({
  student,
  catalog,
  close,
  saved,
}: {
  student: Student;
  catalog: Catalog;
  close: () => void;
  saved: () => void;
}) {
  const enrollment = student.enrollment;
  const promotion = enrollment?.promotion;
  const [placement, setPlacement] = useState<Placement>({
    levelId: promotion?.levelId ?? enrollment?.levelId ?? student.levelId ?? "",
    armId: promotion?.armId ?? enrollment?.armId ?? student.armId ?? "",
    departmentId: "",
  });
  const [decision, setDecision] = useState(promotion?.decision ?? "repeat");
  const action = useAction();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void action.run(async () => {
      if (enrollment) {
        await send(
          `/api/admin/academics/enrollments/${enrollment._id}/promotion`,
          "PATCH",
          { ...placement, decision, reason: data.get("reason") },
        );
      } else {
        await send("/api/admin/academics/enrollments", "POST", {
          ...placement,
          studentId: student._id,
        });
      }
      saved();
    });
  }
  return (
    <Dialog
      label={enrollment ? "Record student progression" : "Place student"}
      onClose={close}
    >
      <h2 className="text-lg font-semibold">
        {student.firstName} {student.lastName}
      </h2>
      <p className="mb-4 mt-2 text-sm text-muted">
        {enrollment
          ? `The student is in ${enrollment.className}. Choose the placement for next session.`
          : "Choose a placement in the current session."}
      </p>
      <form className="space-y-4" onSubmit={submit}>
        {enrollment && (
          <Select
            label="Decision"
            value={decision}
            onChange={(value) => setDecision(value as "promote" | "repeat")}
            required
          >
            <option value="repeat">Repeat current level</option>
            <option value="promote">Promote to another level</option>
          </Select>
        )}
        <PlacementFields
          catalog={catalog}
          value={placement}
          update={setPlacement}
        />
        {enrollment && (
          <label className="grid gap-2 text-sm font-medium">
            Reason
            <textarea
              name="reason"
              defaultValue={promotion?.reason}
              required
              maxLength={500}
              rows={3}
              className={inputClass}
            />
          </label>
        )}
        <Feedback error={action.error} />
        <button className={buttonClass} disabled={action.busy}>
          {action.busy
            ? "Saving…"
            : enrollment
              ? "Save decision"
              : "Place student"}
        </button>
      </form>
    </Dialog>
  );
}

function Progression({ catalog }: { catalog: Catalog }) {
  const [selected, setSelected] = useState<Student>();
  const roster = useResource<Student[]>(
    catalog.school?.activeSessionId ? "/api/admin/academics/enrollments" : null,
  );
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [student, setStudent] = useState<Student>();
  const filtered =
    roster.data?.filter((entry) =>
      `${entry.firstName} ${entry.lastName} ${entry.StudentID ?? entry.studentID ?? ""}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
    ) ?? [];
  const current = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const pageData = { items: filtered.slice((current - 1) * pageSize, current * pageSize), total: filtered.length, page: current, pageSize };
  return (
    <section className="space-y-3 rounded-xl border border-border bg-surface">
      <div className="flex flex-wrap items-end justify-between gap-3 p-4">
        <div>
          <h2 className="font-semibold">Student progression</h2>
          <p className="mt-1 text-sm text-muted">
            Place unassigned students and record their next-session decisions.
          </p>
        </div>
        <Field
          type="search"
          label="Find student"
          placeholder="Name or admission number"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
      </div>
      <Feedback
        error={roster.error}
        loading={roster.loading}
        retry={roster.reload}
      />
      {!catalog.school?.activeSessionId && (
        <p className="p-4 text-sm text-muted">
          Activate an academic term to open the roster.
        </p>
      )}
      {roster.data && (
        <>
        <ResponsiveTable label="Enrollment roster">
          <thead role="rowgroup" className="bg-tint">
            <tr role="row">
              <th role="columnheader" scope="col">Student ID</th>
              <th role="columnheader" scope="col">Student</th>
              <th role="columnheader" scope="col">Class</th>
              <th role="columnheader" scope="col">Decision</th>
              <th role="columnheader" scope="col">Actions</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {pageData.items.map((item) => (
              <RecordRow
                key={item._id}
                id={
                  item.StudentID ??
                  item.studentID ??
                  recordReference("REC", item._id)
                }
                label={`${item.firstName} ${item.lastName}`}
                onView={() => setSelected(item)}
                actions={[
                  {
                    label: item.enrollment
                      ? "Record decision"
                      : "Place student",
                    run: () => setStudent(item),
                  },
                ]}
              >
                <TableCell label="Student">
                  <PersonName
                    name={`${item.firstName} ${item.lastName}`}
                    email={item.email}
                  />
                </TableCell>
                <TableCell label="Class">{item.enrollment?.className ?? "Unplaced"}</TableCell>
                <TableCell label="Decision" className="capitalize">
                  {item.enrollment?.promotion?.decision ?? "—"}
                </TableCell>
              </RecordRow>
            ))}
          </tbody>
        </ResponsiveTable>
        <Pagination data={pageData} update={setPage} pageSize={pageSize} changePageSize={(value) => { setPageSize(value); setPage(1); }} />
        </>
      )}
      {selected && (
        <RecordDetails
          title={`${selected.firstName} ${selected.lastName}`}
          close={() => setSelected(undefined)}
          fields={[
            [
              "Student ID",
              selected.StudentID ??
                selected.studentID ??
                recordReference("REC", selected._id),
            ],
            ["Email", selected.email],
            ["Class", selected.enrollment?.className ?? "Unplaced"],
            ["Decision", selected.enrollment?.promotion?.decision],
            ["Reason", selected.enrollment?.promotion?.reason],
          ]}
        >
          <button
            type="button"
            className={secondaryClass}
            onClick={() => {
              setStudent(selected);
              setSelected(undefined);
            }}
          >
            {selected.enrollment ? "Record decision" : "Place student"}
          </button>
        </RecordDetails>
      )}
      {student && (
        <ProgressionEditor
          student={student}
          catalog={catalog}
          close={() => setStudent(undefined)}
          saved={() => {
            setStudent(undefined);
            roster.reload();
          }}
        />
      )}
    </section>
  );
}

function Rollover({
  catalog,
  onComplete,
}: {
  catalog: Catalog;
  onComplete: (message: string) => void;
}) {
  const action = useAction();
  const [target, setTarget] = useState("");
  const [plan, setPlan] = useState<Plan>();
  const [moveDetails, setMoveDetails] = useState<Plan["moves"][number]>();
  const active = catalog.sessions.find(
    (item) => item._id === catalog.school?.activeSessionId,
  );
  const available = catalog.sessions.filter(
    (item) => item.status === "planned" && active && item.start > active.end,
  );
  return (
    <section className={`${panel} space-y-4`}>
      <h2 className="font-semibold">Session rollover</h2>
      <p className="text-sm text-muted">
        Preview how students will move from{" "}
        {active?.name ?? "the active session"} to the next session. The previous
        enrollments remain in history.
      </p>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (active)
            void action.run(async () =>
              setPlan(
                await send<Plan>(
                  "/api/admin/academics/rollover/preview",
                  "POST",
                  { fromSessionId: active._id, toSessionId: target },
                ),
              ),
            );
        }}
      >
        <Select
          label="Planned session"
          value={target}
          onChange={setTarget}
          required
        >
          <option value="">Select session</option>
          {available.map((item) => (
            <option key={item._id} value={item._id}>
              {item.name}
            </option>
          ))}
        </Select>
        <button
          className={secondaryClass}
          disabled={action.busy || !target || !active}
        >
          Preview rollover
        </button>
      </form>
      <Feedback error={!plan ? action.error : undefined} />
      {plan && (
        <Dialog
          label="Rollover preview"
          wide
          onClose={() => {
            if (!action.busy) setPlan(undefined);
          }}
        >
          <div className="space-y-4 p-5 sm:p-7">
            <h2 className="text-xl font-semibold">Rollover preview</h2>
            <p className="text-sm text-muted">
              {plan.moves.length} student placements · {plan.blockers.length}{" "}
              blockers
            </p>
            {plan.blockers.length > 0 && (
              <ul className="max-h-40 list-disc space-y-1 overflow-y-auto rounded-lg border border-border py-3 pl-8 pr-3 text-sm">
                {plan.blockers.map((blocker, index) => (
                  <li key={index}>{blocker}</li>
                ))}
              </ul>
            )}
            {plan.moves.length > 0 && (
              <ResponsiveTable label="Planned student moves" className="max-h-80 overflow-auto rounded-lg border border-border">
                <thead role="rowgroup" className="sticky top-0 bg-tint">
                  <tr role="row">
                    <th role="columnheader" scope="col">Student ID</th>
                    <th role="columnheader" scope="col">Student</th>
                    <th role="columnheader" scope="col">Current class</th>
                    <th role="columnheader" scope="col">Next class</th>
                    <th role="columnheader" scope="col">Decision</th>
                    <th role="columnheader" scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {plan.moves.map((move) => (
                    <RecordRow
                      key={move.studentId}
                      id={
                        move.studentCode ??
                        recordReference("REC", move.studentId)
                      }
                      label={move.name}
                      onView={() => setMoveDetails(move)}
                    >
                      <TableCell label="Student">
                        <PersonName name={move.name} email={move.email} />
                      </TableCell>
                      <TableCell label="Current class">{move.fromClass}</TableCell>
                      <TableCell label="Next class">
                        {move.className}
                        {move.departmentName && ` / ${move.departmentName}`}
                      </TableCell>
                      <TableCell label="Decision" className="capitalize">{move.decision}</TableCell>
                    </RecordRow>
                  ))}
                </tbody>
              </ResponsiveTable>
            )}
            {moveDetails && (
              <RecordDetails
                title={moveDetails.name}
                close={() => setMoveDetails(undefined)}
                fields={[
                  [
                    "Student ID",
                    moveDetails.studentCode ??
                      recordReference("REC", moveDetails.studentId),
                  ],
                  ["Email", moveDetails.email],
                  ["Current class", moveDetails.fromClass],
                  ["Next class", moveDetails.className],
                  ["Department", moveDetails.departmentName || undefined],
                  ["Decision", moveDetails.decision],
                ]}
              />
            )}
            <Feedback error={action.error} />
            <div className="flex flex-wrap justify-end gap-2">
              <button
                className={secondaryClass}
                disabled={action.busy}
                onClick={() => setPlan(undefined)}
              >
                Close
              </button>
              <button
                className={buttonClass}
                disabled={action.busy || Boolean(plan.blockers.length)}
                onClick={() =>
                  void action.run(async () => {
                    const result = await send<{ moved: number }>(
                      "/api/admin/academics/rollover",
                      "POST",
                      {
                        fromSessionId: plan.fromSessionId,
                        toSessionId: plan.toSessionId,
                        preview: plan.preview,
                      },
                    );
                    setPlan(undefined);
                    onComplete(
                      `Session rolled over. ${result.moved} student placements created.`,
                    );
                  })
                }
              >
                {action.busy ? "Rolling over…" : "Confirm rollover"}
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </section>
  );
}

export default function SessionsPage() {
  const { account } = usePortal();
  const allowed = account.role === "records" || account.role === "superadmin";
  const catalog = useResource<Catalog>(allowed ? "/api/admin/academics" : null);
  const [editing, setEditing] = useState<AcademicSession | null | undefined>();
  const [notice, setNotice] = useState("");
  const [activation, setActivation] = useState<{
    sessionId: string;
    termId: string;
    label: string;
  }>();
  const action = useAction();
  if (!allowed) return <Feedback error="Records access is required." />;
  return (
    <div className="space-y-5">
      <Heading
        title="Sessions and terms"
        action={
          <button
            className={buttonClass}
            onClick={() => setEditing(null)}
            disabled={!catalog.data}
          >
            Create session
          </button>
        }
      >
        Configure term dates, record student progression, and roll over academic
        sessions.
      </Heading>
      <Feedback
        error={catalog.error}
        loading={catalog.loading}
        retry={catalog.reload}
        notice={notice}
      />
      {catalog.data && (
        <>
          {!catalog.data.sessions.length && (
            <p className={`${panel} text-sm text-muted`}>
              No sessions configured. Create a session with at least one term.
            </p>
          )}
          {catalog.data.sessions.map((item) => {
            const activeIndex = item.terms.findIndex(
              (term) => term._id === catalog.data?.school?.activeTermId,
            );
            const canStart = !catalog.data?.school?.activeSessionId;
            return (
              <section key={item._id} className={`${panel} space-y-4`}>
                <header className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-3">
                      <h2 className="font-semibold">{item.name}</h2>
                      <StaffStatus status={item.status} />
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {item.start} to {item.end}
                    </p>
                  </div>
                  {item.status !== "closed" && (
                    <button
                      className={secondaryClass}
                      onClick={() => setEditing(item)}
                    >
                      Edit session
                    </button>
                  )}
                </header>
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {item.terms.map((term, index) => (
                    <li
                      key={term._id}
                      className="flex min-h-12 flex-wrap items-center justify-between gap-3 px-3 text-sm"
                    >
                      <div>
                        <span>
                          <strong>{term.name}</strong> · {term.start} to{" "}
                          {term.end}
                          {index === item.terms.length - 1 && " · Final term"}
                        </span>
                        {Boolean(term.calendar?.length) && (
                          <details className="my-1 text-xs text-muted">
                            <summary className="cursor-pointer">
                              Calendar · {term.calendar?.length} entries
                            </summary>
                            <ul className="mt-1 list-disc pl-5">
                              {term.calendar?.map((entry, index) => (
                                <li key={index}>
                                  {entry.name} · {entry.start}
                                  {entry.end !== entry.start &&
                                    ` to ${entry.end}`}
                                </li>
                              ))}
                            </ul>
                          </details>
                        )}
                      </div>
                      {index === activeIndex ? (
                        <StaffStatus status="active" />
                      ) : (
                        item.status !== "closed" &&
                        (canStart ||
                          (activeIndex >= 0 && index === activeIndex + 1)) &&
                        (catalog.data?.approvedFeeTermIds?.includes(
                          term._id,
                        ) ? (
                          <button
                            className={actionLink}
                            onClick={() =>
                              setActivation({
                                sessionId: item._id,
                                termId: term._id,
                                label: `${item.name} · ${term.name}`,
                              })
                            }
                          >
                            Activate term
                          </button>
                        ) : (
                          <span className="text-xs text-muted">
                            Approved fee structure required
                          </span>
                        ))
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          <Progression
            key={catalog.data.school?.activeSessionId ?? "none"}
            catalog={catalog.data}
          />
          <Rollover
            catalog={catalog.data}
            onComplete={(message) => {
              setNotice(message);
              catalog.reload();
            }}
          />
        </>
      )}
      {account.role === "superadmin" && (
        <Link href="/admin/settings" className={actionLink}>
          School details
        </Link>
      )}
      {editing !== undefined && (
        <SessionEditor
          item={editing ?? undefined}
          close={() => setEditing(undefined)}
          saved={() => {
            setEditing(undefined);
            catalog.reload();
            setNotice("Academic session saved.");
          }}
        />
      )}
      {activation && (
        <Dialog label="Activate term" onClose={() => setActivation(undefined)}>
          <h2 className="mb-3 text-lg font-semibold">
            Activate {activation.label}?
          </h2>
          <p className="mb-4 text-sm text-muted">
            The active term is used for student placement. Approved fees are
            assessed, and fees for uncovered classes can be added later.
          </p>
          <Feedback error={action.error} />
          <button
            className={buttonClass}
            disabled={action.busy}
            onClick={() =>
              void action.run(async () => {
                await send("/api/admin/academics/terms/activate", "POST", {
                  sessionId: activation.sessionId,
                  termId: activation.termId,
                });
                setActivation(undefined);
                setNotice("Academic term activated.");
                catalog.reload();
              })
            }
          >
            Confirm activation
          </button>
        </Dialog>
      )}
    </div>
  );
}
