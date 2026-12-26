"use client";

import { ResponsiveTable, TableCell } from "@/components/operations/responsive-table";
import { useState, type FormEvent } from "react";
import { buttonClass, inputClass, secondaryClass } from "@/lib/api";
import {
  Feedback,
  Field,
  Pagination,
  Select,
  panel,
  send,
  useAction,
  useResource,
} from "@/components/operations/shared";
import type { RosterStudent } from "../teaching";

type Offering = { subjectId: string; name: string; compulsory: boolean };
type Subjects = {
  subjects: { _id: string; name: string; code: string }[];
  offerings: { subjects: Offering[]; deadline: string; version: number } | null;
};

type Props = {
  base: string;
  roster: RosterStudent[];
  start: string;
  end: string;
  dirty: (value: boolean) => void;
  changed: () => void;
};

function OfferingForm({
  options,
  base,
  start,
  end,
  dirty,
  saved,
}: {
  options: Subjects;
  base: string;
  start: string;
  end: string;
  dirty: Props["dirty"];
  saved: () => void;
}) {
  const action = useAction();
  const [deadline, setDeadline] = useState(options.offerings?.deadline ?? "");
  const [subjects, setSubjects] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      (options.offerings?.subjects ?? []).map((item) => [
        item.subjectId,
        item.compulsory ? "compulsory" : "optional",
      ]),
    ),
  );
  const inactive = (options.offerings?.subjects ?? [])
    .filter(
      ({ subjectId }) => !options.subjects.some(({ _id }) => _id === subjectId),
    )
    .map(({ subjectId, name }) => ({
      _id: subjectId,
      name: `${name} (inactive)`,
      code: "",
    }));
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void action.run(async () => {
      await send(`${base}/offerings`, "PATCH", {
        deadline,
        version: options.offerings?.version ?? 0,
        subjects: Object.entries(subjects)
          .filter(([, kind]) => kind)
          .map(([subjectId, kind]) => ({
            subjectId,
            compulsory: kind === "compulsory",
          })),
      });
      dirty(false);
      saved();
    });
  }
  return (
    <form className={`${panel} space-y-4`} onSubmit={submit}>
      <h2 className="text-lg font-semibold">Class offerings</h2>
      <p className="text-sm text-muted">
        Compulsory subjects apply to every eligible student. Students can choose
        optional subjects through the deadline.
      </p>
      <div className="max-w-xs">
        <Field
          label="Selection deadline"
          type="date"
          min={start}
          max={end}
          value={deadline}
          required
          onChange={(event) => {
            setDeadline(event.target.value);
            dirty(true);
          }}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {[...options.subjects, ...inactive].map((subject) => (
          <Select
            key={subject._id}
            label={subject.name}
            value={subjects[subject._id] ?? ""}
            onChange={(kind) => {
              setSubjects((prior) => ({ ...prior, [subject._id]: kind }));
              dirty(true);
            }}
          >
            <option value="">Not offered</option>
            <option value="compulsory">Compulsory</option>
            <option value="optional">Optional</option>
          </Select>
        ))}
      </div>
      {!options.subjects.length && (
        <p className="text-sm text-muted">
          No active subjects are available in the school catalog.
        </p>
      )}
      <Feedback error={action.error} />
      <button
        className={buttonClass}
        disabled={action.busy || !Object.values(subjects).some(Boolean)}
      >
        {action.busy ? "Saving…" : "Save offerings"}
      </button>
    </form>
  );
}

function BulkSelections({
  base,
  roster,
  offerings,
  dirty,
  saved,
}: {
  base: string;
  roster: RosterStudent[];
  offerings: Offering[];
  dirty: Props["dirty"];
  saved: () => void;
}) {
  const action = useAction();
  const [students, setStudents] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [operation, setOperation] = useState("add");
  const optional = offerings.filter((item) => !item.compulsory);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const reason = new FormData(form).get("reason");
    void action.run(async () => {
      await send(`${base}/subjects`, "POST", {
        operation,
        enrollmentIds: students,
        subjectIds: subjects,
        reason,
      });
      form.reset();
      setStudents([]);
      setSubjects([]);
      dirty(false);
      saved();
    });
  }
  return (
    <form className={`${panel} space-y-4`} onSubmit={submit}>
      <h2 className="text-lg font-semibold">Student subject selections</h2>
      {optional.length > 0 && roster.length > 0 && (
        <label className="inline-flex min-h-11 items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            className="size-5 accent-primary"
            checked={students.length === roster.length}
            onChange={(event) => {
              setStudents(
                event.target.checked
                  ? roster.map(({ enrollmentId }) => enrollmentId)
                  : [],
              );
              dirty(true);
            }}
          />
          Select all students
        </label>
      )}
      {roster.length ? (
        <>
        <ResponsiveTable label="Student subject selections" className="rounded-lg border border-border">
          <thead role="rowgroup" className="bg-tint">
            <tr role="row">
              {optional.length > 0 && (
                <th role="columnheader" scope="col">Select student</th>
              )}
              <th role="columnheader" scope="col">Student</th>
              <th role="columnheader" scope="col">Subjects</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {roster.slice((page - 1) * pageSize, page * pageSize).map((student) => (
              <tr role="row" key={student.enrollmentId}>
                {optional.length > 0 && (
                  <TableCell label="Select student" className="table-selection">
                    <label className="inline-flex min-h-11 min-w-11 items-center">
                      <input
                        type="checkbox"
                        aria-label={`Select ${student.name}`}
                        checked={students.includes(student.enrollmentId)}
                        onChange={(event) => {
                          setStudents(
                            event.target.checked
                              ? [...students, student.enrollmentId]
                              : students.filter(
                                  (id) => id !== student.enrollmentId,
                                ),
                          );
                          dirty(true);
                        }}
                        className="size-5 accent-primary"
                      />
                    </label>
                  </TableCell>
                )}
                <th role="rowheader" scope="row" className="font-medium">
                  {student.name}
                </th>
                <TableCell label="Subjects" className="whitespace-normal">
                  {offerings
                    .filter(({ subjectId }) =>
                      student.subjectIds.includes(subjectId),
                    )
                    .map(({ name }) => name)
                    .join(", ") || "—"}
                </TableCell>
              </tr>
            ))}
          </tbody>
        </ResponsiveTable>
        <Pagination data={{ items: roster, total: roster.length, page, pageSize }} update={setPage} pageSize={pageSize} changePageSize={(value) => { setPageSize(value); setPage(1); }} />
        </>
      ) : (
        <p className="text-sm text-muted">
          No students are enrolled in this class.
        </p>
      )}
      {optional.length > 0 && roster.length > 0 && (
        <>
          <fieldset className="rounded-lg border border-border p-3">
            <legend className="px-2 text-sm font-medium">
              Optional subjects
            </legend>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {optional.map((item) => (
                <label
                  key={item.subjectId}
                  className="flex min-h-8 items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={subjects.includes(item.subjectId)}
                    onChange={(event) => {
                      setSubjects(
                        event.target.checked
                          ? [...subjects, item.subjectId]
                          : subjects.filter((id) => id !== item.subjectId),
                      );
                      dirty(true);
                    }}
                  />{" "}
                  {item.name}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Action" value={operation} onChange={setOperation}>
              <option value="add">Add selected subjects</option>
              <option value="remove">Remove selected subjects</option>
            </Select>
            <label className="space-y-2 text-sm font-medium">
              <span>Reason</span>
              <textarea
                name="reason"
                className={inputClass}
                rows={2}
                required
                maxLength={500}
                onChange={() => dirty(true)}
              />
            </label>
          </div>
          <Feedback error={action.error} />
          <button
            className={buttonClass}
            disabled={action.busy || !students.length || !subjects.length}
          >
            {action.busy
              ? "Saving…"
              : `Apply to ${students.length} ${students.length === 1 ? "student" : "students"}`}
          </button>
        </>
      )}
    </form>
  );
}

export function TeacherSubjects(props: Props) {
  const resource = useResource<Subjects>(`${props.base}/offerings`);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState("");
  const offerings = resource.data?.offerings;
  return (
    <div className="space-y-4">
      <Feedback
        error={resource.error}
        loading={resource.loading}
        retry={resource.reload}
        notice={notice}
      />
      {resource.data &&
        (editing || !offerings ? (
          <OfferingForm
            options={resource.data}
            {...props}
            saved={() => {
              resource.reload();
              props.changed();
              setEditing(false);
              setNotice("Class offerings saved.");
            }}
          />
        ) : (
          <>
            <section
              className={`${panel} flex flex-wrap items-center justify-between gap-4`}
            >
              <div>
                <h2 className="font-semibold">Class offerings</h2>
                <p className="mt-1 text-sm text-muted">
                  Selection deadline {offerings.deadline} ·{" "}
                  {offerings.subjects.length} offered
                </p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {offerings.subjects.map((item) => (
                    <li
                      key={item.subjectId}
                      className="rounded-md bg-tint px-2 py-1 text-xs"
                    >
                      {item.name} ·{" "}
                      {item.compulsory ? "Compulsory" : "Optional"}
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                className={secondaryClass}
                onClick={() => setEditing(true)}
              >
                Edit offerings
              </button>
            </section>
            <BulkSelections
              key={offerings.version}
              base={props.base}
              roster={props.roster}
              offerings={offerings.subjects}
              dirty={props.dirty}
              saved={() => {
                props.changed();
                setNotice("Student selections updated.");
              }}
            />
          </>
        ))}
    </div>
  );
}
