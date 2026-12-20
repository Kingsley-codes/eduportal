"use client";

import { useSchool } from "@/lib/use-school";

export function SchoolLogo({ url }: { url?: string }) {
  if (!url) return null;
  return (
    // The configured school image loads directly in the browser.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      referrerPolicy="no-referrer"
      alt=""
      className="size-10 shrink-0 rounded-md border border-border bg-surface object-contain"
    />
  );
}

export function PublicSchoolName() {
  const school = useSchool();
  return (
    <span className="inline-flex items-center gap-3">
      <SchoolLogo url={school?.logoUrl} />
      {school?.name ?? "EduPortal"}
    </span>
  );
}

export function PublicSchoolContact() {
  const school = useSchool();
  if (!school?.provisioned) return null;
  return (
    <div className="space-y-2 text-sm text-muted">
      {school.motto && <p>{school.motto}</p>}
      {school.address && <p>{school.address}</p>}
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {school.contactEmail && (
          <a className="hover:underline" href={`mailto:${school.contactEmail}`}>
            {school.contactEmail}
          </a>
        )}
        {school.contactPhone && (
          <a className="hover:underline" href={`tel:${school.contactPhone}`}>
            {school.contactPhone}
          </a>
        )}
        {school.website && (
          <a className="hover:underline" href={school.website} rel="noreferrer">
            School website
          </a>
        )}
      </div>
    </div>
  );
}
