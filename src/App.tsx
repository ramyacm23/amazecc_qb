import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpenText, Palette } from "lucide-react";
import Home from "./Home";
import Course from "./Course";
import Saved from "./Saved";
import Appearance from "./Appearance";
import { getCourses } from "./api";
import type { QBankCourse, QBankQuestion } from "./types";
import { applyAppearance, BOOKMARKS_KEY, type PaletteKey, RECENT_KEY, STARRED_KEY, type ThemeMode, useStored } from "./store";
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

export default function App() {
  const [route, setRoute] = useState<Route>(readRoute);
  const [courses, setCourses] = useState<QBankCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [starred, setStarred] = useStored<string[]>(STARRED_KEY, []);
  const [recent, setRecent] = useStored<string[]>(RECENT_KEY, []);
  const [bookmarks, setBookmarks] = useStored<Record<string, QBankQuestion>>(BOOKMARKS_KEY, {});
  const [mode, setMode] = useStored<ThemeMode>("qb:theme", "system");
  const [palette, setPalette] = useStored<PaletteKey>("qb:palette", "default");
  const [sheet, setSheet] = useState(false);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number>(0);
  const toast = useCallback((m: string) => {
    setToastMsg(m);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 1800);
  }, []);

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
    document.title = route.view === "course" ? `${route.code} · Question Bank` : route.view === "saved" ? "Saved · Question Bank" : "Question Bank";
  }, [route]);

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

  const courseSubtitle = route.view === "course" ? courses.find((c) => c.code === route.code)?.papers.join(" · ") : undefined;

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-border-muted bg-background/80 backdrop-blur-md">
      <div className="px-4 sm:px-6">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-1">
          <button type="button" onClick={() => go({ view: "home" })} className="flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent text-white shadow-xs">
              <BookOpenText className="h-4 w-4" />
            </span>
            <span className="font-outfit text-base font-black tracking-tight text-text-heading">Question Bank</span>
          </button>
          <IconButton label="Appearance" onClick={() => setSheet(true)}>
            <Palette />
          </IconButton>
        </div>
      </div>
      </header>

      <main className="px-4 pb-20 sm:px-6">
        {route.view === "course" ? (
          <Course
            key={route.code}
            code={route.code}
            subtitle={courseSubtitle}
            onBack={back}
            starred={starred.includes(route.code)}
            onToggleStar={() => toggleStar(route.code)}
            bookmarks={bookmarks}
            onToggleBookmark={toggleBookmark}
            toast={toast}
          />
        ) : route.view === "saved" ? (
          <Saved bookmarks={bookmarks} onToggleBookmark={toggleBookmark} onBack={back} />
        ) : (
          <PageShell eyebrow="Tools · Question Bank" title="Question Bank" subtitle="Previous years CAT & FAT papers and extracted questions, by course.">
            <Home
              courses={courses}
              loading={loading}
              error={error}
              onRetry={loadCourses}
              onOpen={(code) => go({ view: "course", code })}
              onOpenSaved={() => go({ view: "saved" })}
              starred={starred}
              recent={recent}
              savedCount={Object.keys(bookmarks).length}
            />
          </PageShell>
        )}

        <footer className="mx-auto mt-16 max-w-4xl text-center text-xs text-text-muted">
          Community question bank data from{" "}
          <a className="font-bold underline-offset-2 hover:text-text-heading hover:underline" href="https://amazecc.com" target="_blank" rel="noopener noreferrer">
            AmazeCC
          </a>
          . Progress and bookmarks stay on this device.
        </footer>
      </main>

      <Appearance open={sheet} onClose={() => setSheet(false)} mode={mode} setMode={setMode} palette={palette} setPalette={setPalette} />
      <Toast message={toastMsg} />
    </div>
  );
}
