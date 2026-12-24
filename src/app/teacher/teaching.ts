import { BookOpen, CalendarCheck, Link2, Users } from "lucide-react";

export type TeachingRole = "class" | "subject";

export type Assignment = {
  _id: string;
  className: string;
  kind: TeachingRole;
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

export const roleNames = {
  class: "Class teacher",
  subject: "Subject teacher",
};

export const activities = {
  roster: { label: "Roster", icon: Users },
  subjects: { label: "Subjects", icon: BookOpen },
  "family-links": { label: "Family links", icon: Link2 },
  attendance: { label: "Attendance", icon: CalendarCheck },
};

export type Activity = keyof typeof activities;

export const roleActivities: Record<TeachingRole, readonly Activity[]> = {
  class: ["roster", "subjects", "family-links", "attendance"],
  subject: ["roster", "attendance"],
};

export function isTeachingRole(value: string): value is TeachingRole {
  return value === "class" || value === "subject";
}

export function teachingHref(
  role: TeachingRole,
  page: Activity | "dashboard" | "profile",
) {
  return `/teacher/${role}/${page}`;
}

export function assignmentLabel(assignment: Assignment) {
  return assignment.kind === "class"
    ? assignment.className
    : `${assignment.className} · ${assignment.subjectName ?? "Assigned subject"}`;
}
