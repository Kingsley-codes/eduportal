"use client";

import { useEffect, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { api, buttonClass } from "@/lib/api";
import {
  Feedback,
  Heading,
  panel,
  useAction,
  useResource,
} from "@/components/operations/shared";

type Assignment = {
  bookId: string;
  componentId: string;
  label: string;
  subject?: string;
  maxUnits: number;
  instructions: string;
  imageCount: number;
  deadline: string;
  accepting: boolean;
  submittedAt: string | null;
  overdue?: boolean;
  graded?: boolean;
  score?: { units: number; feedback?: string } | null;
};

type AssignmentStatus = "all" | "submitted" | "overdue" | "not_due";

function assignmentStatus(item: Assignment): Exclude<AssignmentStatus, "all"> {
  if (item.submittedAt) return "submitted";
  return item.overdue ? "overdue" : "not_due";
}

function Work({ item, reload }: { item: Assignment; reload: () => void }) {
  const action = useAction();
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  useEffect(() => {
    const urls = photos.map((file) => URL.createObjectURL(file));
    setPhotoUrls(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [photos]);
  return (
    <section className={`${panel} space-y-3`}>
      <h2 className="font-semibold">
        {item.label} · {item.subject ?? "Subject"}
      </h2>
      <p className="text-sm text-muted">
        Due {item.deadline} · {item.maxUnits / 100} marks
      </p>
      <p className="whitespace-pre-wrap text-sm">{item.instructions}</p>
      {item.imageCount > 0 && (
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
          <span className="text-muted">Assignment context:</span>
          {Array.from({ length: item.imageCount }, (_, index) => (
            <a
              className="text-primary underline"
              href={`/api/student/coursework/${item.bookId}/components/${item.componentId}/photos/${index}`}
              target="_blank"
              rel="noreferrer"
              key={index}
            >
              Image {index + 1}
            </a>
          ))}
        </div>
      )}
      {item.submittedAt ? (
        <div className="space-y-1 text-sm"><p className="font-medium text-primary">Submitted{item.graded ? " · Graded" : ""}</p>{item.graded && item.score && <div><p className="font-semibold">Score: {item.score.units / 100} / {item.maxUnits / 100}</p>{item.score.feedback && <p className="mt-1 whitespace-pre-wrap text-muted">Teacher feedback: {item.score.feedback}</p>}</div>}</div>
      ) : item.accepting ? (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            const body = new FormData(event.currentTarget);
            photos.forEach((file) => body.append("photos", file));
            void action.run(async () => {
              await api(
                `/api/student/coursework/${item.bookId}/components/${item.componentId}/submission`,
                { method: "POST", body },
              );
              reload();
            });
          }}
        >
          <label className="grid gap-2 text-sm font-medium">
            Your written response
            <textarea
              name="response"
              maxLength={10000}
              rows={5}
              className="min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary"
              placeholder="Write your answer or describe the work you are submitting."
            />
          </label>
          <section className="space-y-3" aria-labelledby={`work-images-${item.componentId}`}>
            <div className="flex items-end justify-between gap-3">
              <div><h3 id={`work-images-${item.componentId}`} className="text-sm font-semibold">Work images <span className="font-normal text-muted">(optional)</span></h3><p className="mt-1 text-xs text-muted">Upload photos of your work. JPG or PNG, up to 5 images.</p></div>
              <span className="shrink-0 rounded-full bg-tint px-2.5 py-1 text-xs font-medium text-muted">{photos.length} / 5</span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photos.map((file, index) => <div key={`${file.name}-${index}`} className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-tint"><img src={photoUrls[index]} alt={`Work image ${index + 1}`} className="h-full w-full object-cover" /><span className="absolute bottom-2 left-2 max-w-[75%] truncate rounded-md bg-black/65 px-2 py-1 text-xs font-medium text-white">{file.name}</span><button type="button" aria-label={`Remove work image ${index + 1}`} onClick={() => setPhotos((current) => current.filter((_, position) => position !== index))} className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-black/70 text-white shadow-sm transition hover:bg-black"><X size={16} /></button></div>)}
              {photos.length < 5 && <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-background px-4 text-center transition hover:border-primary hover:bg-tint/40 focus-within:border-primary">
                <span className="grid size-10 place-items-center rounded-full bg-tint text-primary"><ImagePlus size={19} aria-hidden="true" /></span>
                <span><span className="block text-sm font-semibold text-foreground">Add images</span><span className="mt-0.5 block text-xs text-muted">Browse JPG or PNG</span></span>
                <input className="sr-only" type="file" accept="image/jpeg,image/png" multiple onChange={(event) => { const chosen = Array.from(event.target.files ?? []).slice(0, 5 - photos.length); setPhotos((current) => [...current, ...chosen].slice(0, 5)); event.currentTarget.value = ""; }} />
              </label>}
            </div>
          </section>
          <Feedback error={action.error} />
          <button className={buttonClass} disabled={action.busy}>
            Submit work
          </button>
        </form>
      ) : (
        <p className="text-sm text-muted">{item.overdue ? "Past the due date; submission closed." : "Submission closed."}</p>
      )}
    </section>
  );
}

export default function StudentCoursework() {
  const resource = useResource<Assignment[]>("/api/student/coursework");
  const [status, setStatus] = useState<AssignmentStatus>("all");
  const assignments = resource.data ?? [];
  const visibleAssignments = assignments.filter(
    (item) => status === "all" || assignmentStatus(item) === status,
  );
  return (
    <div className="space-y-4">
      <Heading title="Coursework" />
      <Feedback
        error={resource.error}
        loading={resource.loading}
        retry={resource.reload}
      />
      {assignments.length > 0 && (
        <div className={`${panel} flex flex-wrap items-center justify-between gap-3`}>
          <label className="grid gap-1 text-sm font-medium">
            Filter assignments
            <select
              aria-label="Filter assignments by status"
              className="min-h-10 rounded-lg border border-border bg-background px-3 text-sm font-normal"
              value={status}
              onChange={(event) => setStatus(event.target.value as AssignmentStatus)}
            >
              <option value="all">All statuses</option>
              <option value="submitted">Submitted</option>
              <option value="overdue">Overdue</option>
              <option value="not_due">Unsubmitted, not yet due</option>
            </select>
          </label>
          <p className="text-sm text-muted" aria-live="polite">
            Showing {visibleAssignments.length} of {assignments.length} assignments
          </p>
        </div>
      )}
      {visibleAssignments.map((item) => (
        <Work key={item.componentId} item={item} reload={resource.reload} />
      ))}
      {resource.data?.length === 0 && (
        <p className={panel}>
          There are no published assignments for your subjects.
        </p>
      )}
      {assignments.length > 0 && visibleAssignments.length === 0 && (
        <p className={panel}>There are no assignments with this status.</p>
      )}
    </div>
  );
}
