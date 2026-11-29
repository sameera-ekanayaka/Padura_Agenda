"use client";

import { useState } from "react";
import { ChevronDown, Clock, FileText, Users } from "lucide-react";
import { formatAdjustedTime } from "@/lib/time";
import { t } from "@/lib/i18n";
import type { AgendaItem, ItemCategory, ItemStatus } from "@/types/event";

interface LineupListProps {
  items: AgendaItem[];
  delayMinutes: number;
  selectedActId: string;
}

const CATEGORIES: Array<"All" | ItemCategory> = [
  "All",
  "Drama",
  "Music",
  "Dance",
  "Art",
  "Ceremony",
];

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
  delayMinutes,
  selectedActId,
}: LineupListProps) {
  const copy = t("en");
  const [activeCategory, setActiveCategory] = useState<"All" | ItemCategory>("All");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const sorted = [...items].sort((a, b) => a.order - b.order);
  const filtered =
    activeCategory === "All"
      ? sorted
      : sorted.filter((item) => item.category === activeCategory);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section aria-label={copy.lineupHeading} className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-800 dark:text-amber-300/90">
          {copy.lineupHeading}
        </h2>
        <span className="text-xs text-stone-600 dark:text-stone-400">
          {copy.itemsCount(filtered.length)}
        </span>
      </div>

      {/* Category Filter Pills */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {CATEGORIES.map((category) => {
          const isActive = activeCategory === category;
          const label =
            category === "All"
              ? copy.allCategories
              : copy.categories[category];
          return (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              className={`min-h-[44px] shrink-0 rounded-full border px-4 text-xs font-semibold transition active:scale-[0.97] ${
                isActive
                  ? "border-amber-600/50 bg-amber-500/15 text-amber-900 shadow-sm dark:border-amber-400/60 dark:bg-amber-400/20 dark:text-amber-200 dark:shadow-[0_0_16px_rgba(251,191,36,0.2)]"
                  : "border-amber-900/12 bg-white/75 text-stone-700 hover:border-amber-600/35 hover:text-stone-950 dark:border-white/10 dark:bg-white/[0.04] dark:text-stone-300 dark:hover:border-white/25 dark:hover:text-white"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Ordered Lineup */}
      {filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-6 text-center text-sm text-stone-500 dark:text-stone-400">
          {copy.emptyFilter}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const isExpanded = Boolean(expandedIds[item.id]);
            const isYourAct = item.id === selectedActId;
            const isOngoing = item.status === "ongoing";
            const isPrevious = item.status === "previous";
            const adjustedTime = formatAdjustedTime(item.plannedTime, delayMinutes);
            const plannedFormatted = formatAdjustedTime(item.plannedTime, 0);
            const displayTitle = item.title;

            return (
              <div
                key={item.id}
                className={`rounded-2xl transition ${
                  isOngoing
                    ? "border border-rose-500/45 bg-rose-50/90 shadow-sm backdrop-blur-md dark:border-rose-500/50 dark:bg-rose-950/35 dark:shadow-[0_0_24px_rgba(225,29,72,0.16)]"
                    : "glass-card"
                } ${
                  isYourAct
                    ? "ring-2 ring-cyan-600/75 dark:ring-cyan-400/75 dark:shadow-[0_0_20px_rgba(34,211,238,0.18)]"
                    : ""
                } ${isPrevious ? "opacity-75" : ""}`}
              >
                <button
                  type="button"
                  onClick={() => toggleExpand(item.id)}
                  aria-expanded={isExpanded}
                  className="flex min-h-[44px] w-full items-start justify-between gap-3 p-4 text-left"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tabular-nums rounded-md bg-amber-900/10 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-white/10 dark:text-amber-300">
                        #{String(item.order).padStart(2, "0")}
                      </span>

                      <span className="tabular-nums inline-flex items-center gap-1 text-xs font-semibold text-stone-700 dark:text-stone-200">
                        <Clock className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400/80" />
                        {adjustedTime}
                        {delayMinutes !== 0 && (
                          <span className="text-[11px] text-stone-500 line-through">
                            {plannedFormatted}
                          </span>
                        )}
                      </span>

                      <span className="rounded-md border border-stone-300/80 bg-stone-100/80 px-2 py-0.5 text-[11px] font-medium text-stone-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-stone-300">
                        {copy.categories[item.category]}
                      </span>

                      {isYourAct && (
                        <span className="rounded-full border border-cyan-600/45 bg-cyan-50 px-2.5 py-0.5 text-[11px] font-bold text-cyan-800 dark:border-cyan-400/50 dark:bg-cyan-400/15 dark:text-cyan-200">
                          {copy.prepYourAct}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-semibold leading-snug text-stone-900 dark:text-stone-50">
                      {displayTitle}
                    </h3>

                    <p className="flex items-center gap-1.5 text-sm text-stone-600 dark:text-stone-300">
                      <Users className="h-3.5 w-3.5 shrink-0 text-stone-500 dark:text-stone-400" />
                      <span className="truncate">{item.performers}</span>
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getStatusBadgeStyle(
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

                    <ChevronDown
                      className={`h-4 w-4 text-stone-500 transition-transform duration-200 dark:text-stone-400 ${
                        isExpanded ? "rotate-180 text-amber-700 dark:text-amber-300" : ""
                      }`}
                    />
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-amber-900/10 px-4 py-3 text-sm text-stone-700 dark:border-white/10 dark:text-stone-300">
                    <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300/80">
                      <FileText className="h-3.5 w-3.5" />
                      <span>{copy.stageNotesLabel}</span>
                    </div>
                    <p className="leading-relaxed text-stone-700 dark:text-stone-300">
                      {item.stageNotes?.trim() ? item.stageNotes : copy.noNotes}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
