import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDownAZ, Bookmark, ChevronRight, Clock, GraduationCap, Layers, ListPlus, Star, UploadCloud } from "lucide-react";
import type { QBankCourse } from "./types";
import { baseCode, courseTitle } from "./catalogue";
import type { CourseStatus } from "./store";
import { Badge, ChipTabs, cn, CountUp, EmptyPanel, ErrorBanner, GHOST_BUTTON, ICON_WELL, ListSkeleton, MICRO_LABEL, PRIMARY_BUTTON, SearchField, SectionHeader, SOFT_SPRING, SPRING, TILE_CARD, TILE_INTERACTIVE, TONE } from "./ui";

type Filter = "all" | "current" | "completed" | "community" | "starred";
type Sort = "az" | "papers";

export interface DisplayCourse {
  code: string;
  title: string;
  papers: string[];
  community: boolean;
  status?: CourseStatus;
}

/** Community courses (have approved papers) merged with your own list. */
export function mergeCourses(community: QBankCourse[], mine: Record<string, CourseStatus>): DisplayCourse[] {
  const map = new Map<string, DisplayCourse>();
  for (const c of community) map.set(c.code, { code: c.code, title: courseTitle(c.code) ?? c.papers[0] ?? c.code, papers: c.papers, community: true, status: mine[c.code] ?? mine[baseCode(c.code)] });
  for (const [code, status] of Object.entries(mine)) {
    if (!map.has(code)) map.set(code, { code, title: courseTitle(code) ?? "Custom course", papers: [], community: false, status });
  }
  return [...map.values()];
}

export default function Home({
  courses,
  loading,
  error,
  onRetry,
  onOpen,
  onOpenSaved,
  onManageCourses,
  onUpload,
  starred,
  recent,
  savedCount,
  hasMyCourses,
}: {
  courses: DisplayCourse[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onOpen: (code: string) => void;
  onOpenSaved: () => void;
  onManageCourses: () => void;
  onUpload: () => void;
  starred: string[];
  recent: string[];
  savedCount: number;
  hasMyCourses: boolean;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>(() => (hasMyCourses ? "all" : "community"));
  const [sort, setSort] = useState<Sort>("az");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !(document.activeElement instanceof HTMLInputElement) && !(document.activeElement instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const byCode = useMemo(() => new Map(courses.map((c) => [c.code, c])), [courses]);
  const communityCount = courses.filter((c) => c.community).length;
  const totalPapers = useMemo(() => courses.reduce((n, c) => n + c.papers.length, 0), [courses]);
  const recentCourses = recent.map((c) => byCode.get(c)).filter(Boolean) as DisplayCourse[];
  const count = (f: Filter) => courses.filter((c) => match(c, f, starred)).length;

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    // Searching always looks through everything: that's when you're hunting for a course you don't have.
    const out = courses.filter((c) => (q ? `${c.code} ${c.title} ${c.papers.join(" ")}`.toLowerCase().includes(q) : match(c, filter, starred)));
    return out.sort((a, b) => (sort === "papers" ? b.papers.length - a.papers.length || a.code.localeCompare(b.code) : a.code.localeCompare(b.code)));
  }, [courses, search, filter, sort, starred]);

  const emptyFor: Record<Filter, { title: string; description: string; action?: React.ReactNode }> = {
    all: { title: "No courses yet", description: "Add your courses or browse the community bank." },
    current: { title: "No current-semester courses", description: "Add the courses you're taking now to keep their papers one tap away.", action: <AddButton onClick={onManageCourses} /> },
    completed: { title: "No completed courses", description: "Mark courses you've finished to revisit their papers.", action: <AddButton onClick={onManageCourses} /> },
    community: { title: "No community papers yet", description: "Be the first to upload one.", action: <UploadButton onClick={onUpload} /> },
    starred: { title: "No starred courses", description: "Tap the star on a course to pin it here." },
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-3">
        <Stat i={0} icon={<GraduationCap className="h-4 w-4" />} tone="accent" label="Courses" value={loading ? null : communityCount} />
        <Stat i={1} icon={<Layers className="h-4 w-4" />} tone="emerald" label="Papers" value={loading ? null : totalPapers} />
        <Stat i={2} icon={<Bookmark className="h-4 w-4" />} tone="violet" label="Saved" value={savedCount} onClick={onOpenSaved} />
      </div>

      <AnimatePresence initial={false}>
        {recentCourses.length > 0 && !search && (
          <motion.section initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-2.5 overflow-hidden">
            <p className={cn(MICRO_LABEL, "px-1")}>Jump back in</p>
            <div className="hide-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
              {recentCourses.slice(0, 8).map((c, i) => (
                <motion.button
                  key={c.code}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ ...SOFT_SPRING, delay: i * 0.04 }}
                  whileTap={{ scale: 0.94 }}
                  type="button"
                  onClick={() => onOpen(c.code)}
                  className="flex shrink-0 items-center gap-2 rounded-2xl border border-border-strong bg-surface py-2 pl-3 pr-3.5 text-left shadow-2xs transition-colors hover:border-accent/40 dark:border-border-muted dark:bg-surface-secondary"
                >
                  <Clock className="h-3.5 w-3.5 text-text-muted" />
                  <span className="text-sm font-black text-text-heading">{c.code}</span>
                  <span className="hidden max-w-[140px] truncate text-xs text-text-muted sm:inline">{c.title}</span>
                </motion.button>
              ))}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <ChipTabs
        value={filter}
        onChange={(f) => {
          setFilter(f);
          setSearch("");
        }}
        options={[
          { value: "all", label: "All" },
          { value: "current", label: <>Current Semester{count("current") ? <Count n={count("current")} /> : null}</> },
          { value: "completed", label: <>Completed{count("completed") ? <Count n={count("completed")} /> : null}</> },
          { value: "community", label: "Community" },
          { value: "starred", label: <>Starred{starred.length ? <Count n={starred.length} /> : null}</> },
        ]}
      />

      <SearchField value={search} onChange={setSearch} placeholder="Search by course code or title…" inputRef={searchRef} shortcut="/" icon={<GraduationCap />} />

      <SectionHeader
        title={search ? "Results" : "Courses"}
        count={loading ? undefined : list.length}
        action={
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={onManageCourses} className={GHOST_BUTTON} title="Manage my courses">
              <ListPlus className="h-3.5 w-3.5" /> <span className="hidden sm:inline">My courses</span>
            </button>
            <button type="button" onClick={() => setSort((s) => (s === "az" ? "papers" : "az"))} className={GHOST_BUTTON} title="Change sort order">
              {sort === "az" ? <ArrowDownAZ className="h-3.5 w-3.5" /> : <Layers className="h-3.5 w-3.5" />}
              {sort === "az" ? "A–Z" : "Most papers"}
            </button>
          </div>
        }
      />

      {error ? (
        <ErrorBanner title="Couldn't load courses" message={error} onRetry={onRetry} />
      ) : loading ? (
        <ListSkeleton rows={6} grid />
      ) : list.length === 0 ? (
        search ? (
          <EmptyPanel icon={<GraduationCap className="h-6 w-6" />} title="No courses found" description={<>Nothing matches “{search}”. Have a paper for it? Upload it.</>} action={<UploadButton onClick={onUpload} />} />
        ) : (
          <EmptyPanel icon={filter === "starred" ? <Star className="h-6 w-6" /> : <GraduationCap className="h-6 w-6" />} {...emptyFor[filter]} />
        )
      ) : (
        <motion.div layout className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout" initial={false}>
            {list.map((c, i) => (
              <CourseCard key={c.code} c={c} i={i} starred={starred.includes(c.code)} onOpen={onOpen} />
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}

function match(c: DisplayCourse, f: Filter, starred: string[]) {
  if (f === "current") return c.status === "current";
  if (f === "completed") return c.status === "completed";
  if (f === "community") return c.community;
  if (f === "starred") return starred.includes(c.code);
  return true;
}

function CourseCard({ c, i, starred, onOpen }: { c: DisplayCourse; i: number; starred: boolean; onOpen: (code: string) => void }) {
  return (
    <motion.button
      layout
      initial={{ opacity: 0, y: 14, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: { ...SOFT_SPRING, delay: Math.min(i, 14) * 0.025 } }}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.15 } }}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.97 }}
      transition={SPRING}
      type="button"
      onClick={() => onOpen(c.code)}
      className={cn(TILE_INTERACTIVE, "group flex min-h-[150px] flex-col justify-between")}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-black text-text-heading">
            {c.code}
            {starred && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />}
          </p>
          <p className="mt-1.5 line-clamp-2 text-sm font-medium leading-snug text-text-secondary dark:text-text-muted">{c.title}</p>
        </div>
        <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent-ink" />
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {c.papers.length ? (
          <Badge>
            {c.papers.length} paper{c.papers.length === 1 ? "" : "s"}
          </Badge>
        ) : (
          <Badge>No papers yet</Badge>
        )}
        {c.community && <Badge>Questions</Badge>}
        {c.status === "current" && <Badge tone="accent">Current</Badge>}
        {c.status === "completed" && <Badge tone="sky">Completed</Badge>}
        {c.community && <Badge tone="emerald">Community</Badge>}
      </div>
    </motion.button>
  );
}

function Count({ n }: { n: number }) {
  return <span className="ml-1.5 rounded-md bg-black/10 px-1 text-[10px] dark:bg-white/10">{n}</span>;
}

function Stat({ i, icon, tone, label, value, onClick }: { i: number; icon: React.ReactNode; tone: string; label: string; value: number | null; onClick?: () => void }) {
  const Tag = onClick ? motion.button : motion.div;
  return (
    <Tag
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SOFT_SPRING, delay: 0.05 + i * 0.06 }}
      {...(onClick ? { whileHover: { y: -2 }, whileTap: { scale: 0.96 }, onClick, type: "button" as const } : {})}
      className={cn(onClick ? TILE_INTERACTIVE : TILE_CARD, "!p-3.5 text-left sm:!p-4")}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <div className={cn(ICON_WELL, "h-9 w-9 rounded-xl", TONE[tone])}>{icon}</div>
        <div className="min-w-0">
          <p className="font-outfit text-xl font-black leading-none text-text-heading sm:text-2xl">{value === null ? <span className="text-text-muted">—</span> : <CountUp value={value} />}</p>
          <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-text-muted">{label}</p>
        </div>
      </div>
    </Tag>
  );
}

function AddButton({ onClick }: { onClick: () => void }) {
  return (
    <motion.button whileTap={{ scale: 0.95 }} type="button" onClick={onClick} className={PRIMARY_BUTTON}>
      <ListPlus className="h-4 w-4" /> Add my courses
    </motion.button>
  );
}

export function UploadButton({ onClick, compact }: { onClick: () => void; compact?: boolean }) {
  return (
    <motion.button whileTap={{ scale: 0.95 }} type="button" onClick={onClick} className={compact ? GHOST_BUTTON : PRIMARY_BUTTON} title="Upload a past paper">
      <UploadCloud className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} /> Upload Paper
    </motion.button>
  );
}
