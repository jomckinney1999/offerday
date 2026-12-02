"use client";

import { useRef, useState } from "react";
import { jobsStore, newJob, type Job } from "@/lib/jobs/model";
import { parseJobUrl, readPosting } from "@/lib/jobs/posting";

/**
 * Paste a job link → a card on the board. The details are read from the job
 * board by this browser where the board allows it; otherwise we keep the link,
 * fill in what the address says, and open the job so the person can finish it.
 */
export function AddJob({ onAdded, big = false }: { onAdded?: (job: Job, complete: boolean) => void; big?: boolean }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  const add = async (raw: string) => {
    const t = raw.trim();
    if (!t) return;
    const url = parseJobUrl(t);
    setError(null);
    if (!url) {
      // Not a link: treat it as "Title at Company" typed by hand.
      const m = /^(.*?)\s+(?:at|@|-|–|—|,)\s+(.+)$/i.exec(t);
      const job = newJob({ title: m ? m[1] : t, company: m ? m[2] : "", source: "Added by hand" });
      jobsStore.set((jobs) => [job, ...jobs]);
      setText("");
      onAdded?.(job, false);
      return;
    }
    const dupe = jobsStore.get().find((j) => j.url && j.url.replace(/[?#].*$/, "") === url.href.replace(/[?#].*$/, ""));
    if (dupe) {
      setError(`Already on your board: ${dupe.title || "this job"}${dupe.company ? ` at ${dupe.company}` : ""}.`);
      setText("");
      onAdded?.(dupe, true);
      return;
    }
    abort.current?.abort();
    const ac = new AbortController();
    abort.current = ac;
    setBusy(true);
    try {
      const p = await readPosting(url, ac.signal);
      const job = newJob({ url: p.url, source: p.source, title: p.title, company: p.company, location: p.location, description: p.description, notes: "" });
      jobsStore.set((jobs) => [job, ...jobs]);
      setText("");
      onAdded?.(job, p.fetched && !!p.title && !!p.company);
      if (p.note && !p.fetched) setError(p.note);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError("Couldn't read that link. It's saved anyway; fill in the details by hand.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`add-job ${big ? "is-big" : ""}`}>
      <form
        className="add-row"
        onSubmit={(e) => { e.preventDefault(); add(text); }}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden className="add-icon">
          <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" /><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />
        </svg>
        <label htmlFor={big ? "add-big" : "add-small"} className="sr-only">Job link, or a job title and company</label>
        <input
          id={big ? "add-big" : "add-small"}
          value={text}
          onChange={(e) => { setText(e.target.value); setError(null); }}
          onPaste={(e) => {
            const t = e.clipboardData.getData("text/plain");
            if (parseJobUrl(t)) { e.preventDefault(); setText(t.trim()); add(t); }
          }}
          placeholder={big ? "Paste a job link…" : "Paste a job link, or “Title at Company”"}
          autoComplete="off"
          spellCheck={false}
          inputMode="url"
          enterKeyHint="go"
          disabled={busy}
        />
        <button className="btn btn-go btn-sm" disabled={busy || !text.trim()}>{busy ? "Reading…" : "Track it"}</button>
      </form>
      {error && <p className="add-note" role="status">{error}</p>}
    </div>
  );
}
