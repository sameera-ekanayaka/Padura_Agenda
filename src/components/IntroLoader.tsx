"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { getTaglineRenderConfig } from "@/lib/taglineFont";

let hasPlayedIntroInMemory = false;

interface IntroLoaderProps {
  tagline?: string;
}

export function IntroLoader({ tagline }: IntroLoaderProps) {
  const config = useMemo(() => getTaglineRenderConfig(tagline), [tagline]);

  const [visible, setVisible] = useState<boolean>(() => !hasPlayedIntroInMemory);
  const [count, setCount] = useState<number>(0);

  const dismiss = () => {
    hasPlayedIntroInMemory = true;
    setVisible(false);
  };

  useEffect(() => {
    if (!visible) return;
    hasPlayedIntroInMemory = true;
    setCount(0);

    const stepMs = 52;
    let current = 0;
    let closeTimer: number | undefined;

    const interval = window.setInterval(() => {
      current += 1;
      setCount(current);
      if (current >= config.tokens.length) {
        window.clearInterval(interval);
        closeTimer = window.setTimeout(() => {
          setVisible(false);
        }, 650);
      }
    }, stepMs);

    return () => {
      window.clearInterval(interval);
      if (closeTimer) window.clearTimeout(closeTimer);
    };
  }, [visible, config.tokens.length]);

  useEffect(() => {
    if (!visible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [visible]);

  const typedText = config.tokens.slice(0, count).join("");

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-live="polite"
          aria-label="Loading Padura 2026"
          onClick={dismiss}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.55, ease: "easeInOut" }}
          className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#fbf6ef] px-6 text-center dark:bg-[#0b0408]"
        >
          {/* Warm theatrical spotlight backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(245,158,11,0.18),rgba(190,18,60,0.06)_40%,transparent_72%)] dark:bg-[radial-gradient(circle_at_50%_42%,rgba(245,158,11,0.16),rgba(136,19,55,0.12)_38%,transparent_72%)]"
          />

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="relative z-10 flex max-w-xl flex-col items-center gap-6"
          >
            {/* Subtle glowing marquee logo */}
            <motion.img
              src="/padura-logo.webp"
              alt="පැදුර 2026"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45 }}
              className="h-auto w-[190px] drop-shadow-[0_8px_22px_rgba(180,83,9,0.28)] dark:drop-shadow-[0_0_26px_rgba(245,158,11,0.4)] sm:w-[240px]"
            />

            {/* Typewriter Sinhala tagline */}
            <p
              aria-label={config.ariaLabel}
              className="min-h-[3.75rem] text-lg font-medium leading-relaxed text-amber-900 dark:text-amber-200 sm:text-2xl"
            >
              <span aria-hidden="true" className="font-sans text-amber-700/75 dark:text-amber-300/80">
                “
              </span>
              <span
                aria-hidden="true"
                className={config.isNikini ? "font-nikini text-[1.22em] tracking-normal" : "font-sinhala"}
              >
                {typedText}
              </span>
              <span
                aria-hidden="true"
                className="ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[2px] animate-pulse bg-amber-600 shadow-[0_0_8px_#d97706] dark:bg-amber-400 dark:shadow-[0_0_8px_#fbbf24]"
              />
              {count >= config.tokens.length && (
                <span aria-hidden="true" className="font-sans text-amber-700/75 dark:text-amber-300/80">
                  ”
                </span>
              )}
            </p>
          </motion.div>

          <span className="absolute bottom-8 text-[11px] uppercase tracking-[0.22em] text-stone-500">
            Tap anywhere to enter
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
