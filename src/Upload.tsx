import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, AlertTriangle, Link2, Loader2, LogIn, Sparkles, UploadCloud } from "lucide-react";
import CoursePicker, { type PickerOption } from "./CoursePicker";
import { uploadPaper } from "./api";
import { type AmazeUser, signIn } from "./auth";
import { courseTitle } from "./catalogue";
import type { Submission } from "./store";
import { BottomSheet, cn, FIELD, FIELD_LABEL, PRIMARY_BUTTON, SPRING } from "./ui";

const TYPES = ["CAT 1", "CAT 2", "FAT", "Quiz", "Assignment", "Lab", "Other"];
const SEMS = ["Fall", "Winter", "Summer", "Inter"];
const DRAFT_KEY = "qb:uploadDraft";

interface Draft {
  courseCode: string;
  paperType: string;
  examSemester: string;
  examYear: string;
  title: string;
  fileUrl: string;
}

const blank = (course = ""): Draft => ({
  courseCode: course,
  paperType: "CAT 1",
  examSemester: new Date().getMonth() >= 6 ? "Fall" : "Winter",
  examYear: String(new Date().getFullYear()),
  title: "",
  fileUrl: "",
});

/** What we can tell about a pasted link before the server sees it. */
function checkLink(url: string): { ok: boolean; tone: "ok" | "warn" | "err"; message: string } | null {
  if (!url.trim()) return null;
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return { ok: false, tone: "err", message: "That doesn't look like a full link — it should start with https://" };
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return { ok: false, tone: "err", message: "Only http(s) links can be submitted." };
  const host = u.hostname.replace(/^www\./, "");
  if (host === "drive.google.com" || host === "docs.google.com") {
    if (u.pathname.includes("/folders/")) return { ok: true, tone: "warn", message: "This is a Drive folder. A link to the single paper file is easier to review." };
    return { ok: true, tone: "ok", message: "Google Drive link — make sure sharing is “Anyone with the link”." };
  }
  if (host.endsWith("dropbox.com") || host.endsWith("onedrive.live.com") || host.endsWith("sharepoint.com") || host === "1drv.ms") return { ok: true, tone: "ok", message: "Cloud link detected — check that it's shared publicly." };
  if (u.pathname.toLowerCase().endsWith(".pdf")) return { ok: true, tone: "ok", message: "Direct PDF link." };
  return { ok: true, tone: "warn", message: "Unrecognised host — double-check the link opens without signing in." };
}

export default function Upload({
  open,
  onClose,
  defaultCourse,
  preferred,
  user,
  onSubmitted,
}: {
  open: boolean;
  onClose: () => void;
  defaultCourse?: string;
  preferred: PickerOption[];
  user: AmazeUser | null;
  onSubmitted: (s: Submission) => void;
}) {
  const [d, setD] = useState<Draft>(() => blank(defaultCourse));
  const [titleTouched, setTitleTouched] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");

  // Fresh form (or the draft saved before a sign-in redirect) each time it opens.
  useEffect(() => {
    if (!open) return;
    const saved = sessionStorage.getItem(DRAFT_KEY);
    if (saved) {
      sessionStorage.removeItem(DRAFT_KEY);
      try {
        setD(JSON.parse(saved));
        setTitleTouched(true);
      } catch {
        setD(blank(defaultCourse));
      }
    } else {
      setD(blank(defaultCourse));
      setTitleTouched(false);
    }
    setStatus("idle");
    setError("");
  }, [open, defaultCourse]);

  const suggestedTitle = useMemo(() => {
    const name = courseTitle(d.courseCode);
    return [d.examSemester, d.examYear, d.paperType, name ? `— ${name}` : "Question Paper"].filter(Boolean).join(" ");
  }, [d.courseCode, d.examSemester, d.examYear, d.paperType]);

  // Keep the title in step with the other fields until the user writes their own.
  useEffect(() => {
    if (!titleTouched) setD((x) => ({ ...x, title: d.courseCode ? suggestedTitle : "" }));
  }, [suggestedTitle, titleTouched, d.courseCode]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const link = checkLink(d.fileUrl);
  const yearOk = /^\d{4}$/.test(d.examYear) && +d.examYear >= 2000 && +d.examYear <= new Date().getFullYear() + 1;
  const valid = /^[A-Z0-9]{4,}/.test(d.courseCode) && d.title.trim().length > 2 && !!link?.ok && yearOk;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    if (!user) {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
      // Come back to this page with the sheet open; the draft is restored from sessionStorage.
      const back = new URLSearchParams(location.search);
      back.set("upload", "1");
      void signIn(`?${back}`);
      return;
    }
    setStatus("sending");
    setError("");
    try {
      const payload = { ...d, courseCode: d.courseCode.toUpperCase(), title: d.title.trim(), fileUrl: d.fileUrl.trim() };
      const { sourceId } = await uploadPaper(payload);
      onSubmitted({ ...payload, at: Date.now(), sourceId });
      setStatus("done");
      setTimeout(onClose, 2400);
    } catch (err) {
      setStatus("idle");
      setError(err instanceof Error ? err.message : "Upload failed");
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Upload Past Paper Link" subtitle={user ? <>Submitting as <b className="text-text-heading">{user.name || user.email}</b></> : "Share a paper with your batch. An admin reviews every submission."}>
      <AnimatePresence mode="wait">
        {status === "done" ? (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={SPRING} className="flex flex-col items-center py-10 text-center">
            <SuccessMark />
            <h3 className="mt-5 font-outfit text-xl font-black text-text-heading">Upload successful!</h3>
            <p className="mt-1 max-w-xs text-sm text-text-secondary dark:text-text-muted">Your paper is in the admin queue for question extraction and approval. Thanks for helping your batch.</p>
          </motion.div>
        ) : (
          <motion.form key="form" onSubmit={submit} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="space-y-5">
            <AnimatePresence>
              {error && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                  <div className="flex items-start gap-2 rounded-2xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <Field label="Course Code" htmlFor="up-course">
              <CoursePicker id="up-course" value={d.courseCode} onChange={(v) => set("courseCode", v)} preferred={preferred} />
            </Field>

            <div className="grid grid-cols-3 gap-3">
              <Field label="Type" htmlFor="up-type">
                <select id="up-type" value={d.paperType} onChange={(e) => set("paperType", e.target.value)} className={FIELD}>
                  {TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Field>
              <Field label="Sem" htmlFor="up-sem">
                <select id="up-sem" value={d.examSemester} onChange={(e) => set("examSemester", e.target.value)} className={FIELD}>
                  {SEMS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Field>
              <Field label="Year" htmlFor="up-year">
                <input id="up-year" inputMode="numeric" maxLength={4} value={d.examYear} onChange={(e) => set("examYear", e.target.value.replace(/\D/g, ""))} className={cn(FIELD, !yearOk && d.examYear && "!border-red-500/60")} />
              </Field>
            </div>

            <Field
              label="Title"
              htmlFor="up-title"
              aside={
                titleTouched && d.courseCode ? (
                  <button type="button" onClick={() => setTitleTouched(false)} className="inline-flex items-center gap-1 text-xs font-bold text-accent-ink hover:underline">
                    <Sparkles className="h-3 w-3" /> Auto title
                  </button>
                ) : null
              }
            >
              <input
                id="up-title"
                value={d.title}
                maxLength={200}
                onChange={(e) => {
                  setTitleTouched(true);
                  set("title", e.target.value);
                }}
                placeholder="e.g. Winter Semester FAT Question Paper"
                className={FIELD}
              />
            </Field>

            <Field label="Link to Document (Google Drive, Dropbox, etc.)" htmlFor="up-link">
              <div className="group relative">
                <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted group-focus-within:text-accent-ink" />
                <input id="up-link" type="url" inputMode="url" value={d.fileUrl} onChange={(e) => set("fileUrl", e.target.value)} placeholder="https://drive.google.com/…" className={cn(FIELD, "pl-10", link && !link.ok && "!border-red-500/60")} />
              </div>
              <AnimatePresence mode="wait">
                {link && (
                  <motion.p
                    key={link.message}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className={cn("mt-1.5 px-1 text-xs font-semibold", link.tone === "ok" ? "text-emerald-600 dark:text-emerald-400" : link.tone === "warn" ? "text-amber-600 dark:text-amber-400" : "text-red-600 dark:text-red-400")}
                  >
                    {link.message}
                  </motion.p>
                )}
              </AnimatePresence>
            </Field>

            <div className="flex gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <p>
                <b>Important:</b> Please ensure the link is set to “Anyone with the link can view” before submitting. Your paper will be reviewed by an admin before being published to the Q-Bank.
              </p>
            </div>

            <motion.button whileTap={{ scale: 0.97 }} type="submit" disabled={!valid || status === "sending"} className={cn(PRIMARY_BUTTON, "w-full py-3.5 text-base")}>
              {status === "sending" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Submitting…
                </>
              ) : user ? (
                <>
                  <UploadCloud className="h-4 w-4" /> Submit Paper
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" /> Sign in with Amaze ID & submit
                </>
              )}
            </motion.button>
            {!user && (
              <p className="-mt-2 text-center text-xs text-text-muted">
                Your form is kept while you sign in. Sign-in not working?{" "}
                <a href="https://amazecc.com" target="_blank" rel="noopener noreferrer" className="font-bold text-accent-ink hover:underline">
                  Upload on AmazeCC
                </a>
              </p>
            )}
          </motion.form>
        )}
      </AnimatePresence>
    </BottomSheet>
  );
}

function Field({ label, htmlFor, aside, children }: { label: string; htmlFor: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={htmlFor} className={FIELD_LABEL}>
          {label}
        </label>
        {aside && <div className="mb-2">{aside}</div>}
      </div>
      {children}
    </div>
  );
}

/** Check mark that draws itself in. */
function SuccessMark() {
  return (
    <motion.div initial={{ scale: 0.4, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 14 }} className="relative flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/15">
      <motion.span className="absolute inset-0 rounded-full border-2 border-emerald-500/40" initial={{ scale: 1, opacity: 1 }} animate={{ scale: 1.6, opacity: 0 }} transition={{ duration: 1.1, repeat: 1, ease: "easeOut" }} />
      <svg viewBox="0 0 24 24" className="h-10 w-10 text-emerald-500" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
        <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 0.15, ease: "easeOut" }} />
      </svg>
    </motion.div>
  );
}
