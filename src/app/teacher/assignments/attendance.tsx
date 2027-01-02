"use client";

import { WeeklyLessons, type Slot } from "@/components/portal-pages/timetable";
import { ResponsiveTable, TableCell } from "@/components/operations/responsive-table";
import { useState, type FormEvent } from "react";
import { buttonClass, inputClass, secondaryClass } from "@/lib/api";
import {
  Feedback,
  Field,
  Pagination,
  panel,
  send,
  useAction,
  useResource,
} from "@/components/operations/shared";

type Attendance = {
  version: number;
  eligible: boolean;
  recorded: boolean;
  periods: {start:string;end:string}[];
  periodStart?: string;
  entries: {
    enrollmentId: string;
    name: string;
    admissionNumber: string;
    present: boolean;
  }[];
  meetings: string[];
  weekly: Slot[];
  meetingVersion: number;
  recordedDates: string[];
  missing: number;
  summary: { id: string; name: string; present: number; absent: number }[];
};

function Register({
  data,
  base,
  date,
  changed,
  dirty,
}: {
  data: Attendance;
  base: string;
  date: string;
  changed: () => void;
  dirty: (value: boolean) => void;
}) {
  const action = useAction();
  const [present, setPresent] = useState(() =>
    data.entries
      .filter((item) => item.present)
      .map((item) => item.enrollmentId),
  );
  const [edit, setEdit] = useState(!data.recorded);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const canEdit = edit && data.eligible;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = new FormData(event.currentTarget).get("reason");
    void action.run(async () => {
      await send(`${base}/attendance`, "PATCH", {
        date,
        rosterIds: data.entries.map(({ enrollmentId }) => enrollmentId),
        presentIds: present,
        version: data.version,
        period:data.periodStart,
        ...(data.recorded ? { reason } : {}),
      });
      dirty(false);
      changed();
    });
  }
  return (
    <form onSubmit={submit} className={`${panel} space-y-4`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">
            {data.recorded ? "Saved register" : "Unrecorded register"}
          </h3>
          {(data.recorded || canEdit) && (
            <p className="mt-1 text-sm text-muted">
              {present.length} present · {data.entries.length - present.length}{" "}
              {canEdit ? "unchecked" : "absent"}
            </p>
          )}
        </div>
        {data.recorded && !edit && data.eligible && (
          <button
            type="button"
            className={secondaryClass}
            onClick={() => setEdit(true)}
          >
            Correct attendance
          </button>
        )}
        {canEdit && data.entries.length > 0 && (
          <button
            type="button"
            className={secondaryClass}
            onClick={() => {
              setPresent(
                present.length === data.entries.length
                  ? []
                  : data.entries.map(({ enrollmentId }) => enrollmentId),
              );
              dirty(true);
            }}
          >
            {present.length === data.entries.length
              ? "Clear all"
              : "Mark all present"}
          </button>
        )}
      </div>
      {!data.eligible && (
        <p className="text-sm text-muted">
          Attendance can be saved on eligible dates up to today. Subject
          registers also require a scheduled meeting.
        </p>
      )}
      {(data.eligible || data.recorded) &&
        (data.entries.length ? (
          <>
          <ResponsiveTable label="Attendance register" className="rounded-lg border border-border">
            <thead role="rowgroup" className="bg-tint">
              <tr role="row">
                <th role="columnheader" scope="col">Student</th>
                <th role="columnheader" scope="col">Attendance</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {data.entries.slice((page - 1) * pageSize, page * pageSize).map((entry) => (
                <tr role="row" key={entry.enrollmentId}>
                  <th role="rowheader" scope="row" className="font-medium">
                    {entry.name}
                    <div className="text-xs font-normal text-muted">
                      {entry.admissionNumber}
                    </div>
                  </th>
                  <TableCell label="Attendance">
                    {canEdit ? (
                      <label className="inline-flex min-h-11 items-center gap-2">
                        <input
                          type="checkbox"
                          className="size-5 accent-primary"
                          aria-label={`Mark ${entry.name} present`}
                          checked={present.includes(entry.enrollmentId)}
                          onChange={(event) => {
                            setPresent(
                              event.target.checked
                                ? [...present, entry.enrollmentId]
                                : present.filter(
                                    (id) => id !== entry.enrollmentId,
                                  ),
                            );
                            dirty(true);
                          }}
                        />{" "}
                        Present
                      </label>
                    ) : entry.present ? (
                      "Present"
                    ) : (
                      "Absent"
                    )}
                  </TableCell>
                </tr>
              ))}
            </tbody>
          </ResponsiveTable>
          <Pagination data={{ items: data.entries, total: data.entries.length, page, pageSize }} update={setPage} pageSize={pageSize} changePageSize={(value) => { setPageSize(value); setPage(1); }} />
          </>
        ) : (
          <p className="text-sm text-muted">
            No eligible students for this date.
          </p>
        ))}
      {canEdit && data.entries.length > 0 && (
        <>
          {data.recorded ? (
            <label className="grid gap-2 text-sm font-medium">
              Correction reason
              <textarea
                name="reason"
                className={inputClass}
                rows={2}
                maxLength={500}
                required
                onChange={() => dirty(true)}
              />
            </label>
          ) : (
            <p className="text-sm text-muted">
              Unchecked students will be marked absent when you save.
            </p>
          )}
          <Feedback error={action.error} />
          <button className={buttonClass} disabled={action.busy}>
            {action.busy
              ? "Saving…"
              : data.recorded
                ? "Save correction"
                : "Save attendance"}
          </button>
        </>
      )}
    </form>
  );
}

export function TeacherAttendance({
  base,
  context,
  subject,
  dirty,
}: {
  base: string;
  context: { start: string; end: string; today: string };
  subject: boolean;
  dirty: (value: boolean) => void;
}) {
  const [date, setDate] = useState(
    context.today > context.end ? context.end : context.today,
  );
  const [period,setPeriod] = useState("");
  const [view, setView] = useState<"register" | "summary">("register");
  const [unsaved, setUnsaved] = useState(false);
  const [notice, setNotice] = useState("");
  const resource = useResource<Attendance>(
    `${base}/attendance?date=${encodeURIComponent(date || context.today)}&period=${encodeURIComponent(period)}`,
  );
  const data = resource.data;
  function flag(value: boolean) {
    setUnsaved(value);
    dirty(value);
  }
  function openDate(value: string) {
    if (unsaved && !window.confirm("Discard your unsaved attendance changes?"))
      return;
    flag(false);
    setDate(value);
    setPeriod("");
    setNotice("");
  }
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Attendance views" className="flex gap-2 overflow-x-auto border-b border-border"><button type="button" role="tab" aria-selected={view === "register"} className={`min-h-11 whitespace-nowrap border-b-2 px-4 text-sm font-semibold ${view === "register" ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground"}`} onClick={() => setView("register")}>Daily register</button><button type="button" role="tab" aria-selected={view === "summary"} className={`min-h-11 whitespace-nowrap border-b-2 px-4 text-sm font-semibold ${view === "summary" ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground"}`} onClick={() => setView("summary")}>Term summary</button></div>
      {view === "register" && <div className={`${panel} flex flex-wrap items-end gap-4`}>
        <div className="min-w-48">
          <Field
            label="Register date"
            type="date"
            value={date}
            min={context.start}
            max={context.today < context.end ? context.today : context.end}
            onChange={(event) => openDate(event.target.value)}
          />
        </div>
        {subject && data && <label>Scheduled lesson<select className={inputClass} value={data.meetings.includes(date) ? date : ""} onChange={(e) => openDate(e.target.value)}><option value="">Choose a date</option>{data.meetings.filter((d) => d <= context.today).map((d) => <option key={d} value={d}>{d} {data.weekly.filter((s) => s.day === new Date(d+"T00:00:00Z").getUTCDay()).map((s) => s.start+"–"+s.end).join(", ")}</option>)}</select></label>}
        {data && data.periods.length > 0 && <label>Lesson time<select className={inputClass} value={data.periodStart} onChange={(e) => {
          if (unsaved && !window.confirm("Discard your unsaved attendance changes?")) return;
          flag(false);setPeriod(e.target.value);
        }}>{data.periods.map((p) => <option key={p.start} value={p.start}>{p.start}–{p.end}</option>)}</select></label>}
        {data && data.recordedDates.length > 0 && (
          <label className="grid gap-2 text-sm font-medium">
            Saved registers
            <select
              className={inputClass}
              value={data.recordedDates.includes(date) ? date : ""}
              onChange={(event) => {
                if (event.target.value) openDate(event.target.value);
              }}
            >
              <option value="">Choose a saved date</option>
              {[...data.recordedDates].reverse().map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>}
      <Feedback
        error={resource.error}
        loading={resource.loading}
        retry={resource.reload}
        notice={notice}
      />
      {data && view === "register" && subject && (
        <WeeklyLessons key={data.meetingVersion} base={base} weekly={data.weekly} version={data.meetingVersion} saved={resource.reload}/>
      )}
      {data && view === "register" && (
        <>
          <Register
            key={`${date}-${data.periodStart}-${data.version}`}
            data={data}
            base={base}
            date={date || context.today}
            dirty={flag}
            changed={() => {
              setNotice(
                data.recorded ? "Attendance corrected." : "Attendance saved.",
              );
              resource.reload();
            }}
          />
        </>
      )}
      {data && view === "summary" && (
        <section className={`${panel} space-y-4`}>
            <h3 className="font-semibold">Term attendance summary</h3>
            <p className="text-sm text-muted">
              {data.recordedDates.length} recorded · {data.missing} eligible
              registers unrecorded
            </p>
            {data.summary.length > 0 && (
              <ResponsiveTable label="Term attendance summary" className="rounded-lg border border-border">
                <thead role="rowgroup" className="bg-tint">
                  <tr role="row">
                    <th role="columnheader" scope="col">Student</th>
                    <th role="columnheader" scope="col">Present</th>
                    <th role="columnheader" scope="col">Absent</th>
                    <th role="columnheader" scope="col">Attendance</th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {data.summary.map(({ id, name, present, absent }) => (
                    <tr role="row" key={id}>
                      <th role="rowheader" scope="row" className="font-medium">
                        {name}
                      </th>
                      <TableCell label="Present">{present}</TableCell>
                      <TableCell label="Absent">{absent}</TableCell>
                      <TableCell label="Attendance">
                        {present + absent
                          ? `${Math.round((present / (present + absent)) * 100)}%`
                          : "—"}
                      </TableCell>
                    </tr>
                  ))}
                </tbody>
              </ResponsiveTable>
            )}
        </section>
      )}
    </div>
  );
}
