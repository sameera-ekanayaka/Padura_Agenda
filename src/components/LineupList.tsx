"use client";

import { useState } from "react";
import { ChevronDown, Clock, FileText, Users } from "lucide-react";
import { formatAdjustedTime } from "@/lib/time";
import { t } from "@/lib/i18n";
import type { AgendaItem, ItemCategory, ItemStatus, Locale } from "@/types/event";

interface LineupListProps {
  items: AgendaItem[];
  delayMinutes: number;
  selectedActId: string;
  locale: Locale;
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
      return "border-rose-400/60 bg-rose-500/20 text-rose-200";
    case "upcoming":
      return "border-amber-400/30 bg-amber-400/10 text-amber-200";
    case "delayed":
      return "border-orange-400/50 bg-orange-500/20 text-orange-200";
    case "previous":
    default:
      return "border-white/10 bg-white/5 text-stone-400";
  }
}

export function LineupList({
  items,
  delayMinutes,
  selectedActId,
  locale,
}: LineupListProps) {
  const copy = t(locale);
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
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300/90">
          {copy.lineupHeading}
        </h2>
        <span className="text-xs text-stone-400">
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
                  ? "border-amber-400/60 bg-amber-400/20 text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.2)]"
                  : "border-white/10 bg-white/[0.04] text-stone-300 hover:border-white/25 hover:text-white"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Ordered Lineup */}
      {filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-6 text-center text-sm text-stone-400">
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
            const displayTitle =
              locale === "si" && item.titleSi ? item.titleSi : item.title;

            return (
              <div
                key={item.id}
                className={`rounded-2xl transition ${
                  isOngoing
                    ? "border border-rose-500/50 bg-rose-950/35 shadow-[0_0_24px_rgba(225,29,72,0.16)] backdrop-blur-md"
                    : "glass-card"
                } ${
                  isYourAct
                    ? "ring-2 ring-cyan-400/75 shadow-[0_0_20px_rgba(34,211,238,0.18)]"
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
                      <span className="tabular-nums rounded-md bg-white/10 px-2 py-0.5 text-xs font-bold text-amber-300">
                        #{String(item.order).padStart(2, "0")}
                      </span>

                      <span className="tabular-nums inline-flex items-center gap-1 text-xs font-semibold text-stone-200">
                        <Clock className="h-3.5 w-3.5 text-amber-400/80" />
                        {adjustedTime}
                        {delayMinutes !== 0 && (
                          <span className="text-[11px] text-stone-500 line-through">
                            {plannedFormatted}
                          </span>
                        )}
                      </span>

                      <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-stone-300">
                        {copy.categories[item.category]}
                      </span>

                      {isYourAct && (
                        <span className="rounded-full border border-cyan-400/50 bg-cyan-400/15 px-2.5 py-0.5 text-[11px] font-bold text-cyan-200">
                          {copy.prepYourAct}
                        </span>
                      )}
                    </div>

                    <h3
                      className={`text-base font-semibold leading-snug text-stone-50 ${
                        locale === "si" ? "font-sinhala" : ""
                      }`}
                    >
                      {displayTitle}
                    </h3>

                    <p className="flex items-center gap-1.5 text-sm text-stone-300">
                      <Users className="h-3.5 w-3.5 shrink-0 text-stone-400" />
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
                      className={`h-4 w-4 text-stone-400 transition-transform duration-200 ${
                        isExpanded ? "rotate-180 text-amber-300" : ""
                      }`}
                    />
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-white/10 px-4 py-3 text-sm text-stone-300">
                    <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300/80">
                      <FileText className="h-3.5 w-3.5" />
                      <span>{copy.stageNotesLabel}</span>
                    </div>
                    <p className="leading-relaxed text-stone-300">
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
