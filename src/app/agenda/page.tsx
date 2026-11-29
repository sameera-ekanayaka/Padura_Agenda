"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, WifiOff } from "lucide-react";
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

  return (
    <div className="relative min-h-dvh pb-12">
      <StageBackground intense={false} />

      <TopNav />

      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 pt-4">
        {(isOfflineCached || isDemoMode) && (
          <div className="flex flex-wrap items-center justify-end gap-2">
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
        )}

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
