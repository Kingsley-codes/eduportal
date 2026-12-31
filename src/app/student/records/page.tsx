"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import ReportCards from "@/components/portal-pages/report-cards";
import StudentScores from "@/components/operations/student-scores";

type Attendance = { className: string; present: number; absent: number; eligibleDays: number; percentage: number | null }[];
type Report = { termId: string; comment?: string; principalComment?: string; snapshot?: { average?: number; position?: number; promotion?: string; subjects?: { name: string; total: number; grade: string; position?: number }[]; attendance?: { subjectId: string | null; present: number; absent: number }[] } };
type Profile = { student: { firstName: string; lastName: string; StudentID?: string; class?: string; department?: string }; enrollments: { className: string; departmentName?: string }[] };

export default function StudentRecordsPage() {
  const [profile, setProfile] = useState<Profile>();
  const [attendance, setAttendance] = useState<Attendance>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      api<Profile>("/api/student/profile", { signal: controller.signal }),
      api<Attendance>("/api/student/attendance", { signal: controller.signal }),
      api<Report[]>("/api/student/results", { signal: controller.signal }),
    ]).then(([a, b, c]) => { setProfile(a); setAttendance(b); setReports(c); })
      .catch((issue: Error) => { if (!controller.signal.aborted) setError(issue.message); });
    return () => controller.abort();
  }, []);
  return <div className="space-y-6">
    <header><h1 className="text-3xl font-bold">Attendance and results</h1><p className="mt-2 text-sm text-muted">Your school placement, recorded attendance and eligible published reports.</p></header>
    {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    {!profile && !error && <p role="status" className="text-sm text-muted">Loading records…</p>}
    <StudentScores />
    {profile && <section className="rounded-xl border border-border bg-surface p-5"><h2 className="font-semibold">Student profile</h2><p className="mt-2">{profile.student.firstName} {profile.student.lastName} · {profile.student.StudentID}</p><p className="text-sm text-muted">{profile.student.class}{profile.student.department ? ` · ${profile.student.department}` : ""}</p><h3 className="mt-4 text-sm font-semibold">Class history</h3>{profile.enrollments.map((row, i) => <p key={`${row.className}/${i}`} className="mt-1 text-sm">{row.className}{row.departmentName ? ` · ${row.departmentName}` : ""}</p>)}</section>}
    <section className="rounded-xl border border-border bg-surface p-5"><h2 className="font-semibold">Attendance</h2>{attendance.length ? attendance.map((row, i) => <p key={`${row.className}/${i}`} className="mt-2 text-sm">{row.className}: {row.present} present, {row.absent} absent of {row.eligibleDays} recorded days ({row.percentage ?? "—"}%)</p>) : <p className="mt-2 text-sm text-muted">No attendance registers recorded.</p>}</section>
    <section className="space-y-4 rounded-xl border border-border bg-surface p-5"><div><h2 className="font-semibold">Published reports</h2><p className="mt-1 text-sm text-muted">Official results, class position and promotion outcome.</p></div>{reports.length ? <><div className="grid gap-3 sm:grid-cols-2">{reports.map((report) => <article key={report.termId} className="rounded-xl border border-border bg-background p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Term record</p><p className="mt-2 text-2xl font-bold">{report.snapshot?.average?.toFixed(1) ?? "—"}<span className="ml-1 text-sm font-medium text-muted">average</span></p><p className="mt-1 text-sm text-muted">Position {report.snapshot?.position ?? "—"} · {report.snapshot?.promotion ?? "Promotion pending"}</p></article>)}</div><ReportCards student={`${profile?.student.firstName ?? ""} ${profile?.student.lastName ?? ""}`} identifier={profile?.student.StudentID} className={profile?.student.class} reports={reports} /></> : <p className="text-sm text-muted">No published, fully paid reports are available.</p>}</section>
  </div>;
}
