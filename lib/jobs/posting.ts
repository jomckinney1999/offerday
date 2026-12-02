/**
 * Turn a pasted job link into a title, company, location and description.
 *
 * Offerday has no server, so the visitor's browser asks the job board
 * itself. That only works where the board offers a public API that browsers
 * may call: the big applicant-tracking systems many companies post through
 * (Greenhouse, Lever, Ashby, SmartRecruiters). Sites like LinkedIn and
 * Indeed don't allow it, so for those we keep the link, guess what we can
 * from the address, and ask the person to fill in the rest.
 */

export type Posting = {
  url: string;
  source: string;
  title: string;
  company: string;
  location: string;
  description: string;
  /** true when the details came from the job board, not just the address */
  fetched: boolean;
  note?: string;
};

const SOURCES: [RegExp, string][] = [
  [/(^|\.)linkedin\.com$/, "LinkedIn"],
  [/(^|\.)indeed\.[a-z.]+$/, "Indeed"],
  [/(^|\.)glassdoor\.[a-z.]+$/, "Glassdoor"],
  [/(^|\.)ziprecruiter\.com$/, "ZipRecruiter"],
  [/(^|\.)wellfound\.com$|(^|\.)angel\.co$/, "Wellfound"],
  [/(^|\.)greenhouse\.io$/, "Greenhouse"],
  [/(^|\.)lever\.co$/, "Lever"],
  [/(^|\.)ashbyhq\.com$/, "Ashby"],
  [/(^|\.)smartrecruiters\.com$/, "SmartRecruiters"],
  [/(^|\.)myworkdayjobs\.com$/, "Workday"],
  [/(^|\.)workable\.com$/, "Workable"],
  [/(^|\.)bamboohr\.com$/, "BambooHR"],
  [/(^|\.)icims\.com$/, "iCIMS"],
  [/(^|\.)usajobs\.gov$/, "USAJOBS"],
  [/(^|\.)handshake\.com$|joinhandshake\.com$/, "Handshake"],
];

/** "acme-corp" → "Acme Corp" */
const titleCase = (s: string) =>
  decodeURIComponent(s)
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());

function htmlToText(html: string): string {
  const decoded = new DOMParser().parseFromString(html, "text/html").documentElement.textContent ?? "";
  // Greenhouse sends HTML escaped once more; parse again if tags survived.
  const doc = /<\w+[\s>]/.test(decoded) ? new DOMParser().parseFromString(decoded, "text/html") : null;
  const root = doc?.body ?? new DOMParser().parseFromString(html, "text/html").body;
  root.querySelectorAll("li").forEach((li) => li.prepend("• "));
  root.querySelectorAll("br, p, li, h1, h2, h3, h4, div").forEach((el) => el.append("\n"));
  return (root.textContent ?? "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

async function getJson(url: string, signal: AbortSignal): Promise<unknown> {
  const res = await fetch(url, { signal, credentials: "omit", referrerPolicy: "no-referrer" });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

export function parseJobUrl(text: string): URL | null {
  const t = text.trim();
  if (!t || /\s/.test(t)) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    return u.hostname.includes(".") ? u : null;
  } catch {
    return null;
  }
}

export async function readPosting(url: URL, signal: AbortSignal): Promise<Posting> {
  const host = url.hostname.toLowerCase();
  const parts = url.pathname.split("/").filter(Boolean);
  const source = SOURCES.find(([re]) => re.test(host))?.[1] ?? "Company site";
  const base: Posting = { url: url.href, source, title: "", company: "", location: "", description: "", fetched: false };

  try {
    // Greenhouse: boards.greenhouse.io/{board}/jobs/{id}, job-boards.greenhouse.io/{board}/jobs/{id}, or ?gh_jid= on a company page
    if (host.endsWith("greenhouse.io") || url.searchParams.get("gh_jid")) {
      const board = host.endsWith("greenhouse.io") ? parts[0] : url.searchParams.get("for") ?? "";
      const id = url.searchParams.get("gh_jid") ?? parts[parts.indexOf("jobs") + 1];
      if (board && id) {
        const j = (await getJson(`https://boards-api.greenhouse.io/v1/boards/${board}/jobs/${id}`, signal)) as {
          title?: string; location?: { name?: string }; content?: string; company_name?: string;
        };
        return { ...base, source: "Greenhouse", title: j.title ?? "", company: j.company_name ?? titleCase(board), location: j.location?.name ?? "", description: j.content ? htmlToText(j.content) : "", fetched: true };
      }
    }
    // Lever: jobs.lever.co/{company}/{id}
    if (host === "jobs.lever.co" && parts.length >= 2) {
      const j = (await getJson(`https://api.lever.co/v0/postings/${parts[0]}/${parts[1]}`, signal)) as {
        text?: string; categories?: { location?: string }; descriptionPlain?: string; additionalPlain?: string;
        lists?: { text: string; content: string }[];
      };
      const lists = (j.lists ?? []).map((l) => `${l.text}\n${htmlToText(l.content)}`).join("\n\n");
      return { ...base, title: j.text ?? "", company: titleCase(parts[0]), location: j.categories?.location ?? "", description: [j.descriptionPlain, lists, j.additionalPlain].filter(Boolean).join("\n\n").trim(), fetched: true };
    }
    // Ashby: jobs.ashbyhq.com/{org}/{id}
    if (host === "jobs.ashbyhq.com" && parts.length >= 2) {
      const board = (await getJson(`https://api.ashbyhq.com/posting-api/job-board/${parts[0]}`, signal)) as {
        jobs?: { id: string; title: string; location?: string; descriptionPlain?: string; descriptionHtml?: string }[];
      };
      const j = board.jobs?.find((x) => x.id === parts[1]);
      if (j) return { ...base, title: j.title, company: titleCase(parts[0]), location: j.location ?? "", description: j.descriptionPlain ?? (j.descriptionHtml ? htmlToText(j.descriptionHtml) : ""), fetched: true };
    }
    // SmartRecruiters: jobs.smartrecruiters.com/{company}/{id}-{slug}
    if (host.endsWith("smartrecruiters.com") && parts.length >= 2) {
      const id = parts[1].split("-")[0];
      const j = (await getJson(`https://api.smartrecruiters.com/v1/companies/${parts[0]}/postings/${id}`, signal)) as {
        name?: string; company?: { name?: string }; location?: { city?: string; region?: string; country?: string; remote?: boolean };
        jobAd?: { sections?: Record<string, { title?: string; text?: string }> };
      };
      const loc = j.location ? [j.location.city, j.location.region, j.location.remote ? "Remote" : ""].filter(Boolean).join(", ") : "";
      const desc = Object.values(j.jobAd?.sections ?? {}).map((s) => `${s.title ?? ""}\n${htmlToText(s.text ?? "")}`).join("\n\n").trim();
      return { ...base, title: j.name ?? "", company: j.company?.name ?? titleCase(parts[0]), location: loc, description: desc, fetched: true };
    }
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    // fall through to what the address alone tells us
  }

  // What the address alone can tell us.
  if (["Greenhouse", "Lever", "Ashby", "SmartRecruiters"].includes(source) && parts[0] && !/^(jobs|embed)$/.test(parts[0])) base.company = titleCase(parts[0]);
  else if (host.endsWith("myworkdayjobs.com")) base.company = titleCase(host.split(".")[0]);
  else if (host === "apply.workable.com" && parts[0]) base.company = titleCase(parts[0]);
  else if (host.endsWith("bamboohr.com")) base.company = titleCase(host.split(".")[0]);
  else if (source === "Company site") base.company = titleCase(host.replace(/^(www|jobs|careers|apply|boards)\./, "").split(".")[0]);
  // A readable slug in the path often is the title: /jobs/senior-data-analyst-12345
  const slug = [...parts].reverse().find((p) => /[a-z]-[a-z]/i.test(p) && !/^(jobs?|careers?|view|apply|details?)$/i.test(p));
  if (slug && !["LinkedIn", "Indeed", "Glassdoor"].includes(source)) {
    base.title = titleCase(slug.replace(/[-_]?(\d{4,}|[a-f0-9]{8,}|jr\d+|r\d{4,})([-_].*)?$/i, ""));
  }
  base.note =
    source === "LinkedIn" || source === "Indeed" || source === "Glassdoor"
      ? `${source} doesn't let other sites read its job posts, so fill in the title and company, and paste the description if you want a resume match.`
      : "This site doesn't share its job details with other sites, so check the title and company, and paste the description if you want a resume match.";
  return base;
}
