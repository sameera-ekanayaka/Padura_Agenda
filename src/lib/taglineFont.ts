import { DEFAULT_TAGLINE_SI } from "@/lib/config";

// FM/ASCII glyph tokens for `TharuDigitalNikini.ttf` matching `DEFAULT_TAGLINE_SI`:
// "ගිම්හානය මතින් වසන්තයක අඬහැරය නගනු වස්..."
const DEFAULT_TAGLINE_FM_TOKENS = [
  ".s", "\u00EF", "yd", "k", "h",
  " ",
  "u", ";s", "ka",
  " ",
  "j", "i", "ka", ";", "h", "l",
  " ",
  "w", "~", "ye", "r", "h",
  " ",
  "k", ".", "kq",
  " ",
  "j", "ia", "'", "'", "'",
];

function splitUnicodeGraphemes(text: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter("si", { granularity: "grapheme" });
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

export interface TaglineRenderConfig {
  isNikini: boolean;
  displayText: string;
  tokens: string[];
  ariaLabel: string;
}

/**
 * Uses FM-encoded `TharuDigitalNikini.ttf` tokens for the official Sinhala tagline,
 * falling back to Unicode `Noto Sans Sinhala` if an admin customizes the tagline.
 */
export function getTaglineRenderConfig(tagline?: string): TaglineRenderConfig {
  const normalized = (tagline || DEFAULT_TAGLINE_SI).trim();
  if (normalized === DEFAULT_TAGLINE_SI) {
    return {
      isNikini: true,
      displayText: DEFAULT_TAGLINE_FM_TOKENS.join(""),
      tokens: DEFAULT_TAGLINE_FM_TOKENS,
      ariaLabel: DEFAULT_TAGLINE_SI,
    };
  }

  return {
    isNikini: false,
    displayText: normalized,
    tokens: splitUnicodeGraphemes(normalized),
    ariaLabel: normalized,
  };
}
