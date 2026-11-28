"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages, Lock } from "lucide-react";
import type { Locale } from "@/types/event";
import { t } from "@/lib/i18n";

interface TopNavProps {
  locale: Locale;
  onToggleLocale: () => void;
  rightSlot?: React.ReactNode;
}

export function TopNav({ locale, onToggleLocale, rightSlot }: TopNavProps) {
  const pathname = usePathname();
  const copy = t(locale);

  const navItems = [
    { href: "/", label: copy.navHome, active: pathname === "/" },
    {
      href: "/agenda",
      label: copy.navAgenda,
      active: pathname.startsWith("/agenda"),
    },
    {
      href: "/admin",
      label: copy.navAdmin,
      active: pathname.startsWith("/admin"),
      locked: true,
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b0408]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-3 py-2 sm:px-4">
        {/* Brand emblem on wider screens */}
        <Link
          href="/"
          className="hidden min-h-[44px] items-center gap-2 rounded-full px-2 text-sm font-semibold tracking-wide text-amber-300 sm:inline-flex"
        >
          <span className="inline-block h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_10px_#fbbf24]" />
          <span className="font-sinhala">පැදුර 2026</span>
        </Link>

        {/* Pill Segmented Navigation: Home | Agenda | Admin */}
        <nav
          aria-label="Primary navigation"
          className="inline-flex items-center rounded-full border border-white/10 bg-[#181116]/95 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition-all duration-200 sm:px-4 sm:text-sm ${
                locale === "si" ? "font-sinhala" : ""
              } ${
                item.active
                  ? "bg-[#fbbf24] font-bold text-stone-950 shadow-[0_2px_14px_rgba(251,191,36,0.35)]"
                  : "text-stone-300 hover:text-white active:scale-[0.97]"
              }`}
            >
              {"locked" in item && item.locked && (
                <Lock className="h-3 w-3 opacity-80" />
              )}
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* Right controls: EN / සිං + optional slot (e.g. Sign Out) */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {rightSlot}

          <button
            type="button"
            onClick={onToggleLocale}
            aria-label="Toggle language between English and Sinhala"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/20 active:scale-[0.97]"
          >
            <Languages className="h-3.5 w-3.5 text-amber-400" />
            <span className="flex items-center gap-1">
              <span
                className={
                  locale === "en"
                    ? "text-amber-300 underline underline-offset-4"
                    : "text-stone-400"
                }
              >
                EN
              </span>
              <span className="text-stone-500">/</span>
              <span
                className={`font-sinhala ${
                  locale === "si"
                    ? "text-amber-300 underline underline-offset-4"
                    : "text-stone-400"
                }`}
              >
                සිං
              </span>
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
