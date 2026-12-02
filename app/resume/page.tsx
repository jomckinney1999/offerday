import type { Metadata } from "next";
import "@fontsource-variable/source-serif-4";
import "./resume.css";
import { ResumeStudio } from "@/components/resume/studio";

export const metadata: Metadata = {
  title: "Free resume builder: auto-fill, ATS templates, PDF & Word · Offerday",
  description:
    "Drop in your old resume and Offerday fills in the form. Pick an ATS-friendly template, check it against a job post, write the cover letter, and download PDF or Word. Free, no account, no watermark.",
};

const FAQ = [
  {
    q: "How does auto-fill work?",
    a: "Drop in a PDF, Word or text resume. Your browser reads the text and Offerday sorts it into the form: contact details, each role with its dates and bullets, education, skills. It's pattern matching, not AI, so it gets a typical resume mostly right and an unusual one partly right. Check each field. Scanned PDFs (pictures of pages) have no text to read.",
  },
  {
    q: "How do I get the PDF?",
    a: "Press Download PDF. Your browser's print window opens with your resume ready: choose “Save as PDF” as the destination. Turn off “Headers and footers” if your browser shows that option.",
  },
  {
    q: "Will applicant tracking systems read it?",
    a: "The templates are built for it: one column, real selectable text, standard section names, no tables or text in images. The Word download is a real .docx. No builder can promise a particular company's system ranks you well. What you write decides that.",
  },
  {
    q: "Where is my resume saved?",
    a: "In this browser on this device, and nowhere else. Use “Save resume file” in the ••• menu to keep a copy or move it to another computer, and “Delete my draft” to remove it.",
  },
];

export default function ResumePage() {
  return (
    <main className="resume-main">
      <section className="resume-hero">
        <p className="eyebrow"><span className="pill">Free</span> Auto-fill · ATS-friendly · PDF &amp; Word · No watermark</p>
        <h1>
          A resume that gets <em>read</em>
        </h1>
        <p className="lede">Start from your old one, tune it to each job, and download it free. It never leaves your device.</p>
      </section>

      <ResumeStudio />

      <section className="section" aria-labelledby="rfaq-h">
        <div className="section-head">
          <h2 id="rfaq-h">Resume <em>questions</em></h2>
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
