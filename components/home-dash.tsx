"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { STATUSES, daysSince, jobsStore, today } from "@/lib/jobs/model";
import { resumeStore } from "@/lib/resume/store";
import { resumeChecks } from "@/lib/resume/coach";
import { useHydrated, useStore } from "@/lib/store";
import { AddJob } from "./jobs/add-job";

/** The hero's paste box: adds the job, then opens it on the board. */
export function HeroAdd() {
  const router = useRouter();
  return <AddJob big onAdded={(job) => router.push(`/jobs?open=${job.id}`)} />;
}

/** "Your hunt today": only for someone who has started. A first-time visitor sees the pitch instead. */
export function HomeDash() {
  const jobs = useStore(jobsStore);
  const saved = useStore(resumeStore);
  const hydrated = useHydrated();
  if (!hydrated || (jobs.length === 0 && !saved)) return null;

  const due = jobs
    .filter((j) => (j.status === "applied" || j.status === "interviewing") && j.followUp && j.followUp <= today())
    .sort((a, b) => a.followUp.localeCompare(b.followUp))
    .slice(0, 5);
  const quiet = jobs.filter((j) => j.status === "applied" && j.appliedOn && daysSince(j.appliedOn) >= 21 && !(j.followUp && j.followUp <= today())).length;
  const thisWeek = jobs.filter((j) => j.appliedOn && daysSince(j.appliedOn) < 7).length;
  const score = saved ? resumeChecks(saved.resume).score : null;

  return (
    <section className="dash" aria-label="Your job hunt today">
      <div className="dash-head">
        <h2>Your hunt, <em>today</em></h2>
        <Link href="/jobs" className="btn btn-ghost btn-sm">Open the board</Link>
      </div>
      <div className="dash-grid">
        <div className="card dash-card dash-pipe">
          <h3>Pipeline</h3>
          <ol className="pipe">
            {STATUSES.map((s) => (
              <li key={s.id} data-s={s.id}>
                <b>{jobs.filter((j) => j.status === s.id).length}</b>
                <span>{s.label}</span>
              </li>
            ))}
          </ol>
          <p className="muted small">{thisWeek ? `${thisWeek} application${thisWeek === 1 ? "" : "s"} in the last 7 days.` : "No applications in the last 7 days."}{quiet ? ` ${quiet} quiet for 3+ weeks.` : ""}</p>
        </div>

        <div className="card dash-card">
          <h3>Follow up</h3>
          {due.length ? (
            <ul className="due">
              {due.map((j) => (
                <li key={j.id}>
                  <Link href={`/jobs?open=${j.id}`}>
                    <b>{j.company || j.title || "A job"}</b>
                    <span>{j.followUp === today() ? "today" : `${daysSince(j.followUp)}d overdue`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Nothing due. When you apply, Offerday sets a follow-up a week out.</p>
          )}
        </div>

        <div className="card dash-card">
          <h3>Resume</h3>
          {saved && score !== null ? (
            <>
              <div className="dash-score">
                <div className="score-ring small" style={{ ["--p" as string]: score }}><b>{score}</b></div>
                <p>{saved.resume.basics.name || "Your resume"}<br /><span className="muted small">{score >= 80 ? "In good shape." : "A few fixes will help."}</span></p>
              </div>
              <Link href="/resume" className="btn btn-primary btn-sm">Edit resume</Link>
            </>
          ) : (
            <>
              <p className="muted">No resume yet. Start from scratch, or drop in your old one and let Offerday fill it in.</p>
              <Link href="/resume" className="btn btn-primary btn-sm">Build my resume</Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
