"use client";

interface StageBackgroundProps {
  intense?: boolean;
}

export function StageBackground({ intense = true }: StageBackgroundProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0b0408]"
    >
      {/* Compressed WebP stage curtain (<30KB) */}
      <div
        className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-700 ${
          intense ? "opacity-55 scale-105 blur-[3px]" : "opacity-25 scale-105 blur-[8px]"
        }`}
        style={{ backgroundImage: "url('/stage-curtain.webp')" }}
      />

      {/* Dark maroon & obsidian vignette gradient overlay */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(11,4,8,0.72) 0%, rgba(26,10,18,0.58) 45%, rgba(11,4,8,0.96) 100%)",
        }}
      />

      {/* Radial amber stage spotlight glow */}
      <div
        className="absolute left-1/2 top-0 h-[520px] w-[520px] -translate-x-1/2 rounded-full opacity-55"
        style={{
          background:
            "radial-gradient(circle, rgba(251,191,36,0.22) 0%, rgba(245,158,11,0.08) 42%, transparent 72%)",
        }}
      />
    </div>
  );
}
