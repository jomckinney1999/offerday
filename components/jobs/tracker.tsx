"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  STATUSES, STATUS_LABEL, addDays, daysSince, jobsCsv, jobsStore, newJob, today, withStatus,
  type Job, type Status,
} from "@/lib/jobs/model";
import { resumeStore } from "@/lib/resume/store";
import { plainText } from "@/lib/resume/coach";
import { matchResume } from "@/lib/resume/match";
import { useHydrated, useStore } from "@/lib/store";
import { AddJob } from "./add-job";

const OUTCOMES = ["Rejected", "No response", "Withdrew", "Position filled", "Declined offer", "Accepted offer"];

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const fmt = (iso: string) => (iso ? new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "");

/** What a card says about time: follow-ups due, how long since applying. */
function timing(j: Job): { text: string; tone: "due" | "quiet" | "" } | null {
  if ((j.status === "applied" || j.status === "interviewing") && j.followUp && j.followUp <= today()) {
    return { text: j.followUp === today() ? "Follow up today" : `Follow-up ${daysSince(j.followUp)}d overdue`, tone: "due" };
  }
  if (j.status === "applied" && j.appliedOn) {
    const d = daysSince(j.appliedOn);
    return { text: d === 0 ? "Applied today" : `Applied ${d}d ago`, tone: d >= 21 ? "quiet" : "" };
  }
  if (j.status === "saved") return { text: `Saved ${fmt(j.createdAt)}`, tone: "" };
  return null;
}

export function Tracker() {
  const jobs = useStore(jobsStore);
  const saved = useStore(resumeStore);
  const hydrated = useHydrated();
  const [openId, setOpenId] = useState<string | null>(null);
  const [view, setView] = useState<"board" | "list">("board");
  const [query, setQuery] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<Status | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // /jobs?open=<id> opens that job (the home page sends people here after adding one).
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("open");
    if (id) setOpenId(id);
  }, []);

  const resumeText = useMemo(() => (saved ? plainText(saved.resume) : ""), [saved]);
  const matchFor = (j: Job) => (resumeText && j.description.trim().split(/\s+/).length >= 40 ? matchResume(resumeText, j.description) : null);

  const update = (id: string, patch: Partial<Job>) =>
    jobsStore.set((list) => list.map((j) => (j.id === id ? { ...j, ...patch, updatedAt: new Date().toISOString() } : j)));
  const move = (id: string, status: Status) => jobsStore.set((list) => list.map((j) => (j.id === id ? withStatus(j, status) : j)));
  const remove = (id: string) => {
    if (!confirm("Delete this job from your tracker?")) return;
    jobsStore.set((list) => list.filter((j) => j.id !== id));
    setOpenId(null);
  };

  const q = query.trim().toLowerCase();
  const shown = q ? jobs.filter((j) => `${j.title} ${j.company} ${j.location} ${j.notes}`.toLowerCase().includes(q)) : jobs;
  const open = jobs.find((j) => j.id === openId) ?? null;

  const counts = Object.fromEntries(STATUSES.map((s) => [s.id, jobs.filter((j) => j.status === s.id).length])) as Record<Status, number>;
  const everApplied = jobs.filter((j) => j.history.some((h) => h.status !== "saved")).length;
  const heardBack = jobs.filter((j) => j.history.some((h) => h.status === "interviewing" || h.status === "offer")).length;
  const due = jobs.filter((j) => timing(j)?.tone === "due").length;

  const importJson = async (f: File) => {
    try {
      const list = JSON.parse(await f.text());
      if (!Array.isArray(list)) throw new Error();
      const have = new Set(jobs.map((j) => j.id));
      const incoming = list.filter((j: Job) => j && j.id && !have.has(j.id)).map((j: Job) => ({ ...newJob(), ...j }));
      jobsStore.set((cur) => [...incoming, ...cur]);
      alert(`Added ${incoming.length} job${incoming.length === 1 ? "" : "s"}.`);
    } catch {
      alert("That isn't a tracker file saved from Offerday.");
    }
  };

  return (
    <div className="tracker">
      <div className="tracker-top">
        <AddJob onAdded={(job, complete) => { if (!complete) setOpenId(job.id); }} />
        {hydrated && jobs.length > 0 && (
          <div className="tracker-stats">
            <div><b>{jobs.length}</b><span>tracked</span></div>
            <div><b>{everApplied}</b><span>applied</span></div>
            <div><b>{everApplied ? `${Math.round((heardBack / everApplied) * 100)}%` : "–"}</b><span>heard back</span></div>
            <div className={due ? "is-due" : ""}><b>{due}</b><span>follow-ups due</span></div>
          </div>
        )}
      </div>

      {hydrated && jobs.length > 0 && (
        <div className="tracker-tools">
          <div className="seg" role="tablist" aria-label="View">
            <button role="tab" aria-selected={view === "board"} className={view === "board" ? "is-on" : ""} onClick={() => setView("board")}>Board</button>
            <button role="tab" aria-selected={view === "list"} className={view === "list" ? "is-on" : ""} onClick={() => setView("list")}>List</button>
          </div>
          <input className="search" type="search" placeholder="Search jobs" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search jobs" />
          <details className="more-menu">
            <summary className="btn btn-ghost btn-sm" aria-label="More">•••</summary>
            <div className="more-pop">
              <button onClick={() => download(new Blob([jobsCsv(jobs)], { type: "text/csv" }), `Offerday jobs ${today()}.csv`)}>Export to spreadsheet (.csv)</button>
              <button onClick={() => download(new Blob([JSON.stringify(jobs, null, 2)], { type: "application/json" }), `Offerday jobs ${today()}.json`)}>Save tracker file (.json)</button>
              <button onClick={() => fileRef.current?.click()}>Open a tracker file</button>
              <button className="is-danger" onClick={() => { if (confirm("Delete every job from this browser? This can't be undone.")) jobsStore.clear(); }}>Delete all jobs from this browser</button>
            </div>
          </details>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) importJson(f); e.target.value = ""; }} />
        </div>
      )}

      {hydrated && jobs.length === 0 && (
        <div className="empty card">
          <div className="empty-art" aria-hidden>
            {STATUSES.slice(0, 4).map((s, i) => <span key={s.id} style={{ ["--i" as string]: i }} data-s={s.id} />)}
          </div>
          <h2>Your board is empty. Let&apos;s fix that.</h2>
          <p className="muted">Paste a link to any job post above. Offerday reads the title, company and description where the job board allows it (Greenhouse, Lever, Ashby and SmartRecruiters do), and keeps the link either way. Then drag it along as things happen.</p>
          <button className="btn btn-ghost btn-sm" onClick={() => { const j = newJob({ title: "", company: "", source: "Added by hand" }); jobsStore.set((l) => [j, ...l]); setOpenId(j.id); }}>
            Or add one by hand
          </button>
        </div>
      )}

      {hydrated && jobs.length > 0 && view === "board" && (
        <div className="board">
          {STATUSES.map((s) => {
            const col = shown.filter((j) => j.status === s.id);
            return (
              <section
                key={s.id}
                className={`column ${overCol === s.id ? "is-over" : ""}`}
                data-s={s.id}
                aria-label={s.label}
                onDragOver={(e) => { if (dragId) { e.preventDefault(); setOverCol(s.id); } }}
                onDragLeave={() => setOverCol((c) => (c === s.id ? null : c))}
                onDrop={(e) => { e.preventDefault(); if (dragId) move(dragId, s.id); setDragId(null); setOverCol(null); }}
              >
                <header>
                  <span className="dot" aria-hidden />
                  <h3>{s.label}</h3>
                  <span className="count">{counts[s.id]}</span>
                </header>
                <p className="col-hint">{s.hint}</p>
                <ul>
                  {col.map((j) => {
                    const t = timing(j);
                    const m = matchFor(j);
                    return (
                      <li
                        key={j.id}
                        className={`job-card ${dragId === j.id ? "is-dragging" : ""}`}
                        draggable
                        onDragStart={(e) => { setDragId(j.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", j.id); }}
                        onDragEnd={() => { setDragId(null); setOverCol(null); }}
                      >
                        <button className="job-open" onClick={() => setOpenId(j.id)} aria-label={`Open ${j.title || "job"} at ${j.company || "company"}`}>
                          <span className="job-logo" aria-hidden>{(j.company || j.title || "?").trim().charAt(0).toUpperCase()}</span>
                          <span className="job-text">
                            <b>{j.title || "Untitled job"}</b>
                            <span>{[j.company, j.location].filter(Boolean).join(" · ") || "Add the company"}</span>
                          </span>
                        </button>
                        <div className="job-meta">
                          {t && <span className={`when ${t.tone ? `is-${t.tone}` : ""}`}>{t.text}</span>}
                          {j.status === "closed" && j.outcome && <span className="when">{j.outcome}</span>}
                          {m && <span className="match-chip" title={`${m.matched.length} of ${m.total} key terms from the job post are on your resume`}>{m.score}% match</span>}
                          <label className="sr-only" htmlFor={`st-${j.id}`}>Status</label>
                          <select id={`st-${j.id}`} className="status-select" value={j.status} onChange={(e) => move(j.id, e.target.value as Status)}>
                            {STATUSES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                          </select>
                        </div>
                      </li>
                    );
                  })}
                  {col.length === 0 && <li className="col-empty">{dragId ? "Drop here" : "Nothing here yet"}</li>}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {hydrated && jobs.length > 0 && view === "list" && (
        <div className="card list-wrap">
          <table className="job-table">
            <thead>
              <tr><th>Job</th><th>Status</th><th>Applied</th><th>Follow up</th><th>Match</th></tr>
            </thead>
            <tbody>
              {shown.map((j) => {
                const m = matchFor(j);
                return (
                  <tr key={j.id} onClick={() => setOpenId(j.id)}>
                    <td><button className="link-btn" onClick={() => setOpenId(j.id)}><b>{j.title || "Untitled job"}</b><span>{j.company}</span></button></td>
                    <td><span className="status-tag" data-s={j.status}>{STATUS_LABEL[j.status]}{j.status === "closed" && j.outcome ? ` · ${j.outcome}` : ""}</span></td>
                    <td>{fmt(j.appliedOn)}</td>
                    <td className={timing(j)?.tone === "due" ? "is-due" : ""}>{fmt(j.followUp)}</td>
                    <td>{m ? `${m.score}%` : ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {open && (
        <JobDrawer
          job={open}
          match={matchFor(open)}
          hasResume={!!saved}
          onClose={() => { setOpenId(null); if (window.location.search) history.replaceState(null, "", window.location.pathname); }}
          onChange={(patch) => update(open.id, patch)}
          onMove={(s) => move(open.id, s)}
          onDelete={() => remove(open.id)}
        />
      )}
    </div>
  );
}

function JobDrawer({ job, match, hasResume, onClose, onChange, onMove, onDelete }: {
  job: Job;
  match: ReturnType<typeof matchResume> | null;
  hasResume: boolean;
  onClose: () => void;
  onChange: (p: Partial<Job>) => void;
  onMove: (s: Status) => void;
  onDelete: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  const field = (label: string, key: keyof Job, props: Record<string, unknown> = {}) => (
    <label className="field">
      <span>{label}</span>
      <input value={String(job[key] ?? "")} onChange={(e) => onChange({ [key]: e.target.value } as Partial<Job>)} {...props} />
    </label>
  );
  return (
    <dialog ref={ref} className="drawer" onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-label={`${job.title || "Job"} details`}>
      <div className="drawer-inner">
        <header className="drawer-head">
          <span className="job-logo is-big" aria-hidden>{(job.company || job.title || "?").trim().charAt(0).toUpperCase()}</span>
          <div>
            <h2>{job.title || "Untitled job"}</h2>
            <p className="muted">{[job.company, job.location, job.source].filter(Boolean).join(" · ")}</p>
          </div>
          <button className="icon-btn" onClick={() => ref.current?.close()} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </header>

        <div className="stage-picker" role="radiogroup" aria-label="Status">
          {STATUSES.map((s) => (
            <button key={s.id} role="radio" aria-checked={job.status === s.id} data-s={s.id} className={job.status === s.id ? "is-on" : ""} onClick={() => onMove(s.id)}>
              {s.label}
            </button>
          ))}
        </div>
        {job.status === "closed" && (
          <div className="outcomes">
            {OUTCOMES.map((o) => (
              <button key={o} className={`chip ${job.outcome === o ? "is-on" : ""}`} onClick={() => onChange({ outcome: job.outcome === o ? "" : o })}>{o}</button>
            ))}
          </div>
        )}

        <div className="drawer-grid">
          {field("Job title", "title", { placeholder: "Senior Data Analyst", autoFocus: !job.title })}
          {field("Company", "company", { placeholder: "Acme" })}
          {field("Location", "location", { placeholder: "Remote, or City, ST" })}
          {field("Salary", "salary", { placeholder: "$90–110K" })}
          <label className="field">
            <span>Applied on</span>
            <input type="date" value={job.appliedOn} onChange={(e) => onChange({ appliedOn: e.target.value })} />
          </label>
          <label className="field">
            <span>Follow up on</span>
            <input type="date" value={job.followUp} onChange={(e) => onChange({ followUp: e.target.value })} />
          </label>
          {field("Contact", "contact", { placeholder: "Recruiter name, email" })}
          <label className="field">
            <span>Link</span>
            <div className="link-field">
              <input value={job.url} onChange={(e) => onChange({ url: e.target.value })} placeholder="https://…" />
              {job.url && <a className="btn btn-ghost btn-sm" href={job.url} target="_blank" rel="noopener noreferrer">Open</a>}
            </div>
          </label>
        </div>
        <div className="quick-dates">
          <span className="muted">Follow up in</span>
          {[3, 7, 14].map((n) => (
            <button key={n} className="chip" onClick={() => onChange({ followUp: addDays(today(), n) })}>{n} days</button>
          ))}
        </div>

        <label className="field">
          <span>Notes</span>
          <textarea rows={4} value={job.notes} onChange={(e) => onChange({ notes: e.target.value })} placeholder="Who you talked to, what they asked, what to prepare…" />
        </label>

        <section className="drawer-match">
          <h3>Resume match</h3>
          {!job.description.trim() ? (
            <p className="muted">Paste the job description below to see how your resume lines up.</p>
          ) : !hasResume ? (
            <p className="muted"><Link href="/resume">Build or import your resume</Link> to see how it matches this job.</p>
          ) : match ? (
            <>
              <p className="match-score"><b>{match.score}%</b> of {match.total} key terms from this post are on your resume</p>
              <div className="match-bar"><i style={{ width: `${match.score}%` }} /></div>
              {match.missing.length > 0 && (
                <p className="match-tags">{match.missing.map((t) => <span key={t} className="tag tag-miss">{t}</span>)}</p>
              )}
              <p className="muted small">Missing terms you honestly have belong on your resume. It&apos;s a keyword count, not any company&apos;s real filter.</p>
            </>
          ) : (
            <p className="muted">Paste a bit more of the description to compare.</p>
          )}
          <div className="drawer-actions">
            <Link className="btn btn-primary btn-sm" href={`/resume?job=${job.id}`}>Tailor resume &amp; cover letter</Link>
          </div>
        </section>

        <details className="drawer-jd" open={!job.description}>
          <summary>Job description {job.description ? <span className="muted">· {job.description.split(/\s+/).length} words</span> : null}</summary>
          <textarea rows={10} value={job.description} onChange={(e) => onChange({ description: e.target.value })} placeholder="Paste the job description here. It's what the resume match reads, and it's handy to have when the post comes down." />
        </details>

        {job.history.length > 1 && (
          <section className="timeline">
            <h3>Timeline</h3>
            <ol>
              {job.history.map((h, i) => (
                <li key={i} data-s={h.status}><span className="dot" aria-hidden />{STATUS_LABEL[h.status]} <span className="muted">· {fmt(h.at)}</span></li>
              ))}
            </ol>
          </section>
        )}

        <footer className="drawer-foot">
          <button className="text-btn is-danger" onClick={onDelete}>Delete this job</button>
          <button className="btn btn-primary btn-sm" onClick={() => ref.current?.close()}>Done</button>
        </footer>
      </div>
    </dialog>
  );
}
