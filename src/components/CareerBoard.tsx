"use client";

import {
  BellRing, BriefcaseBusiness, ChevronDown, ChevronUp, ExternalLink, FlaskConical, Handshake,
  Laptop, ListChecks, Plus, Send, Trash2, type LucideIcon,
} from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Choices } from "@/components/Choices";
import { PageHeader } from "@/components/PageHeader";
import { RowsSaveBar, useRows, useSaver, useToday } from "@/components/Rows";
import { SectionTitle } from "@/components/SectionTitle";
import { Tile } from "@/components/Tile";
import {
  careerSummary, followUpDue, linkFor, STATUSES, TYPES, withStatus, type Application, type Status,
} from "@/lib/career";
import { formatDay, isDay, type Day } from "@/lib/dates";

const RUBY = "#9B1628";
const STATUS_COLOUR: Record<Status, string> = {
  "To apply": "#5A4A66", "Applied": "#1F3F9E", "Followed up": "#8A6000",
  "Interview": "#6236A6", "Offer": "#0B6B50", "Rejected": "#70492C",
};
const TYPE_ICON: Record<string, LucideIcon> = {
  "Internship": FlaskConical, "Graduate job": BriefcaseBusiness, "Remote / part-time": Laptop, "Networking": Handshake,
};
const applicationId = (a: Application) => a.id;
const blank = (): Application => ({
  id: "", organisation: "", country: "", type: "Internship", status: "To apply",
  sent_on: null, follow_up_on: null, link: "", notes: "", created_at: "",
});
const short = (day: Day) => formatDay(day, { day: "numeric", month: "short", year: "numeric" });

export function CareerBoard(props: {
  settings: { timezone: string; weekly_applications_target: number; internship_hosts_target: number };
  today: Day; applications: Application[];
}) {
  const { settings } = props;
  const saver = useSaver();
  const today = useToday(settings.timezone, props.today);
  const rows = useRows("applications", props.applications, applicationId);
  const now = careerSummary(rows, today);
  const [filter, setFilter] = useState<Status | "All">("All");
  const [open, setOpen] = useState<string | null>(null);

  // Follow-ups that are due come first, then the newest.
  const shown = rows.filter((a) => filter === "All" || a.status === filter).sort((a, b) =>
    Number(followUpDue(b, today)) - Number(followUpDue(a, today)) || b.created_at.localeCompare(a.created_at));

  return (
    <>
      <PageHeader of="career" title={<>My Career <em>Moves</em></>}>
        <p className="mt-2 italic">One row per lab, company or contact. List it first as &ldquo;To apply&rdquo;, then update the status.</p>
      </PageHeader>
      <RowsSaveBar />
      <div className="space-y-5 px-4 pt-3 lg:px-0">
        <section aria-label="My numbers" className="card grid grid-cols-2 gap-3 sm:grid-cols-3 max-sm:[&>:last-child]:col-span-2">
          <Tile label="Sent this week" value={`${now.sentThisWeek} of ${settings.weekly_applications_target}`} colour="#1F3F9E"
            progress={{ of: settings.weekly_applications_target, done: now.sentThisWeek }} note="Monday to today" />
          <Tile label="Internship hosts" value={`${now.hosts} of ${settings.internship_hosts_target}`} colour="#0B6B50"
            progress={{ of: settings.internship_hosts_target, done: now.hosts }} note="on my list" />
          <Tile label="Follow-ups due" value={String(now.followUpsDue)} colour={RUBY}
            note={now.followUpsDue ? "shown first in the list" : "nothing waiting on me"} />
        </section>

        <details className="card group" open={rows.length === 0 || undefined}>
          <summary className="flex min-h-11 list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
            <SectionTitle icon={Plus} colour="#B23A12">Add <em>someone new</em></SectionTitle>
            <ChevronDown aria-hidden strokeWidth={1.5} className="size-7 shrink-0 group-open:rotate-180" />
          </summary>
          <div className="mt-5"><ApplicationForm today={today} /></div>
        </details>

        <section aria-labelledby="applications" className="card">
          <SectionTitle id="applications" icon={ListChecks} colour={RUBY}>My <em>list</em></SectionTitle>
          {rows.length === 0 ? (
            <div className="py-6 text-center">
              <Send aria-hidden strokeWidth={1.25} className="mx-auto size-10" />
              <p className="font-head mt-3 text-xl font-semibold">Your list starts with one name</p>
              <p className="mt-1 italic">Add a lab, company or contact above. You can send the message later.</p>
            </div>
          ) : (
            <>
              <div className="mt-4">
                <Choices legend="Show" name="filter" className="flex flex-wrap gap-2" value={filter}
                  onChange={(v) => { setFilter(v as Status | "All"); setOpen(null); }}
                  options={(["All", ...STATUSES] as const).map((s) => ({
                    value: s, colour: s === "All" ? "#2A1035" : STATUS_COLOUR[s],
                    label: `${s} (${s === "All" ? rows.length : rows.filter((a) => a.status === s).length})`,
                  }))} />
              </div>
              {shown.length === 0 && <p className="mt-6 text-center italic">Nothing with this status right now.</p>}
              <ul className="mt-4 grid gap-3">
                {shown.map((a) => {
                  const editing = open === a.id;
                  const due = followUpDue(a, today);
                  const Icon = TYPE_ICON[a.type];
                  const href = linkFor(a.link);
                  return (
                    <li key={a.id} className="rounded-2xl border border-line p-4">
                      <div className="flex items-start gap-3">
                        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full text-white" style={{ background: STATUS_COLOUR[a.status] }}>
                          <Icon strokeWidth={1.5} className="size-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-head text-xl leading-tight font-semibold">{a.organisation}</h3>
                          <p className="text-sm">{a.type}{a.country && <>, <em>{a.country}</em></>}</p>
                        </div>
                      </div>
                      {due && (
                        <p className="mt-3 flex items-center gap-2 font-bold" style={{ color: RUBY }}>
                          <BellRing aria-hidden strokeWidth={1.75} className="size-5 shrink-0" />
                          Follow-up due {a.follow_up_on === today ? "today" : `since ${short(a.follow_up_on!)}`}
                        </p>
                      )}
                      <p className="mt-2 text-sm">
                        {a.sent_on ? <>Sent <em>{short(a.sent_on)}</em></> : "Not sent yet"}
                        {a.follow_up_on && !due && <>. Follow up on <em>{short(a.follow_up_on)}</em></>}
                      </p>
                      {a.notes && !editing && <p className="mt-2 line-clamp-3 whitespace-pre-line italic">{a.notes}</p>}
                      {a.link && !editing && (href ? (
                        <a href={href} target="_blank" rel="noopener noreferrer" className="mt-1 flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4">
                          <ExternalLink aria-hidden strokeWidth={1.75} className="size-4 shrink-0" />
                          <span className="min-w-0 truncate">{a.link}</span>
                        </a>
                      ) : <p className="mt-2 text-sm">{a.link}</p>)}
                      <div className="mt-3 flex items-end gap-3">
                        {!editing && (
                          <label className="min-w-0 flex-1 text-sm font-semibold">
                            Status
                            <select value={a.status} aria-label={`Status of ${a.organisation}`} className="field mt-1 min-h-12 text-base font-semibold"
                              onChange={(e) => saver.put("applications", a.id, withStatus(a, e.target.value as Status, today))}>
                              {STATUSES.map((s) => <option key={s}>{s}</option>)}
                            </select>
                          </label>
                        )}
                        <button aria-expanded={editing} aria-label={editing ? undefined : `Edit ${a.organisation}`} onClick={() => setOpen(editing ? null : a.id)}
                          className={`flex min-h-12 items-center gap-1 rounded-full border border-plum px-5 font-semibold ${editing ? "w-full justify-center bg-plum text-white" : ""}`}>
                          {editing ? <>Done<ChevronUp aria-hidden className="size-5" /></> : "Edit"}
                        </button>
                      </div>
                      {editing && (
                        <div className="mt-4">
                          <ApplicationForm today={today} row={a} />
                          <button onClick={() => {
                            if (!confirm(`Delete ${a.organisation} from your list?`)) return;
                            setOpen(null);
                            saver.remove("applications", a.id);
                          }} className="mt-4 flex min-h-12 items-center gap-2 rounded-full border border-plum px-5 font-semibold">
                            <Trash2 aria-hidden strokeWidth={1.5} className="size-5" />Delete
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      </div>
    </>
  );
}

/** Adds someone new, or edits `row` and saves each change by itself. */
function ApplicationForm({ today, row }: { today: Day; row?: Application }) {
  const saver = useSaver();
  const id = useId();
  const [draft, setDraft] = useState<Application>(row ?? blank());
  const [touched, setTouched] = useState(false);
  const missing = !draft.organisation.trim();

  function change(part: Partial<Application>) {
    const next = { ...draft, ...part };
    setDraft(next);
    if (row && next.organisation.trim()) saver.put("applications", row.id, next, 700);
  }

  function add(event: FormEvent) {
    event.preventDefault();
    if (row) return;
    setTouched(true);
    if (missing) return;
    const newId = crypto.randomUUID();
    saver.put("applications", newId, { ...draft, organisation: draft.organisation.trim(), id: newId, created_at: new Date().toISOString() });
    setDraft(blank());
    setTouched(false);
  }

  const text = (field: "organisation" | "country" | "link", label: string) => (
    <div className="min-w-0">
      <label htmlFor={id + field} className="font-semibold">{label}</label>
      <input id={id + field} autoComplete="off" value={draft[field]} onChange={(e) => change({ [field]: e.target.value })} className="field mt-2" />
    </div>
  );
  const date = (field: "sent_on" | "follow_up_on", label: string) => (
    <div className="min-w-0">
      <label htmlFor={id + field} className="font-semibold">{label}</label>
      <input id={id + field} type="date" value={draft[field] ?? ""} className="field mt-2 min-h-12 min-w-0 appearance-none"
        onChange={(e) => { if (!e.target.value || isDay(e.target.value)) change({ [field]: e.target.value || null }); }} />
    </div>
  );

  return (
    <form onSubmit={add} noValidate className="space-y-4">
      {text("organisation", "Organisation / person")}
      <Choices legend="Type" name={`${id}type`} className="grid gap-2 min-[360px]:grid-cols-2" value={draft.type} onChange={(type) => change({ type })}
        options={TYPES.map((value) => ({ value, icon: TYPE_ICON[value], colour: RUBY }))} />
      <Choices legend="Status" name={`${id}status`} className="grid grid-cols-2 gap-2 sm:grid-cols-3" value={draft.status}
        onChange={(status) => change(withStatus(draft, status as Status, today))}
        options={STATUSES.map((value) => ({ value, colour: STATUS_COLOUR[value] }))} />
      <div className="grid gap-4 sm:grid-cols-2">
        {text("country", "Country")}
        {text("link", "Contact or link")}
        {date("sent_on", "Date sent")}
        {date("follow_up_on", "Follow up on")}
      </div>
      <div>
        <label htmlFor={`${id}notes`} className="font-semibold">Notes</label>
        <textarea id={`${id}notes`} rows={3} value={draft.notes} onChange={(e) => change({ notes: e.target.value })}
          className="field mt-2 field-sizing-content min-h-24" />
      </div>
      <p role="alert" className="font-semibold text-[#9B1628]">
        {missing && (row ? "Not saved yet. Type a name for the organisation or person." : touched && "Type a name for the organisation or person.")}
      </p>
      {!row && <button className="min-h-14 w-full rounded-full px-6 text-lg font-semibold text-white" style={{ background: RUBY }}>Add to my list</button>}
    </form>
  );
}
