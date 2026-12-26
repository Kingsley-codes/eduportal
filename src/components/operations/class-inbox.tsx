"use client";

import { useEffect, useState } from "react";
import { usePortal } from "@/components/portal-context";
import { api, buttonClass, inputClass, secondaryClass } from "@/lib/api";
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
  const { category } = usePortal();
  const [pushState, setPushState] = useState("");
  async function enablePush() {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !publicKey) {
      setPushState("Push notifications are not configured for this school yet.");
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") { setPushState("Notification permission was not granted."); return; }
      const registration = await navigator.serviceWorker.register("/sw.js");
      const key = publicKey.replace(/-/g, "+").replace(/_/g, "/");
      const padded = key + "=".repeat((4 - (key.length % 4)) % 4);
      const applicationServerKey = Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
      await api(`/${category}/push-subscription`, { method: "POST", body: JSON.stringify(subscription.toJSON()) });
      setPushState("Push notifications are enabled on this device.");
    } catch (error) { setPushState((error as Error).message || "Push notifications could not be enabled."); }
  }
  return (
    <section className={`${panel} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Class notifications</h2>
        <div className="flex flex-wrap gap-2">
        {(category === "parent" || category === "student") && <button className={secondaryClass} type="button" onClick={() => void enablePush()}>Enable push</button>}
        <button
          className={secondaryClass}
          type="button"
          onClick={resource.reload}
        >
          Refresh
        </button>
        </div>
      </div>
      {pushState && <p role="status" className="text-xs text-muted">{pushState}</p>}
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
  const { category } = usePortal();
  const resource = useResource<
    { _id: string; sender: string; body: string; createdAt: string }[]
  >(path, true);
  const reload = resource.reload;
  const action = useAction();
  useEffect(() => {
    const origin = process.env.NEXT_PUBLIC_BACKEND_URL || (window.location.port === "3000" ? `${window.location.protocol}//${window.location.hostname}:4000` : window.location.origin);
    const url = new URL("/ws", origin);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    const socket = new WebSocket(url);
    socket.addEventListener("message", (event) => {
      try {
        if (JSON.parse(String(event.data)).type === "class-message") reload();
      } catch { /* Ignore non-event socket data. */ }
    });
    return () => socket.close();
  }, [category, path, reload]);
  return (
    <section className={`${panel} overflow-hidden p-0`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h2 className="font-semibold">{name}</h2>
        <span className="text-xs text-muted">Live chat</span>
      </div>
      <div className="max-h-[28rem] min-h-48 overflow-y-auto bg-tint/40 p-4">
        <Feedback error={resource.error} loading={resource.loading} retry={resource.reload} />
      {resource.data && (
        <ul className="space-y-3">
          {resource.data.map((item) => (
            <li
              key={item._id}
              className={`max-w-[85%] rounded-2xl px-3 py-2 ${item.sender === side ? "ml-auto rounded-br-sm bg-primary text-background" : "mr-auto rounded-bl-sm border border-border bg-surface"}`}
            >
              <p className={`text-[11px] ${item.sender === side ? "text-background/70" : "text-muted"}`}>
                {item.sender === side ? "You" : name} · {new Date(item.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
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
      </div>
      {resource.data && (
        <form
          className="flex items-end gap-2 border-t border-border p-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const body = new FormData(form).get("body");
            void action.run(async () => {
              await send(path, "POST", { body });
              form.reset();
            });
          }}
        >
          <label className="grid flex-1 gap-2 text-sm font-medium">
            Message
            <textarea
              className={inputClass}
              name="body"
              rows={2}
              required
              maxLength={2000}
            />
          </label>
          <button className={buttonClass} disabled={action.busy}>
            Send
          </button>
        </form>
      )}
      {action.error && <p role="alert" className="px-4 pb-3 text-sm text-red-700">{action.error}</p>}
    </section>
  );
}
