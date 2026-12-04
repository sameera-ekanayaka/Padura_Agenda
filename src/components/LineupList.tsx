"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Radio, Search, X } from "lucide-react";
import {
  formatWebOrder,
  getAgendaNumber,
  matchesAgendaQuery,
} from "@/lib/agendaNumber";
import { t } from "@/lib/i18n";
import type { AgendaItem, ItemStatus } from "@/types/event";

interface LineupListProps {
  items: AgendaItem[];
}

type LineupTab = "upcoming" | "all" | "ended";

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
}: LineupListProps) {
  const copy = t("en");
  const [activeTab, setActiveTab] = useState<LineupTab>("upcoming");
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingScrollLive, setPendingScrollLive] = useState(false);
  const ongoingRowRef = useRef<HTMLDivElement | null>(null);

  const sorted = useMemo(
    () => [...items].sort((a, b) => a.order - b.order),
    [items]
  );

  const ongoingItem = sorted.find((item) => item.status === "ongoing") ?? null;
  const upcomingCount = sorted.filter((item) => item.status !== "previous").length;
  const endedCount = sorted.length - upcomingCount;

  const tabFiltered = useMemo(() => {
    if (activeTab === "upcoming") {
      return sorted.filter((item) => item.status !== "previous");
    }
    if (activeTab === "ended") {
      return sorted.filter((item) => item.status === "previous");
    }
    // In "All", show Live & Upcoming first, with Ended acts grouped cleanly at the bottom
    const active = sorted.filter((item) => item.status !== "previous");
    const ended = sorted.filter((item) => item.status === "previous");
    return [...active, ...ended];
  }, [sorted, activeTab]);

  const filtered = useMemo(
    () => tabFiltered.filter((item) => matchesAgendaQuery(item, searchQuery)),
    [tabFiltered, searchQuery]
  );

  const allSearchMatchesCount = useMemo(() => {
    if (!searchQuery.trim()) return 0;
    return sorted.filter((item) => matchesAgendaQuery(item, searchQuery)).length;
  }, [sorted, searchQuery]);

  useEffect(() => {
    if (!pendingScrollLive) return;
    setPendingScrollLive(false);
    const id = window.requestAnimationFrame(() => {
      ongoingRowRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    });
    return () => window.cancelAnimationFrame(id);
  }, [pendingScrollLive, activeTab, searchQuery]);

  const handleJumpToLive = () => {
    if (!ongoingItem) return;
    if (activeTab === "ended") setActiveTab("upcoming");
    if (searchQuery) setSearchQuery("");
    setPendingScrollLive(true);
  };

  const tabs: Array<{ key: LineupTab; label: string; count: number }> = [
    { key: "upcoming", label: "Upcoming", count: upcomingCount },
    { key: "all", label: "All", count: sorted.length },
    { key: "ended", label: "Ended", count: endedCount },
  ];

  return (
    <section aria-label={copy.lineupHeading} className="space-y-2.5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-800 dark:text-amber-300/90">
          {copy.lineupHeading}
        </h2>

        <div className="flex items-center gap-2">
          {ongoingItem && (
            <button
              type="button"
              onClick={handleJumpToLive}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-rose-500/40 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800 shadow-sm transition hover:bg-rose-100 active:scale-[0.97] dark:border-rose-400/50 dark:bg-rose-500/15 dark:text-rose-200 dark:hover:bg-rose-500/25"
            >
              <Radio className="h-3 w-3 text-rose-600 dark:text-rose-400" />
              <span>Jump to Live</span>
            </button>
          )}
          <span className="tabular-nums text-[11px] text-stone-600 dark:text-stone-400">
            {copy.itemsCount(filtered.length)}
          </span>
        </div>
      </div>

      {/* Controls: Search + Status Tabs */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400 dark:text-stone-500"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by # or item name..."
            aria-label="Search lineup by number or item name"
            className="min-h-[38px] w-full rounded-xl border border-amber-900/15 bg-white/85 pl-8 pr-8 text-xs text-stone-900 placeholder:text-stone-400 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 dark:border-white/12 dark:bg-[#140a10]/90 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-amber-400 dark:focus:ring-amber-400/20 sm:text-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-200/70 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Filter lineup by status"
          className="inline-flex shrink-0 rounded-xl border border-amber-900/12 bg-white/80 p-0.5 shadow-sm dark:border-white/10 dark:bg-black/40 dark:shadow-none"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.key)}
                className={`min-h-[30px] flex-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap transition sm:flex-initial ${
                  isActive
                    ? "bg-amber-500/15 text-amber-900 ring-1 ring-amber-600/35 dark:bg-amber-400/20 dark:text-amber-200 dark:ring-amber-400/40"
                    : "text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200"
                }`}
              >
                {tab.label}{" "}
                <span className="tabular-nums opacity-70">({tab.count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Compact Lineup Container */}
      {filtered.length === 0 ? (
        <div className="glass-card space-y-2 rounded-xl p-5 text-center text-xs text-stone-500 dark:text-stone-400 sm:text-sm">
          <p>
            {searchQuery.trim()
              ? `No matches in ${tabs.find((t) => t.key === activeTab)?.label ?? "this"} tab.`
              : activeTab === "upcoming"
              ? "All items have been completed."
              : copy.emptyFilter}
          </p>
          {searchQuery.trim() && activeTab !== "all" && allSearchMatchesCount > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className="inline-flex min-h-[34px] items-center rounded-full border border-amber-600/35 bg-amber-100/80 px-3 text-xs font-semibold text-amber-900 transition hover:bg-amber-200/70 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200"
            >
              Show {allSearchMatchesCount} match
              {allSearchMatchesCount === 1 ? "" : "es"} in All
            </button>
          )}
          {!searchQuery.trim() && activeTab === "upcoming" && endedCount > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className="inline-flex min-h-[34px] items-center rounded-full border border-amber-600/35 bg-amber-100/80 px-3 text-xs font-semibold text-amber-900 transition hover:bg-amber-200/70 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200"
            >
              View all {sorted.length} items
            </button>
          )}
        </div>
      ) : (
        <div className="glass-card divide-y divide-amber-900/10 overflow-hidden rounded-xl dark:divide-white/10">
          {filtered.map((item, idx) => {
            const isOngoing = item.status === "ongoing";
            const isPrevious = item.status === "previous";
            const showEndedDivider =
              activeTab === "all" &&
              isPrevious &&
              (idx === 0 || filtered[idx - 1].status !== "previous");

            return (
              <div key={item.id}>
                {showEndedDivider && (
                  <div className="bg-stone-100/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500 dark:bg-white/[0.04] dark:text-stone-400 sm:px-3.5">
                    Ended Acts
                  </div>
                )}
                <div
                  ref={isOngoing ? ongoingRowRef : undefined}
                  className={`flex min-h-[42px] items-start justify-between gap-2 px-3 py-2 transition sm:items-center sm:px-3.5 ${
                    isOngoing
                      ? "border-l-[3px] border-l-rose-500 bg-rose-500/[0.08] dark:bg-rose-500/15"
                      : ""
                  } ${isPrevious ? "opacity-65" : ""}`}
                >
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 sm:flex-nowrap sm:gap-2">
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="tabular-nums rounded-md bg-amber-900/10 px-1.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-white/10 dark:text-amber-300">
                        {formatWebOrder(item.order)}
                      </span>
                      <span className="tabular-nums rounded-md border border-stone-300/70 bg-stone-100/80 px-1.5 py-0.5 text-[10px] font-medium text-stone-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-stone-400">
                        Agenda {getAgendaNumber(item)}
                      </span>
                    </div>

                    <h3 className="min-w-0 flex-1 break-words text-[13px] font-semibold leading-snug text-stone-900 dark:text-stone-50 sm:text-sm">
                      {item.title}
                    </h3>
                  </div>

                  <span
                    className={`mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold sm:mt-0 ${getStatusBadgeStyle(
                      item.status
                    )}`}
                  >
                    {isOngoing && (
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-rose-500" />
                      </span>
                    )}
                    {copy.statuses[item.status]}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
