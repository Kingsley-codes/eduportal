"use client";

import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { usePortal } from "@/components/portal-context";
import { Feedback, useResource } from "@/components/operations/shared";

type Entry = { kind: string; name: string; start: string; end: string; session: string; term: string };
type Term = { sessionId: string; session: string; termId: string; term: string; start: string; end: string; active: boolean; entries: Entry[] };
type Calendar = { timezone: string; terms: Term[] };

const colors: Record<string, string> = { holiday: "bg-amber-500", exam: "bg-rose-600", revision: "bg-violet-600", instruction: "bg-emerald-600", event: "bg-sky-600", resumption: "bg-primary", closing: "bg-slate-500", extension: "bg-orange-600" };
const dateLabel = (value: string) => new Date(value + "T12:00:00").toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });

export default function SchoolCalendar() {
  const { category } = usePortal();
  const resource = useResource<Calendar>("/api/" + category + "/calendar");
  const terms = resource.data?.terms ?? [];
  const [termId, setTermId] = useState("");
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const selected = terms.find((term) => term.termId === termId) ?? terms.find((term) => term.active) ?? terms[0];
  const monthKey = month.getFullYear() + "-" + String(month.getMonth() + 1).padStart(2, "0");
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const offset = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7;
  const events = selected?.entries ?? [];
  const monthEvents = events.filter((event) => event.start.slice(0, 7) <= monthKey && event.end.slice(0, 7) >= monthKey).sort((a, b) => a.start.localeCompare(b.start));
  function eventsOn(day: number) {
    const key = monthKey + "-" + String(day).padStart(2, "0");
    return events.filter((item) => item.start <= key && item.end >= key);
  }
  return <main className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">School life</p><h1 className="mt-2 text-3xl font-bold tracking-tight">School calendar</h1><p className="mt-2 max-w-xl text-sm leading-6 text-muted">Term dates, learning milestones and school events in one clear view.</p></div>
      <label className="grid min-w-56 gap-1.5 text-xs font-semibold text-muted">Academic term<select aria-label="Academic term" className="min-h-11 rounded-lg border border-border bg-surface px-3 text-sm text-foreground" value={selected?.termId ?? ""} onChange={(event) => setTermId(event.target.value)}>{terms.map((term) => <option value={term.termId} key={term.termId}>{term.session} · {term.term}{term.active ? " · Current" : ""}</option>)}</select></label>
    </header>
    <Feedback error={resource.error} loading={resource.loading} retry={resource.reload} />
    {selected && <><section className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(18rem,.8fr)]">
      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex items-center justify-between border-b border-border px-4 py-4 sm:px-6"><div><h2 className="font-semibold">{month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2><p className="mt-1 text-xs text-muted">{selected.session} · {selected.term}</p></div><div className="flex gap-2"><button aria-label="Previous month" className="grid size-10 place-items-center rounded-lg border border-border hover:bg-tint" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={18} /></button><button aria-label="Next month" className="grid size-10 place-items-center rounded-lg border border-border hover:bg-tint" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={18} /></button></div></div>
        <div className="grid grid-cols-7 border-b border-border bg-tint/50 text-center text-[11px] font-semibold uppercase tracking-wide text-muted">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <div key={day} className="py-3">{day}</div>)}</div>
        <div className="grid grid-cols-7">{Array.from({ length: offset }, (_, index) => <div key={"blank-" + index} className="min-h-20 border-b border-r border-border bg-background/40 sm:min-h-24" />)}{Array.from({ length: days }, (_, index) => { const day = index + 1; const items = eventsOn(day); return <div key={day} className="min-h-20 border-b border-r border-border p-1.5 sm:min-h-24 sm:p-2"><span className="text-xs font-medium">{day}</span><div className="mt-1 space-y-1">{items.slice(0, 2).map((item, i) => <p key={item.name + i} title={item.name} className={"truncate rounded px-1 py-0.5 text-[9px] font-semibold text-white " + (colors[item.kind] ?? "bg-primary")}>{item.name}</p>)}{items.length > 2 && <p className="text-[9px] text-muted">+{items.length - 2} more</p>}</div></div>; })}</div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-border px-4 py-3 text-[11px] text-muted">{[["instruction", "Instruction"], ["revision", "Revision"], ["exam", "Exams"], ["holiday", "Holiday"], ["event", "School event"]].map(([key, label]) => <span className="inline-flex items-center gap-1.5" key={key}><i className={"size-2 rounded-full " + colors[key]} />{label}</span>)}</div>
      </div>
      <aside className="rounded-2xl border border-border bg-surface"><div className="border-b border-border px-5 py-4"><p className="text-xs font-semibold uppercase tracking-wider text-primary">{monthEvents.length} scheduled</p><h2 className="mt-1 font-semibold">This month</h2></div><div className="max-h-[34rem] divide-y divide-border overflow-y-auto">{monthEvents.length ? monthEvents.map((event, index) => <article key={event.name + event.start + index} className="flex gap-3 p-4"><span className={"mt-1 size-2.5 shrink-0 rounded-full " + (colors[event.kind] ?? "bg-primary")} /><div className="min-w-0"><h3 className="text-sm font-semibold">{event.name}</h3><p className="mt-1 text-xs text-muted">{dateLabel(event.start)}{event.end !== event.start ? " – " + dateLabel(event.end) : ""}</p><p className="mt-1 text-[11px] capitalize text-muted">{event.kind.replaceAll("_", " ")} · {event.term}</p></div></article>) : <div className="grid min-h-48 place-items-center p-6 text-center"><div><CalendarDays className="mx-auto text-muted" size={24} /><p className="mt-3 text-sm font-medium">Nothing scheduled this month</p><p className="mt-1 text-xs text-muted">Choose another month to browse the term.</p></div></div>}</div></aside>
    </section><p className="text-xs text-muted">Term runs {dateLabel(selected.start)} to {dateLabel(selected.end)} · Times follow {resource.data?.timezone}.</p></>}
    {resource.data && !terms.length && <section className="grid min-h-64 place-items-center rounded-2xl border border-dashed border-border bg-surface p-8 text-center"><div><CalendarDays className="mx-auto text-muted" size={28} /><h2 className="mt-3 font-semibold">The school calendar is not available yet</h2><p className="mt-2 text-sm text-muted">Your school will publish term dates and events here.</p></div></section>}
  </main>;
}

