import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig, useScroll, useTransform } from "framer-motion";
import { BookOpenText, Settings2 } from "lucide-react";
import Home, { mergeCourses, UploadButton } from "./Home";
import Course from "./Course";
import Saved from "./Saved";
import Appearance from "./Appearance";
import Upload from "./Upload";
import MyCourses from "./MyCourses";
import { getCourses } from "./api";
import { type AmazeUser, completeSignInFromUrl, getUser, signIn, signOut } from "./auth";
import { courseTitle } from "./catalogue";
import type { QBankCourse, QBankQuestion } from "./types";
import {
  applyAppearance,
  BOOKMARKS_KEY,
  type CourseStatus,
  MY_COURSES_KEY,
  type PaletteKey,
  RECENT_KEY,
  STARRED_KEY,
  type Submission,
  SUBMISSIONS_KEY,
  type ThemeMode,
  useStored,
} from "./store";
import { IconButton, PageShell, Toast } from "./ui";

type Route = { view: "home" } | { view: "course"; code: string } | { view: "saved" };

function readRoute(): Route {
  const p = new URLSearchParams(location.search);
  const code = p.get("course");
  if (code) return { view: "course", code };
  if (p.get("view") === "saved") return { view: "saved" };
  return { view: "home" };
}

function writeRoute(r: Route) {
  const url = new URL(location.href);
  url.search = "";
  if (r.view === "course") url.searchParams.set("course", r.code);
  if (r.view === "saved") url.searchParams.set("view", "saved");
  history.pushState({ inApp: true }, "", url);
}

const PAGE = {
  initial: { opacity: 0, y: 14, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring", stiffness: 260, damping: 30 } },
  exit: { opacity: 0, y: -8, filter: "blur(2px)", transition: { duration: 0.14 } },
} as const;

export default function App() {
  const [route, setRoute] = useState<Route>(readRoute);
  const [courses, setCourses] = useState<QBankCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [starred, setStarred] = useStored<string[]>(STARRED_KEY, []);
  const [recent, setRecent] = useStored<string[]>(RECENT_KEY, []);
  const [bookmarks, setBookmarks] = useStored<Record<string, QBankQuestion>>(BOOKMARKS_KEY, {});
  const [myCourses, setMyCourses] = useStored<Record<string, CourseStatus>>(MY_COURSES_KEY, {});
  const [submissions, setSubmissions] = useStored<Submission[]>(SUBMISSIONS_KEY, []);
  const [mode, setMode] = useStored<ThemeMode>("qb:theme", "system");
  const [palette, setPalette] = useStored<PaletteKey>("qb:palette", "default");
  const [user, setUser] = useState<AmazeUser | null>(getUser);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [coursesOpen, setCoursesOpen] = useState(false);
  const [upload, setUpload] = useState<{ open: boolean; course?: string }>({ open: false });

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number>(0);
  const toast = useCallback((m: string) => {
    setToastMsg(m);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2000);
  }, []);

  // Finish an Amaze ID redirect, then put the URL back to where sign-in started.
  useEffect(() => {
    void completeSignInFromUrl().then((r) => {
      if (!r) return;
      history.replaceState(null, "", `${location.pathname}${r.returnTo}`);
      setRoute(readRoute());
      if (r.ok) {
        setUser(getUser());
        toast("Signed in with Amaze ID");
      } else toast(r.error ?? "Sign-in failed");
    });
  }, [toast]);

  // `?upload=1` reopens the upload sheet (used to come back from sign-in).
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    if (p.get("upload") === "1" && !p.has("code")) {
      p.delete("upload");
      history.replaceState(history.state, "", `${location.pathname}${p.size ? `?${p}` : ""}`);
      setUpload({ open: true, course: p.get("course") ?? undefined });
    }
  }, [route]);

  useEffect(() => {
    applyAppearance(mode, palette);
    if (mode !== "system") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const on = () => applyAppearance(mode, palette);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [mode, palette]);

  const loadCourses = useCallback(() => {
    setLoading(true);
    setError(null);
    getCourses()
      .then(setCourses)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Failed to load courses"))
      .finally(() => setLoading(false));
  }, []);
  useEffect(loadCourses, [loadCourses]);

  useEffect(() => {
    const onPop = () => setRoute(readRoute());
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    document.title = route.view === "course" ? `${route.code} · ${courseTitle(route.code) ?? "Question Bank"}` : route.view === "saved" ? "Saved · Question Bank" : "Question Bank";
  }, [route]);

  const display = useMemo(() => mergeCourses(courses, myCourses), [courses, myCourses]);
  const pickerOptions = useMemo(
    () => [
      ...Object.entries(myCourses).map(([code, s]) => ({ code, hint: s === "current" ? "Current" : "Done" })),
      ...courses.map((c) => ({ code: c.code, hint: `${c.papers.length} paper${c.papers.length === 1 ? "" : "s"}` })),
    ],
    [myCourses, courses],
  );

  const go = (r: Route) => {
    writeRoute(r);
    setRoute(r);
    scrollTo({ top: 0 });
    if (r.view === "course") setRecent((prev) => [r.code, ...prev.filter((c) => c !== r.code)].slice(0, 12));
  };
  // Real back when we navigated here in-app; a deep link goes home instead of leaving the site.
  const back = () => (history.state?.inApp ? history.back() : go({ view: "home" }));

  const toggleStar = (code: string) => {
    const on = !starred.includes(code);
    setStarred((s) => (on ? [code, ...s] : s.filter((c) => c !== code)));
    toast(on ? `Starred ${code}` : `Removed ${code} from starred`);
  };

  const setCourseStatus = useCallback(
    (code: string, s: CourseStatus | null) =>
      setMyCourses((m) => {
        const next = { ...m };
        if (s) next[code] = s;
        else delete next[code];
        return next;
      }),
    [setMyCourses],
  );

  const toggleBookmark = useCallback(
    (q: QBankQuestion) =>
      setBookmarks((b) => {
        const next = { ...b };
        if (next[q.question_id]) delete next[q.question_id];
        else next[q.question_id] = q;
        return next;
      }),
    [setBookmarks],
  );

  const openUpload = (course?: string) => setUpload({ open: true, course });

  // Header gains a hairline and blur only once the page has scrolled.
  const { scrollY } = useScroll();
  const headerBorder = useTransform(scrollY, [0, 24], ["rgba(0,0,0,0)", "var(--border-muted)"]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-dvh overflow-x-clip">
        <div aria-hidden className="page-glow pointer-events-none absolute inset-x-0 top-0 h-[420px]" />

        <motion.header style={{ borderColor: headerBorder }} className="sticky top-0 z-30 border-b bg-background/75 backdrop-blur-xl">
          <div className="px-4 sm:px-6">
            <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-1">
              <motion.button whileTap={{ scale: 0.95 }} type="button" onClick={() => go({ view: "home" })} className="flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                <motion.span whileHover={{ rotate: -8, scale: 1.06 }} className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent text-white shadow-[0_6px_16px_-6px_var(--theme-accent)]">
                  <BookOpenText className="h-4 w-4" />
                </motion.span>
                <span className="font-outfit text-base font-black tracking-tight text-text-heading">Question Bank</span>
              </motion.button>
              <div className="flex items-center gap-2">
                {user && <span className="hidden max-w-[160px] truncate text-xs font-bold text-text-muted sm:block">{user.name || user.email}</span>}
                <IconButton label="Settings" onClick={() => setSettingsOpen(true)}>
                  <Settings2 />
                </IconButton>
              </div>
            </div>
          </div>
        </motion.header>

        <main className="relative px-4 pb-24 sm:px-6">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={route.view === "course" ? `course:${route.code}` : route.view} {...PAGE}>
              {route.view === "course" ? (
                <Course
                  code={route.code}
                  onBack={back}
                  starred={starred.includes(route.code)}
                  onToggleStar={() => toggleStar(route.code)}
                  status={myCourses[route.code]}
                  onSetStatus={(s) => setCourseStatus(route.code, s)}
                  onUpload={() => openUpload(route.code)}
                  bookmarks={bookmarks}
                  onToggleBookmark={toggleBookmark}
                  toast={toast}
                />
              ) : route.view === "saved" ? (
                <Saved bookmarks={bookmarks} onToggleBookmark={toggleBookmark} onBack={back} />
              ) : (
                <PageShell eyebrow="Tools · Question Bank" title="Question Bank" subtitle="Past papers and extracted questions, by course." actions={<UploadButton compact onClick={() => openUpload()} />}>
                  <Home
                    courses={display}
                    loading={loading}
                    error={error}
                    onRetry={loadCourses}
                    onOpen={(code) => go({ view: "course", code })}
                    onOpenSaved={() => go({ view: "saved" })}
                    onManageCourses={() => setCoursesOpen(true)}
                    onUpload={() => openUpload()}
                    starred={starred}
                    recent={recent}
                    savedCount={Object.keys(bookmarks).length}
                    hasMyCourses={Object.keys(myCourses).length > 0}
                  />
                </PageShell>
              )}
            </motion.div>
          </AnimatePresence>

          <footer className="mx-auto mt-20 max-w-4xl text-center text-xs text-text-muted">
            Community question bank data from{" "}
            <a className="font-bold underline-offset-2 hover:text-text-heading hover:underline" href="https://amazecc.com" target="_blank" rel="noopener noreferrer">
              AmazeCC
            </a>
            . Progress, bookmarks and your course list stay on this device.
          </footer>
        </main>

        <Upload
          open={upload.open}
          onClose={() => setUpload({ open: false })}
          defaultCourse={upload.course}
          preferred={pickerOptions}
          user={user}
          onSubmitted={(s) => {
            setSubmissions((list) => [s, ...list].slice(0, 50));
            toast("Paper submitted for review");
          }}
        />
        <MyCourses open={coursesOpen} onClose={() => setCoursesOpen(false)} myCourses={myCourses} setStatus={setCourseStatus} community={pickerOptions} />
        <Appearance
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          mode={mode}
          setMode={setMode}
          palette={palette}
          setPalette={setPalette}
          user={user}
          onSignIn={() => void signIn()}
          onSignOut={async () => {
            await signOut();
            setUser(null);
            toast("Signed out");
          }}
          submissions={submissions}
        />
        <Toast message={toastMsg} />
      </div>
    </MotionConfig>
  );
}
