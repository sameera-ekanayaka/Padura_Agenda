import { normalizeAgendaNumber } from "@/lib/agendaNumber";

export interface ImportedActDraft {
  id: string;
  agendaNumber: string;
  title: string;
  plannedTime: string;
}

const HEADER_WORDS = new Set([
  "no",
  "no.",
  "#",
  "num",
  "number",
  "item",
  "items",
  "act",
  "title",
  "event",
  "name",
  "item name",
  "act title",
  "program",
  "programme",
  "agenda",
  "schedule",
  "time",
  "performer",
  "performers",
  "remarks",
  "notes",
]);

function normalizeTimeToken(raw: string): string | null {
  const match = raw.trim().match(/^(\d{1,2})[:.](\d{2})(?:\s*(am|pm))?$/i);
  if (!match) return null;
  let hours = Number.parseInt(match[1], 10);
  const mins = Number.parseInt(match[2], 10);
  const meridiem = match[3]?.toLowerCase();

  if (Number.isNaN(hours) || Number.isNaN(mins) || mins < 0 || mins > 59) {
    return null;
  }

  if (meridiem === "pm" && hours >= 1 && hours <= 11) {
    hours += 12;
  } else if (meridiem === "am" && hours === 12) {
    hours = 0;
  }

  if (hours < 0 || hours > 23) return null;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function isLikelyHeaderOrNoise(text: string): boolean {
  const cleaned = text.trim().toLowerCase();
  if (!cleaned) return true;
  if (/^page\s+\d+(\s+of\s+\d+)?$/i.test(cleaned)) return true;
  if (/^\d+\s*\/\s*\d+$/.test(cleaned)) return true;
  if (/^\d{1,3}[.)]?$/.test(cleaned)) return true;
  if (HEADER_WORDS.has(cleaned)) return true;
  return false;
}

function extractLeadingOrderAndTitle(text: string): {
  extractedNumber: string | null;
  title: string;
} {
  const match = text.match(
    /^\s*(?:#\s*(\d{1,3}[A-Za-z]?)[\s.)\-–—:|]*|(\d{1,3}[A-Za-z]?)\s*[.)\-–—:|]+\s*|(0\d{1,2})\s+|(\d{1,3})\s{2,})(.*)$/
  );
  if (!match) {
    return { extractedNumber: null, title: text.trim() };
  }
  const numToken = match[1] || match[2] || match[3] || match[4] || "";
  const rest = (match[5] || "").trim();
  return {
    extractedNumber: numToken || null,
    title: rest,
  };
}

function extractTimeAndCleanTitle(raw: string, fallbackTime: string): {
  title: string;
  plannedTime: string;
} {
  let text = raw.trim();
  let foundTime: string | null = null;

  // Look for time token at start or end of text
  const trailingTime = text.match(
    /(?:^|\s|[-–—|,])(\d{1,2}[:.]\d{2}(?:\s*(?:am|pm))?)\s*$/i
  );
  if (trailingTime) {
    const normalized = normalizeTimeToken(trailingTime[1]);
    if (normalized) {
      foundTime = normalized;
      text = text.slice(0, trailingTime.index).replace(/[-–—|,:\s]+$/, "").trim();
    }
  }

  if (!foundTime) {
    const leadingTime = text.match(
      /^(\d{1,2}[:.]\d{2}(?:\s*(?:am|pm))?)(?:\s+|[-–—|:,]+)(.+)$/i
    );
    if (leadingTime) {
      const normalized = normalizeTimeToken(leadingTime[1]);
      if (normalized) {
        foundTime = normalized;
        text = leadingTime[2].trim();
      }
    }
  }

  return {
    title: text,
    plannedTime: foundTime ?? fallbackTime,
  };
}

/**
 * Parse lines pasted from PDF, Google Sheets, Excel, Word, Docs, or CSV
 * into normalized act drafts (title + plannedTime).
 */
export function parseLineupLines(
  lines: string[],
  defaultTime = "19:00"
): ImportedActDraft[] {
  const drafts: ImportedActDraft[] = [];

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i].trim();
    if (!rawLine || isLikelyHeaderOrNoise(rawLine)) continue;

    let cells: string[];
    if (rawLine.includes("\t")) {
      cells = rawLine
        .split(/\t+/)
        .map((c) => c.trim())
        .filter(Boolean);
    } else if (rawLine.includes(",")) {
      cells = splitCsvLine(rawLine).filter(Boolean);
    } else {
      cells = [rawLine];
    }

    // Skip rows that look entirely like table headers ("No | Item | Time")
    if (
      cells.length > 1 &&
      cells.every((c) => isLikelyHeaderOrNoise(c))
    ) {
      continue;
    }

    let chosenTime: string | null = null;
    let columnNumber: string | null = null;
    const textCells: string[] = [];

    for (const cell of cells) {
      const maybeTime = normalizeTimeToken(cell);
      if (maybeTime && !chosenTime) {
        chosenTime = maybeTime;
        continue;
      }
      const indexMatch = cell.match(/^#?(\d{1,3}[A-Za-z]?)[.)]?$/);
      if (indexMatch && !columnNumber && textCells.length === 0) {
        // Leading index column in table row
        columnNumber = indexMatch[1];
        continue;
      }
      if (!HEADER_WORDS.has(cell.toLowerCase())) {
        textCells.push(cell);
      }
    }

    if (textCells.length === 0) continue;

    // Pick primary title text and preserve printed agenda number if present
    const { extractedNumber, title: titleCandidate } =
      extractLeadingOrderAndTitle(textCells[0]);

    const { title, plannedTime } = extractTimeAndCleanTitle(
      titleCandidate,
      chosenTime ?? defaultTime
    );

    if (!title || isLikelyHeaderOrNoise(title)) continue;

    drafts.push({
      id: `draft-${i}-${Math.random().toString(36).slice(2, 7)}`,
      agendaNumber: normalizeAgendaNumber(
        columnNumber ?? extractedNumber,
        drafts.length + 1
      ),
      title,
      plannedTime,
    });
  }

  return drafts;
}

export function parseLineupFromText(
  rawText: string,
  defaultTime = "19:00"
): ImportedActDraft[] {
  return parseLineupLines(rawText.split(/\r?\n/), defaultTime);
}

interface PdfTextEntry {
  str: string;
  x: number;
  y: number;
}

/**
 * Extract readable lines from a selectable-text PDF in the browser using pdfjs-dist.
 * Preserves row layout (table columns merged by Y-coordinate, ordered left-to-right).
 */
export async function extractLinesFromPdfFile(file: File): Promise<string[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(arrayBuffer),
  });
  const pdf = await loadingTask.promise;

  const allLines: string[] = [];
  let nonEmptyChars = 0;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    const entries: PdfTextEntry[] = [];
    for (const rawItem of content.items) {
      if (!("str" in rawItem) || !("transform" in rawItem)) continue;
      const str = rawItem.str;
      if (!str || !str.trim()) continue;
      nonEmptyChars += str.trim().length;
      const transform = rawItem.transform as number[];
      entries.push({
        str,
        x: transform[4] ?? 0,
        y: transform[5] ?? 0,
      });
    }

    // Group items onto rows within 4 PDF points vertically
    entries.sort((a, b) => b.y - a.y || a.x - b.x);
    const rows: Array<{ y: number; items: PdfTextEntry[] }> = [];

    for (const entry of entries) {
      const existing = rows.find((row) => Math.abs(row.y - entry.y) <= 4);
      if (existing) {
        existing.items.push(entry);
      } else {
        rows.push({ y: entry.y, items: [entry] });
      }
    }

    for (const row of rows) {
      row.items.sort((a, b) => a.x - b.x);
      let line = "";
      let prevX = -Infinity;
      for (const item of row.items) {
        if (!line) {
          line = item.str.trim();
        } else if (item.x - prevX > 18) {
          line += `\t${item.str.trim()}`;
        } else {
          line += ` ${item.str.trim()}`;
        }
        prevX = item.x + item.str.length * 4;
      }
      if (line.trim()) {
        allLines.push(line.trim());
      }
    }
  }

  if (nonEmptyChars === 0) {
    throw new Error(
      "No selectable text was found in this PDF (it looks like a scanned image or flattened graphic). Please export a text-based PDF/CSV, or paste the list text directly."
    );
  }

  return allLines;
}
