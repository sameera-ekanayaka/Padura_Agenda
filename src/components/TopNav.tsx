"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock } from "lucide-react";
import { t } from "@/lib/i18n";

interface TopNavProps {
  rightSlot?: React.ReactNode;
}

export function TopNav({ rightSlot }: TopNavProps) {
  const pathname = usePathname();
  const copy = t("en");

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

        {/* Right controls: optional slot (e.g. Lock / Sign Out) */}
        {rightSlot && (
          <div className="flex items-center gap-1.5 sm:gap-2">
            {rightSlot}
          </div>
        )}
      </div>
    </header>
  );
}
