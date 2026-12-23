import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, ExternalLink, FileText, Share2, Star } from "lucide-react";
import Practice from "./Practice";
import { getPapers, getQuestions } from "./api";
import type { QBankPaper, QBankQuestion } from "./types";
import { answersKey, type Answers, useStored } from "./store";
import { Badge, ChipTabs, cn, EmptyPanel, ErrorBanner, ICON_WELL, IconButton, LIST_SHELL, ListSkeleton, MICRO_LABEL, PageShell, SegmentedControl, TONE, toneForType } from "./ui";

type Tab = "papers" | "questions";

/** Cache per session so going back and forth between courses is instant. */
const cache = new Map<string, { papers: QBankPaper[]; questions: QBankQuestion[] }>();

export default function Course({
  code,
  subtitle,
  onBack,
  starred,
  onToggleStar,
  bookmarks,
  onToggleBookmark,
  toast,
}: {
  code: string;
  subtitle?: string;
  onBack: () => void;
  starred: boolean;
  onToggleStar: () => void;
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

  return (
    <PageShell
      eyebrow="Question Bank"
      title={code}
      subtitle={data ? `${papers.length} paper${papers.length === 1 ? "" : "s"} · ${questions.length} question${questions.length === 1 ? "" : "s"}` : subtitle}
      onBack={onBack}
      actions={
        <>
          <IconButton label={starred ? "Unstar course" : "Star course"} onClick={onToggleStar} active={starred}>
            <Star className={starred ? "fill-amber-400 text-amber-400" : ""} />
          </IconButton>
          <IconButton label="Share" onClick={share}>
            <Share2 />
          </IconButton>
        </>
      }
    >
      <SegmentedControl
        className="max-w-md"
        value={tab}
        onChange={setTab}
        options={[
          { value: "papers", label: <><FileText className="h-3.5 w-3.5" /> Papers {data && `(${papers.length})`}</> },
          { value: "questions", label: <><BookOpen className="h-3.5 w-3.5" /> Practice {data && `(${questions.length})`}</> },
        ]}
      />

      {error && <ErrorBanner title="Couldn't load this course" message={error} onRetry={load} />}

      {loading ? (
        <ListSkeleton rows={4} />
      ) : !data ? null : tab === "papers" ? (
        <Papers papers={papers} />
      ) : (
        <Practice questions={questions} answers={answers} setAnswers={setAnswers} bookmarks={bookmarks} onToggleBookmark={(q) => onToggleBookmark({ ...q, course_code: code } as QBankQuestion)} paperTitles={paperTitles} />
      )}
    </PageShell>
  );
}

function Papers({ papers }: { papers: QBankPaper[] }) {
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
    return <EmptyPanel icon={<FileText className="h-6 w-6" />} title="No papers yet for this course" description="Papers are uploaded and moderated through the AmazeCC app." />;
  }

  return (
    <div className="space-y-5">
      {types.length > 1 && (
        <ChipTabs value={type} onChange={setType} options={[{ value: "all", label: "All" }, ...types.map((t) => ({ value: t, label: `${t} · ${papers.filter((p) => p.source_type === t).length}` }))]} />
      )}
      {groups.map(([year, list]) => (
        <section key={year} className="space-y-2.5">
          <p className={cn(MICRO_LABEL, "px-1")}>{year}</p>
          <div className={LIST_SHELL}>
            {list.map((p) => (
              <a
                key={p.source_id}
                href={p.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent dark:hover:bg-surface-hover/40"
              >
                <div className={cn(ICON_WELL, TONE[toneForType(p.source_type)])}>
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
                <ExternalLink className="h-4 w-4 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
