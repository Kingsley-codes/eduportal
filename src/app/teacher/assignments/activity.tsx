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
  const [subjectView, setSubjectView] = useState<"selections" | "requests">("selections");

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
      {activity === "subjects" && !subject && <div role="tablist" aria-label="Class subject tools" className="mb-1 flex gap-2 overflow-x-auto border-b border-border"><button type="button" role="tab" aria-selected={subjectView === "selections"} className={`min-h-11 whitespace-nowrap border-b-2 px-4 text-sm font-semibold ${subjectView === "selections" ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground"}`} onClick={() => setSubjectView("selections")}>Subject selections</button><button type="button" role="tab" aria-selected={subjectView === "requests"} className={`min-h-11 whitespace-nowrap border-b-2 px-4 text-sm font-semibold ${subjectView === "requests" ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground"}`} onClick={() => setSubjectView("requests")}>Change requests</button></div>}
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
        <div className="space-y-4">
          {(subject || subjectView === "selections") && <TeacherSubjects base={base} roster={context.data.roster} start={context.data.start} end={context.data.end} dirty={flag} changed={context.reload} />}
          {!subject && subjectView === "requests" && <SubjectChangeRequests base={base} />}
        </div>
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
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [reviewing, setReviewing] = useState<{ item: SubjectChange; decision: "approve" | "reject" }>();
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    api<SubjectChange[]>(`${base}/subject-change-requests`, { signal: controller.signal }).then(setItems).catch((reason: Error) => { if (!controller.signal.aborted) setError(reason.message); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [base, attempt]);
  async function review(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reviewing) return;
    const reviewerNote = String(new FormData(event.currentTarget).get("reviewerNote") ?? "").trim();
    setBusy(reviewing.item._id); setError("");
    try { await send(`${base}/subject-change-requests/${reviewing.item._id}`, "PATCH", { decision: reviewing.decision, reviewerNote }); setReviewing(undefined); setAttempt((value) => value + 1); }
    catch (reason) { setError((reason as Error).message); }
    finally { setBusy(""); }
  }
  return <section className={`${panel} space-y-4`}><header className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Class administration</p><h2 className="mt-1 text-lg font-semibold">Subject change requests</h2></div><span className="rounded-full bg-tint px-3 py-1 text-xs font-semibold text-primary">{items.length} awaiting review</span></header>{error && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/30 dark:text-red-200">{error}</p>}{loading && <p className="text-sm text-muted">Loading subject change requests…</p>}<div className="grid gap-3">{items.map((item) => <article key={item._id} className="rounded-xl border border-border bg-background p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">{item.studentName}</h3><p className="mt-1 text-xs text-muted">Requested {new Date(item.createdAt).toLocaleDateString()}</p></div><span className="rounded-md bg-surface px-2.5 py-1 text-xs font-medium text-muted">After deadline</span></div><div className="mt-4 grid gap-4 sm:grid-cols-2"><div><p className="text-xs font-semibold uppercase tracking-wide text-muted">Student’s reason</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6">{item.reason}</p></div><div><p className="text-xs font-semibold uppercase tracking-wide text-muted">Requested subjects</p><p className="mt-1 text-sm leading-6">{item.requestedSubjects.join(", ") || "No optional subjects"}</p></div></div><div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-border pt-3"><button type="button" className={secondaryClass} disabled={Boolean(busy)} onClick={() => setReviewing({ item, decision: "reject" })}>Decline request</button><button type="button" className={buttonClass} disabled={Boolean(busy)} onClick={() => setReviewing({ item, decision: "approve" })}>Approve change</button></div></article>)}</div>{!loading && !items.length && !error && <div className="rounded-xl border border-dashed border-border p-7 text-center"><p className="text-sm font-medium">No subject changes need review</p><p className="mt-1 text-xs text-muted">New requests from your assigned class will appear here.</p></div>}{reviewing && <Dialog label={reviewing.decision === "approve" ? "Approve subject change" : "Decline subject change"} onClose={() => { if (!busy) setReviewing(undefined); }}><form className="space-y-4" onSubmit={review}><div><p className="text-xs font-semibold uppercase tracking-wider text-primary">{reviewing.item.studentName}</p><h3 className="mt-1 text-xl font-semibold">{reviewing.decision === "approve" ? "Approve this subject change?" : "Decline this request?"}</h3><p className="mt-2 text-sm text-muted">{reviewing.item.requestedSubjects.join(", ") || "No optional subjects"}</p></div><label className="grid gap-1.5 text-sm font-medium">Decision note<textarea className="min-h-24 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-primary" name="reviewerNote" maxLength={500} required placeholder="Explain the decision for the student and audit history." /></label><Feedback error={error} /><div className="flex justify-end gap-2"><button className={secondaryClass} type="button" disabled={Boolean(busy)} onClick={() => setReviewing(undefined)}>Cancel</button><button className={buttonClass} disabled={Boolean(busy)}>{busy ? "Saving…" : reviewing.decision === "approve" ? "Confirm approval" : "Confirm decline"}</button></div></form></Dialog>}</section>;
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

