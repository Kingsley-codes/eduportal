"use client";

import { useEffect, useState } from "react";
import Dialog from "@/components/dialog";
import { ConversationInbox, Notices } from "@/components/operations/class-inbox";
import {
  Feedback,
  Field,
  Select,
  panel,
  send,
  useAction,
  useResource,
} from "@/components/operations/shared";
import { buttonClass, inputClass, secondaryClass } from "@/lib/api";
import { usePortal } from "@/components/portal-context";
import { ChatMessage, ImagePicker } from "@/components/operations/chat-ui";
import type { RosterStudent } from "../teaching";

export function TeacherCommunication({ base }: { base: string }) {
  return <ConversationInbox side="teacher" contactsPath={`${base}/contacts`} basePath={`${base}/messages`} />;
}

export function TeacherNotifications({ base }: { base: string }) {
  const action = useAction();
  const [audience, setAudience] = useState("both");
  const [refresh, setRefresh] = useState(0);
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  return <div className="space-y-4">
    <section className={`${panel} flex flex-wrap items-center justify-between gap-3`}>
      <div><h2 className="font-semibold">Class notifications</h2><p className="mt-1 text-sm text-muted">Send a notice to students, linked parents, or both.</p></div>
      <button type="button" className={buttonClass} onClick={() => setOpen(true)}>New notification</button>
    </section>
    <Notices path={`${base}/notices`} refresh={refresh} />
    {open && <Dialog label="Send class notification" onClose={() => setOpen(false)}><form key={formKey} className="space-y-3 p-5" onSubmit={(event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      void action.run(async () => {
        await send(`${base}/notices`, "POST", { title: data.get("title"), body: data.get("body"), audience });
        setRefresh((value) => value + 1);
        setOpen(false);
        setFormKey((value) => value + 1);
      });
    }}>
      <h2 className="font-semibold">Compose class notification</h2>
      <Select label="Send to" value={audience} onChange={setAudience}>
        <option value="both">Students and linked parents</option>
        <option value="students">Students</option>
        <option value="parents">Linked parents</option>
      </Select>
      <Field label="Title" name="title" required maxLength={100} />
      <label className="grid gap-2 text-sm font-medium">Notification<textarea className={inputClass} name="body" rows={4} required maxLength={2000} /></label>
      <Feedback error={action.error} />
      <button className={buttonClass} disabled={action.busy}>Send notification</button>
    </form></Dialog>}
  </div>;
}
type Note = {
  _id: string;
  teacherId: string;
  studentId: string;
  subjectName: string;
  teacherName: string;
  body: string;
  createdAt: string;
  imageData?: string | null;
  editedAt?: string | null;
  deletedAt?: string | null;
  canEdit?: boolean;
  replies?: { _id: string; teacherId: string; teacherName: string; body: string; imageData?: string | null; createdAt: string; editedAt?: string | null; deletedAt?: string | null; canEdit?: boolean }[];
};

function StudentProfile({
  base,
  id,
  close,
}: {
  base: string;
  id: string;
  close: () => void;
}) {
  const profile = useResource<{
    name: string;
    admissionNumber: string;
    className: string;
    department?: string;
  }>(`${base}/students/${id}`);
  return (
    <Dialog label="Student profile" onClose={close}>
      <div className="space-y-4 p-5">
        <Feedback
          error={profile.error}
          loading={profile.loading}
          retry={profile.reload}
        />
        {profile.data && (
          <>
            <h2 className="text-lg font-semibold">{profile.data.name}</h2>
            <dl className="grid gap-3 text-sm">
              <div>
                <dt className="text-muted">Admission number</dt>
                <dd>{profile.data.admissionNumber || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Class</dt>
                <dd>{profile.data.className}</dd>
              </div>
              {profile.data.department && (
                <div>
                  <dt className="text-muted">Department</dt>
                  <dd>{profile.data.department}</dd>
                </div>
              )}
            </dl>
          </>
        )}
        <button type="button" className={secondaryClass} onClick={close}>
          Close
        </button>
      </div>
    </Dialog>
  );
}

export function TeacherNotes({ base, roster, subject }: { base: string; roster: RosterStudent[]; subject: boolean }) {
  const { category } = usePortal();
  const resource = useResource<Note[]>(`${base}/notes`);
  const contacts = useResource<{ teacherId: string; name: string; role: string; subjects?: string[] }[]>(`${base}/notes/contacts`);
  const reload = resource.reload;
  const action = useAction();
  const [selectedTeacher, setSelectedTeacher] = useState("");
  const [profile, setProfile] = useState("");
  const [replyImages, setReplyImages] = useState<Record<string, string>>({});
  const [newNoteOpen, setNewNoteOpen] = useState(false);
  const [student, setStudent] = useState("");
  const [imageData, setImageData] = useState<string>();
  useEffect(() => {
    const origin = process.env.NEXT_PUBLIC_BACKEND_URL || (window.location.port === "3000" ? `${window.location.protocol}//${window.location.hostname}:4000` : window.location.origin);
    const url = new URL("/ws", origin); url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    const socket = new WebSocket(url);
    socket.addEventListener("message", (event) => { try { const type = JSON.parse(String(event.data)).type; if (type === "teacher-note") reload(); if (type === "class-context-changed") { reload(); contacts.reload(); } } catch { /* Ignore other socket events. */ } });
    const refreshWhenVisible = () => { if (document.visibilityState === "visible") { reload(); contacts.reload(); } };
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => { socket.close(); window.removeEventListener("focus", refreshWhenVisible); document.removeEventListener("visibilitychange", refreshWhenVisible); };
  }, [category, base, reload, contacts.reload]);
  const teachers = contacts.data ?? [];
  const activeTeacher = teachers.find(({ teacherId }) => teacherId === selectedTeacher) ?? teachers[0];
  const notes = (resource.data ?? []).filter((item) => subject || !activeTeacher || item.teacherId === activeTeacher.teacherId);
  return <section className="overflow-hidden rounded-xl border border-border bg-surface">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4"><div><h1 className="text-xl font-semibold">Teacher notes</h1><p className="mt-1 text-sm text-muted">Private conversations between class and subject teachers.</p></div>{subject && <button type="button" className={buttonClass} onClick={() => setNewNoteOpen(true)}>New conversation</button>}</header>
    <Feedback error={contacts.error || resource.error || action.error} loading={contacts.loading || resource.loading} retry={() => { contacts.reload(); resource.reload(); }} />
    <div className="grid min-h-[34rem] md:grid-cols-[17rem_minmax(0,1fr)]">
      <aside aria-label={subject ? "Class teachers" : "Subject teachers"} className="border-b border-border p-3 md:border-b-0 md:border-r">
        <h2 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-muted">{subject ? "Class teachers" : "Subject teachers"}</h2>
        <ul className="space-y-2">{teachers.map((teacher, index) => { const active = activeTeacher?.teacherId === teacher.teacherId; const colors = ["bg-emerald-600", "bg-sky-600", "bg-amber-500", "bg-fuchsia-600", "bg-teal-600"]; return <li key={teacher.teacherId}><button type="button" aria-current={active ? "page" : undefined} onClick={() => setSelectedTeacher(teacher.teacherId)} className={`flex min-h-16 w-full items-center gap-3 rounded-xl border px-3 py-2 text-left shadow-sm transition-colors ${active ? "border-primary bg-primary text-background shadow-md" : "border-border bg-surface hover:border-primary/50 hover:bg-tint"}`}><span className={`grid size-10 shrink-0 place-items-center rounded-full font-semibold text-white ${colors[index % colors.length]}`}>{teacher.name.slice(0, 1).toUpperCase()}</span><span className="min-w-0"><span className="block truncate text-sm font-semibold">{teacher.name}</span><span className={`block truncate text-xs ${active ? "text-background/75" : "text-muted"}`}>{teacher.subjects?.join(", ") || teacher.role}</span></span></button></li>; })}</ul>
        {!contacts.loading && !teachers.length && <p className="p-2 text-sm text-muted">No teacher conversations are available.</p>}
      </aside>
      <div className="min-w-0 space-y-3 p-3 sm:p-4">
        <div className="rounded-lg border border-border px-3 py-2"><h2 className="font-semibold">{activeTeacher?.name ?? "Teacher conversation"}</h2><p className="text-xs text-muted">{activeTeacher?.role ?? "Select a teacher"}{activeTeacher?.subjects?.length ? ` · ${activeTeacher.subjects.join(", ")}` : ""}</p></div>
        {notes.map((item) => <article key={item._id} className="space-y-2 rounded-xl border border-border p-3">
          <p className="text-xs font-medium text-muted">{roster.find(({ studentId }) => studentId === item.studentId)?.name ?? "Student"} · {item.subjectName} · {item.teacherName}</p>
          <div className={`max-w-[90%] rounded-2xl p-3 ${item.canEdit ? "ml-auto bg-primary text-background" : "bg-tint"}`}><ChatMessage body={item.body} imageData={item.imageData} createdAt={item.createdAt} editedAt={item.editedAt} deletedAt={item.deletedAt} own={item.canEdit ?? false} canEdit={item.canEdit} onSave={async (content) => { await send(`${base}/notes/${item._id}`, "PATCH", content); reload(); }} onDelete={async () => { await send(`${base}/notes/${item._id}`, "DELETE", {}); reload(); }} /></div>
          {item.replies?.map((reply) => <div key={reply._id} className={`max-w-[90%] rounded-2xl p-3 ${reply.canEdit ? "ml-auto bg-primary text-background" : "bg-tint"}`}><p className="mb-1 text-xs opacity-70">{reply.teacherName}</p><ChatMessage body={reply.body} imageData={reply.imageData} createdAt={reply.createdAt} editedAt={reply.editedAt} deletedAt={reply.deletedAt} own={reply.canEdit ?? false} canEdit={reply.canEdit} onSave={async (content) => { await send(`${base}/notes/${item._id}/replies/${reply._id}`, "PATCH", content); reload(); }} onDelete={async () => { await send(`${base}/notes/${item._id}/replies/${reply._id}`, "DELETE", {}); reload(); }} /></div>)}
          {!subject && <button type="button" className="text-xs font-medium text-primary underline" onClick={() => setProfile(item.studentId)}>Open student profile</button>}
          <form className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-end gap-2 border-t border-border pt-3" onSubmit={(event) => { event.preventDefault(); const form = event.currentTarget; const body = new FormData(form).get("body"); const attachment = replyImages[item._id]; void action.run(async () => { await send(`${base}/notes/${item._id}/replies`, "POST", { body, ...(attachment ? { imageData: attachment } : {}) }); setReplyImages((current) => { const next = { ...current }; delete next[item._id]; return next; }); form.reset(); reload(); }); }}><label className="grid min-w-0 gap-1 text-sm font-medium">Reply<textarea className={inputClass} name="body" rows={2} maxLength={2000} /></label><ImagePicker value={replyImages[item._id]} onChange={(value) => setReplyImages((current) => ({ ...current, [item._id]: value ?? "" }))} /><button className={secondaryClass} disabled={action.busy}>Send</button></form>
        </article>)}
        {!resource.loading && !notes.length && <p className="rounded-lg bg-tint/40 p-4 text-sm text-muted">No messages yet. {subject ? "Start a conversation with the class teacher." : "Subject teacher notes will appear here."}</p>}
      </div>
    </div>
    {newNoteOpen && <Dialog label="New teacher conversation" onClose={() => setNewNoteOpen(false)}><form className="space-y-3 p-5" onSubmit={(event) => { event.preventDefault(); const form = event.currentTarget; const body = new FormData(form).get("body"); void action.run(async () => { await send(`${base}/notes`, "POST", { studentId: student, body, ...(imageData ? { imageData } : {}) }); form.reset(); setStudent(""); setImageData(undefined); setNewNoteOpen(false); reload(); }); }}><h2 className="text-lg font-semibold">Message the class teacher</h2><Select label="Student" value={student} onChange={setStudent} required><option value="">Choose a student</option>{roster.map((item) => <option key={item.studentId} value={item.studentId}>{item.name}</option>)}</Select><label className="grid gap-2 text-sm font-medium">Message<textarea className={inputClass} name="body" rows={4} maxLength={2000} /></label><ImagePicker value={imageData} onChange={setImageData} /><Feedback error={action.error} /><button className={buttonClass} disabled={action.busy}>Send message</button></form></Dialog>}
    {profile && <StudentProfile base={base} id={profile} close={() => setProfile("")} />}
  </section>;
}
