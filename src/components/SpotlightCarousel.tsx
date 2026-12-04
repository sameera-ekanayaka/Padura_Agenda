"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Disc3, History } from "lucide-react";
import { formatWebOrder, getAgendaNumber } from "@/lib/agendaNumber";
import { t } from "@/lib/i18n";
import type { AgendaItem } from "@/types/event";

interface SpotlightCarouselProps {
  items: AgendaItem[];
}

type SlotKey = "previous" | "ongoing" | "upcoming";

export function SpotlightCarousel({
  items,
}: SpotlightCarouselProps) {
  const copy = t("en");
  const cardRefs = useRef<Record<SlotKey, HTMLDivElement | null>>({
    previous: null,
    ongoing: null,
    upcoming: null,
  });

  const sorted = [...items].sort((a, b) => a.order - b.order);
  const ongoingIdx = sorted.findIndex((item) => item.status === "ongoing");

  const ongoingItem = ongoingIdx !== -1 ? sorted[ongoingIdx] : null;

  let previousItem: AgendaItem | null = null;
  if (ongoingIdx > 0) {
    previousItem = sorted[ongoingIdx - 1];
  } else {
    const prevList = sorted.filter((item) => item.status === "previous");
    previousItem = prevList.length > 0 ? prevList[prevList.length - 1] : null;
  }

  let upcomingItem: AgendaItem | null = null;
  if (ongoingIdx !== -1) {
    upcomingItem =
      sorted
        .slice(ongoingIdx + 1)
        .find((item) => item.status === "upcoming" || item.status === "delayed") ??
      null;
  } else {
    upcomingItem =
      sorted.find((item) => item.status === "upcoming" || item.status === "delayed") ??
      null;
  }

  const [activeSlot, setActiveSlot] = useState<SlotKey>("ongoing");

  const scrollToSlot = (slot: SlotKey) => {
    setActiveSlot(slot);
    const el = cardRefs.current[slot];
    if (el) {
      el.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  };

  // Display vertically in chronological order: Previous, Ongoing, Upcoming
  const slots: Array<{
    key: SlotKey;
    label: string;
    item: AgendaItem | null;
    emptyText: string;
  }> = [
    {
      key: "previous",
      label: copy.pillPrevious,
      item: previousItem,
      emptyText: copy.noPrevious,
    },
    {
      key: "ongoing",
      label: copy.pillOngoing,
      item: ongoingItem,
      emptyText: copy.noOngoing,
    },
    {
      key: "upcoming",
      label: copy.pillUpcoming,
      item: upcomingItem,
      emptyText: copy.noUpcoming,
    },
  ];

  return (
    <section aria-label={copy.spotlightHeading} className="space-y-3">
      <div className="flex flex-wrap items-center justify-start gap-2">
        {/* Quick-jump pills */}
        <div
          role="tablist"
          aria-label="Spotlight stage slots"
          className="inline-flex rounded-xl border border-amber-900/12 bg-white/80 p-1 shadow-sm dark:border-white/10 dark:bg-black/40 dark:shadow-none"
        >
          {slots.map((slot) => {
            const isActive = activeSlot === slot.key;
            return (
              <button
                key={slot.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => scrollToSlot(slot.key)}
                className={`min-h-[30px] rounded-lg px-2.5 py-0.5 text-[11px] font-semibold transition ${
                  isActive
                    ? slot.key === "ongoing"
                      ? "bg-rose-500/15 text-rose-800 ring-1 ring-rose-500/40 dark:bg-rose-500/25 dark:text-rose-200 dark:ring-rose-400/50"
                      : "bg-amber-500/15 text-amber-900 ring-1 ring-amber-600/35 dark:bg-amber-400/20 dark:text-amber-200 dark:ring-amber-400/40"
                    : "text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200"
                }`}
              >
                {slot.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Vertical Stack of Spotlight Cards */}
      <div className="flex flex-col gap-2">
        {slots.map((slot) => {
          const isOngoing = slot.key === "ongoing";
          const isPrevious = slot.key === "previous";
          const displayTitle = slot.item?.title;

          return (
            <motion.div
              key={slot.key}
              ref={(el) => {
                cardRefs.current[slot.key] = el;
              }}
              layout
              transition={{ duration: 0.25 }}
              className={`w-full rounded-xl p-3 ${
                isOngoing
                  ? "border border-rose-500/45 bg-gradient-to-br from-rose-50 via-white to-amber-50/40 shadow-[0_6px_22px_rgba(225,29,72,0.1)] backdrop-blur-md dark:border-rose-500/55 dark:from-rose-950/60 dark:via-[#1a0a12]/90 dark:to-black/80 dark:shadow-[0_0_26px_rgba(225,29,72,0.2)]"
                  : isPrevious
                  ? "glass-card opacity-80"
                  : "glass-card border-amber-700/20 dark:border-amber-400/25"
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {isOngoing ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-rose-800 dark:border-rose-400/50 dark:bg-rose-500/20 dark:text-rose-200">
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-rose-500" />
                      </span>
                      {copy.liveBadge} • {slot.label}
                    </span>
                  ) : isPrevious ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-stone-300 bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600 dark:border-white/10 dark:bg-white/5 dark:text-stone-400">
                      <History className="h-2.5 w-2.5" />
                      {slot.label}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-600/30 bg-amber-100/80 px-2 py-0.5 text-[10px] font-semibold text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200">
                      <Disc3 className="h-2.5 w-2.5 text-amber-700 dark:text-amber-400" />
                      {slot.label}
                    </span>
                  )}
                </div>
              </div>

              {slot.item ? (
                <div className="flex items-start gap-2.5">
                  <div className="flex shrink-0 flex-wrap items-center gap-1 pt-0.5">
                    <span className="tabular-nums rounded-md bg-amber-900/10 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-white/10 dark:text-amber-300">
                      {formatWebOrder(slot.item.order)}
                    </span>
                    <span className="tabular-nums rounded-md border border-stone-300/70 bg-stone-100/75 px-1.5 py-0.5 text-[10px] font-medium text-stone-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-stone-400">
                      Agenda {getAgendaNumber(slot.item)}
                    </span>
                  </div>

                  <h3 className="min-w-0 flex-1 break-words text-sm font-bold leading-snug text-stone-900 dark:text-stone-50 sm:text-[15px]">
                    {displayTitle}
                  </h3>
                </div>
              ) : (
                <div className="flex min-h-[44px] items-center justify-center rounded-lg border border-dashed border-stone-300 bg-stone-50/70 px-3 text-center text-xs text-stone-500 dark:border-white/10 dark:bg-black/25 dark:text-stone-400">
                  {slot.emptyText}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
