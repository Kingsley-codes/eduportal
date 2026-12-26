import {
  Bell,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  FilePlus2,
  FileText,
  GraduationCap,
  Link2,
  MessageSquare,
  NotebookPen,
  Users,
} from "lucide-react";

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
  email?: string;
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
  assignments: { label: "Student assignments", icon: FilePlus2 },
  coursework: { label: "Coursework and scores", icon: ClipboardList },
  reports: { label: "Report cards", icon: FileText },
  promotions: { label: "Promotion", icon: GraduationCap },
  communication: { label: "Parent chat", icon: MessageSquare },
  notifications: { label: "Notifications", icon: Bell },
  notes: { label: "Student notes", icon: NotebookPen },
};

export type Activity = keyof typeof activities;

export function activityLabel(activity: Activity, role?: TeachingRole) {
  if (activity === "coursework")
    return role === "class" ? "Review and publish scores" : "Coursework and score entry";
  return activities[activity].label;
}

export const roleActivities: Record<TeachingRole, readonly Activity[]> = {
  class: [
    "coursework",
    "roster",
    "subjects",
    "family-links",
    "attendance",
    "reports",
    "promotions",
    "communication",
    "notifications",
    "notes",
  ],
  subject: ["assignments", "coursework", "roster", "attendance", "notes", "notifications"],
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
