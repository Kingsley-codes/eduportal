export default function Skeleton({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block rounded-md bg-border motion-safe:animate-pulse ${className}`}
    />
  );
}

export function FieldSkeleton() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-3.5 w-24" />
      <Skeleton className="h-11 w-full rounded-lg" />
    </div>
  );
}
