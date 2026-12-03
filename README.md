# Offerday

A free, all-in-one job hunt toolkit: a job tracker, a resume builder and a job matcher that work together. No account, no paid plan, and everything a person enters stays in their own browser.

- **Job tracker** (`/jobs`): paste a job link and it lands on a board (Saved → Applied → Interviewing → Offer → Closed). Drag cards between stages, set follow-ups, keep notes and contacts, export to CSV.
- **Resume builder** (`/resume`): auto-fill from an old PDF/Word resume, four ATS-friendly templates, a bullet coach and resume check, PDF/Word/text downloads with no watermark, and a matching cover letter.
- **Match & tailor**: every job with a description gets a keyword match against the resume; "Tailor resume & cover letter" opens the builder with that job's post and company loaded.

It's a static Next.js site: there's no backend, so it costs next to nothing to host, which is what keeps it free.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static site in out/
```

## Deploy

Import the repo in Vercel; it's detected as Next.js and exported as static files. The footer links to Morphy, the sister file converter, at https://morphy-theta.vercel.app (`NEXT_PUBLIC_MORPHY_URL` overrides it).

## Where things live

- `lib/store.ts`: the only persistence, localStorage stores shared across pages (`offerday.jobs.v1`, `offerday.resume.v1`, `offerday.theme`).
- `lib/jobs/model.ts`: the job record, stages, dates, CSV export. `lib/jobs/posting.ts`: reading a pasted job link.
- `components/jobs/`: the paste box (`add-job.tsx`) and the board, list and job drawer (`tracker.tsx`).
- `lib/resume/`: the resume model, coach, job match, Word export and auto-fill import. `components/resume/`: the editor and the page.
- `app/page.tsx`: the home page with the "your hunt today" dashboard (`components/home-dash.tsx`).
