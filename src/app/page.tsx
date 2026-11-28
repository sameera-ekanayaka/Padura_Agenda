"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Calendar, MapPin, Sparkles, Wrench } from "lucide-react";
import { StageBackground } from "@/components/StageBackground";
import { TopNav } from "@/components/TopNav";
import { CountdownTimer } from "@/components/CountdownTimer";
import { usePaduraEvent } from "@/hooks/usePaduraEvent";
import { useLocale } from "@/hooks/useLocale";
import { formatEventDateReadable } from "@/lib/time";
import { t } from "@/lib/i18n";

export default function LandingPage() {
  const { event } = usePaduraEvent();
  const { locale, toggleLocale } = useLocale();
  const copy = t(locale);

  const isRehearsal = event.mode === "rehearsal";
  const activeDateISO =
    isRehearsal && event.rehearsalDateISO
      ? event.rehearsalDateISO
      : event.eventDateISO;

  const displayVenue =
    locale === "si" && event.venueSi ? event.venueSi : event.venue;
  const formattedDate = formatEventDateReadable(activeDateISO, locale);

  return (
    <div className="relative flex min-h-dvh flex-col">
      <StageBackground intense />

      <TopNav
        locale={locale}
        onToggleLocale={toggleLocale}
      />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-between gap-8 px-4 pb-6 pt-8 sm:pt-12">
        {/* Hero Marquee Emblem */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex w-full flex-col items-center text-center"
        >
          {/* Faculty / Organizer Badge */}
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/10 px-4 py-1.5 text-xs font-medium text-amber-200 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span className={locale === "si" ? "font-sinhala" : ""}>
              {copy.organizer}
            </span>
          </div>

          {/* Glowing Marquee Title */}
          <div className="relative mb-3 px-2">
            <div
              aria-hidden="true"
              className="absolute -inset-x-6 -inset-y-3 rounded-full bg-amber-500/15 blur-2xl"
            />
            <h1 className="marquee-glow relative font-sinhala text-4xl font-extrabold tracking-tight text-amber-300 sm:text-6xl">
              පැදුර
            </h1>
            <p className="relative mt-1 text-lg font-bold tracking-[0.28em] text-stone-100 sm:text-2xl">
              PADURA <span className="text-amber-400">2026</span>
            </p>
          </div>

          <p
            className={`mt-2 max-w-md text-sm font-medium text-stone-300 sm:text-base ${
              locale === "si" ? "font-sinhala" : ""
            }`}
          >
            {copy.subtitle}
          </p>

          {/* Sinhala Tagline */}
          <blockquote className="mt-4 max-w-md rounded-2xl border border-amber-400/20 bg-black/35 px-4 py-2.5 font-sinhala text-sm italic text-amber-200/95 backdrop-blur-sm sm:text-base">
            “{event.taglineSi}”
          </blockquote>

          {/* Date, Rehearsal Tag & Venue Pills */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 text-xs text-stone-200">
            {isRehearsal && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/60 bg-amber-400/20 px-3.5 py-1.5 font-bold text-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.22)] backdrop-blur-md">
                <Wrench className="h-3.5 w-3.5 text-amber-300" />
                <span className={locale === "si" ? "font-sinhala" : ""}>
                  {copy.rehearsalTag}
                </span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 backdrop-blur-md">
              <Calendar className="h-3.5 w-3.5 text-amber-400" />
              <span className="tabular-nums">{formattedDate}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 backdrop-blur-md">
              <MapPin className="h-3.5 w-3.5 text-amber-400" />
              <span className={locale === "si" ? "font-sinhala" : ""}>
                {displayVenue}
              </span>
            </span>
          </div>
        </motion.section>

        {/* Live Countdown */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.12 }}
          className="w-full"
        >
          <CountdownTimer
            eventDateISO={activeDateISO}
            locale={locale}
            isRehearsal={isRehearsal}
          />
        </motion.section>

        {/* Thumb-friendly Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="sticky bottom-4 z-30 w-full max-w-md pt-2"
        >
          <Link
            href="/agenda"
            className="flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-400 px-6 text-base font-bold text-stone-950 shadow-[0_10px_35px_rgba(245,158,11,0.42)] transition hover:brightness-105 active:scale-[0.98]"
          >
            <span className={locale === "si" ? "font-sinhala" : ""}>
              {copy.viewAgendaCta}
            </span>
            <ArrowRight className="h-5 w-5" />
          </Link>
        </motion.div>
      </main>
    </div>
  );
}
