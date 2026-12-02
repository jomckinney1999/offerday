import Link from "next/link";
import "./home.css";
import { HeroAdd, HomeDash } from "@/components/home-dash";

const TOOLS = [
  {
    href: "/jobs",
    tone: "indigo",
    title: "Job tracker",
    body: "Paste a job link and it's on your board. Drag it from Saved to Applied to Offer, set follow-ups, keep notes on every recruiter call.",
    points: ["Reads the posting where the job board allows", "Follow-up reminders on the dashboard", "Export to a spreadsheet any time"],
  },
  {
    href: "/resume",
    tone: "green",
    title: "Resume builder",
    body: "Drop in your old resume and Offerday fills in the form. Pick a template that applicant tracking systems can read, and download PDF or Word.",
    points: ["Auto-fill from a PDF or Word resume", "Four ATS-friendly templates", "No watermark, ever"],
  },
  {
    href: "/resume",
    tone: "amber",
    title: "Match & tailor",
    body: "Every job on your board gets a match score against your resume, with the key terms you're missing, and a cover letter drafted from both.",
    points: ["Keyword match per job", "Bullet coach flags weak lines", "Cover letter that matches your resume"],
  },
];

const COMPARE: [string, string, string][] = [
  ["Account", "Required, usually with your email and phone", "None. Nothing to sign up for"],
  ["Your resume & applications", "Stored on their servers", "Stay in your browser"],
  ["Resume download", "Often watermarked or behind a plan", "PDF and Word, free, no watermark"],
  ["Job match scans", "A few a month, then pay", "Every job, every time"],
  ["Job tracker", "Free tier caps how many jobs", "No cap"],
  ["Price for the full set", "Often $10–$40 a month", "$0, every feature"],
];

const FAQ = [
  {
    q: "What's the catch?",
    a: "There isn't one. There's no paid plan and no account. Offerday is a website your browser runs: the tracker, the resume builder and the job matching all work on your device, so it costs next to nothing to keep online. That's the whole reason it can be free.",
  },
  {
    q: "Where is my data?",
    a: "In this browser on this device, and nowhere else. We don't have a database, so we can't see your applications or your resume. To use another computer, save your tracker or resume as a file and open it there. Clearing your browser's site data deletes it, so keep a saved file if it matters to you.",
  },
  {
    q: "Why doesn't a LinkedIn or Indeed link fill itself in?",
    a: "Those sites don't let other websites read their job posts. Offerday keeps the link and opens the job so you can type the title and company and paste the description. Links from Greenhouse, Lever, Ashby and SmartRecruiters (which many companies' own career pages use) fill in automatically.",
  },
  {
    q: "Is there AI?",
    a: "No, on purpose. AI writing would mean sending your resume to someone else's servers, and paying for it, which would mean charging you. The auto-fill, the resume check and the job match are plain rules that run on your device and say what they do.",
  },
  {
    q: "Will applicant tracking systems read my resume?",
    a: "The templates are built for it: one column, real text, standard headings, nothing hidden in images or tables. The PDF is selectable text and the Word file is a real .docx. What gets you through is what you write, and the coach and job match help with that.",
  },
];

export default function Home() {
  return (
    <main>
      <section className="hero">
        <p className="eyebrow"><span className="pill">Free forever</span> No account · No paywall · Your data stays with you</p>
        <h1>
          Every application.
          <br />
          One place. <em>Free.</em>
        </h1>
        <p className="lede">
          Offerday is a job tracker, resume builder and job matcher in one. Paste a job link to start. There&apos;s nothing to sign up for, and nothing to pay.
        </p>
        <div className="hero-add">
          <HeroAdd />
          <p className="hero-or">
            or <Link href="/resume">build your resume first</Link>
          </p>
        </div>
      </section>

      <HomeDash />

      <section className="section" aria-labelledby="tools-h">
        <div className="section-head">
          <p className="eyebrow">The toolkit</p>
          <h2 id="tools-h">Three tools that <em>talk to each other</em></h2>
          <p className="lede">The tracker knows your resume, so every job on your board shows how well you match it, and the cover letter starts from both.</p>
        </div>
        <div className="tools">
          {TOOLS.map((t) => (
            <Link key={t.title} href={t.href} className="card tool" data-tone={t.tone}>
              <div className={`tool-art art-${t.tone}`} aria-hidden>
                {t.tone === "indigo" && (
                  <div className="mini-board">
                    {["Saved", "Applied", "Interview", "Offer"].map((c, i) => (
                      <div key={c} className="mini-col"><i>{c}</i>{Array.from({ length: [3, 2, 1, 1][i] }).map((_, k) => <span key={k} />)}</div>
                    ))}
                  </div>
                )}
                {t.tone === "green" && (
                  <div className="mini-paper"><b /><i /><i /><em /><i /><i /><i /><em /><i /><i /></div>
                )}
                {t.tone === "amber" && (
                  <div className="mini-match"><div className="mini-ring"><b>82</b></div><div className="mini-tags"><span>sql</span><span>tableau</span><span className="miss">dbt</span><span>python</span><span className="miss">looker</span></div></div>
                )}
              </div>
              <h3>{t.title}</h3>
              <p className="muted">{t.body}</p>
              <ul>{t.points.map((p) => <li key={p}>{p}</li>)}</ul>
              <span className="tool-go">Open {t.title.toLowerCase()} →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="how-h">
        <div className="section-head">
          <p className="eyebrow">How it goes</p>
          <h2 id="how-h">From link to <em>offer day</em></h2>
        </div>
        <ol className="steps">
          {[
            ["Paste", "Drop a job link in. It lands on your board as Saved."],
            ["Tailor", "See your match, fix the gaps, draft the cover letter."],
            ["Apply", "Move it to Applied. A follow-up date sets itself."],
            ["Land it", "Track interviews and offers, and compare them side by side."],
          ].map(([t, b], i) => (
            <li key={t} className="card step"><span className="step-n">{i + 1}</span><h3>{t}</h3><p className="muted">{b}</p></li>
          ))}
        </ol>
      </section>

      <section className="section" aria-labelledby="free-h">
        <div className="section-head">
          <p className="eyebrow">Why free</p>
          <h2 id="free-h">Job hunting costs enough <em>already</em></h2>
          <p className="lede">Most career sites are free until the part you need. Offerday isn&apos;t.</p>
        </div>
        <div className="card compare">
          <table>
            <caption className="sr-only">Offerday compared with a typical career platform</caption>
            <thead><tr><th scope="col" /><th scope="col">Typical career platform</th><th scope="col">Offerday</th></tr></thead>
            <tbody>{COMPARE.map(([k, a, b]) => <tr key={k}><th scope="row">{k}</th><td>{a}</td><td>{b}</td></tr>)}</tbody>
          </table>
        </div>
      </section>

      <section className="section" aria-labelledby="faq-h">
        <div className="section-head">
          <p className="eyebrow">Questions</p>
          <h2 id="faq-h">Fair <em>questions</em></h2>
        </div>
        <div className="faq">
          {FAQ.map((f) => (
            <details key={f.q} className="card faq-item"><summary>{f.q}</summary><p>{f.a}</p></details>
          ))}
        </div>
      </section>
    </main>
  );
}
