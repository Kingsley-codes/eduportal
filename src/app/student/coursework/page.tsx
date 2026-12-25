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
import { Notices } from "@/components/operations/class-inbox";

type Assignment = {
  bookId: string;
  componentId: string;
  label: string;
  subject?: string;
  maxUnits: number;
  instructions: string;
  deadline: string;
  accepting: boolean;
  submittedAt: string | null;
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
      {item.submittedAt ? (
        <p className="text-sm font-medium text-primary">Submitted</p>
      ) : item.accepting ? (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            const body = new FormData(event.currentTarget);
            void action.run(async () => {
              await api(
                `/api/student/coursework/${item.bookId}/components/${item.componentId}/submission`,
                { method: "POST", body },
              );
              reload();
            });
          }}
        >
          <Field
            label="Work images (up to five JPG or PNG files)"
            type="file"
            name="photos"
            accept="image/jpeg,image/png"
            multiple
            required
          />
          <Feedback error={action.error} />
          <button className={buttonClass} disabled={action.busy}>
            Submit work
          </button>
        </form>
      ) : (
        <p className="text-sm text-muted">Submission closed.</p>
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
      <Notices path="/api/student/notices" />
    </div>
  );
}
