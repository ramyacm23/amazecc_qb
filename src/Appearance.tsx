import { useEffect } from "react";
import { Check, Monitor, Moon, Sun, X } from "lucide-react";
import { PALETTES, type PaletteKey, type ThemeMode } from "./store";
import { cn, FOCUS_RING, IconButton, MICRO_LABEL, SegmentedControl } from "./ui";

/** Bottom sheet (28px radius, per the AmazeCC radius scale) for theme + accent. */
export default function Appearance({
  open,
  onClose,
  mode,
  setMode,
  palette,
  setPalette,
}: {
  open: boolean;
  onClose: () => void;
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
  palette: PaletteKey;
  setPalette: (p: PaletteKey) => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div className={cn("fixed inset-0 z-40 transition-opacity", open ? "opacity-100" : "pointer-events-none opacity-0")} aria-hidden={!open}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Appearance"
        className={cn(
          "absolute inset-x-0 bottom-0 mx-auto w-full max-w-md rounded-t-[28px] border border-border-strong bg-surface-raised p-5 pb-8 shadow-2xl transition-transform duration-300 sm:bottom-6 sm:rounded-[28px]",
          open ? "translate-y-0" : "translate-y-full sm:translate-y-[120%]",
        )}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-border-strong sm:hidden" />
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-outfit text-lg font-black text-text-heading">Appearance</h2>
          <IconButton label="Close" onClick={onClose}>
            <X />
          </IconButton>
        </div>

        <p className={cn(MICRO_LABEL, "mb-2")}>Theme</p>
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
            <button
              key={key}
              type="button"
              onClick={() => setPalette(key)}
              aria-pressed={palette === key}
              className={cn("flex flex-col items-center gap-1.5 rounded-xl border-2 p-2.5 transition-all", FOCUS_RING, palette === key ? "border-accent bg-accent/5" : "border-transparent hover:bg-surface-secondary")}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full text-white shadow-xs" style={{ background: PALETTES[key].accent }}>
                {palette === key && <Check className="h-4 w-4" />}
              </span>
              <span className="text-[10px] font-bold text-text-secondary">{PALETTES[key].label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
