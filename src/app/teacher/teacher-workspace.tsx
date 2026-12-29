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
import { usePathname } from "next/navigation";
import { ArrowLeftRight, BriefcaseBusiness, CalendarDays, LayoutGrid, UserRound } from "lucide-react";
import Workspace, { WorkspaceShell } from "@/components/workspace";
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
const calendarLink = { href: "/teacher/calendar", label: "School calendar", icon: CalendarDays };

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
  const resource = useResource<Assignment[]>("/api/teacher/assignments");
  const [choices, setChoices] = useState<Partial<Record<TeachingRole, string>>>({});
  const [dirtyForm, setDirtyForm] = useState<string | null>(null);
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
    return href === pathname || !dirtyForm || window.confirm("Discard your unsaved changes?");
  }

  function chooseAssignment(id: string) {
    if (role && id !== assignment?._id && confirmNavigation()) {
      setChoices((previous) => ({ ...previous, [role]: id }));
    }
  }

  const overview = role && isTeachingRole(requestedRole)
    ? { ...overviewLink, href: teachingHref(role, "dashboard") }
    : overviewLink;
  const links = role
    ? [
        overview,
        ...roleActivities[role].map((activity) => ({
          ...activities[activity],
          label: activityLabel(activity, role),
          href: teachingHref(role, activity),
        })),
        { ...profileLink, href: teachingHref(role, "profile") },
      ]
    : [overview, profileLink];
  const teachingLinks = role ? links.slice(1, -1) : [];
  const areas: SidebarArea[] = [
    { href: overview.href, label: "Home", icon: LayoutGrid, links: [overview, calendarLink] },
    ...(teachingLinks.length
      ? [{ href: teachingLinks[0].href, label: "Teaching", icon: BriefcaseBusiness, links: teachingLinks }]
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
