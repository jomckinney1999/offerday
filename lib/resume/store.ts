import { createStore } from "../store";
import { emptyLetter, emptyResume, type CoverLetter, type Resume } from "./model";

/** The resume draft, the cover letter and the last pasted job post: in this browser only. null = nothing saved yet. */
export type SavedResume = { resume: Resume; letter: CoverLetter; jd: string };

export const resumeStore = createStore<SavedResume | null>("offerday.resume.v1", () => null, (raw) => {
  const s = raw as SavedResume | null;
  if (!s || s.resume?.version !== 1) return null;
  return {
    resume: { ...emptyResume(), ...s.resume, settings: { ...emptyResume().settings, ...s.resume.settings } },
    letter: { ...emptyLetter(), ...s.letter },
    jd: s.jd ?? "",
  };
});
