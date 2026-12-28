"use client";

import { useState, type FormEvent } from "react";
import { buttonClass } from "@/lib/api";
import {
  Feedback,
  Heading,
  panel,
  send,
  useAction,
  useResource,
} from "@/components/operations/shared";

const path = "/api/student/subjects";
type Offerings = {
  subjects: { subjectId: string; name: string; compulsory: boolean }[];
  canEdit: boolean;
  canRequestChange: boolean;
  deadline: string;
  selectedIds: string[];
  version: number;
  changeRequest?: { status: string; reason: string; reviewerNote?: string; createdAt: string } | null;
};

function Choices({ data, saved }: { data: Offerings; saved: () => void }) {
  const [selected, setSelected] = useState(data.selectedIds);
  const action = useAction();
  const requestAction = useAction();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void action.run(async () => {
      await send(path, "PATCH", {
        subjectIds: selected,
        previousIds: data.selectedIds,
        version: data.version,
      });
      saved();
    });
  }
  return (
    <form onSubmit={submit} className={`${panel} space-y-4`}>
      <p className="text-sm text-muted">
        {data.canEdit
          ? `Choose optional subjects by ${data.deadline}.`
          : "Subject selection is closed. Contact your class teacher to request a change."}
      </p>
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="mb-2 font-semibold">
          Subjects offered to your class
        </legend>
        {data.subjects.map((item) => (
          <label
            key={item.subjectId}
            className="flex items-center gap-3 rounded-lg border border-border p-3 text-sm"
          >
            <input
              type="checkbox"
              checked={item.compulsory || selected.includes(item.subjectId)}
              disabled={item.compulsory || (data.canEdit ? action.busy : requestAction.busy)}
              onChange={(event) =>
                setSelected(
                  event.target.checked
                    ? [...selected, item.subjectId]
                    : selected.filter((id) => id !== item.subjectId),
                )
              }
            />
            <span>
              {item.name}
              <span className="ml-2 text-xs text-muted">
                {item.compulsory ? "Compulsory" : "Optional"}
              </span>
            </span>
          </label>
        ))}
      </fieldset>
      <Feedback error={action.error} />
      {data.canEdit && (
        <button className={buttonClass} disabled={action.busy}>
          {action.busy ? "Saving…" : "Save selections"}
        </button>
      )}
      {!data.canEdit && data.canRequestChange && <>
        {data.changeRequest && <p className="rounded-lg border border-border bg-tint p-3 text-sm">Latest request: <strong className="capitalize">{data.changeRequest.status}</strong>{data.changeRequest.reviewerNote ? ` · ${data.changeRequest.reviewerNote}` : ""}</p>}
        <form className="space-y-3 border-t border-border pt-4" onSubmit={(event) => { event.preventDefault(); const reason = String(new FormData(event.currentTarget).get("reason") ?? "").trim(); void requestAction.run(async () => { await send(`${path}/change-requests`, "POST", { subjectIds: selected, reason }); saved(); }); }}>
          <label className="grid gap-1 text-sm font-medium">Why do you need this change?<textarea name="reason" required maxLength={500} rows={3} className="rounded-lg border border-border bg-surface p-3" /></label>
          <Feedback error={requestAction.error} />
          <button className={buttonClass} disabled={requestAction.busy || data.changeRequest?.status === "pending"}>{requestAction.busy ? "Sending…" : "Request subject change"}</button>
        </form>
      </>}
      {!data.canEdit && !data.canRequestChange && <p className="text-sm text-muted">Subject selection will open when the term begins.</p>}
    </form>
  );
}

export default function StudentSubjectsPage() {
  const resource = useResource<Offerings | null>(path);
  const [notice, setNotice] = useState("");
  return (
    <div className="space-y-5">
      <Heading title="My subjects" />
      <Feedback
        error={resource.error}
        loading={resource.loading}
        retry={resource.reload}
        notice={notice}
      />
      {resource.data ? (
        <Choices
          data={resource.data}
          saved={() => {
            setNotice("Subject selections saved.");
            resource.reload();
          }}
        />
      ) : (
        resource.data === null && (
          <p className={`${panel} text-sm text-muted`}>
            Your class has no subject offerings for the active term.
          </p>
        )
      )}
    </div>
  );
}
