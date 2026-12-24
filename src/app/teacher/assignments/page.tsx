"use client";

import { useState } from "react";
import { BookOpen, CalendarCheck, Link2, Users } from "lucide-react";
import {
  Feedback,
  Heading,
  Select,
  panel,
  tableClass,
  useResource,
} from "@/components/operations/shared";
import { TeacherSubjects } from "./subjects";
import { TeacherRelationships } from "./relationships";
import { TeacherAttendance } from "./attendance";

type Assignment = {
  _id: string;
  className: string;
  kind: "class" | "subject";
  subjectName?: string | null;
  session: string;
  term: string;
  active: boolean;
};

export type RosterStudent = {
  studentId: string;
  enrollmentId: string;
  name: string;
  admissionNumber: string;
  subjectIds: string[];
};

type Context = {
  roster: RosterStudent[];
  start: string;
  end: string;
  today: string;
};

const tabs = [
  { name: "Roster", icon: Users },
  { name: "Subjects", icon: BookOpen, classOnly: true },
  { name: "Family links", icon: Link2, classOnly: true },
  { name: "Attendance", icon: CalendarCheck },
] as const;

function TeachingWorkspace({
  assignment,
  switching,
}: {
  assignment: Assignment;
  switching: (dirty: boolean) => void;
}) {
  const base = `/api/teacher/assignments/${assignment._id}`;
  const context = useResource<Context>(base, true);
  const [tab, setTab] = useState<(typeof tabs)[number]["name"]>("Roster");
  const [dirty, setDirty] = useState(false);
  function flag(value: boolean) {
    setDirty(value);
    switching(value);
  }
  const subject = assignment.kind === "subject";
  return (
    <>
      <section
        className={`${panel} flex flex-wrap items-center justify-between gap-4`}
      >
        <div>
          <p className="text-sm font-semibold text-primary">
            {subject ? "Subject teaching" : "Class teaching"}
          </p>
          <h2 className="mt-1 text-xl font-semibold">
            {assignment.className}
            {subject && ` · ${assignment.subjectName ?? "Assigned subject"}`}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {assignment.session} · {assignment.term}
          </p>
        </div>
        {context.data && (
          <div className="flex items-center gap-2 rounded-lg bg-tint px-3 py-2 text-sm font-medium">
            <Users size={17} aria-hidden="true" />
            {context.data.roster.length}{" "}
            {context.data.roster.length === 1 ? "student" : "students"}
          </div>
        )}
      </section>
      <nav
        aria-label="Teaching activities"
        className="flex flex-wrap gap-2 border-b border-border"
      >
        {tabs.map(
          ({ name, icon: Icon, ...options }) =>
            (!("classOnly" in options) || !subject) && (
              <button
                key={name}
                type="button"
                aria-current={tab === name ? "page" : undefined}
                className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-sm font-semibold ${tab === name ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground"}`}
                onClick={() => {
                  if (
                    name === tab ||
                    (dirty && !window.confirm("Discard your unsaved changes?"))
                  )
                    return;
                  flag(false);
                  setTab(name);
                }}
              >
                <Icon size={16} aria-hidden="true" /> {name}
              </button>
            ),
        )}
      </nav>
      <Feedback
        error={context.error}
        loading={context.loading}
        retry={context.reload}
      />
      {context.data && tab === "Roster" && (
        <section className="overflow-hidden rounded-xl border border-border bg-surface">
          <h2 className="border-b border-border px-4 py-3 text-base font-semibold">
            {subject ? "Subject roster" : "Class roster"}
          </h2>
          {context.data.roster.length ? (
            <div className="overflow-x-auto">
              <table className={tableClass}>
                <thead className="bg-tint">
                  <tr>
                    <th scope="col">Student</th>
                    <th scope="col">Admission number</th>
                  </tr>
                </thead>
                <tbody>
                  {context.data.roster.map((student) => (
                    <tr key={student.enrollmentId}>
                      <th scope="row" className="font-medium">
                        {student.name}
                      </th>
                      <td className="text-muted">
                        {student.admissionNumber || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="p-4 text-sm text-muted">
              No students are enrolled in this {subject ? "subject" : "class"}.
            </p>
          )}
        </section>
      )}
      {context.data && tab === "Subjects" && (
        <TeacherSubjects
          base={base}
          roster={context.data.roster}
          start={context.data.start}
          end={context.data.end}
          dirty={flag}
          changed={context.reload}
        />
      )}
      {context.data && tab === "Family links" && (
        <TeacherRelationships base={base} roster={context.data.roster} />
      )}
      {context.data && tab === "Attendance" && (
        <TeacherAttendance
          base={base}
          context={context.data}
          subject={subject}
          dirty={flag}
        />
      )}
    </>
  );
}

export default function TeacherAssignmentsPage() {
  const resource = useResource<Assignment[]>("/api/teacher/assignments");
  const [choice, setChoice] = useState("");
  const [dirty, setDirty] = useState(false);
  const active = resource.data?.filter((item) => item.active) ?? [];
  const assignment = active.find(({ _id }) => _id === choice) ?? active[0];
  const past = resource.data?.filter((item) => !item.active) ?? [];
  return (
    <div className="space-y-5">
      <Heading title="Teaching workspace">
        Choose a current assignment to open its roster and activities.
      </Heading>
      <Feedback
        error={resource.error}
        retry={resource.reload}
        loading={resource.loading}
      />
      {assignment && (
        <>
          {active.length > 1 && (
            <div className="max-w-xl">
              <Select
                label="Teaching context"
                value={assignment._id}
                onChange={(id) => {
                  if (dirty && !window.confirm("Discard your unsaved changes?"))
                    return;
                  setDirty(false);
                  setChoice(id);
                }}
              >
                <optgroup label="Class teaching">
                  {active
                    .filter(({ kind }) => kind === "class")
                    .map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.className} · Class teacher
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Subject teaching">
                  {active
                    .filter(({ kind }) => kind === "subject")
                    .map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.className} ·{" "}
                        {item.subjectName ?? "Assigned subject"}
                      </option>
                    ))}
                </optgroup>
              </Select>
            </div>
          )}
          <TeachingWorkspace
            key={assignment._id}
            assignment={assignment}
            switching={setDirty}
          />
        </>
      )}
      {resource.data && !assignment && (
        <p className={`${panel} text-sm text-muted`}>
          You have no teaching assignments in the active term.
        </p>
      )}
      {past.length > 0 && (
        <details className={panel}>
          <summary className="cursor-pointer font-semibold">
            Assignments outside the current term
          </summary>
          <ul className="mt-3 divide-y divide-border text-sm">
            {past.map((item) => (
              <li key={item._id} className="py-2">
                {item.className} · {item.subjectName ?? "Class teacher"} ·{" "}
                {item.session} · {item.term}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
