"use client";

import { ResponsiveTable, TableCell } from "@/components/operations/responsive-table";
import { useState, type FormEvent } from "react";
import { usePortal } from "@/components/portal-context";
import Dialog from "@/components/dialog";
import {
  PersonName,
  RecordDetails,
  RecordRow,
} from "@/components/operations/record-table";
import StaffStatus from "@/app/admin/staff/staff-status";
import { buttonClass, secondaryClass } from "@/lib/api";
import {
  Feedback,
  Field,
  formGrid,
  Heading,
  Pagination,
  panel,
  Select,
  SessionFields,
  send,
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
const sections = [...(Object.keys(labels) as Kind[]), "assignments"] as const;
type Section = (typeof sections)[number];
type RecordItem = Level | Arm | Department | Subject;
type Assignment = {
  _id: string;
  teacherID?: string;
  armId: string;
  subjectId?: string | null;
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
  const [departmentId, setDepartmentId] = useState(
    item && "departmentId" in item ? (item.departmentId ?? "") : "",
  );
  const [active, setActive] = useState(item?.active ?? true);
  const level = catalog.levels.find(({ _id }) => _id === levelId);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void action.run(async () => {
      await send(
        `/api/admin/academics/${kind}${item ? `/${item._id}` : ""}`,
        item ? "PATCH" : "POST",
        {
          name: form.get("name"),
          active,
          ...(item ? { version: item.__v } : {}),
          ...(kind === "levels"
            ? { usesDepartments: form.get("usesDepartments") === "on", rank: Number(form.get("rank")) }
            : {}),
          ...(kind === "classes"
            ? {
                levelId,
                departmentId: level?.usesDepartments
                  ? departmentId || null
                  : null,
              }
            : {}),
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
            onChange={(value) => {
              setLevelId(value);
              setDepartmentId("");
            }}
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
        {kind === "classes" && level?.usesDepartments && (
          <Select
            label="Department"
            value={departmentId}
            onChange={setDepartmentId}
            required={
              active ||
              !item ||
              ("departmentId" in item && Boolean(item.departmentId))
            }
          >
            <option value="">Select the class department</option>
            {catalog.departments
              .filter(
                (department) =>
                  department.levelIds.includes(levelId) &&
                  (department.active || department._id === departmentId),
              )
              .map((department) => (
                <option key={department._id} value={department._id}>
                  {department.name}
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
          <>
            <Field
              label="Class level order (1 = lowest)"
              name="rank"
              type="number"
              min={1}
              step={1}
              required
              defaultValue={item && "rank" in item ? item.rank : undefined}
              hint="Give each level a unique order. Higher numbers represent higher classes."
            />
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
          </>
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
            checked={active}
            onChange={(event) => setActive(event.target.checked)}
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

function DeleteCatalogRecord({
  kind,
  item,
  name,
  close,
  deleted,
}: {
  kind: Kind;
  item: RecordItem;
  name: string;
  close: () => void;
  deleted: () => void;
}) {
  const action = useAction();
  const title = `Delete ${name}?`;
  return (
    <Dialog
      label={title}
      onClose={() => {
        if (!action.busy) close();
      }}
    >
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-muted">
        This permanently removes the record.
      </p>
      <Feedback error={action.error} />
      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          className={secondaryClass}
          onClick={close}
          autoFocus
          disabled={action.busy}
        >
          Cancel
        </button>
        <button
          type="button"
          className="min-h-11 rounded-lg bg-red-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
          disabled={action.busy}
          onClick={() =>
            void action.run(async () => {
              await send(`/api/admin/academics/${kind}/${item._id}`, "DELETE", {
                version: item.__v ?? 0,
              });
              deleted();
            })
          }
        >
          {action.busy ? "Deleting…" : "Delete"}
        </button>
      </div>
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
  const [teacherSearch, setTeacherSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [responsibilityFilter, setResponsibilityFilter] = useState("");
  const [tablePage, setTablePage] = useState(1);
  const [tablePageSize, setTablePageSize] = useState(20);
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
  const nameQuery = teacherSearch.trim().toLocaleLowerCase().split(/\s+/);
  const visibleRows = rows.data?.filter(
    (row) =>
      (history || row.current) &&
      nameQuery.every((word) =>
        row.teacherName.toLocaleLowerCase().includes(word),
      ) &&
      (!classFilter || row.armId === classFilter) &&
      (!responsibilityFilter ||
        (row.subjectId
          ? responsibilityFilter === "subject-teacher" ||
            responsibilityFilter === row.subjectId
          : responsibilityFilter === "class-teacher")),
  );
  const pageRows = visibleRows?.slice((tablePage - 1) * tablePageSize, tablePage * tablePageSize);
  const levelNames = new Map(
    catalog.levels.map(({ _id, name }) => [_id, name]),
  );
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
            {catalog.levels.filter((level) => level.active && !level.usesDepartments && !catalog.arms.some((arm) => arm.active && arm.levelId === level._id)).map((level) => <option key={level._id} value={level._id}>{level.name}</option>)}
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
                  {levelNames.get(item.levelId)} {item.name}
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
        <div className={`${formGrid} px-4 pb-4`}>
          <Field
            label="Search teachers by name"
            type="search"
            value={teacherSearch}
            onChange={(event) => setTeacherSearch(event.target.value)}
            fieldClassName="sm:col-span-2"
          />
          <Select
            label="Filter by class"
            value={classFilter}
            onChange={setClassFilter}
          >
            <option value="">All classes</option>
            {catalog.arms.map(({ _id, levelId, name }) => (
              <option key={_id} value={_id}>
                {levelNames.get(levelId)} {name}
              </option>
            ))}
          </Select>
          <Select
            label="Filter by responsibility"
            value={responsibilityFilter}
            onChange={setResponsibilityFilter}
          >
            <option value="">All responsibilities</option>
            <option value="class-teacher">Class teacher</option>
            <option value="subject-teacher">All subject teachers</option>
            <optgroup label="Subjects">
              {catalog.subjects.map(({ _id, name }) => (
                <option key={_id} value={_id}>
                  {name}
                </option>
              ))}
            </optgroup>
          </Select>
        </div>
        <Feedback
          error={rows.error}
          loading={rows.loading}
          retry={rows.reload}
        />
        {visibleRows && (
          <>
          <ResponsiveTable label="Teaching assignments">
            <thead role="rowgroup" className="bg-tint">
              <tr role="row">
                <th role="columnheader" scope="col">Teacher ID</th>
                <th role="columnheader" scope="col">Teacher</th>
                <th role="columnheader" scope="col">Class</th>
                <th role="columnheader" scope="col">Responsibility</th>
                <th role="columnheader" scope="col">Status</th>
                <th role="columnheader" scope="col">Actions</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {pageRows?.map((row) => (
                <RecordRow
                  key={row._id}
                  id={row.teacherID}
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
                  <TableCell label="Teacher">
                    <PersonName
                      name={row.teacherName}
                      email={row.teacherEmail}
                    />
                  </TableCell>
                  <TableCell label="Class">{row.className}</TableCell>
                  <TableCell label="Responsibility">{row.subjectName ?? "Class teacher"}</TableCell>
                  <TableCell label="Status">{row.current ? "Current" : "Ended"}</TableCell>
                </RecordRow>
              ))}
            </tbody>
          </ResponsiveTable>
          <Pagination data={{ items: pageRows ?? [], total: visibleRows?.length ?? 0, page: tablePage, pageSize: tablePageSize }} update={setTablePage} pageSize={tablePageSize} changePageSize={(value) => { setTablePageSize(value); setTablePage(1); }} />
          </>
        )}
      </section>
      {selected && (
        <RecordDetails
          title="Teacher assignment"
          close={() => setSelected(undefined)}
          fields={[
            ["Teacher ID", selected.teacherID],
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
  const [section, setSection] = useState<Section>("classes");
  const [edit, setEdit] = useState<RecordItem | null | undefined>();
  const [selected, setSelected] = useState<RecordItem>();
  const [deleting, setDeleting] = useState<RecordItem>();
  if (!allowed) return <Feedback error="Records access is required." />;
  const entries: RecordItem[] =
    section === "assignments"
      ? []
      : ((section === "classes"
          ? catalog.data?.arms
          : catalog.data?.[section]) ?? []);
  function extra(item: Named | RecordItem) {
    if ("levelId" in item) {
      const level = catalog.data?.levels.find(
        (level) => level._id === item.levelId,
      );
      const department = catalog.data?.departments.find(
        ({ _id }) => _id === item.departmentId,
      );
      return level?.usesDepartments
        ? `${level.name} · ${department?.name ?? "Department required"}`
        : level?.name;
    }
    if ("levelIds" in item)
      return catalog.data?.levels
        .filter((level) => item.levelIds.includes(level._id))
        .map(({ name }) => name)
        .join(", ");
    if ("usesDepartments" in item)
      return item.usesDepartments ? "Uses departments" : "General";
  }
  function selectSection(key: Section) {
    setEdit(undefined);
    setSelected(undefined);
    setDeleting(undefined);
    setSection(key);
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
      <div
        role="tablist"
        aria-label="Academic sections"
        className="flex gap-5 overflow-x-auto border-b border-border"
      >
        {sections.map((key, index) => (
          <button
            key={key}
            id={`academic-tab-${key}`}
            type="button"
            role="tab"
            aria-selected={section === key}
            aria-controls={`academic-panel-${key}`}
            tabIndex={section === key ? 0 : -1}
            className={`min-h-12 shrink-0 whitespace-nowrap border-b-2 px-1 text-sm font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary ${section === key ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground"}`}
            onClick={() => selectSection(key)}
            onKeyDown={(event) => {
              let nextIndex;
              switch (event.key) {
                case "ArrowLeft":
                  nextIndex = (index - 1 + sections.length) % sections.length;
                  break;
                case "ArrowRight":
                  nextIndex = (index + 1) % sections.length;
                  break;
                case "Home":
                  nextIndex = 0;
                  break;
                case "End":
                  nextIndex = sections.length - 1;
                  break;
                default:
                  return;
              }
              event.preventDefault();
              const next = sections[nextIndex];
              selectSection(next);
              document.getElementById(`academic-tab-${next}`)?.focus();
            }}
          >
            {key === "assignments" ? "Teacher assignments" : labels[key]}
          </button>
        ))}
      </div>
      {sections
        .filter((key) => key !== section)
        .map((key) => (
          <div
            key={key}
            id={`academic-panel-${key}`}
            role="tabpanel"
            aria-labelledby={`academic-tab-${key}`}
            hidden
          />
        ))}
      <div
        id={`academic-panel-${section}`}
        role="tabpanel"
        aria-labelledby={`academic-tab-${section}`}
        tabIndex={0}
      >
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
              <ResponsiveTable label={section} className="rounded-xl border border-border bg-surface">
                <thead role="rowgroup" className="bg-tint">
                  <tr role="row">
                    {section === "subjects" && <th role="columnheader" scope="col">Subject code</th>}
                    <th role="columnheader" scope="col">Name</th>
                    {section !== "subjects" && <th role="columnheader" scope="col">Configuration</th>}
                    <th role="columnheader" scope="col">Status</th>
                    <th role="columnheader" scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {entries.map((item) => (
                    <RecordRow
                      key={item._id}
                      id={"code" in item ? item.code : undefined}
                      heading={"code" in item ? undefined : item.name}
                      label={item.name}
                      onView={() => setSelected(item)}
                      actions={[
                        { label: "Edit", run: () => setEdit(item) },
                        { label: "Delete", run: () => setDeleting(item) },
                      ]}
                    >
                      {"code" in item && (
                        <TableCell label="Name" className="font-medium">{item.name}</TableCell>
                      )}
                      {section !== "subjects" && (
                        <TableCell label="Configuration">{extra(item) || "—"}</TableCell>
                      )}
                      <TableCell label="Status">
                        <StaffStatus
                          status={item.active ? "active" : "inactive"}
                        />
                      </TableCell>
                    </RecordRow>
                  ))}
                </tbody>
              </ResponsiveTable>
              {selected && (
                <RecordDetails
                  title={selected.name}
                  close={() => setSelected(undefined)}
                  fields={[
                    ...("code" in selected
                      ? [["Subject code", selected.code] as const]
                      : []),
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
                  <button
                    type="button"
                    className={`${secondaryClass} text-red-700 dark:text-red-300`}
                    onClick={() => {
                      setDeleting(selected);
                      setSelected(undefined);
                    }}
                  >
                    Delete
                  </button>
                </RecordDetails>
              )}
              {deleting && (
                <DeleteCatalogRecord
                  kind={section}
                  item={deleting}
                  name={
                    "levelId" in deleting
                      ? [
                          catalog.data.levels.find(
                            ({ _id }) => _id === deleting.levelId,
                          )?.name,
                          deleting.name,
                        ]
                          .filter(Boolean)
                          .join(" ")
                      : deleting.name
                  }
                  close={() => setDeleting(undefined)}
                  deleted={() => {
                    setDeleting(undefined);
                    catalog.reload();
                  }}
                />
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
    </div>
  );
}
