"use client";

import { t } from "@/lib/i18n";
import type { AgendaItem, ItemStatus } from "@/types/event";

interface LineupListProps {
  items: AgendaItem[];
  selectedActId: string;
}

function getStatusBadgeStyle(status: ItemStatus): string {
  switch (status) {
    case "ongoing":
      return "border-rose-500/45 bg-rose-50 text-rose-800 dark:border-rose-400/60 dark:bg-rose-500/20 dark:text-rose-200";
    case "upcoming":
      return "border-amber-600/30 bg-amber-100/80 text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200";
    case "delayed":
      return "border-orange-500/40 bg-orange-100 text-orange-900 dark:border-orange-400/50 dark:bg-orange-500/20 dark:text-orange-200";
    case "previous":
    default:
      return "border-stone-300 bg-stone-100 text-stone-600 dark:border-white/10 dark:bg-white/5 dark:text-stone-400";
  }
}

export function LineupList({
  items,
  selectedActId,
}: LineupListProps) {
  const copy = t("en");
  const sorted = [...items].sort((a, b) => a.order - b.order);

  return (
    <section aria-label={copy.lineupHeading} className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-800 dark:text-amber-300/90">
          {copy.lineupHeading}
        </h2>
        <span className="text-xs text-stone-600 dark:text-stone-400">
          {copy.itemsCount(sorted.length)}
        </span>
      </div>

      {/* Ordered Lineup */}
      {sorted.length === 0 ? (
        <div className="glass-card rounded-2xl p-6 text-center text-sm text-stone-500 dark:text-stone-400">
          {copy.emptyFilter}
        </div>
      ) : (
        <div className="space-y-2.5">
          {sorted.map((item) => {
            const isYourAct = item.id === selectedActId;
            const isOngoing = item.status === "ongoing";
            const isPrevious = item.status === "previous";

            return (
              <div
                key={item.id}
                className={`flex min-h-[56px] items-center justify-between gap-3 rounded-2xl px-4 py-3 transition ${
                  isOngoing
                    ? "border border-rose-500/45 bg-rose-50/90 shadow-sm backdrop-blur-md dark:border-rose-500/50 dark:bg-rose-950/35 dark:shadow-[0_0_24px_rgba(225,29,72,0.16)]"
                    : "glass-card"
                } ${
                  isYourAct
                    ? "ring-2 ring-cyan-600/75 dark:ring-cyan-400/75 dark:shadow-[0_0_20px_rgba(34,211,238,0.18)]"
                    : ""
                } ${isPrevious ? "opacity-75" : ""}`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="tabular-nums shrink-0 rounded-md bg-amber-900/10 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-white/10 dark:text-amber-300">
                    #{String(item.order).padStart(2, "0")}
                  </span>

                  <h3 className="min-w-0 flex-1 text-base font-semibold leading-snug text-stone-900 dark:text-stone-50">
                    {item.title}
                  </h3>

                  {isYourAct && (
                    <span className="shrink-0 rounded-full border border-cyan-600/45 bg-cyan-50 px-2.5 py-0.5 text-[11px] font-bold text-cyan-800 dark:border-cyan-400/50 dark:bg-cyan-400/15 dark:text-cyan-200">
                      {copy.prepYourAct}
                    </span>
                  )}
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getStatusBadgeStyle(
                    item.status
                  )}`}
                >
                  {isOngoing && (
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
                    </span>
                  )}
                  {copy.statuses[item.status]}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
