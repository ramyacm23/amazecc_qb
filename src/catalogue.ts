import catalogue from "./data/courses.json";

const titles = catalogue as Record<string, string>;

/** "BAMAT207 B1+TB1" → "BAMAT207": community codes sometimes carry a slot suffix. */
export const baseCode = (code: string) => code.trim().split(/\s+/)[0].toUpperCase();

export const courseTitle = (code: string): string | undefined => titles[baseCode(code)];

export const CATALOGUE: ReadonlyArray<{ code: string; title: string }> = Object.entries(titles).map(([code, title]) => ({ code, title }));

/** Ranked catalogue search: code prefix > code contains > title word prefix > title contains. */
export function searchCatalogue(query: string, limit = 8) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const scored: Array<{ code: string; title: string; s: number }> = [];
  for (const c of CATALOGUE) {
    const code = c.code.toLowerCase();
    const title = c.title.toLowerCase();
    const s = code.startsWith(q) ? 0 : code.includes(q) ? 1 : title.split(/\s+/).some((w) => w.startsWith(q)) ? 2 : title.includes(q) ? 3 : -1;
    if (s >= 0) scored.push({ ...c, s });
  }
  return scored.sort((a, b) => a.s - b.s || a.code.localeCompare(b.code)).slice(0, limit);
}
