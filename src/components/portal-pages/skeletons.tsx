import Skeleton, { FieldSkeleton } from "@/components/skeleton";

const card = "rounded-xl border border-border bg-surface p-6";

function PageHeading({ width }: { width: string }) {
  return (
    <div className="space-y-3">
      <Skeleton className="h-3 w-28" />
      <Skeleton className={`h-9 max-w-full ${width}`} />
      <Skeleton className="h-4 w-96 max-w-full" />
    </div>
  );
}

export function DashboardSkeleton({ admin }: { admin: boolean }) {
  return (
    <div role="status" aria-label="Loading dashboard">
      <PageHeading width="w-64" />
      <div
        className={`my-8 flex flex-wrap items-center justify-between gap-5 ${card}`}
      >
        <div className="space-y-3">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-6 w-44" />
          <Skeleton className="h-4 w-36" />
        </div>
        <Skeleton className="h-5 w-36" />
      </div>
      <Skeleton className="mb-5 h-6 w-40" />
      <div className="grid gap-5 md:grid-cols-2">
        {Array.from({ length: admin ? 3 : 1 }, (_, index) => (
          <div key={index} className={`space-y-3 ${card}`}>
            <Skeleton className="mb-6 size-6" />
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-3/5" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div role="status" aria-label="Loading profile">
      <PageHeading width="w-40" />
      <div className={`mt-8 max-w-3xl sm:p-8 ${card}`}>
        <AccountHeadingSkeleton />
        <div className="mt-8 space-y-5 border-t border-border pt-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <FieldSkeleton />
            <FieldSkeleton />
          </div>
          <FieldSkeleton />
          <div className="grid grid-cols-2 gap-6 py-4">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-8 w-32 max-w-full" />
          </div>
          <Skeleton className="h-11 w-32 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function RecoverySkeleton() {
  return (
    <div role="status" aria-label="Loading account recovery">
      <PageHeading width="w-80" />
      <div className={`mt-8 max-w-2xl space-y-5 sm:p-8 ${card}`}>
        <Skeleton className="size-7" />
        <FieldSkeleton />
        <FieldSkeleton />
        <Skeleton className="h-11 w-48 rounded-lg" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    </div>
  );
}

export function StaffRowsSkeleton() {
  return (
    <tbody aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => (
        <tr key={index} className="border-b border-border last:border-0">
          <td className="space-y-2 px-5 py-5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-36" />
          </td>
          <td className="px-5 py-5">
            <Skeleton className="h-3 w-16" />
          </td>
          <td className="px-5 py-5">
            <Skeleton className="h-4 w-16" />
          </td>
          <td className="px-5 py-5">
            <Skeleton className="h-6 w-16" />
          </td>
          <td className="px-5 py-5">
            <div className="grid min-w-44 grid-cols-2 gap-2">
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-6 w-14" />
              <Skeleton className="h-6 w-14" />
              <Skeleton className="h-6 w-12" />
            </div>
          </td>
        </tr>
      ))}
    </tbody>
  );
}

export function StaffDirectorySkeleton() {
  return (
    <div role="status" aria-label="Loading staff directory">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="space-y-3">
          <Skeleton className="h-9 w-52 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-11 w-40 rounded-lg" />
      </div>
      <div className="mt-8 flex gap-7 border-b border-border pb-4">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-28" />
      </div>
      <div className="mt-6 rounded-xl border border-border bg-surface">
        <div className="flex flex-col justify-between gap-4 border-b border-border p-5 sm:flex-row">
          <Skeleton className="h-11 w-full max-w-md rounded-lg" />
          <Skeleton className="h-11 w-40 rounded-lg" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <StaffRowsSkeleton />
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-border p-5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-10 w-44 max-w-[55%] rounded-lg" />
        </div>
      </div>
    </div>
  );
}

function AccountHeadingSkeleton() {
  return (
    <div className="flex items-center gap-4">
      <Skeleton className="size-16 shrink-0 rounded-xl" />
      <div className="min-w-0 space-y-2">
        <Skeleton className="h-6 w-44 max-w-full" />
        <Skeleton className="h-4 w-52 max-w-full" />
      </div>
    </div>
  );
}

export function StaffAccountSkeleton({
  includeBackLink = false,
}: {
  includeBackLink?: boolean;
}) {
  return (
    <div role="status" aria-label="Loading staff account">
      {includeBackLink && <Skeleton className="h-5 w-28" />}
      <div className="mt-7">
        <AccountHeadingSkeleton />
      </div>
      <div className="mt-8 grid items-start gap-6 xl:grid-cols-[1.3fr_1fr]">
        <div className={`space-y-5 ${card}`}>
          <Skeleton className="h-5 w-32" />
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldSkeleton />
            <FieldSkeleton />
          </div>
          <FieldSkeleton />
          <FieldSkeleton />
          <Skeleton className="h-20 w-full rounded-lg" />
        </div>
        <div className="space-y-6">
          {[0, 1].map((section) => (
            <div key={section} className={`space-y-4 ${card}`}>
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
