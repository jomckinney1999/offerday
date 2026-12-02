# Offerday

Free, all-in-one job hunt toolkit: job tracker, resume builder, job match. Next.js 15 static export (`output: "export"`), no backend. Sister site of Morphy (the free file converter); the resume builder started there and moved here on 2026-12-02. See README.md for the map.

## The promises are product requirements

No account, no paid plan (the owner's decision), no watermark, no tracking (no cookies, no analytics), and **everything a person enters stays in their browser**. Every one is true of the code. Don't add anything that breaks one (a backend, a database, sign-in, analytics, a "pro" tier) without the owner deciding to change the promise and the copy with it.

- **All persistence goes through `lib/store.ts`.** localStorage holds exactly `offerday.jobs.v1`, `offerday.resume.v1` and `offerday.theme`. Pages share one store per key, so the tracker sees the resume and the builder sees the job. Writing localStorage directly elsewhere would leave a page holding a stale copy.
- **Every list of data can be saved to a file and opened again** (tracker .json, resume .json) and wiped from the browser, because "it's in your browser" also means "it's gone if you clear it". The FAQ says so.
- **No AI, on purpose:** it would send resumes and job hunts to a third party and cost money. The auto-fill, the coach and the match are plain rules, and the copy says so.

## Job links (`lib/jobs/posting.ts`)

There's no server, so the visitor's browser reads a posting directly, and only from job boards with public APIs browsers may call: Greenhouse (`boards-api.greenhouse.io`), Lever (`api.lever.co`), Ashby (`api.ashbyhq.com/posting-api`) and SmartRecruiters (`api.smartrecruiters.com`). Requests send no cookies and no referrer. **These were built to the APIs' documented shapes and tested against mocked responses, not the live services** (the build sandbox couldn't reach them); check a real link from each after deploying. LinkedIn, Indeed and Glassdoor don't allow it: the link is kept, the company is guessed from the address where possible, and the drawer opens for the person to fill in. Don't add a scraping proxy: it breaks "nothing leaves your browser", costs money, and goes against those sites' terms.

## Resume auto-fill (`lib/resume/import.ts`)

Text comes out with pdf.js (worker self-hosted in `public/vendor`) or mammoth, then rules: contact regexes, known section headings, a date range starts an entry, a line only heads the next entry if a bare date line follows within two lines (so bullets whose "•" a PDF dropped stay bullets), "Company, City, ST" and "Degree, University" are split. When you change it, run it on several real resumes in different layouts; the note it shows tells people to check every field.

## Inherited from the Morphy resume builder

One `Resume` object feeds the preview, PDF (browser print-to-PDF via `#print-sheet`), .docx, .txt and .json. Templates are single-column real text for ATS. The paper is white in both themes. The comparison tables speak of "a typical career platform / resume builder", never a named competitor.

## Things that will bite

- **TypeScript must stay on 5.x.** With TypeScript 7, Next 15 can't resolve the `@/` paths.
- The resume styles (`app/resume/resume.css`) were written against Morphy's token names (`--violet`, `--coral`, `--lime`, `--sun`); `globals.css` maps them onto Offerday's palette. Use `--indigo`, `--rose`, `--green`, `--amber` in new code.
- Stage colours come from `[data-s="…"]` → `--tone` in `globals.css`.

## Checking a change

`npm run build`, serve `out/`, and run it in Playwright: paste a Greenhouse and a Lever link (mock their APIs with `context.route` and CORS headers), a LinkedIn link and a typed "Title at Company"; drag a card; auto-fill from a PDF and a .docx; open "Tailor" from a job; check the home dashboard, phone widths (no sideways scroll) and that the only off-site requests are the job-board APIs.
