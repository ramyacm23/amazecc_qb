import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Trash2 } from "lucide-react";
import CoursePicker, { type PickerOption } from "./CoursePicker";
import { courseTitle } from "./catalogue";
import type { CourseStatus } from "./store";
import { BottomSheet, cn, EmptyPanel, MICRO_LABEL, PRIMARY_BUTTON, SegmentedControl, SPRING } from "./ui";

/**
 * Your courses, split into this semester and completed ones. The main AmazeCC app
 * reads these from VTOP; here you pick them once and they stay on this device.
 */
export default function MyCourses({
  open,
  onClose,
  myCourses,
  setStatus,
  community,
}: {
  open: boolean;
  onClose: () => void;
  myCourses: Record<string, CourseStatus>;
  setStatus: (code: string, s: CourseStatus | null) => void;
  community: PickerOption[];
}) {
  const [code, setCode] = useState("");
  const [status, setNewStatus] = useState<CourseStatus>("current");
  const [pickerKey, setPickerKey] = useState(0);

  const add = () => {
    const c = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,}/.test(c)) return;
    setStatus(c, status);
    setCode("");
    setPickerKey((k) => k + 1);
  };

  const groups: Array<[CourseStatus, string]> = [
    ["current", "Current semester"],
    ["completed", "Completed"],
  ];
  const entries = Object.entries(myCourses);

  return (
    <BottomSheet open={open} onClose={onClose} title="My courses" subtitle="Powers the Current Semester and Completed filters. Saved on this device.">
      <div className="space-y-3 rounded-[24px] border border-border-muted bg-surface-secondary/50 p-4 dark:bg-surface/40">
        <CoursePicker key={pickerKey} value={code} onChange={setCode} preferred={community} placeholder="Add a course — code or name" />
        <div className="flex gap-2">
          <SegmentedControl
            className="flex-1"
            value={status}
            onChange={setNewStatus}
            options={[
              { value: "current", label: "This semester" },
              { value: "completed", label: "Completed" },
            ]}
          />
          <motion.button whileTap={{ scale: 0.95 }} type="button" onClick={add} disabled={!/^[A-Z0-9]{4,}/.test(code.trim().toUpperCase())} className={cn(PRIMARY_BUTTON, "px-4")}>
            <Plus className="h-4 w-4" /> Add
          </motion.button>
        </div>
      </div>

      <div className="mt-6 space-y-6">
        {entries.length === 0 ? (
          <EmptyPanel icon={<Plus className="h-6 w-6" />} title="No courses yet" description="Add the courses you're taking this semester and the ones you've finished." />
        ) : (
          groups.map(([s, label]) => {
            const list = entries.filter(([, v]) => v === s).map(([c]) => c).sort();
            if (!list.length) return null;
            return (
              <section key={s}>
                <p className={cn(MICRO_LABEL, "mb-2 px-1")}>
                  {label} · {list.length}
                </p>
                <ul className="space-y-2">
                  <AnimatePresence initial={false}>
                    {list.map((c) => (
                      <motion.li
                        key={c}
                        layout
                        initial={{ opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 24, height: 0, marginTop: 0 }}
                        transition={SPRING}
                        className="flex items-center gap-3 rounded-2xl border border-border-muted bg-surface px-3 py-2.5 dark:bg-surface-secondary"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-mono text-xs font-black text-text-heading">{c}</p>
                          <p className="truncate text-xs text-text-secondary dark:text-text-muted">{courseTitle(c) ?? "Custom course"}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStatus(c, s === "current" ? "completed" : "current")}
                          className="shrink-0 rounded-lg bg-surface-tertiary px-2 py-1 text-[11px] font-extrabold text-text-secondary hover:text-text-heading dark:bg-surface"
                        >
                          {s === "current" ? "Mark completed" : "Move to current"}
                        </button>
                        <button type="button" onClick={() => setStatus(c, null)} aria-label={`Remove ${c}`} className="shrink-0 rounded-lg p-1.5 text-text-muted hover:bg-red-500/10 hover:text-red-500">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              </section>
            );
          })
        )}
      </div>
    </BottomSheet>
  );
}
