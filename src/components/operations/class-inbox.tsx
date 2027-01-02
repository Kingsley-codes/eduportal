"use client";

import { useEffect, useState } from "react";
import { MessageSquareText } from "lucide-react";
import { usePortal } from "@/components/portal-context";
import { api, buttonClass, inputClass, secondaryClass } from "@/lib/api";
import { ChatMessage, ImagePicker } from "./chat-ui";
import { Feedback, panel, send, useAction, useResource } from "./shared";

export type Notice = {
  _id: string;
  className: string;
  title: string;
  body: string;
  audience?: string;
  createdAt: string;
  isRead?: boolean;
};

type ConversationContact = { studentId: string; student: string; name: string; parentId?: string };
const contactColors = ["bg-emerald-600 text-white", "bg-sky-600 text-white", "bg-amber-500 text-slate-950", "bg-fuchsia-600 text-white", "bg-teal-600 text-white"];

export function ConversationInbox({ side, contactsPath, basePath }: { side: "teacher" | "parent"; contactsPath: string; basePath: string }) {
  const contacts = useResource<ConversationContact[]>(contactsPath);
  const [selectedKey, setSelectedKey] = useState("");
  useEffect(() => {
    const refresh = () => contacts.reload();
    const onVisibilityChange = () => { if (document.visibilityState === "visible") refresh(); };
    const origin = process.env.NEXT_PUBLIC_BACKEND_URL || (window.location.port === "3000" ? `${window.location.protocol}//${window.location.hostname}:4000` : window.location.origin);
    const url = new URL("/ws", origin); url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    const socket = new WebSocket(url);
    socket.addEventListener("message", (event) => {
      try { if (JSON.parse(String(event.data)).type === "class-context-changed") refresh(); }
      catch { /* Ignore other socket events. */ }
    });
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => { socket.close(); window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", onVisibilityChange); };
  }, [contacts.reload]);
  const items = contacts.data ?? [];
  const keyOf = (item: ConversationContact) => side === "teacher" ? `${item.studentId}/${item.parentId}` : item.studentId;
  const selected = items.find((item) => keyOf(item) === selectedKey) ?? items[0];
  const title = selected ? side === "parent" ? `Class teacher · ${selected.name}` : `Parent · ${selected.name}` : "Teacher conversations";
  return <section className="overflow-hidden rounded-xl border border-border bg-surface">
    <header className="border-b border-border px-4 py-4"><h1 className="text-xl font-semibold">Teacher chat</h1><p className="mt-1 text-sm text-muted">{side === "parent" ? "Chat with your child’s class teacher." : "Chat with parents of students in your class."}</p></header>
    <div className="grid min-h-[34rem] md:grid-cols-[17rem_minmax(0,1fr)]">
      <aside aria-label={side === "parent" ? "Linked children" : "Parents in your class"} className="border-b border-border p-3 md:border-b-0 md:border-r">
        <h2 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-muted">{side === "parent" ? "Linked children" : "Parents · class students"}</h2>
        {contacts.error && <p role="alert" className="p-2 text-sm text-red-700">{contacts.error}</p>}
        {contacts.loading && <p role="status" className="p-2 text-sm text-muted">Loading conversations…</p>}
        <ul className="space-y-2">{items.map((item, index) => { const key = keyOf(item); const active = key === keyOf(selected ?? item); return <li key={key}><button type="button" aria-current={active ? "page" : undefined} onClick={() => setSelectedKey(key)} className={`flex min-h-16 w-full items-center gap-3 rounded-xl border px-3 text-left shadow-sm transition-colors ${active ? "border-primary bg-primary text-background shadow-md" : "border-border bg-surface hover:border-primary/50 hover:bg-tint"}`}><span className={`grid size-10 shrink-0 place-items-center rounded-full ${contactColors[index % contactColors.length]}`}><MessageSquareText size={18} /></span><span className="min-w-0"><span className="block truncate text-sm font-semibold">{side === "parent" ? item.student : item.name}</span><span className={`block truncate text-xs ${active ? "text-background/75" : "text-muted"}`}>{side === "parent" ? "Class teacher" : item.student}</span></span></button></li>; })}</ul>
        {!contacts.loading && !items.length && <p className="p-2 text-sm text-muted">No linked conversations are available.</p>}
      </aside>
      <div className="min-w-0 p-3 sm:p-4">{selected ? <Conversation key={keyOf(selected)} path={side === "parent" ? `${basePath}/${selected.studentId}` : `${basePath}/${selected.studentId}/${selected.parentId}`} side={side} name={title} /> : <div className="grid h-full min-h-64 place-items-center text-sm text-muted">Choose a conversation to begin.</div>}</div>
    </div>
  </section>;
}

export function Notices({ path, refresh }: { path: string; refresh?: number }) {
  return <NoticeFeed key={refresh} path={path} />;
}

function NoticeFeed({ path }: { path: string }) {
  const { category } = usePortal();
  const [pushState, setPushState] = useState("");
  const base = `/api/${category}`;
  const preferences = useResource<{ email: boolean; push: boolean }>(category === "admin" ? null : base + "/notification-preferences", true);
  const [readFilter, setReadFilter] = useState("all");
  const [search, setSearch] = useState("");
  const family = category === "parent" || category === "student";
  const query = new URLSearchParams();
  if (family && readFilter !== "all") query.set("read", readFilter);
  if (family && search.trim()) query.set("q", search.trim());
  const resource = useResource<Notice[]>(query.size ? path + "?" + query : path, true);
  const items = (resource.data ?? []).filter((item) => family ||
    [item.title, item.body, item.className].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  async function preference(channel: "email" | "push", enabled: boolean) {
    try {
      await api(base + "/notification-preferences", { method: "PATCH", body: JSON.stringify({ [channel]: enabled }) });
      preferences.reload();
    } catch (error) { setPushState((error as Error).message); }
  }
  async function disablePush() {
    try {
      const registration = await navigator.serviceWorker?.getRegistration();
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        await api(base + "/push-subscription", { method: "DELETE", body: JSON.stringify({ endpoint: subscription.endpoint }) });
        await subscription.unsubscribe();
      }
      setPushState("Push notifications are disabled on this device.");
    } catch (error) { setPushState((error as Error).message); }
  }
  async function enablePush() {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !publicKey) {
      setPushState("Push notifications are not configured for this school yet.");
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") { setPushState("Notification permission was not granted."); return; }
      await navigator.serviceWorker.register("/sw.js");
      const registration = await navigator.serviceWorker.ready;
      const key = publicKey.replace(/-/g, "+").replace(/_/g, "/");
      const padded = key + "=".repeat((4 - (key.length % 4)) % 4);
      const applicationServerKey = Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
      const subscription = await registration.pushManager.getSubscription() ?? await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
      await api(base + "/push-subscription", { method: "POST", body: JSON.stringify({ endpoint: subscription.endpoint, keys: subscription.toJSON().keys }) });
      setPushState("Push notifications are enabled on this device.");
    } catch (error) { setPushState((error as Error).message || "Push notifications could not be enabled."); }
  }
  return (
    <section className={`${panel} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Class notifications</h2>
        <div className="flex flex-wrap gap-2">
        {(category === "parent" || category === "teacher" || category === "student") && <><button disabled={preferences.data?.push === false} className={secondaryClass} type="button" onClick={() => void enablePush()}>Enable device push</button><button className={secondaryClass} type="button" onClick={() => void disablePush()}>Disable device push</button></>}
        <button
          className={secondaryClass}
          type="button"
          onClick={resource.reload}
        >
          Refresh
        </button>
        </div>
      </div>
      {preferences.data && <fieldset className="flex flex-wrap gap-4"><legend>Notification channels</legend>
        {(["email", "push"] as const).map((channel) => <label key={channel}><input type="checkbox" checked={preferences.data![channel]} onChange={(event) => void preference(channel, event.target.checked)} /> {channel === "email" ? "Email" : "Push"}</label>)}
      </fieldset>}
      {preferences.error && <p role="alert">{preferences.error}</p>}
      <div className="flex flex-wrap gap-2"><input aria-label="Search notices" maxLength={100} placeholder="Search notices" className={inputClass} value={search} onChange={(event) => setSearch(event.target.value)} />
        {(category === "student" || category === "parent") && <select aria-label="Read status" className={inputClass} value={readFilter} onChange={(event) => setReadFilter(event.target.value)}><option value="all">All notices</option><option value="unread">Unread</option><option value="read">Read</option></select>}
      </div>
      {pushState && <p role="status" className="text-xs text-muted">{pushState}</p>}
      <Feedback
        error={resource.error}
        loading={resource.loading}
        retry={resource.reload}
      />
      {resource.data && (
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item._id} className="flex flex-wrap items-start justify-between gap-3 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{item.title}</h3>{(category === "parent" || category === "student") && <span className={`rounded-full px-2 py-0.5 text-xs ${item.isRead ? "bg-tint text-muted" : "bg-primary/10 text-primary"}`}>{item.isRead ? "Read" : "Unread"}</span>}</div>
                <p className="text-xs text-muted">
                  {item.className} · {new Date(item.createdAt).toLocaleDateString()}
                  {item.audience ? ` · ${item.audience}` : ""}
                </p>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm">{item.body}</p>
              </div>
              {(category === "parent" || category === "student") && <div className="flex gap-2">
                {!item.isRead && <button type="button" className={secondaryClass} onClick={() => void api(`${base}/notices/${item._id}/read`, { method: "POST", body: "{}" }).then(resource.reload).catch((error: Error) => setPushState(error.message))}>Mark read</button>}
                <button type="button" className={secondaryClass} onClick={() => void api(`${base}/notices/${item._id}`, { method: "DELETE", body: "{}" }).then(resource.reload).catch((error: Error) => setPushState(error.message))}>Delete</button>
              </div>}
            </li>
          ))}
          {!items.length && (
            <li className="py-2 text-sm text-muted">No matching notices.</li>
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
    { _id: string; sender: string; body: string; imageData?: string | null; createdAt: string; editedAt?: string | null; deletedAt?: string | null; canEdit?: boolean }[]
  >(path);
  const reload = resource.reload;
  const action = useAction();
  const [imageData, setImageData] = useState<string>();
  useEffect(() => {
    const origin = process.env.NEXT_PUBLIC_BACKEND_URL || (window.location.port === "3000" ? `${window.location.protocol}//${window.location.hostname}:4000` : window.location.origin);
    const url = new URL("/ws", origin);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    const socket = new WebSocket(url);
    socket.addEventListener("message", (event) => {
      try {
        const type = JSON.parse(String(event.data)).type;
        if (type === "class-message" || type === "class-context-changed") reload();
      } catch { /* Ignore non-event socket data. */ }
    });
    const refreshWhenVisible = () => { if (document.visibilityState === "visible") reload(); };
    window.addEventListener("focus", reload);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => { socket.close(); window.removeEventListener("focus", reload); document.removeEventListener("visibilitychange", refreshWhenVisible); };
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
              <p className={`mb-1 text-[11px] ${item.sender === side ? "text-background/70" : "text-muted"}`}>{item.sender === side ? "You" : name}</p>
              <ChatMessage body={item.body} imageData={item.imageData} createdAt={item.createdAt} editedAt={item.editedAt} deletedAt={item.deletedAt} own={item.sender === side} canEdit={item.canEdit} onSave={async (content) => { await api(`${path}/${item._id}`, { method: "PATCH", body: JSON.stringify(content) }); reload(); }} onDelete={async () => { await api(`${path}/${item._id}`, { method: "DELETE", body: "{}" }); reload(); }} />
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
          className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-end gap-2 border-t border-border p-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const body = new FormData(form).get("body");
            void action.run(async () => {
              await send(path, "POST", { body, ...(imageData ? { imageData } : {}) });
              form.reset();
              setImageData(undefined);
              reload();
            });
          }}
        >
          <label className="grid flex-1 gap-2 text-sm font-medium">
            Message
            <textarea
              className={inputClass}
              name="body"
              rows={2}
              maxLength={2000}
            />
          </label>
          <ImagePicker value={imageData} onChange={setImageData} /><button className={buttonClass} disabled={action.busy}>Send</button>
        </form>
      )}
      {action.error && <p role="alert" className="px-4 pb-3 text-sm text-red-700">{action.error}</p>}
    </section>
  );
}
