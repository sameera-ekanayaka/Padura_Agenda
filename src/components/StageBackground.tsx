"use client";

interface StageBackgroundProps {
  intense?: boolean;
}

export function StageBackground({ intense = true }: StageBackgroundProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#fbf6ef] transition-colors duration-300 dark:bg-[#0b0408]"
    >
      {/* Compressed WebP stage curtain (<30KB) */}
      <div
        className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-700 ${
          intense
            ? "scale-105 opacity-20 blur-[4px] dark:opacity-55 dark:blur-[3px]"
            : "scale-105 opacity-10 blur-[8px] dark:opacity-25"
        }`}
        style={{ backgroundImage: "url('/stage-curtain.webp')" }}
      />

      {/* Light cream / Dark maroon vignette gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#fbf6ef]/85 via-[#f7ecdd]/72 to-[#fbf6ef]/95 dark:from-[#0b0408]/72 dark:via-[#1a0a12]/58 dark:to-[#0b0408]/96" />

      {/* Radial amber stage spotlight glow */}
      <div
        className="absolute left-1/2 top-0 h-[520px] w-[520px] -translate-x-1/2 rounded-full opacity-70 dark:opacity-55"
        style={{
          background:
            "radial-gradient(circle, rgba(245,158,11,0.20) 0%, rgba(217,119,6,0.07) 42%, transparent 72%)",
        }}
      />
    </div>
  );
}
