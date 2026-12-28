"use client";

import { ResponsiveTable, TableCell } from "@/components/operations/responsive-table";
import { RecordRow } from "@/components/operations/record-table";
import { Conversation } from "@/components/operations/class-inbox";
import { useEffect, useId, useState } from "react";
import { Users } from "lucide-react";
import Dialog from "@/components/dialog";
import { api, buttonClass, secondaryClass } from "@/lib/api";
import {
  Feedback,
  Heading,
  Pagination,
  Select,
  panel,
  useResource,
  send,
} from "@/components/operations/shared";
import { TeacherSubjects } from "./subjects";
import { TeacherRelationships } from "./relationships";
import { TeacherAttendance } from "./attendance";
import { StudentAssignments, TeacherCoursework } from "./coursework";
import { TeacherPromotions, TeacherReports } from "./reports";
import { TeacherCommunication, TeacherNotes, TeacherNotifications } from "./communication";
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
  const [studentDetail, setStudentDetail] = useState<{ studentId?: string; name: string; email?: string; admissionNumber: string; className?: string; department?: string; photoUrl?: string; attendance?: { present: number; total: number }; fee?: { paidKobo: number; totalKobo: number; status?: string } | null; family?: Array<{ name: string; email?: string; phone?: string; parentId: string }>; work?: { submitted: number; scored: number }; classTeacher?: { name: string; email?: string; id: string } }>();
  const [familyConversation, setFamilyConversation] = useState<{ parentId: string; name: string }>();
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
                  <th role="columnheader" scope="col" className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {rosterPageData.items.map((student) => (
                  <RecordRow key={student.enrollmentId} id={student.admissionNumber || "—"} label={student.name} onView={() => { void api<NonNullable<typeof studentDetail>>(`${base}/students/${student.studentId}`).then(setStudentDetail).catch(() => setStudentDetail({ name: student.name, email: student.email, admissionNumber: student.admissionNumber })); }}>
                    <TableCell label="Student" className="font-medium">{student.name}</TableCell>
                    <TableCell label="Email">{student.email || "—"}</TableCell>
                  </RecordRow>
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
        <>
        <TeacherSubjects
          base={base}
          roster={context.data.roster}
          start={context.data.start}
          end={context.data.end}
          dirty={flag}
          changed={context.reload}
        />
        {!subject && <SubjectChangeRequests base={base} />}
        </>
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
      {context.data && activity === "notifications" && <TeacherNotifications base={base} />}
      {context.data && activity === "notes" && <TeacherNotes base={base} roster={context.data.roster} subject={subject} />}
      {studentDetail && (
        <Dialog label="Student details" onClose={() => setStudentDetail(undefined)}>
          <div className="space-y-5 p-5">
            <div className="flex items-center gap-4">
              {studentDetail.photoUrl ? <img src={studentDetail.photoUrl} alt="" className="h-16 w-16 rounded-full object-cover" /> : <div aria-hidden="true" className="grid h-16 w-16 place-items-center rounded-full bg-tint text-xl font-semibold">{studentDetail.name.slice(0, 1)}</div>}
              <div><h2 className="text-lg font-semibold">{studentDetail.name}</h2><p className="text-sm text-muted">{studentDetail.className ?? assignment.className}{studentDetail.department ? ` · ${studentDetail.department}` : ""}</p></div>
            </div>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-muted">Student ID</dt><dd>{studentDetail.admissionNumber || "—"}</dd></div>
              <div><dt className="text-muted">Email</dt><dd>{studentDetail.email || "—"}</dd></div>
              <div><dt className="text-muted">Class</dt><dd>{studentDetail.className ?? assignment.className}</dd></div>
              {studentDetail.department && <div><dt className="text-muted">Department / arm</dt><dd>{studentDetail.department}</dd></div>}
              <div><dt className="text-muted">Attendance</dt><dd>{studentDetail.attendance ? `${studentDetail.attendance.present} of ${studentDetail.attendance.total} sessions` : "—"}</dd></div>
              <div><dt className="text-muted">Fees paid</dt><dd>{studentDetail.fee ? `₦${(studentDetail.fee.paidKobo / 100).toLocaleString()} paid` : "—"}</dd></div>
              {subject && <div><dt className="text-muted">Subject work</dt><dd>{studentDetail.work ? `${studentDetail.work.submitted} submissions · ${studentDetail.work.scored} scored` : "—"}</dd></div>}
            </dl>
            {studentDetail.family?.length ? <section><h3 className="mb-2 text-sm font-semibold">Linked family</h3><ul className="space-y-2">{studentDetail.family.map((parent) => <li key={parent.parentId} className="rounded-lg border border-border p-3 text-sm"><p className="font-medium">{parent.name}</p><p className="text-muted">{parent.email} {parent.phone && `· ${parent.phone}`}</p>{!subject && <button type="button" className="mt-2 inline-flex text-primary hover:underline" onClick={() => setFamilyConversation(parent)}>Message family</button>}</li>)}</ul></section> : <p className="text-sm text-muted">No linked family contacts.</p>}
            {!subject && familyConversation && studentDetail.studentId && <Conversation key={`${studentDetail.studentId}/${familyConversation.parentId}`} path={`${base}/messages/${studentDetail.studentId}/${familyConversation.parentId}`} side="teacher" name={familyConversation.name} />}
            {subject && studentDetail.classTeacher && <a className="inline-flex rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-tint" href={studentDetail.classTeacher.email ? `mailto:${studentDetail.classTeacher.email}?subject=${encodeURIComponent(`Student support: ${studentDetail.name}`)}` : `mailto:?subject=${encodeURIComponent(`Student support: ${studentDetail.name}`)}`}>Contact class teacher · {studentDetail.classTeacher.name}</a>}
          </div>
        </Dialog>
      )}
    </>
  );
}

type SubjectChange = { _id: string; studentName: string; reason: string; requestedSubjects: string[]; createdAt: string };
function SubjectChangeRequests({ base }: { base: string }) {
  const [items, setItems] = useState<SubjectChange[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api<SubjectChange[]>(`${base}/subject-change-requests`, { signal: controller.signal }).then(setItems).catch((reason: Error) => { if (!controller.signal.aborted) setError(reason.message); });
    return () => controller.abort();
  }, [base, attempt]);
  async function review(item: SubjectChange, decision: "approve" | "reject") {
    setBusy(item._id); setError("");
    try { await send(`${base}/subject-change-requests/${item._id}`, "PATCH", { decision }); setAttempt((value) => value + 1); }
    catch (reason) { setError((reason as Error).message); }
    finally { setBusy(""); }
  }
  return <section className={`${panel} space-y-3`}><h2 className="font-semibold">Subject change requests</h2>{error && <p role="alert" className="text-sm text-red-700">{error}</p>}{items.map((item) => <article key={item._id} className="rounded-lg border border-border p-4"><div className="flex flex-wrap justify-between gap-2"><div><h3 className="font-medium">{item.studentName}</h3><p className="mt-1 text-sm text-muted">{item.reason}</p></div><time className="text-xs text-muted">{new Date(item.createdAt).toLocaleDateString()}</time></div><p className="mt-2 text-sm">Requested subjects: {item.requestedSubjects.join(", ") || "No optional subjects"}</p><div className="mt-3 flex gap-2"><button type="button" className={buttonClass} disabled={Boolean(busy)} onClick={() => void review(item, "approve")}>Approve</button><button type="button" className={secondaryClass} disabled={Boolean(busy)} onClick={() => void review(item, "reject")}>Reject</button></div></article>)}{!items.length && !error && <p className="text-sm text-muted">No subject change requests are waiting for review.</p>}</section>;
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

