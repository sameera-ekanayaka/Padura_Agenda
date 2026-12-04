import type { AgendaItem } from "@/types/event";

/**
 * Normalize a permanent printed agenda reference number (e.g. "4" -> "04", "12A" -> "12A").
 */
export function normalizeAgendaNumber(
  raw: string | number | undefined | null,
  fallbackOrder: number
): string {
  const cleaned =
    raw === undefined || raw === null
      ? ""
      : String(raw).trim().replace(/^#/, "").trim();

  if (!cleaned) {
    return String(fallbackOrder).padStart(2, "0");
  }

  if (/^\d+$/.test(cleaned)) {
    return cleaned.padStart(2, "0");
  }

  return cleaned;
}

export function getAgendaNumber(
  item: Pick<AgendaItem, "order" | "agendaNumber">
): string {
  return normalizeAgendaNumber(item.agendaNumber, item.order);
}

export function formatWebOrder(order: number): string {
  return `#${String(order).padStart(2, "0")}`;
}

/**
 * Preserve each act's permanent `agendaNumber` while re-indexing sequential live `order` (1..N).
 */
export function reindexPreserveAgenda(items: AgendaItem[]): AgendaItem[] {
  return items.map((item, idx) => ({
    ...item,
    agendaNumber: getAgendaNumber(item),
    order: idx + 1,
  }));
}

/**
 * Match a search query against live order (#04), permanent agenda number (12 / A12), or title.
 */
export function matchesAgendaQuery(
  item: Pick<AgendaItem, "order" | "agendaNumber" | "title">,
  rawQuery: string
): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const numStr = String(item.order);
  const padded = numStr.padStart(2, "0");
  const ref = getAgendaNumber(item).toLowerCase();
  const normalizedRefNum = ref.replace(/^0+/, "") || ref;

  return (
    item.title.toLowerCase().includes(q) ||
    numStr.includes(q) ||
    padded.includes(q) ||
    `#${padded}`.includes(q) ||
    `#${numStr}`.includes(q) ||
    ref.includes(q) ||
    normalizedRefNum.includes(q) ||
    `agenda ${ref}`.includes(q) ||
    `ref ${ref}`.includes(q)
  );
}
