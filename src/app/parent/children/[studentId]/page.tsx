"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api, secondaryClass } from "@/lib/api";
import ReportCards from "@/components/portal-pages/report-cards";

type Profile = { student: { firstName: string; lastName: string; StudentID?: string; class?: string; department?: string }; enrollments: { sessionId: string; className: string; departmentName?: string }[] };
type Attendance = { sessionId: string; className: string; present: number; absent: number; termId: string; termName?: string; eligibleDays: number; recordedDays: number; percentage: number | null; records: { subjectName: string; present: boolean }[] }[];
type Assignment = { label: string; subject?: string; deadline: string; maxUnits: number; overdue: boolean; submittedAt?: string | null; score?: { units: number; feedback?: string } | null };
type AssignmentStatus = "all" | "submitted" | "overdue" | "not_due";
type Reports = { termId: string; comment?: string; principalComment?: string; snapshot?: { average?: number; position?: number; subjects?: { name: string; total: number; grade: string; position?: number }[]; attendance?: { subjectId: string | null; present: number; absent: number }[]; promotion?: string }; updatedAt: string; history?: { snapshot?: Reports[number]["snapshot"]; comment?: string; principalComment?: string; changedAt: string; reason: string; version?: number }[] }[];
type AssignedSubject = { subjectId: string; name: string; compulsory: boolean };
type Score = { componentId: string; subject: string; assessment: string; kind: "assignment" | "test" | "exam"; units: number; maxUnits: number };
const tabs = ["Class history", "Attendance", "Assigned subjects", "Assignments", "Scores", "Reports"] as const;

export default function ParentChildPage() {
  const params = useParams<{ studentId: string }>();
  const [profile, setProfile] = useState<Profile>();
  const [attendance, setAttendance] = useState<Attendance>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [reports, setReports] = useState<Reports>([]);
  const [subjects, setSubjects] = useState<AssignedSubject[]>([]);
  const [scores, setScores] = useState<Score[]>([]);
  const [tab, setTab] = useState<(typeof tabs)[number]>(tabs[0]);
  const [assignmentStatus, setAssignmentStatus] = useState<AssignmentStatus>("all");
  const [scoreSubject, setScoreSubject] = useState("all");
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const id = encodeURIComponent(params.studentId);
    Promise.all([
      api<Profile>(`/api/parent/children/${id}/profile`, { signal: controller.signal }),
      api<Attendance>(`/api/parent/children/${id}/attendance`, { signal: controller.signal }),
      api<Assignment[]>(`/api/parent/children/${id}/assignments`, { signal: controller.signal }),
      api<Reports>(`/api/parent/children/${id}/results`, { signal: controller.signal }),
      api<AssignedSubject[]>(`/api/parent/children/${id}/subjects`, { signal: controller.signal }),
      api<Score[]>(`/api/parent/children/${id}/scores`, { signal: controller.signal }),
    ]).then(([a, b, c, d, e, f]) => { setProfile(a); setAttendance(b); setAssignments(c); setReports(d); setSubjects(e); setScores(f); })
      .catch((issue: Error) => { if (!controller.signal.aborted) setError(issue.message); });
    return () => controller.abort();
  }, [params.studentId]);
  const visibleAssignments = assignments.filter((item) => {
    if (assignmentStatus === "all") return true;
    if (assignmentStatus === "submitted") return Boolean(item.submittedAt);
    if (assignmentStatus === "overdue") return !item.submittedAt && item.overdue;
    return !item.submittedAt && !item.overdue;
  });
  const scoreSubjects = [...new Set(scores.map((item) => item.subject))].sort((a, b) => a.localeCompare(b));
  const visibleScores = scores.filter((item) => scoreSubject === "all" || item.subject === scoreSubject);
  return <div className="space-y-6">
    <Link href="/parent/children" className={secondaryClass}>Back to children</Link>
    {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    {!profile && !error && <p role="status" className="text-sm text-muted">Loading student records…</p>}
    {profile && <>
      <header><h1 className="text-3xl font-bold">{profile.student.firstName} {profile.student.lastName}</h1><p className="mt-1 text-sm text-muted">{profile.student.StudentID} · {profile.student.class}{profile.student.department ? ` · ${profile.student.department}` : ""}</p></header>
      <nav aria-label="Student details" className="flex gap-2 overflow-x-auto border-b border-border">
        {tabs.map((label) => <button key={label} type="button" aria-current={tab === label ? "page" : undefined} onClick={() => setTab(label)} className={`min-h-11 shrink-0 border-b-2 px-3 text-sm font-medium ${tab === label ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground"}`}>{label}</button>)}
      </nav>
      {tab === "Class history" && <section className="rounded-xl border border-border bg-surface p-5"><h2 className="font-semibold">Class history</h2><ul className="mt-3 divide-y divide-border">{profile.enrollments.map((item) => <li key={`${item.sessionId}/${item.className}`} className="py-2 text-sm">{item.className}{item.departmentName ? ` · ${item.departmentName}` : ""}</li>)}</ul></section>}
      {tab === "Attendance" && <section className="rounded-xl border border-border bg-surface p-5"><h2 className="font-semibold">Attendance</h2>{attendance.length ? <ul className="mt-3 divide-y divide-border">{attendance.map((row) => { const subjects = [...new Set(row.records.map((record) => record.subjectName))]; return <li key={`${row.sessionId}/${row.termId}`} className="py-3 text-sm"><div className="flex flex-wrap justify-between gap-2"><span className="font-medium">{row.className} {row.termName} · {row.recordedDays} recorded days / {row.eligibleDays} eligible days</span><span>{row.present} present · {row.absent} absent · {row.percentage ?? "—"}% of recorded days present</span></div>{subjects.some((name) => name !== "Class register") && <ul className="mt-2 grid gap-1 pl-3 text-xs text-muted sm:grid-cols-2">{subjects.filter((name) => name !== "Class register").map((name) => { const records = row.records.filter((record) => record.subjectName === name); const present = records.filter((record) => record.present).length; return <li key={name}>{name}: {present}/{records.length} sessions present</li>; })}</ul>}</li>; })}</ul> : <p className="mt-2 text-sm text-muted">No attendance registers have been recorded.</p>}</section>}
      {tab === "Assigned subjects" && <section className="rounded-xl border border-border bg-surface p-5"><h2 className="font-semibold">Assigned subjects</h2>{subjects.length ? <ul className="mt-3 divide-y divide-border">{subjects.map((item) => <li key={item.subjectId} className="flex justify-between gap-3 py-2 text-sm"><span>{item.name}</span><span className="text-muted">{item.compulsory ? "Compulsory" : "Optional"}</span></li>)}</ul> : <p className="mt-2 text-sm text-muted">No assigned subjects are available.</p>}</section>}
      {tab === "Assignments" && <section className="rounded-xl border border-border bg-surface p-5"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-semibold">Assignments</h2><p className="mt-1 text-sm text-muted">Showing {visibleAssignments.length} of {assignments.length} assignments</p></div><label className="grid gap-1 text-sm font-medium">Filter assignments<select aria-label="Filter assignments by status" className="min-h-10 rounded-lg border border-border bg-background px-3 text-sm font-normal" value={assignmentStatus} onChange={(event) => setAssignmentStatus(event.target.value as AssignmentStatus)}><option value="all">All statuses</option><option value="submitted">Submitted</option><option value="overdue">Overdue</option><option value="not_due">Unsubmitted, not yet due</option></select></label></div>{assignments.length ? visibleAssignments.length ? <ul className="mt-3 divide-y divide-border">{visibleAssignments.map((item, i) => <li key={`${item.label}/${i}`} className="py-3 text-sm"><p className="font-medium">{item.subject} · {item.label}</p><p className="text-muted">Due {item.deadline} · {item.submittedAt ? `Submitted ${new Date(item.submittedAt).toLocaleDateString()}` : item.overdue ? "Overdue" : "Not submitted"}</p>{item.score && <div className="mt-2"><p className="font-semibold">Score: {item.score.units / 100} / {item.maxUnits / 100}</p>{item.score.feedback && <p className="mt-1 whitespace-pre-wrap text-muted">Teacher feedback: {item.score.feedback}</p>}</div>}</li>)}</ul> : <p className="mt-3 text-sm text-muted">There are no assignments with this status.</p> : <p className="mt-3 text-sm text-muted">No published assignments.</p>}</section>}
      {tab === "Scores" && <section className="rounded-xl border border-border bg-surface p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">Published scores</h2><p className="mt-1 text-sm text-muted">Published assignment and test scores are shown here. Exam scores appear after fees are fully paid. Official report sheets are published separately.</p></div>{scoreSubjects.length > 0 && <label className="grid gap-1 text-sm font-medium">Filter by subject<select aria-label="Filter published scores by subject" className="min-h-10 rounded-lg border border-border bg-background px-3 text-sm font-normal" value={scoreSubject} onChange={(event) => setScoreSubject(event.target.value)}><option value="all">All subjects</option>{scoreSubjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></label>}</div>{scores.length ? visibleScores.length ? <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-tint"><tr><th className="p-2">Subject</th><th className="p-2">Assessment</th><th className="p-2">Type</th><th className="p-2">Score</th></tr></thead><tbody>{visibleScores.map((score) => <tr className="border-t border-border" key={score.componentId}><td className="p-2">{score.subject}</td><td className="p-2">{score.assessment}</td><td className="p-2 capitalize">{score.kind}</td><td className="p-2 font-medium">{score.units / 100} / {score.maxUnits / 100}</td></tr>)}</tbody></table></div> : <p className="mt-3 text-sm text-muted">No published scores for this subject.</p> : <p className="mt-3 text-sm text-muted">No published scores are available.</p>}</section>}
      {tab === "Reports" && <section className="space-y-4 rounded-xl border border-border bg-surface p-5"><div><h2 className="font-semibold">Published reports</h2><p className="mt-1 text-sm text-muted">Official results, class position and promotion outcome.</p></div>{reports.length ? <><div className="grid gap-3 sm:grid-cols-2">{reports.map((report) => <article key={report.termId} className="rounded-xl border border-border bg-background p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Term record</p><p className="mt-2 text-2xl font-bold">{(report.snapshot?.average == null ? undefined : (report.snapshot.average / 100).toFixed(1)) ?? "—"}<span className="ml-1 text-sm font-medium text-muted">average</span></p><p className="mt-1 text-sm text-muted">Position {report.snapshot?.position ?? "—"} · {report.snapshot?.promotion ?? "Promotion pending"}</p></article>)}</div><ReportCards student={`${profile.student.firstName} ${profile.student.lastName}`} identifier={profile.student.StudentID} className={profile.student.class} reports={reports} /></> : <p className="text-sm text-muted">No published, fully paid reports are available.</p>}</section>}
    </>}
  </div>;
}
