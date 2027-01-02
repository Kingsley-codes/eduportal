"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { api, buttonClass, inputClass, secondaryClass } from "@/lib/api";
import { Feedback, useAction, useResource } from "./shared";
import { usePortal } from "@/components/portal-context";
import Dialog from "@/components/dialog";
import { ChatMessage, ImagePicker } from "./chat-ui";

type Ticket = {
  _id: string;
  ticketId: string;
  subject: string;
  category: "admissions" | "academics" | "fees" | "portal" | "general";
  assignedDepartment: "superadmin" | "admissions" | "records" | "finance";
  status: string;
  parentName: string;
  messages: { _id: string; senderType: string; senderId: string; senderName: string; body: string; imageData?: string | null; createdAt: string; editedAt?: string | null; deletedAt?: string | null; canEdit?: boolean }[];
  updatedAt: string;
};

const categoryLabel: Record<Ticket["category"], string> = {
  admissions: "Admissions and enrolment",
  academics: "Academics and reports",
  fees: "Fees and payments",
  portal: "Portal and account access",
  general: "General enquiry",
};
const departmentLabel: Record<Ticket["assignedDepartment"], string> = {
  superadmin: "School administration",
  admissions: "Admissions",
  records: "Academic records",
  finance: "Finance",
};

export function ParentSupportTickets() {
  const { category } = usePortal();
  const resource = useResource<Ticket[]>("/api/parent/support-tickets", true);
  const reload = resource.reload;
  const [selectedId, setSelectedId] = useState("");
  const [subject, setSubject] = useState("");
  const [ticketCategory, setTicketCategory] = useState<Ticket["category"]>("general");
  const [newImage, setNewImage] = useState<string>();
  const [replyImage, setReplyImage] = useState<string>();
  const [composerOpen, setComposerOpen] = useState(false);
  const action = useAction();
  useEffect(() => {
    const origin = process.env.NEXT_PUBLIC_BACKEND_URL || (window.location.port === "3000" ? `${window.location.protocol}//${window.location.hostname}:4000` : window.location.origin);
    const url = new URL("/ws", origin); url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    const socket = new WebSocket(url);
    socket.addEventListener("message", (event) => { try { if (JSON.parse(String(event.data)).type === "support-ticket") reload(); } catch { /* Ignore other socket events. */ } });
    return () => socket.close();
  }, [category, reload]);
  const tickets = resource.data ?? [];
  const openTickets = tickets.filter((ticket) => ticket.status === "open" || ticket.status === "in_progress");
  const history = tickets.filter((ticket) => ticket.status === "resolved" || ticket.status === "closed");
  const selected = tickets.find((item) => item._id === selectedId);
  return <section className="overflow-hidden rounded-xl border border-border bg-surface">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4"><div><h1 className="text-xl font-semibold">School support</h1><p className="mt-1 text-sm text-muted">Open and follow up on support tickets.</p></div><button type="button" className={buttonClass} onClick={() => setComposerOpen(true)}>New ticket</button></header>
    <Feedback error={resource.error || action.error} loading={resource.loading} retry={resource.reload} />
    <div className="grid min-h-[34rem] md:grid-cols-[17rem_minmax(0,1fr)]">
      <aside aria-label="Support tickets" className="border-b border-border p-3 md:border-b-0 md:border-r">
        <h2 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-muted">Open tickets</h2>
        <TicketList items={openTickets} selectedId={selectedId} onSelect={setSelectedId} />
        <h2 className="mb-2 mt-5 px-2 text-xs font-semibold uppercase tracking-wide text-muted">Resolved and closed</h2>
        <TicketList items={history} selectedId={selectedId} onSelect={setSelectedId} />
        {!tickets.length && <p className="p-2 text-sm text-muted">No support tickets yet.</p>}
      </aside>
      <div className="min-w-0 p-3 sm:p-4">
        {selected ? <div className="space-y-3">
          <div className="rounded-lg border border-border p-3"><div className="flex flex-wrap items-start justify-between gap-2"><h2 className="font-semibold">{selected.subject}</h2><span className="rounded-md bg-tint px-2 py-1 text-xs font-semibold text-primary">{categoryLabel[selected.category]}</span></div><p className="mt-1 text-xs text-muted">{selected.ticketId} · Routed to {departmentLabel[selected.assignedDepartment]} · <span className="capitalize">{selected.status.replace("_", " ")}</span></p></div>
          <ul className="max-h-[28rem] space-y-3 overflow-y-auto rounded-lg bg-tint/40 p-3">{selected.messages.map((message) => <li key={message._id} className={`max-w-[85%] rounded-2xl p-3 text-sm ${message.senderType === "parent" ? "ml-auto bg-primary text-background" : "border border-border bg-surface"}`}><p className="mb-1 text-xs opacity-70">{message.senderType === "parent" ? "You" : "School support"}</p><ChatMessage body={message.body} imageData={message.imageData} createdAt={message.createdAt} editedAt={message.editedAt} deletedAt={message.deletedAt} own={message.senderType === "parent"} canEdit={message.canEdit} onSave={async (content) => { await api(`/api/parent/support-tickets/${selected._id}/messages/${message._id}`, { method: "PATCH", body: JSON.stringify(content) }); reload(); }} onDelete={async () => { await api(`/api/parent/support-tickets/${selected._id}/messages/${message._id}`, { method: "DELETE", body: "{}" }); reload(); }} /></li>)}</ul>
          {(selected.status === "open" || selected.status === "in_progress") && <div className="flex flex-wrap items-end gap-2"><form className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_auto] items-end gap-2" onSubmit={(event) => { event.preventDefault(); const form = event.currentTarget; const body = String(new FormData(form).get("body") ?? ""); void action.run(async () => { await api(`/api/parent/support-tickets/${selected._id}/messages`, { method: "POST", body: JSON.stringify({ body, ...(replyImage ? { imageData: replyImage } : {}) }) }); setReplyImage(undefined); form.reset(); reload(); }); }}><label className="grid min-w-0 gap-1 text-sm font-medium">Reply<textarea className={inputClass} name="body" rows={2} maxLength={2000} /></label><ImagePicker value={replyImage} onChange={setReplyImage} /><button className={buttonClass} disabled={action.busy}>Send</button></form><button type="button" className={secondaryClass} onClick={() => void action.run(async () => { await api(`/api/parent/support-tickets/${selected._id}/resolve`, { method: "POST", body: "{}" }); reload(); })}>Mark resolved</button></div>}
        </div> : <div className="grid min-h-64 place-items-center text-sm text-muted">Choose a ticket to view the conversation.</div>}
      </div>
    </div>
    {composerOpen && <Dialog label="Open a school support ticket" onClose={() => setComposerOpen(false)}><form className="space-y-4 p-5" onSubmit={(event) => { event.preventDefault(); const form = event.currentTarget; const body = String(new FormData(form).get("body") ?? ""); void action.run(async () => { const ticket = await api<Ticket>("/api/parent/support-tickets", { method: "POST", body: JSON.stringify({ subject, category: ticketCategory, body, ...(newImage ? { imageData: newImage } : {}) }) }); setSubject(""); setTicketCategory("general"); setNewImage(undefined); form.reset(); reload(); setSelectedId(ticket._id); setComposerOpen(false); }); }}><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-primary">School support</p><h2 className="mt-1 text-lg font-semibold">New support ticket</h2><p className="mt-1 text-sm text-muted">Choose a topic so your request reaches the right team.</p></div><button type="button" className="grid size-10 shrink-0 place-items-center rounded-lg text-muted hover:bg-tint hover:text-foreground" aria-label="Close new support ticket" onClick={() => setComposerOpen(false)}><X size={20} /></button></div><label className="grid gap-1.5 text-sm font-medium">Category<select className={inputClass} value={ticketCategory} onChange={(event) => setTicketCategory(event.target.value as Ticket["category"])} required><option value="admissions">Admissions and enrolment</option><option value="academics">Academics and reports</option><option value="fees">Fees and payments</option><option value="portal">Portal and account access</option><option value="general">General enquiry</option></select></label><label className="grid gap-1.5 text-sm font-medium">Subject<input className={inputClass} value={subject} onChange={(event) => setSubject(event.target.value)} required maxLength={150} placeholder="Briefly describe what you need" /></label><label className="grid gap-1.5 text-sm font-medium">Message<textarea className={inputClass} name="body" rows={4} maxLength={2000} required placeholder="Add useful details for the school team." /></label><div className="grid gap-1.5 text-sm font-medium"><span>Attachment <span className="font-normal text-muted">(optional)</span></span><ImagePicker value={newImage} onChange={setNewImage} large /></div><button className={buttonClass} disabled={action.busy}>{action.busy ? "Opening ticket…" : "Open ticket"}</button></form></Dialog>}
  </section>;
}

function TicketList({ items, selectedId, onSelect }: { items: Ticket[]; selectedId: string; onSelect: (id: string) => void }) {
  return <ul className="space-y-2">{items.map((ticket, index) => { const active = ticket._id === selectedId; const colors = ["border-l-emerald-500", "border-l-sky-500", "border-l-amber-500", "border-l-fuchsia-500", "border-l-teal-500"]; return <li key={ticket._id}><button type="button" aria-current={active ? "page" : undefined} className={`flex min-h-[4.5rem] w-full items-center justify-between gap-2 rounded-xl border border-l-4 px-3 py-2 text-left shadow-sm transition-colors ${colors[index % colors.length]} ${active ? "border-primary bg-primary text-background shadow-md" : "border-border bg-surface hover:border-primary/50 hover:bg-tint"}`} onClick={() => onSelect(ticket._id)}><span className="min-w-0"><span className="block truncate text-sm font-semibold">{ticket.subject}</span><span className={`mt-0.5 block truncate text-[11px] ${active ? "text-background/75" : "text-muted"}`}>{ticket.ticketId} · {categoryLabel[ticket.category]}</span></span><span className={`shrink-0 rounded-full px-2 py-1 text-[10px] capitalize ${active ? "bg-background/15" : "bg-tint"}`}>{ticket.status.replace("_", " ")}</span></button></li>; })}</ul>;
}
export function AdminSupportTickets() {
  const { category, account } = usePortal();
  const resource = useResource<Ticket[]>("/api/admin/support-tickets", true);
  const reload = resource.reload;
  const [selectedId, setSelectedId] = useState("");
  const action = useAction();
  const [replyImage, setReplyImage] = useState<string>();
  const canAssign = account.role === "superadmin";
  async function assign(ticket: Ticket, department: Ticket["assignedDepartment"]) {
    await api(`/api/admin/support-tickets/${ticket._id}/assignment`, {
      method: "PATCH",
      body: JSON.stringify({ department }),
    });
    reload();
  }
  useEffect(() => {
    const origin = process.env.NEXT_PUBLIC_BACKEND_URL || (window.location.port === "3000" ? `${window.location.protocol}//${window.location.hostname}:4000` : window.location.origin);
    const url = new URL("/ws", origin); url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    const socket = new WebSocket(url);
    socket.addEventListener("message", (event) => { try { if (JSON.parse(String(event.data)).type === "support-ticket") reload(); } catch { /* Ignore other socket events. */ } });
    return () => socket.close();
  }, [category, reload]);
  const tickets = resource.data ?? [];
  const openTickets = tickets.filter((ticket) => ticket.status === "open" || ticket.status === "in_progress");
  const history = tickets.filter((ticket) => ticket.status === "resolved" || ticket.status === "closed");
  const selected = tickets.find((item) => item._id === selectedId);
  return <section className="overflow-hidden rounded-xl border border-border bg-surface">
    <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-4 py-5 sm:px-6"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-primary">{canAssign ? "School-wide support" : `${departmentLabel[account.role as Ticket["assignedDepartment"]] ?? "Department"} queue`}</p><h1 className="mt-1 text-2xl font-bold tracking-tight">Support tickets</h1><p className="mt-1 text-sm text-muted">{canAssign ? "Review every family request, reply, and route work to the right department." : "Review and respond to tickets assigned to your department."}</p></div><div className="rounded-xl border border-border bg-background px-4 py-2 text-right"><p className="text-xs text-muted">Visible tickets</p><p className="text-xl font-bold">{tickets.length}</p></div></header>
    <Feedback error={resource.error || action.error} loading={resource.loading} retry={resource.reload} />
    <div className="grid min-h-[34rem] md:grid-cols-[17rem_minmax(0,1fr)]">
      <aside aria-label="Support ticket queue" className="border-b border-border p-3 md:border-b-0 md:border-r">
        <h2 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-muted">Open tickets</h2>
        <TicketList items={openTickets} selectedId={selectedId} onSelect={setSelectedId} />
        <h2 className="mb-2 mt-5 px-2 text-xs font-semibold uppercase tracking-wide text-muted">Resolved and closed</h2>
        <TicketList items={history} selectedId={selectedId} onSelect={setSelectedId} />
        {!tickets.length && <p className="p-2 text-sm text-muted">No tickets in the queue.</p>}
      </aside>
      <div className="min-w-0 p-3 sm:p-4">
        {selected ? <div className="space-y-3">
          <div className="rounded-xl border border-border bg-surface p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-primary">{categoryLabel[selected.category]}</p><h2 className="mt-1 text-lg font-semibold">{selected.subject}</h2><p className="mt-1 text-sm text-muted">{selected.parentName} · {selected.ticketId}</p></div><span className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${selected.status === "open" ? "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200" : selected.status === "resolved" || selected.status === "closed" ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200" : "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200"}`}>{selected.status.replace("_", " ")}</span></div><div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3"><p className="text-xs text-muted">Assigned department</p>{canAssign ? <label className="sr-only" htmlFor="support-department">Assign ticket department</label> : null}{canAssign ? <select id="support-department" aria-label="Assign ticket department" className="min-h-10 rounded-lg border border-border bg-background px-3 text-sm font-semibold" value={selected.assignedDepartment} disabled={action.busy} onChange={(event) => void action.run(() => assign(selected, event.target.value as Ticket["assignedDepartment"]))}><option value="superadmin">School administration</option><option value="admissions">Admissions</option><option value="records">Academic records</option><option value="finance">Finance</option></select> : <span className="rounded-md bg-tint px-2.5 py-1.5 text-xs font-semibold text-primary">{departmentLabel[selected.assignedDepartment]}</span>}</div></div>
          <ul aria-label="Ticket conversation" className="max-h-[28rem] space-y-3 overflow-y-auto rounded-xl bg-tint/40 p-3 sm:p-4">{selected.messages.map((message) => <li key={message._id} className={`max-w-[90%] rounded-2xl p-3 text-sm sm:max-w-[82%] ${message.senderType === "admin" ? "ml-auto bg-primary text-background" : "border border-border bg-surface"}`}><p className="mb-1 text-xs font-semibold opacity-70">{message.senderName}</p><ChatMessage body={message.body} imageData={message.imageData} createdAt={message.createdAt} editedAt={message.editedAt} deletedAt={message.deletedAt} own={message.senderType === "admin"} canEdit={message.canEdit} onSave={async (content) => { await api(`/api/admin/support-tickets/${selected._id}/messages/${message._id}`, { method: "PATCH", body: JSON.stringify(content) }); reload(); }} onDelete={async () => { await api(`/api/admin/support-tickets/${selected._id}/messages/${message._id}`, { method: "DELETE", body: "{}" }); reload(); }} /></li>)}</ul>
          {(selected.status === "open" || selected.status === "in_progress") && <div className="flex flex-wrap items-end gap-2"><form className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_auto] items-end gap-2" onSubmit={(event) => { event.preventDefault(); const form = event.currentTarget; const body = String(new FormData(form).get("body") ?? ""); void action.run(async () => { await api(`/api/admin/support-tickets/${selected._id}/messages`, { method: "POST", body: JSON.stringify({ body, ...(replyImage ? { imageData: replyImage } : {}) }) }); setReplyImage(undefined); form.reset(); reload(); }); }}><label className="grid min-w-0 gap-1 text-sm font-medium">Reply<textarea className={inputClass} rows={2} name="body" maxLength={2000} /></label><ImagePicker value={replyImage} onChange={setReplyImage} /><button className={buttonClass} disabled={action.busy}>Send</button></form><button type="button" className={secondaryClass} onClick={() => void action.run(async () => { await api(`/api/admin/support-tickets/${selected._id}/resolve`, { method: "POST", body: "{}" }); reload(); })}>Mark resolved</button></div>}
        </div> : <div className="grid min-h-64 place-items-center text-sm text-muted">Choose a ticket to view the conversation.</div>}
      </div>
    </div>
  </section>;
}
