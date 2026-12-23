import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, ExternalLink, FileText, Share2, Star, UploadCloud } from "lucide-react";
import Practice from "./Practice";
import { UploadButton } from "./Home";
import { getPapers, getQuestions } from "./api";
import { courseTitle } from "./catalogue";
import type { QBankPaper, QBankQuestion } from "./types";
import { answersKey, type Answers, type CourseStatus, useStored } from "./store";
import { Badge, ChipTabs, cn, EmptyPanel, ErrorBanner, ICON_WELL, IconButton, LIST_SHELL, ListSkeleton, MICRO_LABEL, PageShell, SegmentedControl, SOFT_SPRING, TONE, toneForType } from "./ui";

type Tab = "papers" | "questions";
type Mine = "none" | CourseStatus;

/** Cache per session so going back and forth between courses is instant. */
const cache = new Map<string, { papers: QBankPaper[]; questions: QBankQuestion[] }>();

export default function Course({
  code,
  onBack,
  starred,
  onToggleStar,
  status,
  onSetStatus,
  onUpload,
  bookmarks,
  onToggleBookmark,
  toast,
}: {
  code: string;
  onBack: () => void;
  starred: boolean;
  onToggleStar: () => void;
  status?: CourseStatus;
  onSetStatus: (s: CourseStatus | null) => void;
  onUpload: () => void;
  bookmarks: Record<string, unknown>;
  onToggleBookmark: (q: QBankQuestion) => void;
  toast: (m: string) => void;
}) {
  const [data, setData] = useState(() => cache.get(code) ?? null);
  const [loading, setLoading] = useState(!cache.has(code));
  const [error, setError] = useState<string | null>(null);
  const [storedTab, setStoredTab] = useStored<Tab>("qb:lastTab", "papers");
  const [tab, setTabState] = useState<Tab>(() => {
    const t = new URLSearchParams(location.search).get("tab");
    return t === "practice" ? "questions" : t === "papers" ? "papers" : storedTab;
  });
  const setTab = (t: Tab) => {
    setTabState(t);
    setStoredTab(t);
    const url = new URL(location.href);
    url.searchParams.set("tab", t === "questions" ? "practice" : "papers");
    history.replaceState(history.state, "", url);
  };
  const [answers, setAnswers] = useStored<Answers>(answersKey(code), {});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [papers, questions] = await Promise.all([getPapers(code), getQuestions(code)]);
      const next = { papers, questions };
      cache.set(code, next);
      setData(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    }
    setLoading(false);
  }, [code]);

  useEffect(() => {
    if (!cache.has(code)) void load();
  }, [code, load]);

  const papers = data?.papers ?? [];
  const questions = data?.questions ?? [];
  const paperTitles = useMemo(() => new Map(papers.map((p) => [p.source_id, p.title])), [papers]);

  // Land on the tab that has content.
  useEffect(() => {
    if (!data) return;
    if (tab === "questions" && data.questions.length === 0 && data.papers.length > 0) setTab("papers");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const share = async () => {
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({ title: `${code} · Question Bank`, url });
      else {
        await navigator.clipboard.writeText(url);
        toast("Link copied");
      }
    } catch {
      /* dismissed */
    }
  };

  const mine: Mine = status ?? "none";
  const setMine = (m: Mine) => {
    onSetStatus(m === "none" ? null : m);
    toast(m === "none" ? `Removed ${code} from your courses` : m === "current" ? `${code} added to this semester` : `${code} marked completed`);
  };

  return (
    <PageShell
      eyebrow={<span className="font-mono font-black tracking-wide">{code}</span>}
      title={courseTitle(code) ?? code}
      subtitle={data ? `${papers.length} paper${papers.length === 1 ? "" : "s"} · ${questions.length} question${questions.length === 1 ? "" : "s"}` : "Loading…"}
      onBack={onBack}
      actions={
        <>
          <IconButton label="Upload a paper for this course" onClick={onUpload}>
            <UploadCloud />
          </IconButton>
          <IconButton label={starred ? "Unstar course" : "Star course"} onClick={onToggleStar} active={starred}>
            <motion.span key={String(starred)} initial={{ scale: 0.4, rotate: -60 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 500, damping: 15 }} className="flex">
              <Star className={starred ? "fill-amber-400 text-amber-400" : ""} />
            </motion.span>
          </IconButton>
          <IconButton label="Share" onClick={share}>
            <Share2 />
          </IconButton>
        </>
      }
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedControl
          className="w-full sm:max-w-sm"
          value={tab}
          onChange={setTab}
          options={[
            { value: "papers", label: <><FileText className="h-3.5 w-3.5" /> Papers {data && `(${papers.length})`}</> },
            { value: "questions", label: <><BookOpen className="h-3.5 w-3.5" /> Questions {data && `(${questions.length})`}</> },
          ]}
        />
        <div className="flex items-center gap-2">
          <span className={cn(MICRO_LABEL, "shrink-0")}>My course</span>
          <SegmentedControl
            className="flex-1 sm:w-[280px] sm:flex-none"
            value={mine}
            onChange={setMine}
            options={[
              { value: "none", label: "—" },
              { value: "current", label: "Current" },
              { value: "completed", label: "Completed" },
            ]}
          />
        </div>
      </div>

      {error && <ErrorBanner title="Couldn't load this course" message={error} onRetry={load} />}

      {loading ? (
        <ListSkeleton rows={4} />
      ) : !data ? null : (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} initial={{ opacity: 0, x: tab === "papers" ? -16 : 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: tab === "papers" ? 16 : -16 }} transition={{ duration: 0.18 }}>
            {tab === "papers" ? (
              <Papers papers={papers} onUpload={onUpload} />
            ) : (
              <Practice
                questions={questions}
                answers={answers}
                setAnswers={setAnswers}
                bookmarks={bookmarks}
                onToggleBookmark={(q) => onToggleBookmark({ ...q, course_code: code } as QBankQuestion)}
                paperTitles={paperTitles}
              />
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </PageShell>
  );
}

function Papers({ papers, onUpload }: { papers: QBankPaper[]; onUpload: () => void }) {
  const [type, setType] = useState("all");
  const types = useMemo(() => [...new Set(papers.map((p) => p.source_type).filter(Boolean))].sort(), [papers]);

  const groups = useMemo(() => {
    const list = papers.filter((p) => type === "all" || p.source_type === type);
    const byYear = new Map<string, QBankPaper[]>();
    for (const p of list) {
      const y = String(p.exam_year ?? "Other");
      if (!byYear.has(y)) byYear.set(y, []);
      byYear.get(y)!.push(p);
    }
    return [...byYear].sort(([a], [b]) => b.localeCompare(a));
  }, [papers, type]);

  if (papers.length === 0) {
    return <EmptyPanel icon={<FileText className="h-6 w-6" />} title="No papers yet for this course" description="Be the first to upload one." action={<UploadButton onClick={onUpload} />} />;
  }

  let row = 0;
  return (
    <div className="space-y-5">
      {types.length > 1 && <ChipTabs value={type} onChange={setType} options={[{ value: "all", label: "All" }, ...types.map((t) => ({ value: t, label: `${t} · ${papers.filter((p) => p.source_type === t).length}` }))]} />}
      {groups.map(([year, list]) => (
        <section key={year} className="space-y-2.5">
          <p className={cn(MICRO_LABEL, "px-1")}>{year}</p>
          <div className={LIST_SHELL}>
            {list.map((p) => (
              <motion.a
                key={p.source_id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...SOFT_SPRING, delay: row++ * 0.035 }}
                href={p.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent dark:hover:bg-surface-hover/40"
              >
                <div className={cn(ICON_WELL, "transition-transform group-hover:scale-110 group-hover:-rotate-6", TONE[toneForType(p.source_type)])}>
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="truncate text-sm font-bold text-text-heading">{p.title}</h4>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <Badge tone={toneForType(p.source_type)}>{p.source_type}</Badge>
                    <span className="text-xs text-text-muted">
                      {p.exam_semester} {p.exam_year}
                    </span>
                  </div>
                </div>
                <ExternalLink className="h-4 w-4 shrink-0 text-text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent-ink" />
              </motion.a>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
