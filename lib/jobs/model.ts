import { createStore } from "../store";

export type Status = "saved" | "applied" | "interviewing" | "offer" | "closed";

export const STATUSES: { id: Status; label: string; hint: string }[] = [
  { id: "saved", label: "Saved", hint: "Want to apply" },
  { id: "applied", label: "Applied", hint: "Waiting to hear" },
  { id: "interviewing", label: "Interviewing", hint: "In the process" },
  { id: "offer", label: "Offer", hint: "Decide!" },
  { id: "closed", label: "Closed", hint: "Rejected, withdrew or filled" },
];

export const STATUS_LABEL = Object.fromEntries(STATUSES.map((s) => [s.id, s.label])) as Record<Status, string>;

export type Job = {
  id: string;
  url: string;
  title: string;
  company: string;
  location: string;
  /** Where the posting came from: "Greenhouse", "LinkedIn", "Company site"… */
  source: string;
  status: Status;
  /** Why it's closed, when it is: "Rejected", "Withdrew", "Filled", "Declined offer"… */
  outcome: string;
  salary: string;
  description: string;
  notes: string;
  contact: string;
  /** ISO dates (YYYY-MM-DD) */
  appliedOn: string;
  followUp: string;
  createdAt: string;
  updatedAt: string;
  history: { status: Status; at: string }[];
};

export const today = () => new Date().toISOString().slice(0, 10);

export function newJob(partial: Partial<Job> = {}): Job {
  const now = new Date().toISOString();
  return {
    id: `j${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    url: "", title: "", company: "", location: "", source: "", status: "saved", outcome: "",
    salary: "", description: "", notes: "", contact: "", appliedOn: "", followUp: "",
    createdAt: now, updatedAt: now, history: [{ status: partial.status ?? "saved", at: now }],
    ...partial,
  };
}

/** Moving a job keeps a dated trail, and applying stamps the date (if it isn't set) and a follow-up a week out. */
export function withStatus(job: Job, status: Status): Job {
  if (job.status === status) return job;
  const now = new Date().toISOString();
  const next: Job = { ...job, status, updatedAt: now, history: [...job.history, { status, at: now }] };
  if (status === "applied" && !job.appliedOn) {
    next.appliedOn = today();
    if (!job.followUp) next.followUp = addDays(today(), 7);
  }
  if (status !== "closed") next.outcome = job.outcome && status === "offer" ? job.outcome : "";
  return next;
}

export function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

export function daysSince(iso: string): number {
  if (!iso) return 0;
  const a = new Date(`${iso.slice(0, 10)}T12:00:00`).getTime();
  const b = new Date(`${today()}T12:00:00`).getTime();
  return Math.round((b - a) / 86_400_000);
}

export const jobsStore = createStore<Job[]>("offerday.jobs.v1", () => [], (raw) =>
  Array.isArray(raw) ? (raw as Partial<Job>[]).filter((j) => j && j.id).map((j) => ({ ...newJob(), ...j }) as Job) : null,
);

/** CSV for spreadsheets: one row per job, the columns people actually sort by. */
export function jobsCsv(jobs: Job[]): string {
  const cols: (keyof Job)[] = ["company", "title", "status", "outcome", "location", "salary", "appliedOn", "followUp", "source", "url", "contact", "notes", "createdAt"];
  const esc = (v: unknown) => {
    const s = String(v ?? "");
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...jobs.map((j) => cols.map((c) => esc(c === "status" ? STATUS_LABEL[j.status] : j[c])).join(","))].join("\r\n") + "\r\n";
}
