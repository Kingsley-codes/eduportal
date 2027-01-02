"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ComponentProps,
  type Dispatch,
  type SetStateAction,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeftRight, BookOpen, CalendarDays, LayoutGrid, MessageSquare, UserRound, Users } from "lucide-react";
import Workspace, { WorkspaceShell } from "@/components/workspace";
import Dialog from "@/components/dialog";
import { Feedback, useResource } from "@/components/operations/shared";
import { secondaryClass } from "@/lib/api";
import type { SidebarArea } from "@/components/sidebar";
import {
  activities,
  activityLabel,
  isTeachingRole,
  roleActivities,
  roleNames,
  teachingHref,
  type Assignment,
  type TeachingRole,
} from "./teaching";

const overviewLink = { href: "/teacher/dashboard", label: "Overview", icon: LayoutGrid };
const profileLink = { href: "/teacher/profile", label: "My profile", icon: UserRound };
const calendarLink = { href: "/teacher/calendar", label: "Timetable and calendar", icon: CalendarDays };

function currentRole(requested: string, hasClass: boolean, hasSubject: boolean) {
  if (requested === "subject" && hasSubject) return "subject";
  if (hasClass) return "class";
  if (hasSubject) return "subject";
}

type TeachingContext = {
  role: TeachingRole | undefined;
  otherRole: TeachingRole | undefined;
  assignments: Assignment[];
  past: Assignment[];
  assignment: Assignment | undefined;
  chooseAssignment: (id: string) => void;
  setDirtyForm: Dispatch<SetStateAction<string | null>>;
  confirmNavigation: (href?: string) => boolean;
  resource: ReturnType<typeof useResource<Assignment[]>>;
};

const TeacherContext = createContext<TeachingContext | null>(null);

export function useTeaching() {
  const context = useContext(TeacherContext);
  if (!context) throw new Error("Teaching context is required");
  return context;
}

export function RoleSwitch({ close }: { close?: () => void }) {
  const { otherRole, confirmNavigation } = useTeaching();
  if (!otherRole) return null;
  const href = teachingHref(otherRole, "dashboard");
  return (
    <Link
      href={href}
      className={`${secondaryClass} w-full justify-start px-3 text-left`}
      onNavigate={(event) => {
        if (confirmNavigation(href)) close?.();
        else event.preventDefault();
      }}
    >
      <ArrowLeftRight size={16} className="shrink-0" aria-hidden="true" />
      Switch to {roleNames[otherRole].toLowerCase()} dashboard
    </Link>
  );
}

export function TeachingFeedback({ requestedRole }: { requestedRole?: TeachingRole }) {
  const { role, resource } = useTeaching();
  return (
    <>
      <Feedback error={resource.error} loading={resource.loading} retry={resource.reload} />
      {resource.data && !role && (
        <p className="text-sm text-muted">
          You have no teaching assignments in the active term.
        </p>
      )}
      {role && requestedRole && role !== requestedRole && (
        <p className="text-sm text-muted">
          You have no active assignments for the {roleNames[requestedRole].toLowerCase()} dashboard.{" "}
          <Link className="font-semibold text-primary underline" href={teachingHref(role, "dashboard")}>
            Open your {roleNames[role].toLowerCase()} dashboard
          </Link>
        </p>
      )}
    </>
  );
}

function TeacherShell(props: ComponentProps<typeof WorkspaceShell>) {
  const pathname = usePathname();
  const router = useRouter();
  const resource = useResource<Assignment[]>("/api/teacher/assignments");
  const [choices, setChoices] = useState<Partial<Record<TeachingRole, string>>>({});
  const [dirtyForm, setDirtyForm] = useState<string | null>(null);
  const [pendingNavigation, setPendingNavigation] = useState<{ href?: string; proceed?: () => void } | null>(null);
  const active = resource.data?.filter(({ active }) => active) ?? [];
  const hasClass = active.some(({ kind }) => kind === "class");
  const hasSubject = active.some(({ kind }) => kind === "subject");
  const requestedRole = pathname.split("/")[2];
  const role = currentRole(requestedRole, hasClass, hasSubject);
  const alternateRole = role === "class" ? "subject" : "class";
  const otherRole = hasClass && hasSubject ? alternateRole : undefined;
  const assignments = active.filter(({ kind }) => kind === role);
  const past = resource.data?.filter(
    (item) => !item.active && (!otherRole || item.kind === role),
  ) ?? [];
  const selectedId = role && choices[role];
  const assignment = assignments.find(({ _id }) => _id === selectedId) ?? assignments[0];

  useEffect(() => {
    if (!dirtyForm) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirtyForm]);

  function confirmNavigation(href?: string) {
    if (href === pathname || !dirtyForm) return true;
    setPendingNavigation({ href });
    return false;
  }

  function chooseAssignment(id: string) {
    if (!role || id === assignment?._id) return;
    const proceed = () => setChoices((previous) => ({ ...previous, [role]: id }));
    if (dirtyForm) setPendingNavigation({ proceed });
    else proceed();
  }

  const overview = role && isTeachingRole(requestedRole)
    ? { ...overviewLink, href: teachingHref(role, "dashboard") }
    : overviewLink;
  const links = role
    ? [
        overview,
        calendarLink,
        ...roleActivities[role].map((activity) => ({
          ...activities[activity],
          label: activityLabel(activity, role),
          href: teachingHref(role, activity),
        })),
        { ...profileLink, href: teachingHref(role, "profile") },
      ]
      : [overview, calendarLink, profileLink];
  const teachingLinks = role ? links.slice(2, -1) : [];
  const teachingGroup = (activities: string[]) => teachingLinks.filter(({ href }) =>
    activities.some((activity) => href.endsWith(`/${activity}`)),
  );
  const studentLinks = teachingGroup(["roster", "subjects", "family-links", "attendance", "notes"]);
  const learningLinks = teachingGroup(["assignments", "coursework", "reports", "promotions"]);
  const communicationLinks = teachingGroup(["communication", "notifications"]);
  const areas: SidebarArea[] = [
    { href: overview.href, label: "Home", icon: LayoutGrid, links: [overview, calendarLink] },
    ...(studentLinks.length
      ? [{ href: studentLinks[0]?.href ?? overview.href, label: "Students", icon: Users, links: studentLinks }]
      : []),
    ...(learningLinks.length
      ? [{ href: learningLinks[0]?.href ?? overview.href, label: "Learning", icon: BookOpen, links: learningLinks }]
      : []),
    ...(communicationLinks.length
      ? [{ href: communicationLinks[0]?.href ?? overview.href, label: "Communication", icon: MessageSquare, links: communicationLinks }]
      : []),
    { href: links[links.length - 1].href, label: "Account", icon: UserRound, links: [links[links.length - 1]] },
  ];

  return (
    <TeacherContext.Provider value={{
      role,
      otherRole,
      assignments,
      past,
      assignment,
      chooseAssignment,
      setDirtyForm,
      confirmNavigation,
      resource,
    }}>
      <WorkspaceShell
        {...props}
        links={links}
        areas={areas}
        confirmNavigation={confirmNavigation}
        sidebarFooter={otherRole ? (close) => <RoleSwitch close={close} /> : undefined}
      />
      {pendingNavigation && <Dialog label="Discard unsaved changes" onClose={() => setPendingNavigation(null)}>
        <div className="space-y-4"><div><h2 className="text-lg font-semibold">Leave without saving?</h2><p className="mt-1 text-sm text-muted">Your unsaved changes will be lost if you continue.</p></div><div className="flex justify-end gap-2"><button type="button" className={secondaryClass} onClick={() => setPendingNavigation(null)}>Keep editing</button><button type="button" className="inline-flex min-h-10 items-center rounded-md bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800" onClick={() => { const pending = pendingNavigation; setPendingNavigation(null); setDirtyForm(null); pending.proceed?.(); if (pending.href) router.push(pending.href); }}>Discard changes</button></div></div>
      </Dialog>}
    </TeacherContext.Provider>
  );
}

export default function TeacherWorkspace({ children }: { children: React.ReactNode }) {
  return (
    <Workspace category="teacher" links={[overviewLink, calendarLink, profileLink]} shell={TeacherShell} wide>
      {children}
    </Workspace>
  );
}
