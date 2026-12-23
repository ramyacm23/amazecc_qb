import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  ChevronRight,
  FileText,
  GraduationCap,
  Moon,
  RefreshCcw,
  Search,
  Sun,
} from "lucide-react";
import ExamQuestion from "./ExamQuestion";
import { getCourses, getPapers, getQuestions } from "./api";
import type { QBankCourse, QBankPaper, QBankQuestion } from "./types";

type DetailTab = "papers" | "questions";
type TypeFilter = "all" | "MCQ" | "other";

/** `?course=CODE` makes a course page linkable and keeps the browser back button working. */
const courseFromUrl = () => new URLSearchParams(location.search).get("course");

function setCourseInUrl(code: string | null) {
  const url = new URL(location.href);
  if (code) url.searchParams.set("course", code);
  else url.searchParams.delete("course");
  history.pushState(null, "", url);
}

export default function App() {
  const [courses, setCourses] = useState<QBankCourse[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesError, setCoursesError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [selected, setSelected] = useState<string | null>(courseFromUrl);
  const [papers, setPapers] = useState<QBankPaper[]>([]);
  const [questions, setQuestions] = useState<QBankQuestion[]>([]);
  const [tab, setTab] = useState<DetailTab>("papers");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [questionSearch, setQuestionSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCourses = useCallback(() => {
    setCoursesLoading(true);
    setCoursesError(null);
    getCourses()
      .then(setCourses)
      .catch((e: unknown) => setCoursesError(e instanceof Error ? e.message : "Failed to load courses"))
      .finally(() => setCoursesLoading(false));
  }, []);

  useEffect(loadCourses, [loadCourses]);

  const loadCourse = useCallback(async (code: string) => {
    setLoading(true);
    setError(null);
    try {
      const [p, q] = await Promise.all([getPapers(code), getQuestions(code)]);
      setPapers(p);
      setQuestions(q);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load QBank data");
      setPapers([]);
      setQuestions([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (selected) void loadCourse(selected);
  }, [selected, loadCourse]);

  useEffect(() => {
    const onPop = () => setSelected(courseFromUrl());
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);

  const openCourse = (code: string) => {
    setCourseInUrl(code);
    setTab("papers");
    setTypeFilter("all");
    setQuestionSearch("");
    setPapers([]);
    setQuestions([]);
    setSelected(code);
    scrollTo({ top: 0 });
  };

  const closeCourse = () => {
    setCourseInUrl(null);
    setSelected(null);
  };

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter((c) => c.code.toLowerCase().includes(q) || c.papers.some((t) => t.toLowerCase().includes(q)));
  }, [courses, search]);

  const filteredQuestions = useMemo(() => {
    const q = questionSearch.trim().toLowerCase();
    return questions.filter((x) => {
      if (typeFilter === "MCQ" && x.question_type !== "MCQ") return false;
      if (typeFilter === "other" && x.question_type === "MCQ") return false;
      if (!q) return true;
      return (x.question_text ?? "").toLowerCase().includes(q) || (x.topic_name ?? "").toLowerCase().includes(q);
    });
  }, [questions, typeFilter, questionSearch]);

  const mcqCount = questions.filter((q) => q.question_type === "MCQ").length;

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-4 pb-16 pt-6 sm:px-6">
      <TopBar />

      {!selected ? (
        <main className="space-y-5">
          <PageHeader eyebrow="Tools · Question Bank" title="Question Bank" subtitle="Past papers and extracted questions, by course." />

          <SearchField value={search} onChange={setSearch} placeholder="Search by course code or paper title..." icon={<GraduationCap className="h-4 w-4" />} />

          <div className="flex items-baseline justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500">Courses</h2>
            {!coursesLoading && <span className="text-xs font-semibold text-zinc-400">{filteredCourses.length}</span>}
          </div>

          {coursesError ? (
            <ErrorBox title="Failed to load courses" message={coursesError} onRetry={loadCourses} />
          ) : coursesLoading ? (
            <Skeleton rows={6} grid />
          ) : filteredCourses.length === 0 ? (
            <Empty icon={<GraduationCap className="h-7 w-7" />} title="No courses found" description="Try a different course code." />
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredCourses.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => openCourse(c.code)}
                  className="rounded-2xl border border-zinc-200 bg-white p-4 text-left transition-colors hover:border-sky-500/40 active:scale-[0.99] dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-black text-zinc-900 dark:text-white">{c.code}</p>
                      <p className="mt-1 line-clamp-2 text-sm font-medium text-zinc-500 dark:text-zinc-400">{c.papers.join(" · ") || "—"}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400" />
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    <Badge>
                      {c.papers.length} paper{c.papers.length === 1 ? "" : "s"}
                    </Badge>
                  </div>
                </button>
              ))}
            </div>
          )}
        </main>
      ) : (
        <main className="space-y-5">
          <PageHeader
            eyebrow="Question Bank"
            title={selected}
            subtitle={courses.find((c) => c.code === selected)?.papers.join(" · ")}
            onBack={closeCourse}
          />

          <div className="flex max-w-md rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900">
            {(["papers", "questions"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold capitalize transition-colors ${
                  tab === t ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-white" : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
                }`}
              >
                {t} ({t === "papers" ? papers.length : questions.length})
              </button>
            ))}
          </div>

          {error && <ErrorBox title="Failed to load QBank data" message={error} onRetry={() => void loadCourse(selected)} />}

          {loading ? (
            <Skeleton rows={3} />
          ) : tab === "papers" ? (
            papers.length === 0 ? (
              !error && <Empty icon={<FileText className="h-7 w-7" />} title="No papers yet for this course" description="Papers can be uploaded from the AmazeCC app." />
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {papers.map((p) => (
                  <a
                    key={p.source_id}
                    href={p.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-2xl border border-zinc-200 bg-white p-4 transition-colors hover:border-sky-500/40 dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="truncate text-sm font-bold text-zinc-900 dark:text-white">{p.title}</h4>
                        <p className="text-xs text-zinc-500">
                          {p.source_type} • {p.exam_semester} {p.exam_year}
                        </p>
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            )
          ) : questions.length === 0 ? (
            !error && (
              <Empty icon={<BookOpen className="h-7 w-7" />} title="No extracted questions found" description="Questions appear here once an admin approves the OCR results." />
            )
          ) : (
            <>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex gap-1.5">
                  {(
                    [
                      ["all", `All (${questions.length})`],
                      ["MCQ", `MCQ (${mcqCount})`],
                      ["other", `Descriptive (${questions.length - mcqCount})`],
                    ] as const
                  ).map(([v, label]) => (
                    <button
                      key={v}
                      onClick={() => setTypeFilter(v)}
                      className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        typeFilter === v
                          ? "border-sky-500 bg-sky-500 text-white"
                          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="grow">
                  <SearchField value={questionSearch} onChange={setQuestionSearch} placeholder="Search questions or topics..." icon={<Search className="h-4 w-4" />} />
                </div>
              </div>
              {filteredQuestions.length === 0 ? (
                <Empty icon={<Search className="h-7 w-7" />} title="No matching questions" description="Clear the filter or search to see more." />
              ) : (
                <div className="space-y-4">
                  {filteredQuestions.map((q, idx) => (
                    <ExamQuestion key={q.question_id || idx} question={q} index={idx} />
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      )}

      <footer className="mt-16 text-center text-xs text-zinc-400">
        Data from the <a className="underline hover:text-zinc-600" href="https://amazecc.com" target="_blank" rel="noopener noreferrer">AmazeCC</a> community question bank.
      </footer>
    </div>
  );
}

/* ─── Small UI pieces ─── */

function TopBar() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    localStorage.theme = next ? "dark" : "light";
    setDark(next);
  };
  return (
    <div className="mb-6 flex justify-end">
      <button
        onClick={toggle}
        aria-label="Toggle theme"
        className="rounded-xl border border-zinc-200 bg-white p-2 text-zinc-500 hover:text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:text-zinc-200"
      >
        {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>
    </div>
  );
}

function PageHeader({ eyebrow, title, subtitle, onBack }: { eyebrow: string; title: string; subtitle?: string; onBack?: () => void }) {
  return (
    <div className="flex items-start gap-3">
      {onBack && (
        <button
          onClick={onBack}
          aria-label="Back"
          className="mt-1 rounded-xl border border-zinc-200 bg-white p-2 text-zinc-500 hover:text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:text-zinc-200"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
      )}
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">{eyebrow}</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 line-clamp-2 text-sm text-zinc-500 dark:text-zinc-400">{subtitle}</p>}
      </div>
    </div>
  );
}

function SearchField({ value, onChange, placeholder, icon }: { value: string; onChange: (v: string) => void; placeholder: string; icon: React.ReactNode }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400">{icon}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none placeholder:text-zinc-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-zinc-800 dark:bg-zinc-900"
      />
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">{children}</span>;
}

function Empty({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-zinc-300 px-6 py-12 text-center dark:border-zinc-700">
      <div className="text-zinc-400">{icon}</div>
      <h3 className="mt-3 text-sm font-bold">{title}</h3>
      <p className="mt-1 text-sm text-zinc-500">{description}</p>
    </div>
  );
}

function ErrorBox({ title, message, onRetry }: { title: string; message: string; onRetry: () => void }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-red-700 dark:text-red-300">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0">
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="mt-1 break-words text-sm">{message}</p>
        <button onClick={onRetry} className="mt-3 flex min-h-11 items-center gap-1 text-xs font-bold hover:underline">
          <RefreshCcw className="h-3 w-3" /> Retry
        </button>
      </div>
    </div>
  );
}

function Skeleton({ rows, grid }: { rows: number; grid?: boolean }) {
  return (
    <div className={grid ? "grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3" : "space-y-3"}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
      ))}
    </div>
  );
}
