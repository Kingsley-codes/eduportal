"use client";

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
import { buttonClass, secondaryClass } from "@/lib/api";
import {
  Feedback,
  Field,
  formGrid,
  Heading,
  panel,
  Select,
  SessionFields,
  send,
  tableClass,
  useAction,
  useResource,
  type Arm,
  type Catalog,
  type Department,
  type Level,
  type Named,
  type Subject,
} from "@/components/operations/shared";

const labels = {
  levels: "Class levels",
  classes: "Classes",
  departments: "Departments",
  subjects: "Subjects",
};
type Kind = keyof typeof labels;
type RecordItem = Level | Arm | Department | Subject;
type Assignment = {
  _id: string;
  teacherId: string;
  armId: string;
  subjectId?: string;
  teacherName: string;
  teacherEmail?: string;
  className: string;
  subjectName?: string;
  current: boolean;
};
type Teacher = { _id: string; firstName: string; lastName: string };

function CatalogForm({
  catalog,
  kind,
  item,
  close,
  saved,
}: {
  catalog: Catalog;
  kind: Kind;
  item?: RecordItem;
  close: () => void;
  saved: () => void;
}) {
  const action = useAction();
  const [levelId, setLevelId] = useState(
    item && "levelId" in item ? item.levelId : "",
  );
  const [levelIds, setLevelIds] = useState(
    item && "levelIds" in item ? item.levelIds : [],
  );
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void action.run(async () => {
      await send(
        `/api/admin/academics/${kind}${item ? `/${item._id}` : ""}`,
        item ? "PATCH" : "POST",
        {
          name: form.get("name"),
          active: form.get("active") === "on",
          ...(item ? { version: item.__v } : {}),
          ...(kind === "levels"
            ? { usesDepartments: form.get("usesDepartments") === "on" }
            : {}),
          ...(kind === "classes" ? { levelId } : {}),
          ...(kind === "departments" ? { levelIds } : {}),
          ...(kind === "subjects" ? { code: form.get("code") } : {}),
        },
      );
      saved();
    });
  }
  return (
    <Dialog
      label={item ? "Edit academic record" : "New academic record"}
      onClose={close}
    >
      <h2 className="mb-4 text-xl font-semibold">
        {item ? `Edit ${item.name}` : `Add to ${labels[kind].toLowerCase()}`}
      </h2>
      <form className="space-y-4" onSubmit={submit}>
        <Field
          name="name"
          label={kind === "classes" ? "Class arm name" : "Name"}
          defaultValue={item?.name}
          maxLength={100}
          required
        />
        {kind === "classes" && (
          <Select
            label="Class level"
            value={levelId}
            onChange={setLevelId}
            required
            disabled={Boolean(item)}
          >
            <option value="">Select level</option>
            {catalog.levels
              .filter((level) => level.active || level._id === levelId)
              .map((level) => (
                <option key={level._id} value={level._id}>
                  {level.name}
                </option>
              ))}
          </Select>
        )}
        {kind === "subjects" && (
          <Field
            label="Subject code"
            name="code"
            defaultValue={item && "code" in item ? item.code : ""}
            maxLength={30}
            required
          />
        )}
        {kind === "levels" && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="usesDepartments"
              defaultChecked={Boolean(
                item && "usesDepartments" in item && item.usesDepartments,
              )}
            />{" "}
            Uses departments
          </label>
        )}
        {kind === "departments" && (
          <fieldset className="space-y-2 rounded-lg border border-border p-3">
            <legend className="px-2 text-sm font-semibold">
              Applicable class levels
            </legend>
            {catalog.levels
              .filter((level) => level.usesDepartments)
              .map((level) => (
                <label
                  className="flex items-center gap-2 text-sm"
                  key={level._id}
                >
                  <input
                    type="checkbox"
                    checked={levelIds.includes(level._id)}
                    onChange={(event) =>
                      setLevelIds(
                        event.target.checked
                          ? [...levelIds, level._id]
                          : levelIds.filter((value) => value !== level._id),
                      )
                    }
                  />{" "}
                  {level.name}
                </label>
              ))}
            {!catalog.levels.some((level) => level.usesDepartments) && (
              <p className="text-sm text-muted">
                Enable departments on a class level first.
              </p>
            )}
          </fieldset>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="active"
            defaultChecked={item?.active ?? true}
          />{" "}
          Active
        </label>
        <Feedback error={action.error} />
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={secondaryClass} onClick={close}>
            Cancel
          </button>
          <button className={buttonClass} disabled={action.busy}>
            {action.busy ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function Assignments({ catalog }: { catalog: Catalog }) {
  const [sessionId, setSessionId] = useState(
    catalog.school?.activeSessionId ?? "",
  );
  const [termId, setTermId] = useState(catalog.school?.activeTermId ?? "");
  const [armId, setArmId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [history, setHistory] = useState(false);
  const [confirm, setConfirm] = useState<Assignment>();
  const [selected, setSelected] = useState<Assignment>();
  const [notice, setNotice] = useState("");
  const teachers = useResource<Teacher[]>("/api/admin/academics/teachers");
  const rows = useResource<Assignment[]>(
    sessionId && termId
      ? `/api/admin/academics/assignments?sessionId=${sessionId}&termId=${termId}`
      : null,
  );
  const action = useAction();
  const current = rows.data?.find(
    (row) =>
      row.current && row.armId === armId && (row.subjectId ?? "") === subjectId,
  );
  const historical =
    catalog.sessions.find((item) => item._id === sessionId)?.status ===
    "closed";
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void action.run(async () => {
      await send("/api/admin/academics/assignments", "POST", {
        sessionId,
        termId,
        armId,
        subjectId,
        teacherId,
        ...(current ? { replaceId: current._id } : {}),
      });
      setNotice(current ? "Teacher assignment replaced." : "Teacher assigned.");
      setTeacherId("");
      rows.reload();
    });
  }
  return (
    <div className="space-y-4">
      <form className={`${panel} space-y-4`} onSubmit={submit}>
        <h2 className="font-semibold">Assign a teacher</h2>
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
          <Select label="Class" value={armId} onChange={setArmId} required>
            <option value="">Select class</option>
            {catalog.arms
              .filter(
                (item) =>
                  item.active &&
                  catalog.levels.some(
                    (level) => level.active && level._id === item.levelId,
                  ),
              )
              .map((item) => (
                <option key={item._id} value={item._id}>
                  {
                    catalog.levels.find((level) => level._id === item.levelId)
                      ?.name
                  }{" "}
                  {item.name}
                </option>
              ))}
          </Select>
          <Select
            label="Responsibility"
            value={subjectId}
            onChange={setSubjectId}
          >
            <option value="">Class teacher</option>
            {catalog.subjects
              .filter((item) => item.active)
              .map((item) => (
                <option key={item._id} value={item._id}>
                  Subject teacher · {item.name}
                </option>
              ))}
          </Select>
          <Select
            label="Teacher"
            value={teacherId}
            onChange={setTeacherId}
            required
          >
            <option value="">Select teacher</option>
            {teachers.data?.map((item) => (
              <option key={item._id} value={item._id}>
                {item.firstName} {item.lastName}
              </option>
            ))}
          </Select>
        </div>
        {current && (
          <p className="text-sm text-muted">
            {current.teacherName} currently holds this role. Replacing the
            assignment preserves its history.
          </p>
        )}
        <Feedback
          error={teachers.error || action.error}
          loading={teachers.loading}
          notice={notice}
        />
        <button
          className={buttonClass}
          disabled={
            historical ||
            rows.loading ||
            Boolean(rows.error) ||
            action.busy ||
            !armId ||
            !teacherId
          }
        >
          {current ? "Replace teacher" : "Assign teacher"}
        </button>
      </form>
      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 p-4">
          <h2 className="font-semibold">Assignments for selected term</h2>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={history}
              onChange={(event) => setHistory(event.target.checked)}
            />{" "}
            Include assignment history
          </label>
        </div>
        <Feedback
          error={rows.error}
          loading={rows.loading}
          retry={rows.reload}
        />
        {rows.data && (
          <div className="overflow-x-auto">
            <table className={tableClass}>
              <thead className="bg-tint">
                <tr>
                  <th>Assignment ID</th>
                  <th>Teacher</th>
                  <th>Class</th>
                  <th>Responsibility</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.data
                  .filter((row) => history || row.current)
                  .map((row) => (
                    <RecordRow
                      key={row._id}
                      id={recordReference("ASG", row._id)}
                      label={`${row.teacherName}, ${row.className}`}
                      onView={() => setSelected(row)}
                      actions={
                        row.current && !historical
                          ? [
                              {
                                label: "End assignment",
                                run: () => setConfirm(row),
                              },
                            ]
                          : []
                      }
                    >
                      <td>
                        <PersonName
                          name={row.teacherName}
                          email={row.teacherEmail}
                        />
                      </td>
                      <td>{row.className}</td>
                      <td>{row.subjectName ?? "Class teacher"}</td>
                      <td>{row.current ? "Current" : "Ended"}</td>
                    </RecordRow>
                  ))}
              </tbody>
            </table>
            {!rows.data.some((row) => history || row.current) && (
              <p className="p-4 text-sm text-muted">
                No assignments for this term.
              </p>
            )}
          </div>
        )}
      </section>
      {selected && (
        <RecordDetails
          title="Teacher assignment"
          close={() => setSelected(undefined)}
          fields={[
            ["Assignment ID", recordReference("ASG", selected._id)],
            ["Teacher", selected.teacherName],
            ["Email", selected.teacherEmail],
            ["Class", selected.className],
            ["Responsibility", selected.subjectName ?? "Class teacher"],
            ["Status", selected.current ? "Current" : "Ended"],
          ]}
        >
          {selected.current && !historical && (
            <button
              type="button"
              className={secondaryClass}
              onClick={() => {
                setConfirm(selected);
                setSelected(undefined);
              }}
            >
              End assignment
            </button>
          )}
        </RecordDetails>
      )}
      {confirm && (
        <Dialog
          label="End teacher assignment"
          onClose={() => setConfirm(undefined)}
        >
          <h2 className="mb-3 font-semibold">
            End {confirm.teacherName}&apos;s assignment?
          </h2>
          <p className="mb-4 text-sm text-muted">
            {confirm.className} · {confirm.subjectName ?? "Class teacher"}
          </p>
          <Feedback error={action.error} />
          <button
            className={buttonClass}
            disabled={action.busy}
            onClick={() =>
              void action.run(async () => {
                await send(
                  `/api/admin/academics/assignments/${confirm._id}`,
                  "DELETE",
                );
                setConfirm(undefined);
                rows.reload();
                setNotice("Assignment ended.");
              })
            }
          >
            End assignment
          </button>
        </Dialog>
      )}
    </div>
  );
}

export default function AcademicsPage() {
  const { account } = usePortal();
  const allowed = account.role === "records" || account.role === "superadmin";
  const catalog = useResource<Catalog>(allowed ? "/api/admin/academics" : null);
  const [section, setSection] = useState<Kind | "assignments">("classes");
  const [edit, setEdit] = useState<RecordItem | null | undefined>();
  const [selected, setSelected] = useState<RecordItem>();
  if (!allowed) return <Feedback error="Records access is required." />;
  const entries: RecordItem[] =
    section === "assignments"
      ? []
      : ((section === "classes"
          ? catalog.data?.arms
          : catalog.data?.[section]) ?? []);
  function extra(item: Named | RecordItem) {
    if ("levelId" in item)
      return catalog.data?.levels.find((level) => level._id === item.levelId)
        ?.name;
    if ("levelIds" in item)
      return catalog.data?.levels
        .filter((level) => item.levelIds.includes(level._id))
        .map(({ name }) => name)
        .join(", ");
    if ("usesDepartments" in item)
      return item.usesDepartments ? "Uses departments" : "General";
  }
  function id(item: RecordItem) {
    return "code" in item
      ? item.code
      : recordReference(
          section === "levels" ? "LVL" : section === "classes" ? "ARM" : "DEP",
          item._id,
        );
  }
  return (
    <div className="space-y-5">
      <Heading
        title="Academic structure"
        action={
          catalog.data &&
          section !== "assignments" && (
            <button className={buttonClass} onClick={() => setEdit(null)}>
              Add record
            </button>
          )
        }
      >
        Manage classes, departments, subjects and teaching responsibilities.
      </Heading>
      <nav aria-label="Academic sections" className="flex flex-wrap gap-2">
        {([...(Object.keys(labels) as Kind[]), "assignments"] as const).map(
          (key) => (
            <button
              key={key}
              type="button"
              aria-pressed={section === key}
              className={section === key ? buttonClass : secondaryClass}
              onClick={() => {
                setEdit(undefined);
                setSelected(undefined);
                setSection(key);
              }}
            >
              {key === "assignments" ? "Teacher assignments" : labels[key]}
            </button>
          ),
        )}
      </nav>
      <Feedback
        error={catalog.error}
        loading={catalog.loading}
        retry={catalog.reload}
      />
      {catalog.data &&
        (section === "assignments" ? (
          <Assignments catalog={catalog.data} />
        ) : (
          <>
            <div className="overflow-x-auto rounded-xl border border-border bg-surface">
              <table className={tableClass}>
                <thead className="bg-tint">
                  <tr>
                    <th>
                      {section === "subjects" ? "Subject code" : "Record ID"}
                    </th>
                    <th>Name</th>
                    {section !== "subjects" && <th>Configuration</th>}
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((item) => (
                    <RecordRow
                      key={item._id}
                      id={id(item)}
                      label={item.name}
                      onView={() => setSelected(item)}
                      actions={[{ label: "Edit", run: () => setEdit(item) }]}
                    >
                      <td className="font-medium">{item.name}</td>
                      {section !== "subjects" && <td>{extra(item) || "—"}</td>}
                      <td>
                        <StaffStatus
                          status={item.active ? "active" : "inactive"}
                        />
                      </td>
                    </RecordRow>
                  ))}
                </tbody>
              </table>
              {!entries.length && (
                <p className="p-4 text-sm text-muted">
                  No {labels[section].toLowerCase()} configured.
                </p>
              )}
            </div>
            {selected && (
              <RecordDetails
                title={selected.name}
                close={() => setSelected(undefined)}
                fields={[
                  [
                    section === "subjects" ? "Subject code" : "Record ID",
                    id(selected),
                  ],
                  ...(section === "subjects"
                    ? []
                    : [["Configuration", extra(selected)] as const]),
                  ["Status", selected.active ? "Active" : "Inactive"],
                ]}
              >
                <button
                  type="button"
                  className={secondaryClass}
                  onClick={() => {
                    setEdit(selected);
                    setSelected(undefined);
                  }}
                >
                  Edit
                </button>
              </RecordDetails>
            )}
            {edit !== undefined && (
              <CatalogForm
                catalog={catalog.data}
                kind={section}
                item={edit ?? undefined}
                close={() => setEdit(undefined)}
                saved={() => {
                  setEdit(undefined);
                  catalog.reload();
                }}
              />
            )}
          </>
        ))}
    </div>
  );
}
