import { motion } from "framer-motion";
import { Check, Clock, ExternalLink, LogIn, LogOut, Monitor, Moon, Sun, UserRound } from "lucide-react";
import type { AmazeUser } from "./auth";
import { PALETTES, type PaletteKey, type Submission, type ThemeMode } from "./store";
import { Badge, BottomSheet, cn, FOCUS_RING, GHOST_BUTTON, MICRO_LABEL, PRIMARY_BUTTON, SegmentedControl, SPRING, toneForType } from "./ui";

/** Settings sheet: Amaze ID account, your submissions, theme and accent. */
export default function Appearance({
  open,
  onClose,
  mode,
  setMode,
  palette,
  setPalette,
  user,
  onSignIn,
  onSignOut,
  submissions,
}: {
  open: boolean;
  onClose: () => void;
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
  palette: PaletteKey;
  setPalette: (p: PaletteKey) => void;
  user: AmazeUser | null;
  onSignIn: () => void;
  onSignOut: () => void;
  submissions: Submission[];
}) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Settings" maxWidth="max-w-md">
      <p className={cn(MICRO_LABEL, "mb-2")}>Amaze ID</p>
      <div className="flex items-center gap-3 rounded-[24px] border border-border-muted bg-surface p-4 dark:bg-surface-secondary">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent/10 font-outfit text-lg font-black text-accent-ink">{user ? (user.name || user.email).slice(0, 1).toUpperCase() : <UserRound className="h-5 w-5" />}</div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-black text-text-heading">{user ? user.name || "Signed in" : "Not signed in"}</p>
          <p className="truncate text-xs text-text-secondary dark:text-text-muted">{user ? user.email : "Only needed to upload papers."}</p>
        </div>
        {user ? (
          <button type="button" className={GHOST_BUTTON} onClick={onSignOut}>
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        ) : (
          <motion.button whileTap={{ scale: 0.95 }} type="button" className={cn(PRIMARY_BUTTON, "px-3 py-2 text-xs")} onClick={onSignIn}>
            <LogIn className="h-3.5 w-3.5" /> Sign in
          </motion.button>
        )}
      </div>

      {submissions.length > 0 && (
        <>
          <p className={cn(MICRO_LABEL, "mb-2 mt-6")}>Your submissions · {submissions.length}</p>
          <ul className="space-y-2">
            {submissions.slice(0, 8).map((s) => (
              <li key={s.at} className="flex items-center gap-3 rounded-2xl border border-border-muted bg-surface px-3 py-2.5 dark:bg-surface-secondary">
                <Clock className="h-4 w-4 shrink-0 text-amber-500" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-text-heading">{s.title}</p>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <span className="font-mono text-[11px] font-black text-text-secondary">{s.courseCode}</span>
                    <Badge tone={toneForType(s.paperType)}>{s.paperType}</Badge>
                    <span className="text-[11px] text-text-muted">{new Date(s.at).toLocaleDateString()}</span>
                  </div>
                </div>
                <a href={s.fileUrl} target="_blank" rel="noopener noreferrer" aria-label="Open link" className="rounded-lg p-1.5 text-text-muted hover:bg-surface-tertiary hover:text-text-heading">
                  <ExternalLink className="h-4 w-4" />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-2 px-1 text-xs text-text-muted">Submitted papers appear in the bank once an admin approves them.</p>
        </>
      )}

      <p className={cn(MICRO_LABEL, "mb-2 mt-6")}>Theme</p>
      <SegmentedControl
        value={mode}
        onChange={setMode}
        options={[
          { value: "light", label: <><Sun className="h-3.5 w-3.5" /> Light</> },
          { value: "dark", label: <><Moon className="h-3.5 w-3.5" /> Dark</> },
          { value: "system", label: <><Monitor className="h-3.5 w-3.5" /> System</> },
        ]}
      />

      <p className={cn(MICRO_LABEL, "mb-2 mt-6")}>Accent</p>
      <div className="grid grid-cols-5 gap-2">
        {(Object.keys(PALETTES) as PaletteKey[]).map((key) => (
          <motion.button
            whileTap={{ scale: 0.9 }}
            key={key}
            type="button"
            onClick={() => setPalette(key)}
            aria-pressed={palette === key}
            className={cn("flex flex-col items-center gap-1.5 rounded-xl border-2 p-2.5 transition-colors", FOCUS_RING, palette === key ? "border-accent bg-accent/5" : "border-transparent hover:bg-surface-secondary")}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full text-white shadow-xs" style={{ background: PALETTES[key].accent }}>
              {palette === key && (
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={SPRING}>
                  <Check className="h-4 w-4" />
                </motion.span>
              )}
            </span>
            <span className="text-[10px] font-bold text-text-secondary">{PALETTES[key].label}</span>
          </motion.button>
        ))}
      </div>
    </BottomSheet>
  );
}
