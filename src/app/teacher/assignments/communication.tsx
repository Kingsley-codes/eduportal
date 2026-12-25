"use client";

import { useState } from "react";
import Dialog from "@/components/dialog";
import { Conversation, Notices } from "@/components/operations/class-inbox";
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
import type { RosterStudent } from "../teaching";

type Contact = {
  studentId: string;
  parentId: string;
  student: string;
  name: string;
};

export function TeacherCommunication({ base }: { base: string }) {
  const contacts = useResource<Contact[]>(`${base}/contacts`);
  const action = useAction();
  const [contact, setContact] = useState("");
  const [audience, setAudience] = useState("both");
  const [refresh, setRefresh] = useState(0);
  const active = contacts.data?.find(
    (item) => `${item.studentId}/${item.parentId}` === contact,
  );
  return (
    <div className="space-y-4">
      <Feedback
        error={contacts.error}
        loading={contacts.loading}
        retry={contacts.reload}
      />
      <div className="max-w-lg">
        <Select
          label="Parent conversation"
          value={contact}
          onChange={setContact}
        >
          <option value="">Choose a parent</option>
          {contacts.data?.map((item) => (
            <option
              key={`${item.studentId}/${item.parentId}`}
              value={`${item.studentId}/${item.parentId}`}
            >
              {item.student} · {item.name}
            </option>
          ))}
        </Select>
      </div>
      {active && (
        <Conversation
          key={contact}
          path={`${base}/messages/${contact}`}
          side="teacher"
          name={active.name}
        />
      )}
      <form
        className={`${panel} space-y-3`}
        onSubmit={(event) => {
          event.preventDefault();
          if (
            !window.confirm(
              "Send this notification to the selected class audience?",
            )
          )
            return;
          const form = event.currentTarget;
          const data = new FormData(form);
          void action.run(async () => {
            await send(`${base}/notices`, "POST", {
              title: data.get("title"),
              body: data.get("body"),
              audience,
            });
            form.reset();
            setRefresh((value) => value + 1);
          });
        }}
      >
        <h2 className="font-semibold">Send a class notification</h2>
        <Select label="Send to" value={audience} onChange={setAudience}>
          <option value="both">Students and linked parents</option>
          <option value="students">Students</option>
          <option value="parents">Linked parents</option>
        </Select>
        <Field label="Title" name="title" required maxLength={100} />
        <label className="grid gap-2 text-sm font-medium">
          Notification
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
          Send notification
        </button>
      </form>
      <Notices path={`${base}/notices`} refresh={refresh} />
    </div>
  );
}

type Note = {
  _id: string;
  studentId: string;
  subjectName: string;
  teacherName: string;
  body: string;
  createdAt: string;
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

export function TeacherNotes({
  base,
  roster,
  subject,
}: {
  base: string;
  roster: RosterStudent[];
  subject: boolean;
}) {
  const resource = useResource<Note[]>(`${base}/notes`, true);
  const action = useAction();
  const [student, setStudent] = useState("");
  const [profile, setProfile] = useState("");
  return (
    <div className="space-y-4">
      {subject && (
        <form
          className={`${panel} space-y-3`}
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const body = new FormData(form).get("body");
            void action.run(async () => {
              await send(`${base}/notes`, "POST", { studentId: student, body });
              form.reset();
              setStudent("");
              resource.reload();
            });
          }}
        >
          <h2 className="font-semibold">Send a note to the class teacher</h2>
          <Select
            label="Student"
            value={student}
            onChange={setStudent}
            required
          >
            <option value="">Select a student</option>
            {roster.map((item) => (
              <option key={item.studentId} value={item.studentId}>
                {item.name}
              </option>
            ))}
          </Select>
          <label className="grid gap-2 text-sm font-medium">
            Internal note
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
            Send note
          </button>
        </form>
      )}
      <section className={`${panel} space-y-3`}>
        <h2 className="font-semibold">
          {subject ? "Sent notes" : "Notes from subject teachers"}
        </h2>
        <Feedback
          error={resource.error}
          loading={resource.loading}
          retry={resource.reload}
        />
        {resource.data?.map((item) => (
          <div key={item._id} className="rounded-lg border border-border p-3">
            <details>
              <summary className="cursor-pointer font-medium">
                {roster.find(({ studentId }) => studentId === item.studentId)
                  ?.name ?? "Student"}{" "}
                · {item.subjectName}
              </summary>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm">
                {item.body}
              </p>
            </details>
            <p className="my-2 text-xs text-muted">
              {item.teacherName} ·{" "}
              {new Date(item.createdAt).toLocaleDateString()}
            </p>
            {!subject && (
              <button
                type="button"
                className={secondaryClass}
                onClick={() => setProfile(item.studentId)}
              >
                Open student profile
              </button>
            )}
          </div>
        ))}
        {resource.data?.length === 0 && (
          <p className="text-sm text-muted">No student notes yet.</p>
        )}
      </section>
      {profile && (
        <StudentProfile base={base} id={profile} close={() => setProfile("")} />
      )}
    </div>
  );
}
