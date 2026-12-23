import { lazy, memo, Suspense, useState } from "react";
import "katex/dist/katex.min.css";
import { CheckCircle2, XCircle, RotateCcw } from "lucide-react";
import type { QBankQuestion } from "./types";

/**
 * Ported from AmazeCC `components/custom/qbank/ExamQuestion.tsx`.
 * KaTeX is only loaded when a string actually contains a math delimiter.
 */
const KatexLatex = lazy(() => import("./Latex"));

const MATH_RUN = /\$\$[^$]+\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+\$/;

function MathText({ value }: { value: string }) {
  if (!MATH_RUN.test(value)) return <span className="whitespace-pre-wrap">{value}</span>;
  return (
    <Suspense fallback={<>{value}</>}>
      <KatexLatex>{value}</KatexLatex>
    </Suspense>
  );
}

const norm = (s: string | null | undefined) => (s ?? "").trim().toLowerCase();

function ExamQuestionBase({ question, index }: { question: QBankQuestion; index: number }) {
  const [selected, setSelected] = useState<string | null>(null);
  const isCorrect = (opt: string) => norm(opt) === norm(question.correct_answer);
  const image = question.image_url || question.diagram_url;
  const isMcq = question.question_type === "MCQ" && question.options && Object.keys(question.options).length > 0;

  return (
    <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
            Q{index + 1}
          </span>
          {question.question_type && (
            <span className="rounded-md bg-violet-50 px-2 py-1 text-xs font-medium text-violet-600 dark:bg-violet-900/30 dark:text-violet-300">
              {question.question_type}
            </span>
          )}
          {question.topic_name && (
            <span className="rounded-md bg-zinc-100 px-2 py-1 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
              {question.topic_name}
            </span>
          )}
          {question.source_type && (
            <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-900/30 dark:text-emerald-300">
              {question.source_type} • {question.exam_semester} {question.exam_year}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {selected && (
            <button
              onClick={() => setSelected(null)}
              className="rounded-md p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              title="Reset"
              aria-label="Reset answer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
          <span className="text-sm font-semibold text-zinc-500">[{question.marks || "?"} Marks]</span>
        </div>
      </header>

      <div className="mb-5 overflow-x-auto text-base leading-relaxed text-zinc-800 dark:text-zinc-200">
        <MathText value={question.question_text || ""} />
      </div>

      {image && (
        <div className="mb-5 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950">
          <img loading="lazy" decoding="async" src={image} alt={`Question ${index + 1}`} className="h-auto max-w-full object-contain" />
        </div>
      )}

      {isMcq && (
        <div className="space-y-2.5">
          {Object.entries(question.options!).map(([key, value]) => {
            const correct = isCorrect(key);
            const wrong = selected === key && !correct;
            let cls = "border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800";
            if (selected) {
              if (correct) cls = "border-green-500 bg-green-50 dark:bg-green-900/20";
              else if (wrong) cls = "border-red-500 bg-red-50 dark:bg-red-900/20";
              else cls = "border-zinc-200 opacity-40 dark:border-zinc-800";
            }
            return (
              <button
                key={key}
                disabled={!!selected}
                onClick={() => setSelected(key)}
                className={`flex w-full items-center rounded-lg border p-3 text-left transition-all active:scale-[0.99] ${cls}`}
              >
                <span className="mr-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-sm font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  {key}
                </span>
                <span className="grow overflow-x-auto text-sm text-zinc-700 dark:text-zinc-300">
                  <MathText value={value || ""} />
                </span>
                {selected && correct && <CheckCircle2 className="ml-2 h-5 w-5 shrink-0 text-green-500" />}
                {wrong && <XCircle className="ml-2 h-5 w-5 shrink-0 text-red-500" />}
              </button>
            );
          })}
        </div>
      )}

      {!isMcq && question.correct_answer && (
        <div className="mt-4">
          {!selected ? (
            <button
              onClick={() => setSelected("SHOW_ANSWER")}
              className="min-h-11 rounded-lg border border-zinc-200 bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-200 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Show Answer / Hints
            </button>
          ) : (
            <div className="rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-800/50 dark:bg-green-900/20">
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-green-700 dark:text-green-400">Answer:</h4>
              <div className="text-sm font-medium text-zinc-800 dark:text-white">
                <MathText value={question.correct_answer} />
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

const ExamQuestion = memo(ExamQuestionBase);
export default ExamQuestion;
