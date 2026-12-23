/**
 * Surface tokens and primitives, ported from AmazeCC `src/lib/uiTokens.ts` and
 * `components/custom/shared/primitives/*`, with motion layered on top.
 */
import { type ReactNode, useEffect, useId, useRef } from "react";
import { animate, AnimatePresence, motion, useInView, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import { AlertCircle, ArrowLeft, RefreshCcw, Search, X } from "lucide-react";

export const cn = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(" ");

/** One spring for the whole app, so every surface settles the same way. */
export const SPRING = { type: "spring", stiffness: 420, damping: 34, mass: 0.8 } as const;
export const SOFT_SPRING = { type: "spring", stiffness: 260, damping: 28 } as const;

const TILE_SURFACE = "rounded-[24px] card-surface border border-border-strong dark:border-border-muted shadow-xs";
export const FOCUS_RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";
export const TILE_CARD = `${TILE_SURFACE} p-4 sm:p-5 overflow-hidden`;
export const TILE_INTERACTIVE = `${TILE_SURFACE} p-4 sm:p-5 text-left relative overflow-hidden cursor-pointer transition-[border-color,box-shadow] hover:border-accent/40 hover:shadow-md ${FOCUS_RING}`;
export const LIST_SHELL = "overflow-hidden rounded-2xl card-surface border border-border-strong dark:border-border-muted shadow-xs divide-y divide-border-muted";
export const ICON_BUTTON = `p-2.5 rounded-xl bg-surface-tertiary hover:bg-border-muted dark:bg-surface dark:hover:bg-surface-hover border border-border-muted text-text-primary transition-colors cursor-pointer shadow-2xs shrink-0 disabled:opacity-40 disabled:pointer-events-none ${FOCUS_RING}`;
export const GHOST_BUTTON = `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-tertiary dark:bg-surface-secondary text-xs font-bold text-text-secondary dark:text-text-muted hover:bg-border-muted hover:text-text-heading dark:hover:bg-surface-hover transition-colors cursor-pointer shrink-0 disabled:opacity-40 disabled:pointer-events-none ${FOCUS_RING}`;
export const PRIMARY_BUTTON = `inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-black text-white shadow-[0_6px_20px_-6px_var(--theme-accent)] transition-[filter] hover:brightness-110 cursor-pointer disabled:opacity-40 disabled:pointer-events-none disabled:shadow-none ${FOCUS_RING}`;
export const FIELD = "w-full rounded-2xl border border-border-strong bg-surface px-4 py-3 text-sm font-bold text-text-heading placeholder:font-medium placeholder:text-text-muted transition-[border-color,box-shadow] focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15 dark:border-border-muted dark:bg-surface-secondary";
export const FIELD_LABEL = "mb-2 block text-sm font-bold text-text-heading";
export const TEXT_CAPTION = "text-xs text-text-secondary dark:text-text-muted";
export const MICRO_LABEL = "text-xs font-bold uppercase tracking-wider text-text-muted";
export const ICON_WELL = "w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border";

export const TONE: Record<string, string> = {
  red: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  violet: "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20",
  cyan: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20",
  sky: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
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
  if (t.includes("LAB")) return "sky";
  return "zinc";
}

export function Badge({ tone = "zinc", children, className = "" }: { tone?: string; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide", TONE[tone] ?? TONE.zinc, className)}>
      {children}
    </span>
  );
}

/** Press feedback shared by every tappable surface. */
export const PRESS = { whileTap: { scale: 0.96 }, transition: SPRING } as const;

export function IconButton({ label, onClick, children, active, disabled, className = "" }: { label: string; onClick?: () => void; children: ReactNode; active?: boolean; disabled?: boolean; className?: string }) {
  return (
    <motion.button
      {...PRESS}
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      className={cn(ICON_BUTTON, "[&_svg]:h-4 [&_svg]:w-4", active && "!border-accent/30 !bg-accent/10 text-accent-ink", className)}
    >
      {children}
    </motion.button>
  );
}

/** PageShell + TitleBlock: back on the left, actions on the right, title block underneath. */
export function PageShell({ eyebrow, title, subtitle, onBack, actions, children }: { eyebrow?: ReactNode; title: ReactNode; subtitle?: ReactNode; onBack?: () => void; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 pt-3 text-left sm:pt-5">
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
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SOFT_SPRING, delay: 0.03 }} className="flex min-w-0 flex-col items-start">
          {eyebrow && <p className="mb-1 text-xs font-semibold leading-none text-text-muted dark:text-text-secondary">{eyebrow}</p>}
          <h1 className="text-balance font-outfit text-2xl font-black leading-tight tracking-tight text-text-heading sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1 text-xs font-medium text-text-secondary dark:text-text-muted sm:text-sm">{subtitle}</p>}
        </motion.div>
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
        {count !== undefined && (
          <motion.span key={count} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={SPRING} className="rounded-md border border-border-muted bg-surface-tertiary px-1.5 py-0.5 text-[11px] font-extrabold text-text-secondary dark:bg-surface-secondary dark:text-text-muted">
            {count}
          </motion.span>
        )}
      </h2>
      {action}
    </div>
  );
}

/** Segmented control whose active pill glides between segments. */
export function SegmentedControl<T extends string>({ options, value, onChange, className = "" }: { options: readonly { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; className?: string }) {
  const id = useId();
  return (
    <div role="tablist" className={cn("flex items-center gap-1 rounded-2xl border border-border-muted bg-surface-tertiary p-1 text-xs dark:bg-surface-secondary", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn("relative flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 font-bold transition-colors cursor-pointer", FOCUS_RING, active ? "text-accent-ink" : "text-text-secondary hover:text-text-heading dark:text-text-muted dark:hover:text-text-heading")}
          >
            {active && <motion.span layoutId={`seg-${id}`} transition={SPRING} className="absolute inset-0 rounded-xl bg-white shadow-xs dark:bg-surface" />}
            <span className="relative flex items-center gap-1.5 font-extrabold">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Horizontal chip filter; the accent pill slides to the selection. */
export function ChipTabs<T extends string>({ options, value, onChange, className = "" }: { options: readonly { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; className?: string }) {
  const id = useId();
  return (
    <div role="tablist" className={cn("hide-scrollbar -mx-1 flex w-full items-center gap-1.5 overflow-x-auto px-1 py-0.5", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <motion.button
            {...PRESS}
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn("relative shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-black transition-colors cursor-pointer", FOCUS_RING, active ? "text-white" : "bg-surface-tertiary text-text-secondary hover:text-text-heading dark:bg-surface-secondary dark:text-text-muted dark:hover:text-text-heading")}
          >
            {active && <motion.span layoutId={`chip-${id}`} transition={SPRING} className="absolute inset-0 rounded-xl bg-accent shadow-[0_4px_14px_-4px_var(--theme-accent)]" />}
            <span className="relative">{o.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

export function SearchField({ value, onChange, placeholder, inputRef, shortcut, icon }: { value: string; onChange: (v: string) => void; placeholder: string; inputRef?: React.Ref<HTMLInputElement>; shortcut?: string; icon?: ReactNode }) {
  return (
    <div className="group relative">
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted transition-colors group-focus-within:text-accent-ink [&_svg]:h-4 [&_svg]:w-4">{icon ?? <Search />}</span>
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cn(FIELD, "py-2.5 pl-10 pr-10 [&::-webkit-search-cancel-button]:hidden")}
      />
      <AnimatePresence initial={false} mode="wait">
        {value ? (
          <motion.button
            key="clear"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={SPRING}
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-text-muted hover:bg-surface-tertiary hover:text-text-heading"
          >
            <X className="h-3.5 w-3.5" />
          </motion.button>
        ) : (
          shortcut && (
            <motion.kbd key="kbd" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-border-muted bg-surface-secondary px-1.5 py-0.5 font-mono text-[10px] font-bold text-text-muted sm:block">
              {shortcut}
            </motion.kbd>
          )
        )}
      </AnimatePresence>
    </div>
  );
}

export function EmptyPanel({ icon, title, description, action }: { icon: ReactNode; title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={SOFT_SPRING} className="flex flex-col items-center rounded-[28px] border border-dashed border-border-strong p-8 text-center">
      <motion.div initial={{ y: 6, rotate: -8 }} animate={{ y: 0, rotate: 0 }} transition={{ ...SOFT_SPRING, delay: 0.08 }} className={cn(ICON_WELL, "h-12 w-12", TONE.zinc)}>
        {icon}
      </motion.div>
      <h3 className="mt-3 text-sm font-black text-text-heading">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-text-secondary dark:text-text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </motion.div>
  );
}

export function ErrorBanner({ title, message, onRetry }: { title: string; message: string; onRetry?: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} role="alert" className="flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-red-700 dark:text-red-300">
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
    </motion.div>
  );
}

export function ListSkeleton({ rows = 3, grid = false }: { rows?: number; grid?: boolean }) {
  return (
    <div className={grid ? "grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3" : "space-y-3"} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="shimmer h-[132px] rounded-[24px] border border-border-muted" style={{ animationDelay: `${i * 90}ms` }} />
      ))}
    </div>
  );
}

export function ProgressBar({ value, max, tone = "accent" }: { value: number; max: number; tone?: "accent" | "emerald" }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-tertiary dark:bg-surface" role="progressbar" aria-valuenow={value} aria-valuemax={max}>
      <motion.div className={cn("h-full rounded-full", tone === "emerald" ? "bg-emerald-500" : "bg-accent")} initial={false} animate={{ width: `${pct}%` }} transition={SOFT_SPRING} />
    </div>
  );
}

/** Animated number that counts up when it scrolls into view. */
export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (v) => Math.round(v).toLocaleString());
  useEffect(() => {
    if (!inView) return;
    const c = animate(mv, value, { duration: 0.9, ease: [0.2, 0.8, 0.2, 1] });
    return () => c.stop();
  }, [inView, value, mv]);
  return <motion.span ref={ref}>{rounded}</motion.span>;
}

export function Toast({ message }: { message: string | null }) {
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4">
      <AnimatePresence>
        {message && (
          <motion.div
            key={message}
            initial={{ opacity: 0, y: 24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={SPRING}
            className="rounded-2xl border border-border-strong bg-surface-raised px-4 py-2.5 text-sm font-bold text-text-heading shadow-xl"
          >
            {message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Bottom sheet in the AmazeCC shape: a grab handle, a title card with a close
 * button, then content. Springs up from the bottom on phones (drag down to
 * dismiss) and pops in centred on wider screens.
 */
export function BottomSheet({ open, onClose, title, subtitle, children, maxWidth = "max-w-lg" }: { open: boolean; onClose: () => void; title: ReactNode; subtitle?: ReactNode; children: ReactNode; maxWidth?: string }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ y: "100%", opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={onDragEnd}
            className={cn("relative flex max-h-[92dvh] w-full flex-col rounded-t-[28px] border border-border-strong bg-background shadow-2xl sm:rounded-[28px]", maxWidth)}
          >
            <div className="flex cursor-grab justify-center pb-1 pt-3 active:cursor-grabbing">
              <span className="h-1 w-10 rounded-full bg-border-strong" />
            </div>
            <div className="overflow-y-auto overscroll-contain px-5 pb-6 sm:px-6" onPointerDownCapture={(e) => e.stopPropagation()}>
              <div className="mb-5 mt-2 flex items-center justify-between gap-3 rounded-[24px] border border-border-muted bg-surface-secondary/60 p-4 pl-5 dark:bg-surface/60">
                <div className="min-w-0">
                  <h2 className="font-outfit text-lg font-black text-text-heading">{title}</h2>
                  {subtitle && <div className="mt-0.5 text-xs text-text-secondary dark:text-text-muted">{subtitle}</div>}
                </div>
                <IconButton label="Close" onClick={onClose}>
                  <X />
                </IconButton>
              </div>
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
