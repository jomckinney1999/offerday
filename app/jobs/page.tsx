import type { Metadata } from "next";
import "./jobs.css";
import { Tracker } from "@/components/jobs/tracker";

export const metadata: Metadata = {
  title: "Job tracker · Offerday",
  description: "Paste a job link to track it. Move it from Saved to Offer, set follow-ups, keep notes, and see how your resume matches. Free, and it stays in your browser.",
};

export default function JobsPage() {
  return (
    <main className="jobs-main">
      <div className="page-head">
        <h1>Your <em>job hunt</em>, on one board</h1>
        <p className="muted">Paste a link, then move each job along as it happens. Everything here stays in this browser.</p>
      </div>
      <Tracker />
    </main>
  );
}
