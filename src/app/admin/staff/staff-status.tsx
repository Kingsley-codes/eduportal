const statusColors: Record<string, string> = {
  active:
    "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  pending: "bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  rejected: "bg-rose-50 text-rose-900 dark:bg-rose-950 dark:text-rose-200",
  suspended:
    "bg-orange-50 text-orange-900 dark:bg-orange-950 dark:text-orange-200",
  expelled: "bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200",
  graduated: "bg-sky-50 text-sky-800 dark:bg-sky-950 dark:text-sky-200",
  transferred: "bg-violet-50 text-violet-800 dark:bg-violet-950 dark:text-violet-200",
};

export default function StaffStatus({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusColors[status] ?? "bg-tint text-primary"}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}
