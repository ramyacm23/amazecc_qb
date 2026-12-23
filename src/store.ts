import { useCallback, useEffect, useState } from "react";

/** localStorage-backed state, synced across tabs. */
export function useStored<T>(key: string, initial: T): [T, (next: T | ((prev: T) => T)) => void] {
  const read = useCallback((): T => {
    try {
      const raw = localStorage.getItem(key);
      return raw == null ? initial : (JSON.parse(raw) as T);
    } catch {
      return initial;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const [value, setValue] = useState<T>(read);

  useEffect(() => {
    setValue(read());
  }, [read]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => e.key === key && setValue(read());
    addEventListener("storage", onStorage);
    return () => removeEventListener("storage", onStorage);
  }, [key, read]);

  const set = useCallback(
    (next: T | ((prev: T) => T)) =>
      setValue((prev) => {
        const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        try {
          localStorage.setItem(key, JSON.stringify(v));
        } catch {
          /* quota / private mode */
        }
        return v;
      }),
    [key],
  );

  return [value, set];
}

/* ─── Appearance ─── */

export type ThemeMode = "system" | "light" | "dark";

/** Mirrors AmazeCC `useAppAppearance.ts` accent palettes. */
export const PALETTES = {
  default: { label: "Indigo", accent: "#4f46e5" },
  forest: { label: "Forest", accent: "#059669" },
  rose: { label: "Rose", accent: "#e11d48" },
  amber: { label: "Amber", accent: "#d97706" },
  neonPink: { label: "Neon Pink", accent: "#ff2bd6" },
} as const;
export type PaletteKey = keyof typeof PALETTES;

export function applyAppearance(mode: ThemeMode, palette: PaletteKey) {
  const root = document.documentElement;
  const dark = mode === "dark" || (mode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", dark);
  root.dataset.palette = palette;
  if (palette === "default") root.style.removeProperty("--theme-accent");
  else root.style.setProperty("--theme-accent", PALETTES[palette].accent);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0b0d12" : "#f7f8fa");
}

/* ─── Per-course practice state ─── */

/** question_id → chosen option key, or "REVEALED" for a descriptive answer. */
export type Answers = Record<string, string>;

export const answersKey = (course: string) => `qb:answers:${course}`;
export const BOOKMARKS_KEY = "qb:bookmarks";
export const RECENT_KEY = "qb:recent";
export const STARRED_KEY = "qb:starred";
export const REVEALED = "REVEALED";

/* ─── My courses & submissions ─── */

export type CourseStatus = "current" | "completed";
/** code → status. Kept locally; the main AmazeCC app derives this from VTOP. */
export const MY_COURSES_KEY = "qb:myCourses";

export interface Submission {
  courseCode: string;
  title: string;
  paperType: string;
  examSemester: string;
  examYear: string;
  fileUrl: string;
  at: number;
  sourceId?: string;
}
export const SUBMISSIONS_KEY = "qb:submissions";
