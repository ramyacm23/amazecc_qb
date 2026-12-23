import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, GraduationCap } from "lucide-react";
import { courseTitle, searchCatalogue } from "./catalogue";
import { cn, FIELD, SPRING } from "./ui";

export interface PickerOption {
  code: string;
  title?: string;
  hint?: string;
}

/**
 * Course code combobox: type a code or a course name, pick from your courses,
 * community courses or the full VIT catalogue — or just keep what you typed.
 */
export default function CoursePicker({
  value,
  onChange,
  preferred = [],
  placeholder = "Course code or name, e.g. BCSE101L",
  autoFocus,
  id,
}: {
  value: string;
  onChange: (code: string) => void;
  preferred?: PickerOption[];
  placeholder?: string;
  autoFocus?: boolean;
  id?: string;
}) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const blurTimer = useRef<number>(0);

  // Follow a value set from outside (prefill, draft restore, reset after add).
  useEffect(() => {
    setQuery((q) => (q.trim().toUpperCase() === value ? q : value));
  }, [value]);

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    const seen = new Set<string>();
    const out: PickerOption[] = [];
    const push = (o: PickerOption) => {
      if (seen.has(o.code)) return;
      seen.add(o.code);
      out.push({ ...o, title: o.title ?? courseTitle(o.code) });
    };
    for (const p of preferred) {
      const t = (p.title ?? courseTitle(p.code) ?? "").toLowerCase();
      if (!q || p.code.toLowerCase().includes(q) || t.includes(q)) push(p);
    }
    if (q) for (const c of searchCatalogue(q, 10)) push(c);
    return out.slice(0, 10);
  }, [query, preferred]);

  const pick = (o: PickerOption) => {
    setQuery(o.code);
    onChange(o.code);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) setOpen(true);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(options.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter" && open && options[active]) {
      e.preventDefault();
      pick(options[active]);
    } else if (e.key === "Escape") setOpen(false);
  };

  const title = courseTitle(value);

  return (
    <div className="relative">
      <div className="group relative">
        <GraduationCap className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted transition-colors group-focus-within:text-accent-ink" />
        <input
          id={id}
          autoFocus={autoFocus}
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          value={query}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onBlur={() => (blurTimer.current = window.setTimeout(() => setOpen(false), 120))}
          onChange={(e) => {
            const v = e.target.value.toUpperCase().replace(/\s{2,}/g, " ");
            setQuery(e.target.value);
            onChange(v.trim());
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
          className={cn(FIELD, "pl-10 uppercase placeholder:normal-case")}
        />
      </div>
      <AnimatePresence>
        {value && title && !open && (
          <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-1 overflow-hidden px-1 pt-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <Check className="h-3.5 w-3.5" /> {title}
          </motion.p>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {open && options.length > 0 && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={SPRING}
            onMouseDown={() => clearTimeout(blurTimer.current)}
            className="absolute inset-x-0 top-full z-20 mt-2 max-h-72 origin-top overflow-y-auto rounded-2xl border border-border-strong bg-surface-raised p-1.5 shadow-xl"
          >
            {options.map((o, i) => (
              <li key={o.code} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(o)}
                  className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors", i === active ? "bg-accent/10" : "hover:bg-surface-secondary")}
                >
                  <span className="w-24 shrink-0 font-mono text-xs font-black text-text-heading">{o.code}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-text-secondary dark:text-text-muted">{o.title ?? "—"}</span>
                  {o.hint && <span className="shrink-0 rounded-md bg-surface-tertiary px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-text-muted dark:bg-surface">{o.hint}</span>}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
