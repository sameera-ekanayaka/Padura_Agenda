export interface CountdownParts {
  isLive: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function getCountdownParts(eventDateISO: string, nowMs = Date.now()): CountdownParts {
  const targetMs = Date.parse(eventDateISO);
  if (Number.isNaN(targetMs)) {
    return { isLive: false, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) {
    return { isLive: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { isLive: false, days, hours, minutes, seconds };
}

/**
 * Adds delayMinutes to a 24h "HH:mm" string and formats as 12-hour "6:15 PM".
 */
export function formatAdjustedTime(plannedTime: string, delayMinutes = 0): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(plannedTime.trim());
  if (!match) return plannedTime;

  const baseHours = Number.parseInt(match[1], 10);
  const baseMinutes = Number.parseInt(match[2], 10);
  if (Number.isNaN(baseHours) || Number.isNaN(baseMinutes)) return plannedTime;

  const total = ((baseHours * 60 + baseMinutes + delayMinutes) % 1440 + 1440) % 1440;
  const h24 = Math.floor(total / 60);
  const mins = total % 60;

  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, "0")} ${period}`;
}

export function formatEventDateReadable(eventDateISO: string, locale: "en" | "si"): string {
  const date = new Date(eventDateISO);
  if (Number.isNaN(date.getTime())) return eventDateISO;

  try {
    return new Intl.DateTimeFormat(locale === "si" ? "si-LK" : "en-US", {
      weekday: "short",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Colombo",
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

/**
 * Converts an ISO-8601 timestamp into "YYYY-MM-DDTHH:mm" in Asia/Colombo (+05:30)
 * for `<input type="datetime-local">`.
 */
export function isoToDatetimeLocal(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Colombo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(date);

    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    const hour = map.hour === "24" ? "00" : map.hour;
    return `${map.year}-${map.month}-${map.day}T${hour}:${map.minute}`;
  } catch {
    return iso.slice(0, 16);
  }
}

/**
 * Converts `<input type="datetime-local">` ("YYYY-MM-DDTHH:mm") into an ISO-8601
 * string with Sri Lanka timezone offset (+05:30).
 */
export function datetimeLocalToColomboISO(localValue: string): string {
  const trimmed = localValue.trim();
  if (!trimmed) return "";
  if (/[+-]\d{2}:\d{2}$/.test(trimmed) || trimmed.endsWith("Z")) {
    return trimmed;
  }
  return trimmed.length === 16 ? `${trimmed}:00+05:30` : `${trimmed}+05:30`;
}
