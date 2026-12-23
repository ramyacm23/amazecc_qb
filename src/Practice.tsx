import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, BookOpen, Eye, EyeOff, PlayCircle, RotateCcw, Search, Shuffle, Target, Trophy, X } from "lucide-react";
import ExamQuestion, { isCorrectOption, isMcq } from "./ExamQuestion";
import type { QBankQuestion } from "./types";
import { type Answers, REVEALED } from "./store";
import { ChipTabs, cn, EmptyPanel, GHOST_BUTTON, PRIMARY_BUTTON, ProgressBar, SearchField, SOFT_SPRING, TILE_CARD } from "./ui";

type Filter = "all" | "mcq" | "desc" | "todo" | "wrong" | "saved";

interface Props {
  questions: QBankQuestion[];
  answers: Answers;
  setAnswers: (next: Answers | ((prev: Answers) => Answers)) => void;
  bookmarks: Record<string, unknown>;
  onToggleBookmark: (q: QBankQuestion) => void;
  paperTitles: Map<string, string>;
  emptyTitle?: string;
  emptyDescription?: string;
}

export default function Practice({ questions, answers, setAnswers, bookmarks, onToggleBookmark, paperTitles, emptyTitle, emptyDescription }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [paper, setPaper] = useState("all");
  const [topic, setTopic] = useState("all");
  const [search, setSearch] = useState("");
  const [order, setOrder] = useState<string[] | null>(null);
  const [quiz, setQuiz] = useState<QBankQuestion[] | null>(null);

  const onAnswer = useCallback((id: string, v: string) => setAnswers((a) => ({ ...a, [id]: v })), [setAnswers]);
  const onReset = useCallback(
    (id: string) =>
      setAnswers((a) => {
        const next = { ...a };
        delete next[id];
        return next;
      }),
    [setAnswers],
  );

  const mcqs = questions.filter(isMcq);
  const answeredMcq = mcqs.filter((q) => answers[q.question_id]);
  const correct = answeredMcq.filter((q) => isCorrectOption(q, answers[q.question_id])).length;
  const wrong = answeredMcq.length - correct;
  const accuracy = answeredMcq.length ? Math.round((correct / answeredMcq.length) * 100) : 0;

  const papersInSet = useMemo(() => [...new Set(questions.map((q) => q.source_id).filter(Boolean) as string[])], [questions]);
  const topics = useMemo(() => [...new Set(questions.map((q) => q.topic_name?.trim()).filter(Boolean) as string[])].sort(), [questions]);

  // Status filters (unattempted / wrong) read a snapshot taken when the filter
  // changes, so a card doesn't vanish the moment you answer it.
  const [snapshot, setSnapshot] = useState(answers);
  useEffect(() => {
    setSnapshot(answers);
  }, [filter, questions]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    let list = questions.filter((q) => {
      const a = snapshot[q.question_id];
      if (filter === "mcq" && !isMcq(q)) return false;
      if (filter === "desc" && isMcq(q)) return false;
      if (filter === "todo" && a) return false;
      if (filter === "wrong" && !(isMcq(q) && a && !isCorrectOption(q, a))) return false;
      if (filter === "saved" && !bookmarks[q.question_id]) return false;
      if (paper !== "all" && q.source_id !== paper) return false;
      if (topic !== "all" && q.topic_name?.trim() !== topic) return false;
      if (s && !`${q.question_text} ${q.topic_name ?? ""} ${Object.values(q.options ?? {}).join(" ")}`.toLowerCase().includes(s)) return false;
      return true;
    });
    if (order) {
      const rank = new Map(order.map((id, i) => [id, i]));
      list = [...list].sort((a, b) => (rank.get(a.question_id) ?? 0) - (rank.get(b.question_id) ?? 0));
    }
    return list;
  }, [questions, filter, paper, topic, search, order, bookmarks, snapshot]);

  const shuffle = () => {
    const ids = questions.map((q) => q.question_id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setOrder(ids);
  };

  const revealAll = () =>
    setAnswers((a) => {
      const next = { ...a };
      for (const q of filtered) if (!isMcq(q) && q.correct_answer && !next[q.question_id]) next[q.question_id] = REVEALED;
      return next;
    });
  const hideAll = () =>
    setAnswers((a) => Object.fromEntries(Object.entries(a).filter(([, v]) => v !== REVEALED)));
  const anyRevealed = Object.values(answers).includes(REVEALED);

  const resetAll = () => {
    if (confirm("Clear all your answers for this set?")) setAnswers({});
  };

  if (questions.length === 0) {
    return <EmptyPanel icon={<BookOpen className="h-6 w-6" />} title={emptyTitle ?? "No extracted questions yet"} description={emptyDescription ?? "Questions appear here once an admin approves the OCR results. Check the Papers tab for the PDFs."} />;
  }

  if (quiz) {
    return <QuizMode questions={quiz} answers={answers} onAnswer={onAnswer} onReset={onReset} bookmarks={bookmarks} onToggleBookmark={onToggleBookmark} paperTitles={paperTitles} onExit={() => setQuiz(null)} />;
  }

  return (
    <div className="space-y-4">
      {/* Progress */}
      <div className={cn(TILE_CARD, "space-y-4")}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="relative flex h-14 w-14 items-center justify-center">
              <Ring pct={mcqs.length ? (answeredMcq.length / mcqs.length) * 100 : 0} />
              <span className="absolute font-outfit text-sm font-black text-text-heading">{mcqs.length ? `${accuracy}%` : "—"}</span>
            </div>
            <div>
              <p className="font-outfit text-base font-black text-text-heading">{mcqs.length ? "MCQ accuracy" : "Descriptive set"}</p>
              <p className="text-xs font-medium text-text-secondary dark:text-text-muted">
                {mcqs.length ? (
                  <>
                    {answeredMcq.length}/{mcqs.length} attempted · <span className="font-bold text-emerald-600 dark:text-emerald-400">{correct} right</span> · <span className="font-bold text-red-600 dark:text-red-400">{wrong} wrong</span>
                  </>
                ) : (
                  `${questions.length} questions with model answers`
                )}
              </p>
            </div>
          </div>
          <button type="button" className={PRIMARY_BUTTON} onClick={() => setQuiz(filtered.length ? filtered : questions)}>
            <PlayCircle className="h-4 w-4" /> Quiz mode
          </button>
        </div>
        {mcqs.length > 0 && <ProgressBar value={answeredMcq.length} max={mcqs.length} />}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={GHOST_BUTTON} onClick={shuffle}>
            <Shuffle className="h-3.5 w-3.5" /> Shuffle
          </button>
          {order && (
            <button type="button" className={GHOST_BUTTON} onClick={() => setOrder(null)}>
              Original order
            </button>
          )}
          {questions.some((q) => !isMcq(q) && q.correct_answer) && (
            <button type="button" className={GHOST_BUTTON} onClick={anyRevealed ? hideAll : revealAll}>
              {anyRevealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />} {anyRevealed ? "Hide answers" : "Reveal answers"}
            </button>
          )}
          {Object.keys(answers).length > 0 && (
            <button type="button" className={GHOST_BUTTON} onClick={resetAll}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset progress
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <ChipTabs
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: `All · ${questions.length}` },
          ...(mcqs.length ? [{ value: "mcq" as const, label: `MCQ · ${mcqs.length}` }] : []),
          ...(mcqs.length < questions.length ? [{ value: "desc" as const, label: `Descriptive · ${questions.length - mcqs.length}` }] : []),
          { value: "todo", label: "Unattempted" },
          ...(wrong ? [{ value: "wrong" as const, label: `Got wrong · ${wrong}` }] : []),
          { value: "saved", label: "Bookmarked" },
        ]}
      />
      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <SearchField value={search} onChange={setSearch} placeholder="Search questions, options, topics…" />
        {papersInSet.length > 1 && (
          <Select value={paper} onChange={setPaper} label="Paper">
            <option value="all">All papers</option>
            {papersInSet.map((id) => (
              <option key={id} value={id}>
                {paperTitles.get(id) ?? "Untitled paper"}
              </option>
            ))}
          </Select>
        )}
        {topics.length > 1 && (
          <Select value={topic} onChange={setTopic} label="Topic">
            <option value="all">All topics</option>
            {topics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyPanel icon={<Search className="h-6 w-6" />} title="No matching questions" description="Try another filter or clear the search." />
      ) : (
        <div className="space-y-3">
          {filtered.map((q, i) => (
            <ExamQuestion
              key={q.question_id}
              question={q}
              index={i}
              answer={answers[q.question_id]}
              onAnswer={onAnswer}
              onReset={onReset}
              bookmarked={!!bookmarks[q.question_id]}
              onToggleBookmark={onToggleBookmark}
              paperTitle={papersInSet.length > 1 && q.source_id ? paperTitles.get(q.source_id) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function Select({ value, onChange, label, children }: { value: string; onChange: (v: string) => void; label: string; children: React.ReactNode }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-full min-h-[42px] max-w-full rounded-2xl border border-border-strong bg-surface px-3 text-sm font-bold text-text-heading focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 sm:max-w-[220px] dark:border-border-muted dark:bg-surface-secondary"
    >
      {children}
    </select>
  );
}

function Ring({ pct }: { pct: number }) {
  const r = 24;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 56 56" className="h-14 w-14 -rotate-90">
      <circle cx="28" cy="28" r={r} fill="none" strokeWidth="5" className="stroke-surface-tertiary dark:stroke-surface" />
      <circle cx="28" cy="28" r={r} fill="none" strokeWidth="5" strokeLinecap="round" stroke="var(--theme-accent)" strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c} className="transition-all duration-700" />
    </svg>
  );
}

/* ─── Quiz mode: one question at a time, keyboard driven ─── */

function QuizMode({
  questions,
  answers,
  onAnswer,
  onReset,
  bookmarks,
  onToggleBookmark,
  paperTitles,
  onExit,
}: {
  questions: QBankQuestion[];
  answers: Answers;
  onAnswer: (id: string, v: string) => void;
  onReset: (id: string) => void;
  bookmarks: Record<string, unknown>;
  onToggleBookmark: (q: QBankQuestion) => void;
  paperTitles: Map<string, string>;
  onExit: () => void;
}) {
  const [i, setIRaw] = useState(() => Math.max(0, questions.findIndex((q) => !answers[q.question_id])));
  const dir = useRef(1);
  const setI = (f: (x: number) => number) =>
    setIRaw((x) => {
      const n = f(x);
      dir.current = n >= x ? 1 : -1;
      return n;
    });
  const done = i >= questions.length;
  const q = questions[Math.min(i, questions.length - 1)];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === "ArrowRight" || e.key === "j") setI((x) => Math.min(questions.length, x + 1));
      else if (e.key === "ArrowLeft" || e.key === "k") setI((x) => Math.max(0, x - 1));
      else if (e.key === "Escape") onExit();
      else if (!done && q) {
        const keys = Object.keys(q.options ?? {});
        const n = Number(e.key);
        if (isMcq(q) && !answers[q.question_id] && n >= 1 && n <= keys.length) onAnswer(q.question_id, keys[n - 1]);
        else if (isMcq(q) && !answers[q.question_id] && keys.some((k) => k.toLowerCase() === e.key.toLowerCase())) onAnswer(q.question_id, keys.find((k) => k.toLowerCase() === e.key.toLowerCase())!);
        else if ((e.key === " " || e.key === "Enter") && !isMcq(q) && q.correct_answer && !answers[q.question_id]) {
          e.preventDefault();
          onAnswer(q.question_id, REVEALED);
        }
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [questions, q, done, answers, onAnswer, onExit]);

  useEffect(() => {
    // Braces matter: newer browsers return a Promise from scrollTo, which React would treat as a cleanup.
    void scrollTo({ top: 0, behavior: "smooth" });
  }, [i]);

  const mcqs = questions.filter(isMcq);
  const right = mcqs.filter((x) => answers[x.question_id] && isCorrectOption(x, answers[x.question_id])).length;
  const attempted = mcqs.filter((x) => answers[x.question_id]).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onExit} className={GHOST_BUTTON}>
          <X className="h-3.5 w-3.5" /> Exit quiz
        </button>
        <div className="flex-1">
          <ProgressBar value={Math.min(i + (done ? 0 : 1), questions.length)} max={questions.length} />
        </div>
        <span className="shrink-0 text-xs font-black tabular-nums text-text-secondary">
          {Math.min(i + 1, questions.length)}/{questions.length}
        </span>
      </div>

      {done ? (
        <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={SOFT_SPRING} className={cn(TILE_CARD, "relative flex flex-col items-center py-10 text-center")}>
          <Confetti />
          <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 320, damping: 12, delay: 0.1 }} className="flex h-16 w-16 items-center justify-center rounded-[24px] border border-amber-500/20 bg-amber-500/10 text-amber-500">
            <Trophy className="h-8 w-8" />
          </motion.div>
          <h2 className="mt-4 font-outfit text-2xl font-black text-text-heading">Set complete</h2>
          {mcqs.length > 0 ? (
            <p className="mt-1 text-sm text-text-secondary dark:text-text-muted">
              You got <b className="text-emerald-600 dark:text-emerald-400">{right}</b> of {attempted} MCQs right{attempted < mcqs.length ? ` (${mcqs.length - attempted} skipped)` : ""}.
            </p>
          ) : (
            <p className="mt-1 text-sm text-text-secondary dark:text-text-muted">You went through all {questions.length} questions.</p>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button type="button" className={GHOST_BUTTON} onClick={() => setI(() => 0)}>
              <ArrowLeft className="h-3.5 w-3.5" /> Review from start
            </button>
            <button type="button" className={PRIMARY_BUTTON} onClick={onExit}>
              <Target className="h-4 w-4" /> Back to list
            </button>
          </div>
        </motion.div>
      ) : (
        <div className="relative overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={dir.current}>
        <motion.div
          key={q.question_id}
          custom={dir.current}
          variants={{
            enter: (d: number) => ({ opacity: 0, x: d * 60 }),
            center: { opacity: 1, x: 0 },
            exit: (d: number) => ({ opacity: 0, x: d * -60 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={SOFT_SPRING}
        >
          <ExamQuestion
            question={q}
            index={i}
            answer={answers[q.question_id]}
            onAnswer={onAnswer}
            onReset={onReset}
            bookmarked={!!bookmarks[q.question_id]}
            onToggleBookmark={onToggleBookmark}
            paperTitle={q.source_id ? paperTitles.get(q.source_id) : undefined}
            keyboardHints
          />
        </motion.div>
        </AnimatePresence>
        </div>
      )}

      {!done && (
        <div className="flex items-center justify-between gap-3">
          <button type="button" className={GHOST_BUTTON} onClick={() => setI((x) => Math.max(0, x - 1))} disabled={i === 0}>
            <ArrowLeft className="h-3.5 w-3.5" /> Prev
          </button>
          <p className="hidden text-[11px] font-medium text-text-muted sm:block">
            <kbd className="font-mono">1–4</kbd> answer · <kbd className="font-mono">Space</kbd> reveal · <kbd className="font-mono">← →</kbd> move · <kbd className="font-mono">Esc</kbd> exit
          </p>
          <button type="button" className={PRIMARY_BUTTON} onClick={() => setI((x) => x + 1)}>
            {i === questions.length - 1 ? "Finish" : answers[q.question_id] ? "Next" : "Skip"} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

/** A short burst of accent-coloured confetti for finishing a set. */
function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, k) => ({
        x: (Math.random() - 0.5) * 520,
        y: -120 - Math.random() * 160,
        r: Math.random() * 540 - 270,
        d: Math.random() * 0.25,
        c: ["var(--theme-accent)", "#f59e0b", "#10b981", "#ec4899", "#38bdf8"][k % 5],
        w: 6 + Math.random() * 6,
      })),
    [],
  );
  return (
    <div aria-hidden className="pointer-events-none absolute left-1/2 top-24 h-0 w-0">
      {pieces.map((p, k) => (
        <motion.span
          key={k}
          className="absolute block rounded-sm"
          style={{ width: p.w, height: p.w * 0.45, background: p.c }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
          animate={{ x: p.x, y: [0, p.y, p.y + 260], opacity: [1, 1, 0], rotate: p.r }}
          transition={{ duration: 1.6, delay: p.d, ease: [0.2, 0.7, 0.4, 1] }}
        />
      ))}
    </div>
  );
}
