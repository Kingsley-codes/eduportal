"use client";

import { buttonClass, inputClass, secondaryClass } from "@/lib/api";
import { Feedback, panel, send, useAction, useResource } from "./shared";

export type Notice = {
  _id: string;
  className: string;
  title: string;
  body: string;
  audience?: string;
  createdAt: string;
};

export function Notices({ path, refresh }: { path: string; refresh?: number }) {
  return <NoticeFeed key={refresh} path={path} />;
}

function NoticeFeed({ path }: { path: string }) {
  const resource = useResource<Notice[]>(path, true);
  return (
    <section className={`${panel} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Class notifications</h2>
        <button
          className={secondaryClass}
          type="button"
          onClick={resource.reload}
        >
          Refresh
        </button>
      </div>
      <Feedback
        error={resource.error}
        loading={resource.loading}
        retry={resource.reload}
      />
      {resource.data && (
        <ul className="divide-y divide-border">
          {resource.data.map((item) => (
            <li key={item._id} className="py-3">
              <h3 className="font-semibold">{item.title}</h3>
              <p className="text-xs text-muted">
                {item.className} ·{" "}
                {new Date(item.createdAt).toLocaleDateString()}
                {item.audience ? ` · ${item.audience}` : ""}
              </p>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm">
                {item.body}
              </p>
            </li>
          ))}
          {!resource.data.length && (
            <li className="py-2 text-sm text-muted">No notifications yet.</li>
          )}
        </ul>
      )}
    </section>
  );
}

export function Conversation({
  path,
  side,
  name,
}: {
  path: string;
  side: "teacher" | "parent";
  name: string;
}) {
  const resource = useResource<
    { _id: string; sender: string; body: string; createdAt: string }[]
  >(path, true);
  const action = useAction();
  return (
    <section className={`${panel} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">{name}</h2>
        <button
          className={secondaryClass}
          type="button"
          onClick={resource.reload}
        >
          Refresh
        </button>
      </div>
      <Feedback
        error={resource.error}
        loading={resource.loading}
        retry={resource.reload}
      />
      {resource.data && (
        <ul className="max-h-96 space-y-2 overflow-y-auto">
          {resource.data.map((item) => (
            <li
              key={item._id}
              className={`rounded-lg border border-border p-3 ${item.sender === side ? "bg-tint" : ""}`}
            >
              <p className="text-xs text-muted">
                {item.sender === side ? "You" : name} ·{" "}
                {new Date(item.createdAt).toLocaleString()}
              </p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm">
                {item.body}
              </p>
            </li>
          ))}
          {!resource.data.length && (
            <li className="text-sm text-muted">
              Start the conversation with a message.
            </li>
          )}
        </ul>
      )}
      {resource.data && (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const body = new FormData(form).get("body");
            void action.run(async () => {
              await send(path, "POST", { body });
              form.reset();
              resource.reload();
            });
          }}
        >
          <label className="grid gap-2 text-sm font-medium">
            Message
            <textarea
              className={inputClass}
              name="body"
              rows={3}
              required
              maxLength={2000}
            />
          </label>
          <Feedback error={action.error} />
          <button className={buttonClass} disabled={action.busy}>
            Send message
          </button>
        </form>
      )}
    </section>
  );
}
