"use client";

import type React from "react";
import Link from "next/link";

interface ShinyButtonProps {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
}

export function ShinyButton({
  children,
  href,
  onClick,
  className = "",
}: ShinyButtonProps) {
  if (href) {
    return (
      <Link href={href} className={`shiny-cta ${className}`}>
        <span className="inline-flex items-center justify-center gap-2.5">
          {children}
        </span>
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={`shiny-cta ${className}`}
      onClick={onClick}
    >
      <span className="inline-flex items-center justify-center gap-2.5">
        {children}
      </span>
    </button>
  );
}
