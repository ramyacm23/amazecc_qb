/**
 * Surface tokens and primitives, ported from AmazeCC `src/lib/uiTokens.ts` and
 * `components/custom/shared/primitives/*` so this app speaks the same visual dialect.
 */
import type { ReactNode } from "react";
import { AlertCircle, ArrowLeft, RefreshCcw, Search, X } from "lucide-react";

export const cn = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(" ");

const TILE_SURFACE = "rounded-[24px] card-surface border border-border-strong dark:border-border-muted shadow-xs";
export const TILE_CARD = `${TILE_SURFACE} p-4 sm:p-5 overflow-hidden`;
export const TILE_INTERACTIVE = `${TILE_SURFACE} p-4 sm:p-5 text-left relative overflow-hidden transition-all hover:scale-[1.01] active:scale-[0.98] cursor-pointer ${"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"}`;
export const LIST_SHELL = "overflow-hidden rounded-2xl card-surface border border-border-strong dark:border-border-muted shadow-xs divide-y divide-border-muted";
export const FOCUS_RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";
export const ICON_BUTTON = `p-2.5 rounded-xl bg-surface-tertiary hover:bg-border-muted dark:bg-surface dark:hover:bg-surface-hover border border-border-muted text-text-primary transition-all active:scale-95 cursor-pointer shadow-2xs shrink-0 disabled:opacity-40 disabled:pointer-events-none ${FOCUS_RING}`;
export const GHOST_BUTTON = `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-tertiary dark:bg-surface-secondary text-xs font-bold text-text-secondary dark:text-text-muted hover:bg-border-muted dark:hover:bg-surface-hover transition-colors cursor-pointer shrink-0 ${FOCUS_RING}`;
export const PRIMARY_BUTTON = `inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-black text-white transition-all hover:brightness-110 active:scale-[0.98] cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${FOCUS_RING}`;
export const TEXT_CAPTION = "text-xs text-text-secondary dark:text-text-muted";
export const MICRO_LABEL = "text-xs font-bold uppercase tracking-wider text-text-muted";
export const ICON_WELL = "w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border";

export const TONE: Record<string, string> = {
  red: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  violet: "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20",
  cyan: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20",
  accent: "bg-accent/10 text-accent-ink border-accent/25",
  zinc: "bg-surface-secondary text-text-secondary dark:text-text-muted border-border-muted",
};

/** Colour for a paper's exam type, so CAT / FAT / Quiz read apart at a glance. */
export function toneForType(type?: string | null): string {
  const t = (type ?? "").toUpperCase();
  if (t.includes("FAT") || t.includes("TERM")) return "red";
  if (t.includes("CAT")) return "amber";
  if (t.includes("QUIZ")) return "violet";
  if (t.includes("ASSIGN") || t.includes("DA")) return "cyan";
  return "zinc";
}

export function Badge({ tone = "zinc", children, className = "" }: { tone?: string; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide", TONE[tone] ?? TONE.zinc, className)}>
      {children}
    </span>
  );
}

export function IconButton({ label, onClick, children, active, disabled, className = "" }: { label: string; onClick?: () => void; children: ReactNode; active?: boolean; disabled?: boolean; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      className={cn(ICON_BUTTON, "[&_svg]:h-4 [&_svg]:w-4", active && "!bg-accent/10 !border-accent/30 text-accent-ink", className)}
    >
      {children}
    </button>
  );
}

/** PageShell + TitleBlock: back on the left, actions on the right, title block underneath. */
export function PageShell({
  eyebrow,
  title,
  subtitle,
  onBack,
  actions,
  children,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  onBack?: () => void;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 pt-3 text-left animate-fade-up sm:pt-5">
      <div className="px-1">
        {(onBack || actions) && (
          <div className="mb-4 flex items-start justify-between gap-3 sm:mb-5">
            {onBack ? (
              <IconButton label="Back" onClick={onBack}>
                <ArrowLeft />
              </IconButton>
            ) : (
              <span />
            )}
            {actions && <div className="flex shrink-0 items-center gap-2 pt-0.5">{actions}</div>}
          </div>
        )}
        <div className="flex min-w-0 flex-col items-start">
          {eyebrow && <p className="mb-1 text-xs font-semibold leading-none text-text-muted dark:text-text-secondary">{eyebrow}</p>}
          <h1 className="font-outfit text-xl font-black leading-tight tracking-tight text-text-heading sm:text-2xl">{title}</h1>
          {subtitle && <p className="mt-1 text-xs font-medium text-text-secondary dark:text-text-muted">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

export function SectionHeader({ title, count, action }: { title: string; count?: number; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-1">
      <h2 className="flex items-center gap-2 font-outfit text-sm font-black tracking-tight text-text-heading">
        {title}
        {count !== undefined && <span className="rounded-md bg-surface-tertiary px-1.5 py-0.5 text-[11px] font-extrabold text-text-secondary dark:bg-surface-secondary dark:text-text-muted">{count}</span>}
      </h2>
      {action}
    </div>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className = "",
}: {
  options: readonly { value: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div role="tablist" className={cn("flex items-center gap-1 rounded-xl border border-border-muted bg-surface-tertiary p-0.5 text-xs dark:bg-surface-secondary", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 font-bold transition-all cursor-pointer",
              FOCUS_RING,
              active ? "bg-white font-extrabold text-accent-ink shadow-2xs dark:bg-surface" : "text-text-secondary hover:text-text-heading dark:text-text-muted dark:hover:text-text-heading",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function ChipTabs<T extends string>({
  options,
  value,
  onChange,
  className = "",
}: {
  options: readonly { value: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div role="tablist" className={cn("hide-scrollbar flex w-full items-center gap-1.5 overflow-x-auto", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-black transition-all cursor-pointer",
              FOCUS_RING,
              active ? "bg-accent text-white shadow-xs" : "bg-surface-tertiary text-text-secondary hover:text-text-heading dark:bg-surface-secondary dark:text-text-muted dark:hover:text-text-heading",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder,
  inputRef,
  shortcut,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  inputRef?: React.Ref<HTMLInputElement>;
  shortcut?: string;
}) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full rounded-2xl border border-border-strong bg-surface py-2.5 pl-10 pr-10 text-sm font-bold text-text-heading placeholder:font-medium placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 dark:border-border-muted dark:bg-surface-secondary [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-text-muted hover:bg-surface-tertiary hover:text-text-heading"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : (
        shortcut && (
          <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-border-muted bg-surface-secondary px-1.5 py-0.5 font-mono text-[10px] font-bold text-text-muted sm:block">
            {shortcut}
          </kbd>
        )
      )}
    </div>
  );
}

export function EmptyPanel({ icon, title, description, action }: { icon: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-[28px] border border-dashed border-border-strong p-8 text-center">
      <div className={cn(ICON_WELL, "w-12 h-12", TONE.zinc)}>{icon}</div>
      <h3 className="mt-3 text-sm font-black text-text-heading">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-text-secondary dark:text-text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ title, message, onRetry }: { title: string; message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-red-700 dark:text-red-300">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0">
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="mt-1 break-words text-sm">{message}</p>
        {onRetry && (
          <button type="button" onClick={onRetry} className="mt-2 flex min-h-11 items-center gap-1 text-xs font-bold hover:underline">
            <RefreshCcw className="h-3 w-3" /> Retry
          </button>
        )}
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 3, grid = false }: { rows?: number; grid?: boolean }) {
  return (
    <div className={grid ? "grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3" : "space-y-3"} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-[104px] animate-pulse rounded-[24px] border border-border-muted bg-surface-secondary/70" />
      ))}
    </div>
  );
}

export function ProgressBar({ value, max, tone = "accent" }: { value: number; max: number; tone?: "accent" | "emerald" }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-tertiary dark:bg-surface" role="progressbar" aria-valuenow={value} aria-valuemax={max}>
      <div className={cn("h-full rounded-full transition-all duration-500", tone === "emerald" ? "bg-emerald-500" : "bg-accent")} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Toast({ message }: { message: string | null }) {
  return (
    <div
      aria-live="polite"
      className={cn(
        "pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-2xl border border-border-strong bg-surface-raised px-4 py-2.5 text-sm font-bold text-text-heading shadow-lg transition-all duration-300",
        message ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
      )}
    >
      {message}
    </div>
  );
}
