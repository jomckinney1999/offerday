import { blankEntry, emptyResume, uid, type Entry, type Resume } from "./model";

/**
 * "Auto-fill from my old resume": read a PDF, Word or text resume in the
 * browser and sort it into the builder's fields. It's pattern matching, not
 * AI: it finds the contact details, the section headings, the date ranges
 * that start each role, and the bullets under them. It gets a typical
 * resume mostly right and an unusual one partly right, so the page tells
 * people to check every field.
 */

export async function extractText(file: File): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext === "pdf") {
    const lib = await import("pdfjs-dist");
    lib.GlobalWorkerOptions.workerSrc = "/vendor/pdf.worker.min.mjs";
    const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const lines: string[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      let line = "";
      let lastX = 0;
      let lastY: number | null = null;
      for (const item of content.items) {
        if (!("str" in item)) continue;
        const [, , , , x, y] = item.transform as number[];
        if (lastY !== null && Math.abs(y - lastY) > 3) { lines.push(line); line = ""; }
        else if (line && x - lastX > 18 && !line.endsWith(" ") && !item.str.startsWith(" ")) line += "   "; // a tab-like gap (dates pushed right)
        line += item.str;
        lastX = x + (item.width ?? 0);
        lastY = y;
        if (item.hasEOL) { lines.push(line); line = ""; lastY = null; }
      }
      if (line) lines.push(line);
    }
    await doc.cleanup();
    const text = lines.join("\n");
    if (!text.trim()) throw new Error("This PDF has no text to read: it's a scan or an image. Type your resume in, or open the original Word file instead.");
    return text;
  }
  if (ext === "docx") {
    const mammoth = await import("mammoth");
    const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return value;
  }
  if (ext === "txt" || ext === "md") return file.text();
  if (ext === "doc") throw new Error("Old .doc files can't be read in a browser. Open it in Word or Google Docs and save it as .docx or PDF first.");
  throw new Error("Use a PDF, a Word file (.docx) or a text file.");
}

type SectionKind = "summary" | "experience" | "education" | "skills" | "projects" | "extras";

const HEADINGS: [RegExp, SectionKind][] = [
  [/^(professional |career |executive )?(summary|profile|about( me)?|objective|overview)$/, "summary"],
  [/^((professional|work|relevant|employment|career) )?(experience|history|employment)( history)?$/, "experience"],
  [/^(education|academic background|education (and|&) training)$/, "education"],
  [/^((technical|core|key) )?(skills|competencies|technologies|tools|expertise)( (and|&) (tools|technologies|interests))?$/, "skills"],
  [/^((selected|personal|academic|key) )?projects$/, "projects"],
  [/^(certifications?|licenses( (and|&) certifications)?|awards?|honou?rs( (and|&) awards)?|languages|volunteer(ing| experience)?|publications|interests|activities|leadership|achievements)$/, "extras"],
];

const MONTH = "(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?";
const WHEN = `(?:${MONTH}\\s+\\d{4}|\\d{1,2}/\\d{4}|\\d{4})`;
const RANGE = new RegExp(`(${WHEN})\\s*(?:[-–—]|to)\\s*(${WHEN}|present|current|now|today)`, "i");
const SINGLE = new RegExp(`(?:^|\\s)(${MONTH}\\s+\\d{4}|(?:19|20)\\d{2})\\s*$`, "i");
const BULLET = /^\s*([•●▪◦‣∙·*–—-]|\d+[.)])\s+/;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const PHONE = /(\+?\(?\d[\d\s().-]{7,}\d)/;
const LINK = /\b((?:https?:\/\/)?(?:www\.)?(?:linkedin\.com|github\.com|gitlab\.com|behance\.net|dribbble\.com|medium\.com|[\w-]+\.(?:dev|io|me|com|net|org|co|app|site))\/?[^\s|,•·]*)/gi;
const CITY = /\b([A-Z][a-zA-Z .'-]+,\s*(?:[A-Z]{2}|[A-Z][a-z]+))\b/;

function headingOf(line: string): SectionKind | null {
  const t = line.replace(/[:\s]+$/, "").replace(/\s+/g, " ").trim().toLowerCase();
  if (t.length > 40) return null;
  for (const [re, kind] of HEADINGS) if (re.test(t)) return kind;
  return null;
}

/** Split "Data Analyst — Acme Corp, Austin TX" into its pieces. */
function splitHead(s: string): string[] {
  return s.split(/\s+[|–—]\s+|\s+-\s+|\s{3,}|\s*·\s*|\t/).map((x) => x.trim().replace(/^[,|]+|[,|]+$/g, "").trim()).filter(Boolean);
}

function parseEntries(lines: string[]): Entry[] {
  const entries: Entry[] = [];
  let cur: Entry | null = null;
  let pendingHead: string[] = [];
  const flush = () => { if (cur) entries.push(cur); cur = null; };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line) continue;
    const range = RANGE.exec(line) ?? (BULLET.test(line) ? null : SINGLE.exec(line));
    if (range && !BULLET.test(line)) {
      // A date line starts a new entry. Its heading is the text on this line, plus any non-bullet lines just before it.
      const rest = line.replace(range[0], " ").replace(/\s+/g, " ").trim().replace(/[,|–—-]+$/, "").trim();
      const head = [...pendingHead, ...(rest ? [rest] : [])];
      // If the previous entry is still collecting its sub-line(s), those pending lines belong to the new one.
      flush();
      cur = blankEntry();
      const pieces = head.flatMap(splitHead);
      cur.title = pieces[0] ?? "";
      cur.org = pieces[1] ?? "";
      const loc = pieces.slice(2).find((p) => CITY.test(p) || /remote/i.test(p));
      cur.location = loc ?? "";
      const dates = range[0].trim();
      const m = new RegExp(`^(${WHEN})\\s*(?:[-–—]|to)\\s*(.+)$`, "i").exec(dates);
      if (m) { cur.start = cap(m[1]); cur.end = cap(m[m.length - 1]); } else cur.end = cap(dates);
      pendingHead = [];
      continue;
    }
    if (BULLET.test(line)) {
      if (!cur) { cur = blankEntry(); }
      cur.bullets += (cur.bullets ? "\n" : "") + line.replace(BULLET, "").trim();
      pendingHead = [];
      continue;
    }
    // A plain line: a wrapped bullet, a sub-heading (company / location), the heading of the next entry,
    // or a bullet whose "•" the PDF didn't keep as text.
    if (cur && cur.bullets && /^[a-z(&]/.test(line)) {
      cur.bullets += ` ${line}`;
      continue;
    }
    const words = line.split(/\s+/).length;
    // It heads the next entry only if a date line follows within two lines.
    // ("Title / Company / Jan 2020 – Present" stacked), not when the date line carries its own title.
    const bare = (l?: string) => !!l && !BULLET.test(l) && RANGE.test(l) && l.replace(RANGE, "").replace(/[\s,|–—-]+/g, " ").trim().split(/\s+/).filter(Boolean).length < 2;
    const short = (l?: string) => !!l && !BULLET.test(l) && l.trim().split(/\s+/).length <= 9;
    const headsNext = bare(lines[i + 1]) || (short(lines[i + 1]) && bare(lines[i + 2]));
    if (headsNext && words <= 12) {
      pendingHead.push(line);
      if (pendingHead.length > 2) pendingHead = pendingHead.slice(-2);
      continue;
    }
    if (cur && !cur.bullets && (!cur.org || !cur.location) && words <= 9) {
      const pieces = splitHead(line);
      if (!cur.org) cur.org = pieces[0] ?? "";
      const loc = pieces.find((p) => CITY.test(p) || /remote/i.test(p));
      if (loc && !cur.location) cur.location = loc;
      continue;
    }
    if (cur) cur.bullets += (cur.bullets ? "\n" : "") + line;
    else pendingHead.push(line);
    if (pendingHead.length > 2) pendingHead = pendingHead.slice(-2);
  }
  flush();
  for (const e of entries) {
    // "Sunrise Media, Evanston, IL": the city at the end is the location.
    if (!e.location) {
      const m = /,\s*([A-Z][a-zA-Z .'-]+,\s*(?:[A-Z]{2}|[A-Z][a-z]+)|Remote)$/.exec(e.org);
      if (m) { e.location = m[1]; e.org = e.org.slice(0, m.index).trim(); }
    }
    // "B.A. Communications, Northwestern University": the school after the comma.
    if (!e.org) {
      const m = /,\s*([^,]*\b(University|College|Institute|School|Academy|Polytechnic)\b[^,]*)$/i.exec(e.title);
      if (m) { e.org = m[1].trim(); e.title = e.title.slice(0, m.index).trim(); }
    }
  }
  // Leftover heading lines with no dates become an entry of their own (common for projects).
  if (pendingHead.length) {
    const e = blankEntry();
    const p = pendingHead.flatMap(splitHead);
    e.title = p[0] ?? "";
    e.org = p[1] ?? "";
    entries.push(e);
  }
  return entries.filter((e) => e.title || e.org || e.bullets);
}

const cap = (s: string) => s.trim().replace(/^(\w)/, (c) => c.toUpperCase());

export type ImportResult = { resume: Resume; found: string[]; missed: string[] };

export function parseResume(text: string): ImportResult {
  const r = emptyResume();
  r.experience = [];
  r.education = [];
  r.skills = [];
  const lines = text.replace(/\r/g, "").replace(/ /g, " ").split("\n").map((l) => l.replace(/\s+$/, ""));
  const found: string[] = [];

  // Split into the header (before the first heading) and the sections.
  const sections: { kind: SectionKind; title: string; lines: string[] }[] = [];
  const header: string[] = [];
  for (const l of lines) {
    const kind = headingOf(l.trim());
    if (kind) { sections.push({ kind, title: titleCase(l.trim().replace(/:$/, "")), lines: [] }); continue; }
    if (sections.length) sections[sections.length - 1].lines.push(l);
    else if (l.trim()) header.push(l.trim());
  }

  // Contact details can sit anywhere in the header, often several to a line.
  const head = header.join("\n");
  const email = EMAIL.exec(head)?.[0] ?? EMAIL.exec(text)?.[0] ?? "";
  const phone = PHONE.exec(head.replace(EMAIL, ""))?.[1]?.trim() ?? "";
  const links = [...new Set([...head.matchAll(LINK)].map((m) => m[1].replace(/[).,;]+$/, "")).filter((l) => !l.includes("@") && !email.endsWith(l)))];
  const nameLine = header.find((l) => !EMAIL.test(l) && !PHONE.test(l) && /^[A-Za-zÀ-ÿ'’.\- ]{3,40}$/.test(l) && l.split(/\s+/).length <= 4);
  r.basics.name = nameLine ? (nameLine === nameLine.toUpperCase() ? titleCase(nameLine) : nameLine) : "";
  r.basics.email = email;
  r.basics.phone = phone;
  r.basics.links = links.join("\n");
  const city = header.map((l) => CITY.exec(l.replace(EMAIL, ""))?.[1]).find(Boolean);
  r.basics.location = city ?? "";
  const afterName = nameLine ? header[header.indexOf(nameLine) + 1] : undefined;
  if (afterName && !EMAIL.test(afterName) && !PHONE.test(afterName) && !LINK.test(afterName) && afterName.split(/\s+/).length <= 7) r.basics.headline = afterName;
  LINK.lastIndex = 0;
  if (r.basics.name) found.push("name");
  if (email || phone) found.push("contact details");

  for (const s of sections) {
    const body = s.lines.filter((l) => l.trim());
    if (!body.length) continue;
    if (s.kind === "summary") {
      r.summary = body.map((l) => l.trim()).join(" ").replace(/\s+/g, " ");
      found.push("summary");
    } else if (s.kind === "experience" || s.kind === "projects" || s.kind === "education") {
      const entries = parseEntries(body);
      if (entries.length) { r[s.kind] = [...r[s.kind], ...entries]; found.push(s.kind); }
    } else if (s.kind === "skills") {
      for (const l of body) {
        const t = l.trim().replace(BULLET, "");
        const m = /^([^:]{2,30}):\s*(.+)$/.exec(t);
        if (m) r.skills.push({ id: uid(), label: m[1].trim(), items: m[2].trim() });
        else if (r.skills.length && !r.skills[r.skills.length - 1].label) r.skills[r.skills.length - 1].items += `, ${t}`;
        else r.skills.push({ id: uid(), label: "", items: t });
      }
      r.skills.forEach((x) => (x.items = x.items.replace(/\s*[•·|]\s*/g, ", ").replace(/,\s*,/g, ",")));
      found.push("skills");
    } else {
      r.extras.push({ id: uid(), label: s.title, items: body.map((l) => l.trim().replace(BULLET, "")).join("\n") });
      found.push(s.title.toLowerCase());
    }
  }

  if (!r.experience.length) r.experience = [blankEntry()];
  if (!r.education.length) r.education = [blankEntry()];
  if (!r.skills.length) r.skills = [{ id: uid(), label: "Skills", items: "" }];
  const missed = ["experience", "education", "skills"].filter((k) => !found.includes(k));
  return { resume: r, found, missed };
}

function titleCase(s: string): string {
  return s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}
