"use client";

import { BellRing, CheckCircle2, Flame, Sparkles, X } from "lucide-react";
import { t } from "@/lib/i18n";
import type { AgendaItem } from "@/types/event";

interface PerformerPrepTrackerProps {
  items: AgendaItem[];
  selectedActId: string;
  onSelectAct: (actId: string) => void;
}

export function PerformerPrepTracker({
  items,
  selectedActId,
  onSelectAct,
}: PerformerPrepTrackerProps) {
  const copy = t("en");
  const sorted = [...items].sort((a, b) => a.order - b.order);
  const selectedItem = sorted.find((item) => item.id === selectedActId) ?? null;

  let banner: {
    tone: "live" | "urgent" | "ready" | "info" | "done" | "delayed";
    text: string;
  } | null = null;

  if (selectedItem) {
    if (selectedItem.status === "ongoing") {
      banner = { tone: "live", text: copy.prepOngoing };
    } else if (selectedItem.status === "previous") {
      banner = { tone: "done", text: copy.prepCompleted };
    } else if (selectedItem.status === "delayed") {
      banner = { tone: "delayed", text: copy.prepDelayed };
    } else {
      const ongoingIdx = sorted.findIndex((item) => item.status === "ongoing");
      const selectedIdx = sorted.findIndex((item) => item.id === selectedItem.id);

      let actsAway = 0;
      if (ongoingIdx !== -1) {
        actsAway = sorted
          .slice(ongoingIdx + 1, selectedIdx + 1)
          .filter((item) => item.status !== "previous").length;
      } else {
        actsAway = sorted
          .slice(0, selectedIdx + 1)
          .filter((item) => item.status !== "previous").length;
      }

      if (actsAway === 1) {
        banner = { tone: "urgent", text: copy.prepOneAway };
      } else if (actsAway === 2) {
        banner = { tone: "ready", text: copy.prepTwoAway };
      } else if (actsAway > 2) {
        banner = { tone: "info", text: copy.prepWaiting(actsAway) };
      }
    }
  }

  const toneClasses = {
    live: "border-rose-500/45 bg-rose-50 text-rose-900 shadow-sm dark:border-rose-500/60 dark:bg-rose-950/50 dark:text-rose-100 dark:shadow-[0_0_24px_rgba(225,29,72,0.25)]",
    urgent:
      "border-cyan-600/50 bg-cyan-50 text-cyan-950 shadow-sm dark:border-cyan-400/70 dark:bg-cyan-950/55 dark:text-cyan-100 dark:shadow-[0_0_24px_rgba(34,211,238,0.22)]",
    ready:
      "border-amber-600/45 bg-amber-50 text-amber-950 shadow-sm dark:border-amber-400/60 dark:bg-amber-950/45 dark:text-amber-100 dark:shadow-[0_0_20px_rgba(251,191,36,0.16)]",
    delayed: "border-orange-500/45 bg-orange-50 text-orange-950 dark:border-orange-400/50 dark:bg-orange-950/40 dark:text-orange-100",
    info: "border-cyan-600/30 bg-cyan-50/70 text-cyan-900 dark:border-cyan-400/30 dark:bg-cyan-950/30 dark:text-cyan-100",
    done: "border-emerald-600/35 bg-emerald-50 text-emerald-900 dark:border-emerald-400/40 dark:bg-emerald-950/30 dark:text-emerald-100",
  };

  return (
    <section
      aria-label={copy.prepHeading}
      className="glass-card space-y-3 rounded-2xl p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BellRing className="h-4 w-4 text-cyan-700 dark:text-cyan-400" />
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-800 dark:text-cyan-300">
            {copy.prepHeading}
          </h2>
        </div>
        {selectedItem && (
          <button
            type="button"
            onClick={() => onSelectAct("")}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-stone-600 transition hover:bg-stone-200/70 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-200"
          >
            <X className="h-3.5 w-3.5" />
            <span>{copy.prepClear}</span>
          </button>
        )}
      </div>

      <div>
        <label htmlFor="performer-prep-select" className="sr-only">
          {copy.prepPlaceholder}
        </label>
        <select
          id="performer-prep-select"
          value={selectedActId}
          onChange={(e) => onSelectAct(e.target.value)}
          className="min-h-[44px] w-full rounded-xl border border-amber-900/15 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 dark:border-white/15 dark:bg-[#12070d] dark:text-stone-100 dark:focus:border-cyan-400 dark:focus:ring-cyan-400/25"
        >
          <option value="">{copy.prepPlaceholder}</option>
          {sorted.map((item) => (
            <option key={item.id} value={item.id}>
              #{String(item.order).padStart(2, "0")} — {item.title} (
              {item.performers})
            </option>
          ))}
        </select>
      </div>

      {banner && (
        <div
          role="status"
          aria-live="polite"
          className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-medium ${
            toneClasses[banner.tone]
          }`}
        >
          {banner.tone === "live" || banner.tone === "urgent" ? (
            <Flame className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700 dark:text-cyan-300" />
          ) : banner.tone === "done" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
          ) : (
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
          )}
          <span>{banner.text}</span>
        </div>
      )}
    </section>
  );
}
