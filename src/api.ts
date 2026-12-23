import { authedFetch } from "./auth";
import type { QBankCourse, QBankPaper, QBankQuestion } from "./types";

/** Public, unauthenticated QBank catalogue served by the AmazeCC Hono worker (CORS: *). */
const API_BASE = (import.meta.env.VITE_QBANK_API as string | undefined) ?? "https://hono.amazecc.com/api/qbank";

async function get<T>(path: string, query?: Record<string, string>): Promise<T> {
  const url = new URL(`${API_BASE}/${path}`);
  for (const [k, v] of Object.entries(query ?? {})) url.searchParams.set(k, v);
  const res = await fetch(url);
  const json = (await res.json().catch(() => null)) as { success?: boolean; data?: T; error?: string } | null;
  if (!res.ok || !json?.success) throw new Error(json?.error ?? `Request failed (${res.status})`);
  return json.data as T;
}

export async function getCourses(): Promise<QBankCourse[]> {
  const rows = await get<Array<{ code: string; title: string }>>("courses");
  const byCode = new Map<string, string[]>();
  for (const { code, title } of rows) {
    const key = code.trim();
    if (!byCode.has(key)) byCode.set(key, []);
    if (title?.trim()) byCode.get(key)!.push(title.trim());
  }
  return [...byCode].map(([code, papers]) => ({ code, papers }));
}

export const getPapers = (course: string) => get<QBankPaper[]>("papers", { course });
export const getQuestions = (course: string) => get<QBankQuestion[]>("questions", { course });

export interface PaperUpload {
  courseCode: string;
  title: string;
  paperType: string;
  examSemester: string;
  examYear: string;
  fileUrl: string;
}

/** Submit a paper link for moderation. Requires an Amaze ID session (DPoP-bound). */
export async function uploadPaper(payload: PaperUpload): Promise<{ sourceId?: string }> {
  const res = await authedFetch(`${API_BASE}/upload`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = (await res.json().catch(() => null)) as { success?: boolean; error?: string; sourceId?: string } | null;
  if (res.status === 401) throw new Error("Your Amaze ID session expired. Sign in again to submit.");
  if (!res.ok || !json?.success) throw new Error(json?.error ?? `Upload failed (${res.status})`);
  return { sourceId: json.sourceId };
}
