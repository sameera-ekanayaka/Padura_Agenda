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
import { useLocale } from "@/hooks/useLocale";
import { PREP_ACT_STORAGE_KEY } from "@/lib/config";
import { t } from "@/lib/i18n";

export default function LiveAgendaPage() {
  const { event, loading, isOfflineCached, isDemoMode } = usePaduraEvent();
  const { locale, toggleLocale } = useLocale();
  const copy = t(locale);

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

  const announcementText =
    locale === "si" && event.announcement.messageSi
      ? event.announcement.messageSi
      : event.announcement.message;

  return (
    <div className="relative min-h-dvh pb-12">
      <StageBackground intense={false} />

      <TopNav
        locale={locale}
        onToggleLocale={toggleLocale}
      />

      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 pt-4">
        {/* Status Bar: Mode, Delay, Offline indicator */}
        <section aria-label="Schedule status" className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {event.mode === "live" ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/45 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-200">
                  <Radio className="h-3.5 w-3.5 text-rose-400" />
                  <span>{copy.modeLive}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-200">
                  <Wrench className="h-3.5 w-3.5 text-amber-400" />
                  <span>{copy.modeRehearsal}</span>
                </span>
              )}

              {event.delayMinutes > 0 && (
                <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-orange-400/50 bg-orange-500/20 px-3 py-1 text-xs font-bold text-orange-200">
                  <Clock className="h-3.5 w-3.5 text-orange-300" />
                  <span>{copy.delayBadge(event.delayMinutes)}</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {isOfflineCached && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-stone-300">
                  <WifiOff className="h-3 w-3 text-amber-400" />
                  <span>{copy.offlineBadge}</span>
                </span>
              )}
              {isDemoMode && (
                <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-stone-400">
                  <AlertTriangle className="h-3 w-3 text-amber-400/80" />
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
              className="flex items-start gap-2.5 rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-500/15 via-amber-400/10 to-transparent px-4 py-3 text-sm text-amber-100 backdrop-blur-md"
            >
              <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <p className={`leading-snug ${locale === "si" ? "font-sinhala" : ""}`}>
                {announcementText}
              </p>
            </div>
          )}
        </section>

        {loading && event.items.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center text-sm text-stone-300">
            Loading live stage schedule...
          </div>
        ) : (
          <>
            {/* Spotlight Carousel */}
            <SpotlightCarousel
              items={event.items}
              delayMinutes={event.delayMinutes}
              locale={locale}
              selectedActId={selectedActId}
            />

            {/* Performer Prep Tracker */}
            <PerformerPrepTracker
              items={event.items}
              selectedActId={selectedActId}
              onSelectAct={handleSelectAct}
              locale={locale}
            />

            {/* Full Lineup List */}
            <LineupList
              items={event.items}
              delayMinutes={event.delayMinutes}
              selectedActId={selectedActId}
              locale={locale}
            />
          </>
        )}
      </main>
    </div>
  );
}
