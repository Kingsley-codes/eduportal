"use client";

import { useState } from "react";
import { usePortal } from "@/components/portal-context";
import {
  Feedback,
  panel,
  send,
  useAction,
  useResource,
} from "@/components/operations/shared";
import { buttonClass, inputClass, secondaryClass } from "@/lib/api";

export const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
export type Slot = { day: number; start: string; end: string };
type Day = {
  day: number;
  opens: string;
  starts: string;
  closes: string;
  breaks: { start: string; end: string }[];
};
type Row = Slot & {
  className: string;
  teacherId: string;
  teacherName: string;
  subjectName: string;
  assignmentId: string;
};
type Table = {
  children: { id: string; name: string }[];
  rows: Row[];
  days: Day[];
  version: number;
  weekendDays: number[];
  timezone: string;
};

function Hours({ table, saved }: { table: Table; saved: () => void }) {
  const action = useAction();
  const [days, setDays] = useState<Day[]>(
    table.days.length
      ? table.days
      : weekdays.flatMap((_, day) =>
          table.weekendDays.includes(day)
            ? []
            : [
                {
                  day,
                  opens: "07:30",
                  starts: "08:00",
                  closes: "15:00",
                  breaks: [],
                },
              ],
        ),
  );
  function change(day: Day) {
    setDays(days.map((d) => (d.day === day.day ? day : d)));
  }
  return (
    <details className={panel}>
      <summary className="cursor-pointer font-semibold">
        Configure school hours and breaks
      </summary>
      <form
        className="mt-4 space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          void action.run(async () => {
            await send("/api/admin/timetable", "PATCH", {
              days,
              version: table.version,
            });
            saved();
          });
        }}
      >
        {weekdays.map((name, index) => {
          const day = days.find((d) => d.day === index);
          return (
            <fieldset
              key={name}
              className="rounded-lg border border-border p-3"
            >
              <legend>
                <label>
                  <input
                    type="checkbox"
                    checked={!!day}
                    onChange={() =>
                      setDays(
                        day
                          ? days.filter((d) => d !== day)
                          : [
                              ...days,
                              {
                                day: index,
                                opens: "07:30",
                                starts: "08:00",
                                closes: "15:00",
                                breaks: [],
                              },
                            ],
                      )
                    }
                  />{" "}
                  {name}
                </label>
              </legend>
              {day && (
                <>
                  <div className="flex flex-wrap gap-3">
                    {(["opens", "starts", "closes"] as const).map((key, i) => (
                      <label className="grid text-sm" key={key}>
                        {["Resumption", "Classes start", "School closes"][i]}
                        <input
                          required
                          type="time"
                          className={inputClass}
                          value={day[key]}
                          onChange={(e) =>
                            change({ ...day, [key]: e.target.value })
                          }
                        />
                      </label>
                    ))}
                  </div>
                  {day.breaks.map((b, i) => (
                    <div
                      key={i}
                      className="my-2 flex flex-wrap items-end gap-3"
                    >
                      {(["start", "end"] as const).map((key) => (
                        <label key={key}>
                          Break {key}
                          <input
                            required
                            className={inputClass}
                            type="time"
                            value={b[key]}
                            onChange={(e) =>
                              change({
                                ...day,
                                breaks: day.breaks.map((v, j) =>
                                  i === j ? { ...v, [key]: e.target.value } : v,
                                ),
                              })
                            }
                          />
                        </label>
                      ))}
                      <button
                        type="button"
                        className={secondaryClass}
                        onClick={() =>
                          change({
                            ...day,
                            breaks: day.breaks.filter((_, j) => j !== i),
                          })
                        }
                      >
                        Remove break
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className={secondaryClass}
                    onClick={() =>
                      change({
                        ...day,
                        breaks: [...day.breaks, { start: "", end: "" }],
                      })
                    }
                  >
                    Add break
                  </button>
                </>
              )}
            </fieldset>
          );
        })}
        <Feedback error={action.error} />
        <button disabled={action.busy} className={buttonClass}>
          Save school hours
        </button>
      </form>
    </details>
  );
}

export function WeeklyLessons({
  base,
  weekly,
  version,
  saved,
}: {
  base: string;
  weekly: Slot[];
  version: number;
  saved: () => void;
}) {
  const [slots, setSlots] = useState(weekly);
  const action = useAction();
  return (
    <form
      className={panel + " space-y-3"}
      onSubmit={(event) => {
        event.preventDefault();
        void action.run(async () => {
          await send(base + "/meetings", "PATCH", { weekly: slots, version });
          saved();
        });
      }}
    >
      <h3 className="font-semibold">Weekly subject lessons</h3>
      {slots.map((slot, i) => {
        const change = (next: Slot) =>
          setSlots(slots.map((s, j) => (j === i ? next : s)));
        return (
          <div key={i} className="flex flex-wrap items-end gap-3">
            <label>
              Day
              <select
                className={inputClass}
                value={slot.day}
                onChange={(e) =>
                  change({ ...slot, day: Number(e.target.value) })
                }
              >
                {weekdays.map((d, n) => (
                  <option key={d} value={n}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            {(["start", "end"] as const).map((key) => (
              <label key={key} className="capitalize">
                {key}
                <input
                  required
                  type="time"
                  className={inputClass}
                  value={slot[key]}
                  onChange={(e) => change({ ...slot, [key]: e.target.value })}
                />
              </label>
            ))}
            <button
              type="button"
              className={secondaryClass}
              onClick={() => setSlots(slots.filter((_, j) => i !== j))}
            >
              Remove lesson
            </button>
          </div>
        );
      })}
      <Feedback error={action.error} />
      <div className="flex gap-2">
        <button
          type="button"
          className={secondaryClass}
          onClick={() =>
            setSlots([...slots, { day: 1, start: "09:00", end: "09:30" }])
          }
        >
          Add lesson
        </button>
        <button disabled={action.busy} className={buttonClass}>
          Save weekly lessons
        </button>
      </div>
    </form>
  );
}

function DayHours({ day }: { day?: Day }) {
  if (!day) return null;
  return (
    <div className="mt-1 text-sm text-muted">
      <p>
        Resumption {day.opens} · Classes {day.starts} · Closing {day.closes}
      </p>
      {day.breaks.map((b) => (
        <p key={b.start}>
          Break {b.start}–{b.end}
        </p>
      ))}
    </div>
  );
}

export default function Timetable() {
  const { category, account } = usePortal();
  const [child, setChild] = useState("");
  const resource = useResource<Table>(
    "/api/" +
      category +
      "/timetable" +
      (child ? "?studentId=" + encodeURIComponent(child) : ""),
  );
  const [view, setView] = useState("week");
  const [day, setDay] = useState<number>();
  const [scope, setScope] = useState("");
  const data = resource.data;
  const today = weekdays.indexOf(
    new Intl.DateTimeFormat("en-US", {
      timeZone: data?.timezone,
      weekday: "long",
    }).format(new Date()),
  );
  const chosen = day ?? today;
  const rows = (data?.rows ?? []).filter((r) =>
    scope === "mine"
      ? r.teacherId === account._id
      : !scope || r.className === scope,
  );
  return (
    <section className="my-6 space-y-4">
      <h2 className="text-2xl font-semibold">Timetable</h2>
      <Feedback
        error={resource.error}
        loading={resource.loading}
        retry={resource.reload}
      />
      {data && (
        <>
          {category === "admin" &&
            ["superadmin", "records"].includes(account.role ?? "") && (
              <Hours key={data.version} table={data} saved={resource.reload} />
            )}
          <div className="flex flex-wrap items-end gap-3">
            <label>
              View
              <select
                className={inputClass}
                value={view}
                onChange={(e) => setView(e.target.value)}
              >
                <option value="week">Week</option>
                <option value="day">Day</option>
              </select>
            </label>
            {view === "day" && (
              <label>
                Day
                <select
                  className={inputClass}
                  value={chosen}
                  onChange={(e) => setDay(Number(e.target.value))}
                >
                  {weekdays.map((name, n) => (
                    <option key={name} value={n}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {category === "parent" && data.children.length > 0 && (
              <label>
                Child
                <select
                  className={inputClass}
                  value={child}
                  onChange={(e) => {
                    setChild(e.target.value);
                    setScope("");
                  }}
                >
                  <option value="">All linked children</option>
                  {data.children.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Classes
              <select
                className={inputClass}
                value={scope}
                onChange={(e) => setScope(e.target.value)}
              >
                <option value="">All classes</option>
                {category === "teacher" && (
                  <option value="mine">Lessons I teach</option>
                )}
                {[...new Set(data.rows.map((r) => r.className))]
                  .sort()
                  .map((name) => (
                    <option key={name}>{name}</option>
                  ))}
              </select>
            </label>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {(view === "day"
              ? [chosen]
              : [1, 2, 3, 4, 5, 6, 0].filter(
                  (n) =>
                    data.days.some((d) => d.day === n) ||
                    rows.some((r) => r.day === n),
                )
            ).map((n) => (
              <article className={panel} key={n}>
                <h3 className="font-semibold">{weekdays[n]}</h3>
                <DayHours day={data.days.find((d) => d.day === n)} />
                {rows
                  .filter((r) => r.day === n)
                  .sort((a, b) => a.start.localeCompare(b.start))
                  .map((r) => (
                    <div
                      key={r.assignmentId + r.start}
                      className="mt-2 border-t border-border pt-2"
                    >
                      <strong>
                        {r.start}–{r.end}
                      </strong>{" "}
                      {r.subjectName}
                      <p className="text-sm text-muted">
                        {r.className} · {r.teacherName}
                      </p>
                    </div>
                  ))}
                {!rows.some((r) => r.day === n) && <p>No lessons scheduled.</p>}
              </article>
            ))}
          </div>
          {!data.days.length && <p>School hours have not been configured.</p>}
        </>
      )}
    </section>
  );
}
