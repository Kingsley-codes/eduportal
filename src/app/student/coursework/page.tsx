"use client";

import { api, buttonClass } from "@/lib/api";
import {
  Feedback,
  Field,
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

function Work({ item, reload }: { item: Assignment; reload: () => void }) {
  const action = useAction();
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
        <div className="space-y-1 text-sm"><p className="font-medium text-primary">Submitted{item.graded ? " · Graded" : ""}</p>{item.graded && item.score && <p>Score: {item.score.units}{item.score.feedback ? ` · ${item.score.feedback}` : ""}</p>}</div>
      ) : item.accepting ? (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            const body = new FormData(event.currentTarget);
            const files = body.getAll("photos").filter((value) => value instanceof File && value.size > 0);
            if (files.length > 5) {
              void action.run(async () => {
                throw new Error("Choose no more than five images.");
              });
              return;
            }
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
          <Field
            label="Work images (up to five JPG or PNG files, optional)"
            type="file"
            name="photos"
            accept="image/jpeg,image/png"
            multiple
          />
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
  return (
    <div className="space-y-4">
      <Heading title="Coursework" />
      <Feedback
        error={resource.error}
        loading={resource.loading}
        retry={resource.reload}
      />
      {resource.data?.map((item) => (
        <Work key={item.componentId} item={item} reload={resource.reload} />
      ))}
      {resource.data?.length === 0 && (
        <p className={panel}>
          There are no published assignments for your subjects.
        </p>
      )}
    </div>
  );
}
