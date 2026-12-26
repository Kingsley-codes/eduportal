"use client";

import { ResponsiveTable, TableCell } from "@/components/operations/responsive-table";
import { useEffect, useId, useState } from "react";
import { Users } from "lucide-react";
import Dialog from "@/components/dialog";
import { api } from "@/lib/api";
import {
  Feedback,
  Heading,
  Pagination,
  Select,
  panel,
  useResource,
} from "@/components/operations/shared";
import { TeacherSubjects } from "./subjects";
import { TeacherRelationships } from "./relationships";
import { TeacherAttendance } from "./attendance";
import { StudentAssignments, TeacherCoursework } from "./coursework";
import { TeacherPromotions, TeacherReports } from "./reports";
import { TeacherCommunication, TeacherNotes } from "./communication";
import { TeachingFeedback, useTeaching } from "../teacher-workspace";
import {
  activityLabel,
  assignmentLabel,
  roleNames,
  type Activity,
  type Assignment,
  type RosterStudent,
  type TeachingRole,
} from "../teaching";

type Context = {
  roster: RosterStudent[];
  start: string;
  end: string;
  today: string;
};

function TeachingWorkspace({
  assignment,
  activity,
}: {
  assignment: Assignment;
  activity: Activity;
}) {
  const base = `/api/teacher/assignments/${assignment._id}`;
  const context = useResource<Context>(base, true);
  const { setDirtyForm } = useTeaching();
  const formId = useId();
  const [studentDetail, setStudentDetail] = useState<{ name: string; email?: string; admissionNumber: string; className?: string; department?: string }>();
  const [rosterPage, setRosterPage] = useState(1);
  const [rosterPageSize, setRosterPageSize] = useState(20);

  useEffect(() => {
    return () => setDirtyForm((current) => (current === formId ? null : current));
  }, [formId, setDirtyForm]);

  function flag(dirty: boolean) {
    setDirtyForm((current) => {
      if (dirty) return formId;
      return current === formId ? null : current;
    });
  }
  const subject = assignment.kind === "subject";
  const roster = context.data?.roster ?? [];
  const rosterPageData = {
    items: roster.slice((rosterPage - 1) * rosterPageSize, rosterPage * rosterPageSize),
    total: roster.length,
    page: rosterPage,
    pageSize: rosterPageSize,
  };
  return (
    <>
      <section
        className={`${panel} flex flex-wrap items-center justify-between gap-4`}
      >
        <div>
          <p className="text-sm font-semibold text-primary">
            {roleNames[assignment.kind]}
          </p>
          <h2 className="mt-1 text-xl font-semibold">
            {assignmentLabel(assignment)}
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
      <Feedback
        error={context.error}
        loading={context.loading}
        retry={context.reload}
      />
      {context.data && activity === "roster" && (
        <section className="overflow-hidden rounded-xl border border-border bg-surface">
          <h2 className="border-b border-border px-4 py-3 text-base font-semibold">
            {subject ? "Subject roster" : "Class roster"}
          </h2>
          {context.data.roster.length ? (
            <>
            <ResponsiveTable label={subject ? "Subject roster" : "Class roster"}>
              <thead role="rowgroup" className="bg-tint">
                <tr role="row">
                  <th role="columnheader" scope="col">Student ID</th>
                  <th role="columnheader" scope="col">Student</th>
                  <th role="columnheader" scope="col">Email</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {rosterPageData.items.map((student) => (
                  <tr role="row" key={student.enrollmentId}>
                    <TableCell label="Student ID" className="text-muted">
                      {student.admissionNumber || "—"}
                    </TableCell>
                    <th role="rowheader" scope="row" className="font-medium">
                      <button type="button" className="text-left text-primary underline" onClick={() => { void api<{ name: string; email?: string; admissionNumber: string; className?: string; department?: string }>(`${base}/students/${student.studentId}`).then(setStudentDetail).catch(() => setStudentDetail({ name: student.name, email: student.email, admissionNumber: student.admissionNumber })); }}>{student.name}</button>
                    </th>
                    <TableCell label="Email">{student.email || "—"}</TableCell>
                  </tr>
                ))}
              </tbody>
            </ResponsiveTable>
            <Pagination data={rosterPageData} update={setRosterPage} pageSize={rosterPageSize} changePageSize={(value) => { setRosterPageSize(value); setRosterPage(1); }} />
            </>
          ) : (
            <p className="p-4 text-sm text-muted">
              No students are enrolled in this {subject ? "subject" : "class"}.
            </p>
          )}
        </section>
      )}
      {context.data && activity === "subjects" && (
        <TeacherSubjects
          base={base}
          roster={context.data.roster}
          start={context.data.start}
          end={context.data.end}
          dirty={flag}
          changed={context.reload}
        />
      )}
      {context.data && activity === "family-links" && (
        <TeacherRelationships base={base} roster={context.data.roster} />
      )}
      {context.data && activity === "attendance" && (
        <TeacherAttendance
          base={base}
          context={context.data}
          subject={subject}
          dirty={flag}
        />
      )}
      {context.data && activity === "coursework" && (
        <TeacherCoursework base={base} subject={subject} end={context.data.end} today={context.data.today} dirty={flag} />
      )}
      {context.data && subject && activity === "assignments" && (
        <StudentAssignments
          base={base}
          today={context.data.today}
          end={context.data.end}
          dirty={flag}
        />
      )}
      {context.data && activity === "reports" && <TeacherReports base={base} roster={context.data.roster} dirty={flag} />}
      {context.data && activity === "promotions" && <TeacherPromotions base={base} roster={context.data.roster} dirty={flag} />}
      {context.data && activity === "communication" && <TeacherCommunication base={base} />}
      {context.data && activity === "notes" && <TeacherNotes base={base} roster={context.data.roster} subject={subject} />}
      {studentDetail && (
        <Dialog label="Student details" onClose={() => setStudentDetail(undefined)}>
          <div className="space-y-3 p-5">
            <h2 className="text-lg font-semibold">{studentDetail.name}</h2>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-muted">Student ID</dt><dd>{studentDetail.admissionNumber || "—"}</dd></div>
              <div><dt className="text-muted">Email</dt><dd>{studentDetail.email || "—"}</dd></div>
              <div><dt className="text-muted">Class</dt><dd>{studentDetail.className ?? assignment.className}</dd></div>
              {studentDetail.department && <div><dt className="text-muted">Department / arm</dt><dd>{studentDetail.department}</dd></div>}
            </dl>
          </div>
        </Dialog>
      )}
    </>
  );
}

export default function TeacherActivity({
  activity,
  requestedRole,
}: {
  activity: Activity;
  requestedRole?: TeachingRole;
}) {
  const { role, assignment, assignments, chooseAssignment } = useTeaching();
  return (
    <div className="space-y-5">
      <Heading title={activityLabel(activity, requestedRole ?? role)} />
      <TeachingFeedback requestedRole={requestedRole} />
      {assignment && (!requestedRole || requestedRole === role) && (
        <>
          {assignments.length > 1 && (
            <div className="max-w-xl">
              <Select
                label={role === "class" ? "Class assignment" : "Subject assignment"}
                value={assignment._id}
                onChange={chooseAssignment}
              >
                {assignments.map((item) => (
                  <option key={item._id} value={item._id}>
                    {assignmentLabel(item)}
                  </option>
                ))}
              </Select>
            </div>
          )}
          <TeachingWorkspace
            key={`${activity}-${assignment._id}`}
            assignment={assignment}
            activity={activity}
          />
        </>
      )}
    </div>
  );
}

