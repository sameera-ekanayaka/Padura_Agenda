"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Calendar, MapPin, Sparkles, Wrench } from "lucide-react";
import { StageBackground } from "@/components/StageBackground";
import { TopNav } from "@/components/TopNav";
import { CountdownTimer } from "@/components/CountdownTimer";
import { IntroLoader } from "@/components/IntroLoader";
import { usePaduraEvent } from "@/hooks/usePaduraEvent";
import { DEFAULT_REHEARSAL_VENUE } from "@/lib/config";
import { formatEventDateReadable } from "@/lib/time";
import { t } from "@/lib/i18n";
import { getTaglineRenderConfig } from "@/lib/taglineFont";

export default function LandingPage() {
  const { event } = usePaduraEvent();
  const copy = t("en");
  const taglineConfig = getTaglineRenderConfig(event.taglineSi);

  const isRehearsal = event.mode === "rehearsal";
  const activeDateISO =
    isRehearsal && event.rehearsalDateISO
      ? event.rehearsalDateISO
      : event.eventDateISO;

  const displayVenue = isRehearsal
    ? event.rehearsalVenue || DEFAULT_REHEARSAL_VENUE
    : event.venue;
  const formattedDate = formatEventDateReadable(activeDateISO, "en");

  return (
    <div className="relative flex min-h-dvh flex-col">
      <IntroLoader tagline={event.taglineSi} />

      <StageBackground intense />

      <TopNav />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-between gap-8 px-4 pb-6 pt-8 sm:pt-12">
        {/* Hero Marquee Emblem */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex w-full flex-col items-center text-center"
        >
          {/* Faculty / Organizer Badge */}
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-700/20 bg-amber-100/75 px-4 py-1.5 text-xs font-semibold text-amber-900 shadow-sm backdrop-blur-md dark:border-amber-400/35 dark:bg-amber-400/10 dark:font-medium dark:text-amber-200 dark:shadow-none">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{copy.organizer}</span>
          </div>

          {/* Glowing Marquee Logo */}
          <div className="relative mb-3 px-2">
            <div
              aria-hidden="true"
              className="absolute -inset-x-6 -inset-y-2 rounded-full bg-amber-400/20 blur-2xl dark:bg-amber-500/18"
            />
            <h1 className="relative flex justify-center">
              <span className="sr-only">පැදුර</span>
              <img
                src="/padura-logo.webp"
                alt="පැදුර — Padura 2026"
                width={926}
                height={455}
                className="h-auto w-[240px] drop-shadow-[0_10px_24px_rgba(180,83,9,0.28)] dark:drop-shadow-[0_0_26px_rgba(245,158,11,0.4)] sm:w-[320px]"
              />
            </h1>
            <p className="relative mt-2 text-lg font-bold tracking-[0.28em] text-stone-900 dark:text-stone-100 sm:text-2xl">
              PADURA <span className="text-amber-700 dark:text-amber-400">2026</span>
            </p>
          </div>

          <p className="mt-2 max-w-md text-sm font-medium text-stone-600 dark:text-stone-300 sm:text-base">
            {copy.subtitle}
          </p>

          {/* Sinhala Tagline */}
          <blockquote
            aria-label={taglineConfig.ariaLabel}
            className="mt-4 max-w-md rounded-2xl border border-amber-800/15 bg-white/75 px-4 py-2.5 text-base text-amber-900 shadow-sm backdrop-blur-sm dark:border-amber-400/20 dark:bg-black/35 dark:text-amber-200/95 dark:shadow-none sm:text-lg"
          >
            <span aria-hidden="true" className="font-sans text-amber-700/75 dark:text-amber-300/80">
              “
            </span>
            <span
              aria-hidden="true"
              className={taglineConfig.isNikini ? "font-nikini text-[1.2em] tracking-normal" : "font-sinhala italic"}
            >
              {taglineConfig.displayText}
            </span>
            <span aria-hidden="true" className="font-sans text-amber-700/75 dark:text-amber-300/80">
              ”
            </span>
          </blockquote>

          {/* Date, Rehearsal Tag & Venue Pills */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 text-xs text-stone-700 dark:text-stone-200">
            {isRehearsal && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-600/40 bg-amber-100 px-3.5 py-1.5 font-bold text-amber-900 shadow-sm backdrop-blur-md dark:border-amber-400/60 dark:bg-amber-400/20 dark:text-amber-200 dark:shadow-[0_0_20px_rgba(251,191,36,0.22)]">
                <Wrench className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300" />
                <span>{copy.rehearsalTag}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-900/15 bg-white/80 px-3.5 py-1.5 font-medium shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-white/[0.05] dark:font-normal dark:shadow-none">
              <Calendar className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
              <span className="tabular-nums">{formattedDate}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-900/15 bg-white/80 px-3.5 py-1.5 font-medium shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-white/[0.05] dark:font-normal dark:shadow-none">
              <MapPin className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
              <span>{displayVenue}</span>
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
            <span>{copy.viewAgendaCta}</span>
            <ArrowRight className="h-5 w-5" />
          </Link>
        </motion.div>
      </main>
    </div>
  );
}
