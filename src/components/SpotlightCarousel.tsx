"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Clock, Disc3, History, Sparkles, Users } from "lucide-react";
import { formatAdjustedTime } from "@/lib/time";
import { t } from "@/lib/i18n";
import type { AgendaItem, Locale } from "@/types/event";

interface SpotlightCarouselProps {
  items: AgendaItem[];
  delayMinutes: number;
  locale: Locale;
  selectedActId: string;
}

type SlotKey = "previous" | "ongoing" | "upcoming";

export function SpotlightCarousel({
  items,
  delayMinutes,
  locale,
  selectedActId,
}: SpotlightCarouselProps) {
  const copy = t(locale);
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-amber-300/90">
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          <span>{copy.spotlightHeading}</span>
        </h2>

        {/* Quick-jump pills */}
        <div
          role="tablist"
          aria-label="Spotlight stage slots"
          className="inline-flex rounded-xl border border-white/10 bg-black/40 p-1"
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
                className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  isActive
                    ? slot.key === "ongoing"
                      ? "bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/50"
                      : "bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/40"
                    : "text-stone-400 hover:text-stone-200"
                }`}
              >
                {slot.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Vertical Stack of Spotlight Cards */}
      <div className="flex flex-col gap-3">
        {slots.map((slot) => {
          const isOngoing = slot.key === "ongoing";
          const isPrevious = slot.key === "previous";
          const isYourAct = slot.item && slot.item.id === selectedActId;
          const displayTitle =
            slot.item && locale === "si" && slot.item.titleSi
              ? slot.item.titleSi
              : slot.item?.title;

          return (
            <motion.div
              key={slot.key}
              ref={(el) => {
                cardRefs.current[slot.key] = el;
              }}
              layout
              transition={{ duration: 0.25 }}
              className={`w-full rounded-2xl p-4 ${
                isOngoing
                  ? "border border-rose-500/55 bg-gradient-to-br from-rose-950/60 via-[#1a0a12]/90 to-black/80 shadow-[0_0_32px_rgba(225,29,72,0.22)] backdrop-blur-md"
                  : isPrevious
                  ? "glass-card opacity-80"
                  : "glass-card border-amber-400/25"
              } ${isYourAct ? "ring-2 ring-cyan-400/70" : ""}`}
            >
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {isOngoing ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/50 bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-rose-200">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
                      </span>
                      {copy.liveBadge} • {slot.label}
                    </span>
                  ) : isPrevious ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-stone-400">
                      <History className="h-3 w-3" />
                      {slot.label}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                      <Disc3 className="h-3 w-3 text-amber-400" />
                      {slot.label}
                    </span>
                  )}

                  {isYourAct && (
                    <span className="rounded-full border border-cyan-400/50 bg-cyan-400/15 px-2 py-0.5 text-[11px] font-semibold text-cyan-200">
                      {copy.prepYourAct}
                    </span>
                  )}
                </div>

                {slot.item && (
                  <span className="tabular-nums inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                    <Clock className="h-3.5 w-3.5 text-amber-400/80" />
                    {formatAdjustedTime(slot.item.plannedTime, delayMinutes)}
                  </span>
                )}
              </div>

              {slot.item ? (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-stone-400">
                    <span className="tabular-nums font-semibold text-amber-400/90">
                      #{String(slot.item.order).padStart(2, "0")}
                    </span>
                    <span>•</span>
                    <span>{copy.categories[slot.item.category]}</span>
                  </div>

                  <h3
                    className={`text-base font-bold leading-snug text-stone-50 sm:text-lg ${
                      locale === "si" ? "font-sinhala" : ""
                    }`}
                  >
                    {displayTitle}
                  </h3>

                  <p className="flex items-center gap-1.5 text-sm text-stone-300">
                    <Users className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                    <span className="truncate">{slot.item.performers}</span>
                  </p>
                </div>
              ) : (
                <div className="flex min-h-[60px] items-center justify-center rounded-xl border border-dashed border-white/10 bg-black/25 px-3 text-center text-sm text-stone-400">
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
