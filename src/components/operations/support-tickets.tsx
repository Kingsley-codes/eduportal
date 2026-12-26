"use client";

import { useEffect, useState } from "react";
import { api, buttonClass, inputClass } from "@/lib/api";
import { Feedback, panel, useAction, useResource } from "./shared";
import { usePortal } from "@/components/portal-context";
import { ChatMessage, ImagePicker } from "./chat-ui";

type Ticket = {
  _id: string;
  ticketId: string;
  subject: string;
  status: string;
  parentName: string;
  messages: { _id: string; senderType: string; senderId: string; senderName: string; body: string; imageData?: string | null; createdAt: string; editedAt?: string | null; deletedAt?: string | null; canEdit?: boolean }[];
  updatedAt: string;
};

export function ParentSupportTickets() {
  const { category } = usePortal();
  const resource = useResource<Ticket[]>("/api/parent/support-tickets", true);
  const reload = resource.reload;
  const [selectedId, setSelectedId] = useState("");
  const [subject, setSubject] = useState("");
  const [newImage, setNewImage] = useState<string>();
  const [replyImage, setReplyImage] = useState<string>();
  const action = useAction();
  useEffect(() => {
    const origin = process.env.NEXT_PUBLIC_BACKEND_URL || (window.location.port === "3000" ? `${window.location.protocol}//${window.location.hostname}:4000` : window.location.origin);
    const url = new URL("/ws", origin); url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    const socket = new WebSocket(url);
    socket.addEventListener("message", () => reload());
    return () => socket.close();
  }, [category, reload]);
  const selected = resource.data?.find((item) => item._id === selectedId);
  return <section className={`${panel} space-y-4`}>
    <header><h2 className="font-semibold">School support</h2><p className="mt-1 text-sm text-muted">Open a ticket and continue the conversation here.</p></header>
    {!selected && <form className="grid gap-2 sm:grid-cols-[1fr_auto]" onSubmit={(event) => {
      event.preventDefault(); const form = event.currentTarget; const body = String(new FormData(form).get("body") ?? "");
      void action.run(async () => { const ticket = await api<Ticket>("/api/parent/support-tickets", { method: "POST", body: JSON.stringify({ subject, body, ...(newImage ? { imageData: newImage } : {}) }) }); setSubject(""); setNewImage(undefined); form.reset(); await resource.reload(); setSelectedId(ticket._id); });
    }}><label className="grid gap-1 text-sm font-medium sm:col-span-2">Subject<input className={inputClass} value={subject} onChange={(event) => setSubject(event.target.value)} required maxLength={150} /></label><label className="grid gap-1 text-sm font-medium">Message<textarea className={inputClass} name="body" maxLength={2000} rows={2} /></label><div className="flex flex-col justify-end gap-2"><ImagePicker value={newImage} onChange={setNewImage} /><button className={buttonClass} disabled={action.busy}>Open ticket</button></div></form>}
    <Feedback error={resource.error || action.error} loading={resource.loading} retry={resource.reload} />
    {selected ? <div className="space-y-3">
      <button type="button" className="text-sm font-medium text-primary underline" onClick={() => setSelectedId("")}>← All tickets</button>
      <div className="rounded-lg border border-border p-3"><h3 className="font-semibold">{selected.subject}</h3><p className="text-xs text-muted">{selected.ticketId} · <span className="capitalize">{selected.status.replace("_", " ")}</span></p></div>
      <ul className="max-h-80 space-y-3 overflow-y-auto rounded-lg bg-tint/40 p-3">{selected.messages.map((message) => <li key={message._id} className={`max-w-[85%] rounded-2xl p-3 text-sm ${message.senderType === "parent" ? "ml-auto bg-primary text-background" : "border border-border bg-surface"}`}><p className="mb-1 text-xs opacity-70">{message.senderType === "parent" ? "You" : "School support"}</p><ChatMessage body={message.body} imageData={message.imageData} createdAt={message.createdAt} editedAt={message.editedAt} deletedAt={message.deletedAt} own={message.senderType === "parent"} canEdit={message.canEdit} onSave={async (content) => { await api(`/api/parent/support-tickets/${selected._id}/messages/${message._id}`, { method: "PATCH", body: JSON.stringify(content) }); await resource.reload(); }} onDelete={async () => { await api(`/api/parent/support-tickets/${selected._id}/messages/${message._id}`, { method: "DELETE", body: "{}" }); await resource.reload(); }} /></li>)}</ul>
      {selected.status !== "resolved" && selected.status !== "closed" && <form className="flex items-end gap-2" onSubmit={(event) => { event.preventDefault(); const form = event.currentTarget; const body = String(new FormData(form).get("body") ?? ""); void action.run(async () => { await api(`/api/parent/support-tickets/${selected._id}/messages`, { method: "POST", body: JSON.stringify({ body, ...(replyImage ? { imageData: replyImage } : {}) }) }); setReplyImage(undefined); form.reset(); await resource.reload(); }); }}><label className="grid flex-1 gap-1 text-sm font-medium">Reply<textarea className={inputClass} name="body" rows={2} maxLength={2000} /></label><div><ImagePicker value={replyImage} onChange={setReplyImage} /><button className={buttonClass} disabled={action.busy}>Send</button></div></form>}
    </div> : <ul className="divide-y divide-border">{resource.data?.map((ticket) => <li key={ticket._id}><button className="flex min-h-14 w-full items-center justify-between gap-3 py-2 text-left" onClick={() => setSelectedId(ticket._id)}><span><span className="block font-medium">{ticket.subject}</span><span className="text-xs text-muted">{ticket.ticketId} · {new Date(ticket.updatedAt).toLocaleDateString()}</span></span><span className="rounded-full bg-tint px-2 py-1 text-xs capitalize">{ticket.status.replace("_", " ")}</span></button></li>)}</ul>}
    {resource.data?.length === 0 && <p className="text-sm text-muted">No support tickets yet.</p>}
  </section>;
}

export function AdminSupportTickets() {
  const { category } = usePortal();
  const resource = useResource<Ticket[]>("/api/admin/support-tickets", true);
  const reload = resource.reload;
  const [selectedId, setSelectedId] = useState("");
  const action = useAction();
  const [replyImage, setReplyImage] = useState<string>();
  useEffect(() => {
    const origin = process.env.NEXT_PUBLIC_BACKEND_URL || (window.location.port === "3000" ? `${window.location.protocol}//${window.location.hostname}:4000` : window.location.origin);
    const url = new URL("/ws", origin); url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    const socket = new WebSocket(url); socket.addEventListener("message", () => reload()); return () => socket.close();
  }, [category, reload]);
  const selected = resource.data?.find((item) => item._id === selectedId);
  return <section className={`${panel} space-y-4`}><h1 className="text-2xl font-semibold">Parent support tickets</h1><Feedback error={resource.error || action.error} loading={resource.loading} retry={resource.reload} />
    {selected ? <div className="space-y-3"><button type="button" className="text-sm underline" onClick={() => setSelectedId("")}>← Ticket queue</button><div><h2 className="font-semibold">{selected.subject}</h2><p className="text-xs text-muted">{selected.ticketId} · {selected.parentName} · <span className="capitalize">{selected.status.replace("_", " ")}</span></p></div><ul className="max-h-[28rem] space-y-3 overflow-y-auto rounded-lg bg-tint/40 p-3">{selected.messages.map((message) => <li key={message._id} className={`max-w-[85%] rounded-2xl p-3 text-sm ${message.senderType === "admin" ? "ml-auto bg-primary text-background" : "border border-border bg-surface"}`}><p className="mb-1 text-xs opacity-70">{message.senderName}</p><ChatMessage body={message.body} imageData={message.imageData} createdAt={message.createdAt} editedAt={message.editedAt} deletedAt={message.deletedAt} own={message.senderType === "admin"} canEdit={message.canEdit} onSave={async (content) => { await api(`/api/admin/support-tickets/${selected._id}/messages/${message._id}`, { method: "PATCH", body: JSON.stringify(content) }); await resource.reload(); }} onDelete={async () => { await api(`/api/admin/support-tickets/${selected._id}/messages/${message._id}`, { method: "DELETE", body: "{}" }); await resource.reload(); }} /></li>)}</ul>{selected.status !== "resolved" && selected.status !== "closed" && <div className="flex flex-wrap items-end gap-2"><form className="flex flex-1 items-end gap-2" onSubmit={(event) => { event.preventDefault(); const form = event.currentTarget; const body = String(new FormData(form).get("body") ?? ""); void action.run(async () => { await api(`/api/admin/support-tickets/${selected._id}/messages`, { method: "POST", body: JSON.stringify({ body, ...(replyImage ? { imageData: replyImage } : {}) }) }); setReplyImage(undefined); form.reset(); await resource.reload(); }); }}><label className="grid flex-1 gap-1 text-sm font-medium">Reply<textarea className={inputClass} rows={2} name="body" maxLength={2000} /></label><div><ImagePicker value={replyImage} onChange={setReplyImage} /><button className={buttonClass} disabled={action.busy}>Send</button></div></form><button className={buttonClass} onClick={() => void action.run(async () => { await api(`/api/admin/support-tickets/${selected._id}/resolve`, { method: "POST", body: "{}" }); await resource.reload(); })}>Resolve ticket</button></div>}</div> : <ul className="divide-y divide-border">{resource.data?.map((ticket) => <li key={ticket._id}><button className="flex min-h-14 w-full justify-between gap-3 py-2 text-left" onClick={() => setSelectedId(ticket._id)}><span><span className="block font-medium">{ticket.subject}</span><span className="text-xs text-muted">{ticket.ticketId} · {ticket.parentName} · {new Date(ticket.updatedAt).toLocaleString()}</span></span><span className="text-xs capitalize">{ticket.status.replace("_", " ")}</span></button></li>)}</ul>}
    {resource.data?.length === 0 && <p className="text-sm text-muted">No tickets in the queue.</p>}
  </section>;
}
