"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Clock,
  Megaphone,
  Radio,
  WifiOff,
  Wrench,
} from "lucide-react";
import { StageBackground } from "@/components/StageBackground";
import { TopNav } from "@/components/TopNav";
import { SpotlightCarousel } from "@/components/SpotlightCarousel";
import { PerformerPrepTracker } from "@/components/PerformerPrepTracker";
import { LineupList } from "@/components/LineupList";
import { usePaduraEvent } from "@/hooks/usePaduraEvent";
import { PREP_ACT_STORAGE_KEY } from "@/lib/config";
import { t } from "@/lib/i18n";

export default function LiveAgendaPage() {
  const { event, loading, isOfflineCached, isDemoMode } = usePaduraEvent();
  const copy = t("en");

  const [selectedActId, setSelectedActId] = useState<string>("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PREP_ACT_STORAGE_KEY);
      if (saved) setSelectedActId(saved);
    } catch {
      // Ignore storage error
    }
  }, []);

  const handleSelectAct = (actId: string) => {
    setSelectedActId(actId);
    try {
      if (actId) {
        window.localStorage.setItem(PREP_ACT_STORAGE_KEY, actId);
      } else {
        window.localStorage.removeItem(PREP_ACT_STORAGE_KEY);
      }
    } catch {
      // Ignore storage error
    }
  };

  const announcementText = event.announcement.message;

  return (
    <div className="relative min-h-dvh pb-12">
      <StageBackground intense={false} />

      <TopNav />

      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 pt-4">
        {/* Status Bar: Mode, Delay, Offline indicator */}
        <section aria-label="Schedule status" className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {event.mode === "live" ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800 dark:border-rose-500/45 dark:bg-rose-500/15 dark:text-rose-200">
                  <Radio className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                  <span>{copy.modeLive}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-600/35 bg-amber-100/85 px-3 py-1 text-xs font-semibold text-amber-900 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200">
                  <Wrench className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
                  <span>{copy.modeRehearsal}</span>
                </span>
              )}

              {event.delayMinutes > 0 && (
                <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-orange-500/45 bg-orange-100 px-3 py-1 text-xs font-bold text-orange-900 dark:border-orange-400/50 dark:bg-orange-500/20 dark:text-orange-200">
                  <Clock className="h-3.5 w-3.5 text-orange-700 dark:text-orange-300" />
                  <span>{copy.delayBadge(event.delayMinutes)}</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {isOfflineCached && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-stone-700 dark:border-white/15 dark:bg-white/[0.06] dark:text-stone-300">
                  <WifiOff className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                  <span>{copy.offlineBadge}</span>
                </span>
              )}
              {isDemoMode && (
                <span className="inline-flex items-center gap-1 rounded-full border border-stone-300 bg-white/70 px-2.5 py-1 text-[11px] text-stone-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-stone-400">
                  <AlertTriangle className="h-3 w-3 text-amber-600 dark:text-amber-400/80" />
                  <span>{copy.demoBadge}</span>
                </span>
              )}
            </div>
          </div>

          {/* Announcement Banner */}
          {event.announcement.enabled && announcementText.trim() !== "" && (
            <div
              role="region"
              aria-label="Event Announcement"
              className="flex items-start gap-2.5 rounded-2xl border border-amber-600/30 bg-gradient-to-r from-amber-100/90 via-amber-50/80 to-white/75 px-4 py-3 text-sm text-amber-950 shadow-sm backdrop-blur-md dark:border-amber-400/40 dark:from-amber-500/15 dark:via-amber-400/10 dark:to-transparent dark:text-amber-100 dark:shadow-none"
            >
              <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
              <p className="leading-snug">{announcementText}</p>
            </div>
          )}
        </section>

        {loading && event.items.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center text-sm text-stone-600 dark:text-stone-300">
            Loading live stage schedule...
          </div>
        ) : (
          <>
            {/* Spotlight Carousel */}
            <SpotlightCarousel
              items={event.items}
              delayMinutes={event.delayMinutes}
              selectedActId={selectedActId}
            />

            {/* Performer Prep Tracker */}
            <PerformerPrepTracker
              items={event.items}
              selectedActId={selectedActId}
              onSelectAct={handleSelectAct}
            />

            {/* Full Lineup List */}
            <LineupList
              items={event.items}
              delayMinutes={event.delayMinutes}
              selectedActId={selectedActId}
            />
          </>
        )}
      </main>
    </div>
  );
}
