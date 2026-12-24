import { notFound } from "next/navigation";
import Profile from "@/components/portal-pages/profile";
import TeacherActivity from "../../assignments/activity";
import TeacherOverview from "../../dashboard/overview";
import { isTeachingRole, roleActivities } from "../../teaching";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.entries(roleActivities).flatMap(([mode, activities]) =>
    ["dashboard", "profile", ...activities].map((activity) => ({ mode, activity })),
  );
}

export default async function TeacherRolePage({
  params,
}: {
  params: Promise<{ mode: string; activity: string }>;
}) {
  const { mode, activity } = await params;
  if (!isTeachingRole(mode)) notFound();
  if (activity === "dashboard") return <TeacherOverview requestedRole={mode} />;
  if (activity === "profile") return <Profile />;

  const page = roleActivities[mode].find((item) => item === activity);
  if (!page) notFound();
  return <TeacherActivity activity={page} requestedRole={mode} />;
}
