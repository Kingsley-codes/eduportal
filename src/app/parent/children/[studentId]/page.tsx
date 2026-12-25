"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api, secondaryClass } from "@/lib/api";

type Profile = { student: { firstName: string; lastName: string; StudentID?: string; class?: string; department?: string }; enrollments: { sessionId: string; className: string; departmentName?: string }[] };
type Attendance = { sessionId: string; className: string; present: number; absent: number; eligibleDays: number; percentage: number | null }[];
type Assignment = { label: string; subject?: string; deadline: string; overdue: boolean; submittedAt?: string | null; score?: { units: number; feedback?: string } | null };
type Reports = { termId: string; snapshot?: { average?: number; subjects?: { name: string; total: number; grade: string }[]; promotion?: string }; updatedAt: string }[];

export default function ParentChildPage() {
  const params = useParams<{ studentId: string }>();
  const [profile, setProfile] = useState<Profile>();
  const [attendance, setAttendance] = useState<Attendance>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [reports, setReports] = useState<Reports>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const id = encodeURIComponent(params.studentId);
    Promise.all([
      api<Profile>(`/api/parent/children/${id}/profile`, { signal: controller.signal }),
      api<Attendance>(`/api/parent/children/${id}/attendance`, { signal: controller.signal }),
      api<Assignment[]>(`/api/parent/children/${id}/assignments`, { signal: controller.signal }),
      api<Reports>(`/api/parent/children/${id}/results`, { signal: controller.signal }),
    ]).then(([a, b, c, d]) => { setProfile(a); setAttendance(b); setAssignments(c); setReports(d); })
      .catch((issue: Error) => { if (!controller.signal.aborted) setError(issue.message); });
    return () => controller.abort();
  }, [params.studentId]);
  return <div className="space-y-6">
    <Link href="/parent/children" className={secondaryClass}>Back to children</Link>
    {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    {!profile && !error && <p role="status" className="text-sm text-muted">Loading student records…</p>}
    {profile && <>
      <header><h1 className="text-3xl font-bold">{profile.student.firstName} {profile.student.lastName}</h1><p className="mt-1 text-sm text-muted">{profile.student.StudentID} · {profile.student.class}{profile.student.department ? ` · ${profile.student.department}` : ""}</p></header>
      <section className="rounded-xl border border-border bg-surface p-5"><h2 className="font-semibold">Class history</h2><ul className="mt-3 divide-y divide-border">{profile.enrollments.map((item) => <li key={`${item.sessionId}/${item.className}`} className="py-2 text-sm">{item.className}{item.departmentName ? ` · ${item.departmentName}` : ""}</li>)}</ul></section>
      <section className="rounded-xl border border-border bg-surface p-5"><h2 className="font-semibold">Attendance</h2>{attendance.length ? <ul className="mt-3 divide-y divide-border">{attendance.map((row) => <li key={row.sessionId} className="flex justify-between gap-3 py-2 text-sm"><span>{row.className} · {row.eligibleDays} recorded days</span><span>{row.present} present · {row.absent} absent · {row.percentage ?? "—"}%</span></li>)}</ul> : <p className="mt-2 text-sm text-muted">No attendance registers have been recorded.</p>}</section>
      <section className="rounded-xl border border-border bg-surface p-5"><h2 className="font-semibold">Assignments</h2>{assignments.length ? <ul className="mt-3 divide-y divide-border">{assignments.map((item, i) => <li key={`${item.label}/${i}`} className="py-3 text-sm"><p className="font-medium">{item.subject} · {item.label}</p><p className="text-muted">Due {item.deadline} · {item.submittedAt ? `Submitted ${new Date(item.submittedAt).toLocaleDateString()}` : item.overdue ? "Overdue" : "Not submitted"}</p>{item.score && <p className="mt-1">Score: {item.score.units}{item.score.feedback ? ` · ${item.score.feedback}` : ""}</p>}</li>)}</ul> : <p className="mt-2 text-sm text-muted">No published assignments.</p>}</section>
      <section className="rounded-xl border border-border bg-surface p-5"><h2 className="font-semibold">Published reports</h2>{reports.length ? reports.map((report) => <article key={report.termId} className="mt-3 border-t border-border pt-3"><p className="font-medium">Term average: {report.snapshot?.average?.toFixed(1) ?? "—"} · {report.snapshot?.promotion ?? ""}</p><ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">{report.snapshot?.subjects?.map((subject) => <li key={subject.name}>{subject.name}: {subject.total} ({subject.grade})</li>)}</ul></article>) : <p className="mt-2 text-sm text-muted">No published, fully paid reports are available.</p>}</section>
    </>}
  </div>;
}
