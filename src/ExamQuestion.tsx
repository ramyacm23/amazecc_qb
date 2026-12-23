import { lazy, memo, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import "katex/dist/katex.min.css";
import { Bookmark, CheckCircle2, Eye, RotateCcw, XCircle } from "lucide-react";
import type { QBankQuestion } from "./types";
import { REVEALED } from "./store";
import { Badge, cn, FOCUS_RING, SOFT_SPRING, SPRING, toneForType } from "./ui";

/**
 * Ported from AmazeCC `components/custom/qbank/ExamQuestion.tsx`, made controlled
 * so the course page can track a score, persist progress and drive quiz mode.
 * KaTeX (~258 KB) is only requested when a string contains a math delimiter.
 */
const KatexLatex = lazy(() => import("./Latex"));
const MATH_RUN = /\$\$[^$]+\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+\$/;

export function MathText({ value }: { value: string }) {
  if (!MATH_RUN.test(value)) return <span className="whitespace-pre-wrap">{value}</span>;
  return (
    <Suspense fallback={<span className="whitespace-pre-wrap">{value}</span>}>
      <KatexLatex>{value}</KatexLatex>
    </Suspense>
  );
}

const norm = (s: string | null | undefined) => (s ?? "").trim().toLowerCase();
export const isMcq = (q: QBankQuestion) => q.question_type === "MCQ" && !!q.options && Object.keys(q.options).length > 0;
export const isCorrectOption = (q: QBankQuestion, key: string) => norm(key) === norm(q.correct_answer);

interface Props {
  question: QBankQuestion;
  index: number;
  answer?: string;
  onAnswer: (id: string, value: string) => void;
  onReset: (id: string) => void;
  bookmarked: boolean;
  onToggleBookmark: (q: QBankQuestion) => void;
  paperTitle?: string;
  /** Quiz mode: show keyboard hints on the options. */
  keyboardHints?: boolean;
}

function ExamQuestionBase({ question, index, answer, onAnswer, onReset, bookmarked, onToggleBookmark, paperTitle, keyboardHints }: Props) {
  const id = question.question_id;
  const mcq = isMcq(question);
  const image = question.image_url || question.diagram_url;
  const answeredCorrect = mcq && answer ? isCorrectOption(question, answer) : null;

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -40px 0px" }}
      transition={SOFT_SPRING}
      className={cn(
        "rounded-[24px] border card-surface p-4 shadow-xs transition-colors sm:p-5",
        answeredCorrect === true ? "border-emerald-500/40" : answeredCorrect === false ? "border-red-500/40" : "border-border-strong dark:border-border-muted",
      )}
    >
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-lg bg-accent/10 px-2.5 py-1 text-xs font-black text-accent-ink">Q{index + 1}</span>
          {question.question_type && <Badge tone={mcq ? "accent" : "zinc"}>{question.question_type}</Badge>}
          {question.source_type && (
            <Badge tone={toneForType(question.source_type)}>
              {question.source_type} · {question.exam_semester} {question.exam_year}
            </Badge>
          )}
          {question.topic_name && <span className="rounded-md bg-surface-tertiary px-2 py-0.5 text-[11px] font-semibold text-text-secondary dark:bg-surface dark:text-text-muted">{question.topic_name}</span>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span className="mr-1 text-xs font-bold text-text-muted">{question.marks ? `${question.marks}M` : "—"}</span>
          {answer && (
            <button type="button" onClick={() => onReset(id)} className={cn("rounded-lg p-1.5 text-text-muted hover:bg-surface-tertiary hover:text-text-heading", FOCUS_RING)} title="Try again" aria-label="Try again">
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
          <motion.button
            whileTap={{ scale: 0.8 }}
            type="button"
            onClick={() => onToggleBookmark(question)}
            className={cn("rounded-lg p-1.5 hover:bg-surface-tertiary", FOCUS_RING, bookmarked ? "text-accent-ink" : "text-text-muted hover:text-text-heading")}
            title={bookmarked ? "Remove bookmark" : "Bookmark"}
            aria-label={bookmarked ? "Remove bookmark" : "Bookmark"}
            aria-pressed={bookmarked}
          >
            <motion.span key={String(bookmarked)} initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 15 }} className="flex">
              <Bookmark className={cn("h-4 w-4", bookmarked && "fill-current")} />
            </motion.span>
          </motion.button>
        </div>
      </header>

      <div className="mb-5 overflow-x-auto text-[15px] font-medium leading-relaxed text-text-heading sm:text-base">
        <MathText value={question.question_text || ""} />
      </div>

      {image && (
        <a href={image} target="_blank" rel="noopener noreferrer" className="mb-5 block overflow-hidden rounded-2xl border border-border-muted bg-surface-secondary">
          <img loading="lazy" decoding="async" src={image} alt={`Diagram for question ${index + 1}`} className="mx-auto h-auto max-h-[420px] max-w-full object-contain" />
        </a>
      )}

      {mcq && (
        <div className="space-y-2" role="radiogroup" aria-label={`Options for question ${index + 1}`}>
          {Object.entries(question.options!).map(([key, value], i) => {
            const correct = isCorrectOption(question, key);
            const picked = answer === key;
            let cls = "border-border-muted hover:border-accent/40 hover:bg-accent/5";
            if (answer) {
              if (correct) cls = "border-emerald-500/60 bg-emerald-500/10";
              else if (picked) cls = "border-red-500/60 bg-red-500/10";
              else cls = "border-border-muted opacity-50";
            }
            return (
              <motion.button
                key={key}
                animate={answer && picked && !correct ? { x: [0, -7, 7, -5, 5, -2, 0] } : answer && correct ? { scale: [1, 1.025, 1] } : { x: 0, scale: 1 }}
                transition={answer && picked && !correct ? { duration: 0.42 } : SPRING}
                whileTap={answer ? undefined : { scale: 0.98 }}
                type="button"
                role="radio"
                aria-checked={picked}
                disabled={!!answer}
                onClick={() => onAnswer(id, key)}
                className={cn("flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors duration-300 disabled:cursor-default", FOCUS_RING, cls)}
              >
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm font-black uppercase",
                    answer && correct ? "bg-emerald-500 text-white" : answer && picked ? "bg-red-500 text-white" : "bg-surface-tertiary text-text-secondary dark:bg-surface",
                  )}
                >
                  {key}
                </span>
                <span className="grow overflow-x-auto text-sm font-medium text-text-primary">
                  <MathText value={value || ""} />
                </span>
                {keyboardHints && !answer && <kbd className="hidden rounded-md border border-border-muted px-1.5 font-mono text-[10px] text-text-muted sm:inline">{i + 1}</kbd>}
                <AnimatePresence>
                  {answer && correct && (
                    <motion.span key="ok" initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}>
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                    </motion.span>
                  )}
                  {answer && picked && !correct && (
                    <motion.span key="no" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}>
                      <XCircle className="h-5 w-5 shrink-0 text-red-500" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
          {mcq && answer && !question.correct_answer && <p className="px-1 pt-1 text-xs text-text-muted">No answer key for this question yet.</p>}
        </div>
      )}

      {!mcq && question.correct_answer && (
        <div className="mt-2">
          <AnimatePresence mode="wait" initial={false}>
          {answer !== REVEALED ? (
            <motion.button
              key="show"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => onAnswer(id, REVEALED)}
              className={cn("inline-flex min-h-11 items-center gap-2 rounded-xl border border-border-muted bg-surface-tertiary px-4 py-2 text-sm font-bold text-text-primary hover:bg-surface-hover dark:bg-surface", FOCUS_RING)}
            >
              <Eye className="h-4 w-4" /> Show answer
            </motion.button>
          ) : (
            <motion.div key="answer" initial={{ opacity: 0, height: 0, y: -6 }} animate={{ opacity: 1, height: "auto", y: 0 }} transition={SOFT_SPRING} className="overflow-hidden rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4">
              <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Answer</h4>
              <div className="text-sm font-medium text-text-heading">
                <MathText value={question.correct_answer} />
              </div>
            </motion.div>
          )}
          </AnimatePresence>
        </div>
      )}

      {paperTitle && <p className="mt-4 truncate border-t border-border-muted pt-3 text-[11px] font-medium text-text-muted">From: {paperTitle}</p>}
    </motion.article>
  );
}

const ExamQuestion = memo(ExamQuestionBase);
export default ExamQuestion;
