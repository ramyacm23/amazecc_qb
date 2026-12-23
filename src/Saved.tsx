import { useMemo, useState } from "react";
import { Bookmark } from "lucide-react";
import Practice from "./Practice";
import type { QBankQuestion } from "./types";
import { type Answers, useStored } from "./store";
import { ChipTabs, EmptyPanel, PageShell } from "./ui";

export default function Saved({
  bookmarks,
  onToggleBookmark,
  onBack,
}: {
  bookmarks: Record<string, QBankQuestion>;
  onToggleBookmark: (q: QBankQuestion) => void;
  onBack: () => void;
}) {
  const [answers, setAnswers] = useStored<Answers>("qb:answers:__saved", {});
  const [course, setCourse] = useState("all");
  const all = useMemo(() => Object.values(bookmarks), [bookmarks]);
  const courses = useMemo(() => [...new Set(all.map((q) => q.course_code ?? "Other"))].sort(), [all]);
  const list = course === "all" ? all : all.filter((q) => (q.course_code ?? "Other") === course);

  return (
    <PageShell eyebrow="Question Bank" title="Saved questions" subtitle="Bookmarked questions across every course, kept on this device." onBack={onBack}>
      {all.length === 0 ? (
        <EmptyPanel icon={<Bookmark className="h-6 w-6" />} title="Nothing saved yet" description="Tap the bookmark on any question to build your own revision set." />
      ) : (
        <>
          {courses.length > 1 && (
            <ChipTabs value={course} onChange={setCourse} options={[{ value: "all", label: `All · ${all.length}` }, ...courses.map((c) => ({ value: c, label: `${c} · ${all.filter((q) => (q.course_code ?? "Other") === c).length}` }))]} />
          )}
          <Practice questions={list} answers={answers} setAnswers={setAnswers} bookmarks={bookmarks} onToggleBookmark={onToggleBookmark} paperTitles={new Map()} />
        </>
      )}
    </PageShell>
  );
}
