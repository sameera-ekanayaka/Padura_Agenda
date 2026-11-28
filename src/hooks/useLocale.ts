"use client";

import { useEffect, useState, useCallback } from "react";
import { LOCALE_STORAGE_KEY } from "@/lib/config";
import type { Locale } from "@/types/event";

const LOCALE_CHANGE_EVENT = "padura2026:locale-change";

export function useLocale(): {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
} {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (saved === "si" || saved === "en") {
        setLocaleState(saved);
      }
    } catch {
      // Ignore storage error
    }

    const syncLocale = () => {
      try {
        const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
        if (saved === "si" || saved === "en") {
          setLocaleState(saved);
        }
      } catch {
        // Ignore
      }
    };

    window.addEventListener(LOCALE_CHANGE_EVENT, syncLocale);
    return () => window.removeEventListener(LOCALE_CHANGE_EVENT, syncLocale);
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
      window.dispatchEvent(new Event(LOCALE_CHANGE_EVENT));
    } catch {
      // Ignore
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "en" ? "si" : "en");
  }, [locale, setLocale]);

  return { locale, setLocale, toggleLocale };
}
