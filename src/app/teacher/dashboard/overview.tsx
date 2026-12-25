"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Heading, panel } from "@/components/operations/shared";
import { usePortal } from "@/components/portal-context";
import { RoleSwitch, TeachingFeedback, useTeaching } from "../teacher-workspace";
import {
  activities,
  activityLabel,
  assignmentLabel,
  roleActivities,
  roleNames,
  teachingHref,
  type TeachingRole,
} from "../teaching";

export default function TeacherOverview({ requestedRole }: { requestedRole?: TeachingRole }) {
  const { account } = usePortal();
  const { role, assignments, past } = useTeaching();
  const dashboardRole = requestedRole ?? role;
  const available = role && role === dashboardRole;
  return (
    <div className="space-y-6">
      <Heading
        title={dashboardRole ? `${roleNames[dashboardRole]} dashboard` : "Teacher dashboard"}
        action={<RoleSwitch />}
      >
        Welcome, {account.firstName}.
      </Heading>
      <TeachingFeedback requestedRole={requestedRole} />
      {available && (
        <>
          <section className={panel}>
            <h2 className="font-semibold">Current assignments</h2>
            <ul className="mt-3 divide-y divide-border text-sm">
              {assignments.map((item) => (
                <li key={item._id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2">
                  <span className="font-medium">{assignmentLabel(item)}</span>
                  <span className="text-muted">{item.session} · {item.term}</span>
                </li>
              ))}
            </ul>
          </section>
          <div className="grid gap-4 sm:grid-cols-2">
            {roleActivities[role].map((activity) => {
              const { icon: Icon } = activities[activity];
              return (
                <Link
                  key={activity}
                  href={teachingHref(role, activity)}
                  className={`${panel} flex items-center gap-3 font-semibold hover:border-primary`}
                >
                  <Icon size={20} className="text-primary" aria-hidden="true" />
                  {activityLabel(activity, role)}
                  <ArrowUpRight size={18} className="ml-auto text-primary" aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        </>
      )}
      {past.length > 0 && (!requestedRole || available) && (
        <details className={panel}>
          <summary className="cursor-pointer font-semibold">
            Assignments outside the current term
          </summary>
          <ul className="mt-3 divide-y divide-border text-sm">
            {past.map((item) => (
              <li key={item._id} className="py-2">
                {assignmentLabel(item)} · {roleNames[item.kind]} · {item.session} · {item.term}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
