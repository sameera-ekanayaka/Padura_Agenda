"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { t } from "@/lib/i18n";

interface TopNavProps {
  rightSlot?: React.ReactNode;
}

export function TopNav({ rightSlot }: TopNavProps) {
  const pathname = usePathname();
  const copy = t("en");
  const { theme, mounted, toggleTheme } = useTheme();
  const [backstagePath, setBackstagePath] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const checkSession = () => {
      fetch("/api/admin-pin")
        .then((res) => res.json())
        .then((data: { unlocked?: boolean; backstagePath?: string | null }) => {
          if (!cancelled) {
            setBackstagePath(
              data.unlocked && data.backstagePath ? data.backstagePath : null
            );
          }
        })
        .catch(() => {
          if (!cancelled) setBackstagePath(null);
        });
    };

    checkSession();
    window.addEventListener("padura-backstage-auth-change", checkSession);
    return () => {
      cancelled = true;
      window.removeEventListener("padura-backstage-auth-change", checkSession);
    };
  }, [pathname]);

  const navItems = [
    { href: "/", label: copy.navHome, active: pathname === "/" },
    {
      href: "/agenda",
      label: copy.navAgenda,
      active: pathname.startsWith("/agenda"),
    },
    ...(backstagePath
      ? [
          {
            href: backstagePath,
            label: copy.adminLink,
            active: pathname.startsWith("/backstage"),
          },
        ]
      : []),
  ];

  const isDark = mounted && theme === "dark";

  return (
    <header className="sticky top-0 z-40 border-b border-amber-900/10 bg-[#fbf6ef]/85 backdrop-blur-md transition-colors duration-200 dark:border-white/10 dark:bg-[#0b0408]/85">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-3 py-2 sm:px-4">
        {/* Pill Segmented Navigation: Home | Agenda (| Backstage when unlocked) */}
        <nav
          aria-label="Primary navigation"
          className="inline-flex items-center rounded-full border border-amber-900/12 bg-white/85 p-1 shadow-sm dark:border-white/10 dark:bg-[#181116]/95 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-all duration-200 sm:min-h-[40px] sm:px-4 sm:text-sm ${
                item.active
                  ? "bg-amber-500 font-bold text-white shadow-[0_2px_14px_rgba(245,158,11,0.35)] dark:bg-[#fbbf24] dark:text-stone-950"
                  : "text-stone-600 hover:text-stone-950 active:scale-[0.97] dark:text-stone-300 dark:hover:text-white"
              }`}
            >
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* Right controls: optional slot + Light/Dark theme toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {rightSlot}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-amber-900/15 bg-white/85 px-3 text-xs font-semibold text-stone-700 shadow-sm transition hover:border-amber-600/40 hover:text-amber-800 active:scale-[0.97] dark:border-white/15 dark:bg-white/[0.06] dark:text-amber-200 dark:shadow-none dark:hover:border-amber-400/40 dark:hover:bg-white/[0.1]"
          >
            {isDark ? (
              <>
                <Sun className="h-4 w-4 text-amber-300" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-amber-700" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
