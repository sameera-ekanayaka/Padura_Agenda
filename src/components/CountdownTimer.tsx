"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Radio } from "lucide-react";
import { getCountdownParts, type CountdownParts } from "@/lib/time";
import { t } from "@/lib/i18n";

interface CountdownTimerProps {
  eventDateISO: string;
  isRehearsal?: boolean;
}

export function CountdownTimer({
  eventDateISO,
  isRehearsal = false,
}: CountdownTimerProps) {
  const copy = t("en");
  const headingText = isRehearsal
    ? copy.rehearsalCountdownHeading
    : copy.countdownHeading;
  const liveText = isRehearsal ? copy.rehearsalLiveBadge : copy.showLiveBadge;
  const [mounted, setMounted] = useState(false);
  const [parts, setParts] = useState<CountdownParts>(() =>
    getCountdownParts(eventDateISO)
  );

  useEffect(() => {
    setMounted(true);
    setParts(getCountdownParts(eventDateISO));

    const timer = window.setInterval(() => {
      setParts(getCountdownParts(eventDateISO));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [eventDateISO]);

  if (!mounted) {
    return (
      <div className="glass-card mx-auto w-full max-w-md rounded-2xl p-3 sm:p-4">
        <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-800 dark:text-amber-300/80 sm:mb-3 sm:text-xs">
          {headingText}
        </p>
        <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
          {[copy.days, copy.hours, copy.mins, copy.secs].map((label) => (
            <div
              key={label}
              className="rounded-xl border border-amber-900/10 bg-amber-50/75 px-2 py-2 text-center dark:border-white/10 dark:bg-black/35 sm:py-3"
            >
              <div className="tabular-nums text-xl font-bold text-amber-700 dark:text-amber-300 sm:text-3xl">
                --
              </div>
              <div className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-stone-600 dark:text-stone-400 sm:mt-1 sm:text-[11px]">
                {label}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (parts.isLive) {
    return (
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="mx-auto flex w-full max-w-md flex-col items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-50/90 px-6 py-4 shadow-[0_8px_30px_rgba(225,29,72,0.12)] backdrop-blur-md dark:border-rose-500/50 dark:bg-rose-950/40 dark:shadow-[0_0_35px_rgba(225,29,72,0.28)] sm:py-5"
      >
        <div className="inline-flex items-center gap-2.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-4 py-1.5 text-sm font-bold tracking-wide text-rose-800 dark:border-rose-400/50 dark:bg-rose-500/20 dark:text-rose-200">
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-rose-500" />
          </span>
          <Radio className="h-4 w-4 text-rose-600 dark:text-rose-300" />
          <span>{liveText}</span>
        </div>
      </motion.div>
    );
  }

  const units = [
    { value: parts.days, label: copy.days },
    { value: parts.hours, label: copy.hours },
    { value: parts.minutes, label: copy.mins },
    { value: parts.seconds, label: copy.secs },
  ];

  return (
    <div className="glass-card mx-auto w-full max-w-md rounded-2xl p-3 shadow-[0_12px_36px_rgba(88,28,12,0.08)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] sm:p-4">
      <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-800 dark:text-amber-300/85 sm:mb-3 sm:text-xs">
        {headingText}
      </p>
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {units.map((unit) => (
          <div
            key={unit.label}
            className="flex flex-col items-center justify-center rounded-xl border border-amber-700/15 bg-amber-50/75 px-2 py-2 shadow-inner dark:border-amber-400/15 dark:bg-black/45 sm:py-3"
          >
            <span className="tabular-nums text-xl font-bold tracking-tight text-amber-700 dark:text-amber-300 sm:text-3xl">
              {String(unit.value).padStart(2, "0")}
            </span>
            <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-stone-600 dark:text-stone-400 sm:mt-1 sm:text-[11px]">
              {unit.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
