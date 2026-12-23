import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownAZ, Bookmark, ChevronRight, Clock, GraduationCap, Layers, Star } from "lucide-react";
import type { QBankCourse } from "./types";
import { ChipTabs, cn, EmptyPanel, ErrorBanner, ICON_WELL, ListSkeleton, MICRO_LABEL, SearchField, SectionHeader, TILE_CARD, TILE_INTERACTIVE, TONE } from "./ui";

type Filter = "all" | "starred" | "recent";
type Sort = "az" | "papers";

export default function Home({
  courses,
  loading,
  error,
  onRetry,
  onOpen,
  onOpenSaved,
  starred,
  recent,
  savedCount,
}: {
  courses: QBankCourse[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onOpen: (code: string) => void;
  onOpenSaved: () => void;
  starred: string[];
  recent: string[];
  savedCount: number;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("az");
  const searchRef = useRef<HTMLInputElement>(null);

  // "/" focuses search, like the AmazeCC command palette.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const byCode = useMemo(() => new Map(courses.map((c) => [c.code, c])), [courses]);
  const totalPapers = useMemo(() => courses.reduce((n, c) => n + c.papers.length, 0), [courses]);
  const recentCourses = recent.map((c) => byCode.get(c)).filter(Boolean) as QBankCourse[];

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    let base = courses;
    if (filter === "starred") base = starred.map((c) => byCode.get(c)).filter(Boolean) as QBankCourse[];
    if (filter === "recent") base = recentCourses;
    const out = base.filter((c) => !q || c.code.toLowerCase().includes(q) || c.papers.some((t) => t.toLowerCase().includes(q)));
    if (filter === "recent") return out;
    return [...out].sort((a, b) => (sort === "papers" ? b.papers.length - a.papers.length || a.code.localeCompare(b.code) : a.code.localeCompare(b.code)));
  }, [courses, search, filter, sort, starred, byCode, recentCourses]);

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Stat icon={<GraduationCap className="h-4 w-4" />} tone="accent" label="Courses" value={loading ? "—" : courses.length} />
        <Stat icon={<Layers className="h-4 w-4" />} tone="emerald" label="Papers" value={loading ? "—" : totalPapers} />
        <button type="button" onClick={onOpenSaved} className={cn(TILE_INTERACTIVE, "!p-3.5 sm:!p-4")}>
          <StatBody icon={<Bookmark className="h-4 w-4" />} tone="violet" label="Saved" value={savedCount} />
        </button>
      </div>

      {/* Continue where you left off */}
      {recentCourses.length > 0 && !search && filter === "all" && (
        <section className="space-y-2.5">
          <p className={cn(MICRO_LABEL, "px-1")}>Jump back in</p>
          <div className="hide-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {recentCourses.slice(0, 8).map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => onOpen(c.code)}
                className="flex shrink-0 items-center gap-2 rounded-2xl border border-border-strong bg-surface px-3.5 py-2 text-sm font-black text-text-heading shadow-2xs transition-all hover:border-accent/40 active:scale-95 dark:border-border-muted dark:bg-surface-secondary"
              >
                <Clock className="h-3.5 w-3.5 text-text-muted" />
                {c.code}
              </button>
            ))}
          </div>
        </section>
      )}

      <SearchField value={search} onChange={setSearch} placeholder="Search by course code or paper title…" inputRef={searchRef} shortcut="/" />

      <div className="flex items-center gap-2">
        <ChipTabs
          className="flex-1"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All" },
            { value: "starred", label: `Starred${starred.length ? ` · ${starred.length}` : ""}` },
            { value: "recent", label: "Recent" },
          ]}
        />
        {filter !== "recent" && (
          <button
            type="button"
            onClick={() => setSort((s) => (s === "az" ? "papers" : "az"))}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-surface-tertiary px-3 py-1.5 text-xs font-black text-text-secondary hover:text-text-heading dark:bg-surface-secondary dark:text-text-muted"
            title="Change sort order"
          >
            {sort === "az" ? <ArrowDownAZ className="h-3.5 w-3.5" /> : <Layers className="h-3.5 w-3.5" />}
            {sort === "az" ? "A–Z" : "Most papers"}
          </button>
        )}
      </div>

      <SectionHeader title="Courses" count={loading ? undefined : list.length} />

      {error ? (
        <ErrorBanner title="Couldn't load courses" message={error} onRetry={onRetry} />
      ) : loading ? (
        <ListSkeleton rows={6} grid />
      ) : list.length === 0 ? (
        <EmptyPanel
          icon={filter === "starred" ? <Star className="h-6 w-6" /> : <GraduationCap className="h-6 w-6" />}
          title={filter === "starred" ? "No starred courses" : filter === "recent" ? "Nothing opened yet" : "No courses found"}
          description={filter === "starred" ? "Tap the star on a course to pin it here." : search ? `Nothing matches “${search}”.` : "Open a course and it will show up here."}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((c, i) => (
            <button
              key={c.code}
              type="button"
              onClick={() => onOpen(c.code)}
              className={cn(TILE_INTERACTIVE, "animate-fade-up")}
              style={{ animationDelay: `${Math.min(i, 12) * 18}ms` }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-outfit text-base font-black text-text-heading">
                    {c.code}
                    {starred.includes(c.code) && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />}
                  </p>
                  <p className="mt-1 line-clamp-2 text-sm font-medium text-text-secondary dark:text-text-muted">{c.papers.join(" · ") || "—"}</p>
                </div>
                <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <span className={cn("rounded-md border px-2 py-0.5 text-[11px] font-extrabold uppercase", TONE.zinc)}>
                  {c.papers.length} paper{c.papers.length === 1 ? "" : "s"}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Stat(props: { icon: React.ReactNode; tone: string; label: string; value: React.ReactNode }) {
  return (
    <div className={cn(TILE_CARD, "!p-3.5 sm:!p-4")}>
      <StatBody {...props} />
    </div>
  );
}

function StatBody({ icon, tone, label, value }: { icon: React.ReactNode; tone: string; label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
      <div className={cn(ICON_WELL, "h-9 w-9 rounded-xl", TONE[tone])}>{icon}</div>
      <div className="min-w-0 text-left">
        <p className="font-outfit text-xl font-black leading-none text-text-heading">{value}</p>
        <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-text-muted">{label}</p>
      </div>
    </div>
  );
}
