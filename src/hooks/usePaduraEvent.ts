"use client";

import { useEffect, useState, useCallback } from "react";
import {
  CACHE_STORAGE_KEY,
  DEFAULT_EVENT_DATA,
  EVENT_DOC_COLLECTION,
  EVENT_DOC_ID,
} from "@/lib/config";
import { getAgendaNumber } from "@/lib/agendaNumber";
import { getFirebaseServices, isFirebaseConfigured } from "@/lib/firebase";
import type { AgendaItem, PaduraEventDoc } from "@/types/event";

const LOCAL_UPDATE_EVENT = "padura2026:local-update";

interface CachedPayload {
  data: PaduraEventDoc;
  cachedAt: string;
}

function normalizeItemsWithAgendaNumber(rawItems: unknown): AgendaItem[] {
  if (!Array.isArray(rawItems)) return [];
  return [...(rawItems as AgendaItem[])]
    .sort((a, b) => a.order - b.order)
    .map((item) => ({
      ...item,
      agendaNumber: getAgendaNumber(item),
    }));
}

function normalizeEventDoc(raw: Partial<PaduraEventDoc>): PaduraEventDoc {
  const items = Array.isArray(raw.items)
    ? normalizeItemsWithAgendaNumber(raw.items)
    : DEFAULT_EVENT_DATA.items.map((item) => ({
        ...item,
        agendaNumber: getAgendaNumber(item),
      }));

  const removedItems = Array.isArray(raw.removedItems)
    ? normalizeItemsWithAgendaNumber(raw.removedItems)
    : [];

  return {
    eventTitle: raw.eventTitle || DEFAULT_EVENT_DATA.eventTitle,
    eventDateISO: raw.eventDateISO || DEFAULT_EVENT_DATA.eventDateISO,
    rehearsalDateISO:
      raw.rehearsalDateISO || DEFAULT_EVENT_DATA.rehearsalDateISO,
    venue: raw.venue || DEFAULT_EVENT_DATA.venue,
    rehearsalVenue: raw.rehearsalVenue || DEFAULT_EVENT_DATA.rehearsalVenue,
    venueSi: raw.venueSi || DEFAULT_EVENT_DATA.venueSi,
    taglineSi: raw.taglineSi || DEFAULT_EVENT_DATA.taglineSi,
    mode: raw.mode === "rehearsal" ? "rehearsal" : "live",
    delayMinutes:
      typeof raw.delayMinutes === "number" && !Number.isNaN(raw.delayMinutes)
        ? raw.delayMinutes
        : 0,
    announcement: {
      enabled: Boolean(raw.announcement?.enabled),
      message: raw.announcement?.message ?? "",
      messageSi: raw.announcement?.messageSi ?? "",
    },
    items,
    removedItems,
    updatedAt: raw.updatedAt,
  };
}

function readCachedEvent(): CachedPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedPayload;
    if (!parsed?.data) return null;
    return {
      data: normalizeEventDoc(parsed.data),
      cachedAt: parsed.cachedAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function writeCachedEvent(data: PaduraEventDoc): void {
  if (typeof window === "undefined") return;
  try {
    const payload: CachedPayload = {
      data,
      cachedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export interface UsePaduraEventResult {
  event: PaduraEventDoc;
  loading: boolean;
  isOfflineCached: boolean;
  isDemoMode: boolean;
  docExistsInFirestore: boolean;
  lastSyncedAt: string | null;
  error: string | null;
  saveEvent: (nextDoc: PaduraEventDoc) => Promise<void>;
}

/**
 * Single-document Firestore listener for `events/padura2026`.
 * Attaches at most ONE `onSnapshot` listener on mount and cleans up via `unsubscribe()`.
 * Falls back smoothly to `localStorage` cached data if offline, or local demo mode if
 * Firebase environment variables are not yet configured.
 */
export function usePaduraEvent(): UsePaduraEventResult {
  const configured = isFirebaseConfigured();

  const [event, setEvent] = useState<PaduraEventDoc>(() => {
    const cached = readCachedEvent();
    return cached ? cached.data : DEFAULT_EVENT_DATA;
  });
  const [loading, setLoading] = useState<boolean>(configured);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [usingCache, setUsingCache] = useState<boolean>(false);
  const [docExistsInFirestore, setDocExistsInFirestore] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() => {
    const cached = readCachedEvent();
    return cached ? cached.cachedAt : null;
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const updateOnlineStatus = () => {
      setIsOffline(!window.navigator.onLine);
    };

    updateOnlineStatus();
    window.addEventListener("online", updateOnlineStatus);
    window.addEventListener("offline", updateOnlineStatus);

    return () => {
      window.removeEventListener("online", updateOnlineStatus);
      window.removeEventListener("offline", updateOnlineStatus);
    };
  }, []);

  useEffect(() => {
    // Hydrate from localStorage immediately on client mount
    const cached = readCachedEvent();
    if (cached) {
      setEvent(cached.data);
      setLastSyncedAt(cached.cachedAt);
    }

    if (!configured) {
      setLoading(false);
      const onLocalUpdate = () => {
        const refreshed = readCachedEvent();
        if (refreshed) {
          setEvent(refreshed.data);
          setLastSyncedAt(refreshed.cachedAt);
        }
      };
      window.addEventListener(LOCAL_UPDATE_EVENT, onLocalUpdate);
      window.addEventListener("storage", onLocalUpdate);
      return () => {
        window.removeEventListener(LOCAL_UPDATE_EVENT, onLocalUpdate);
        window.removeEventListener("storage", onLocalUpdate);
      };
    }

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    (async () => {
      const { db } = await getFirebaseServices();
      if (cancelled || !db) {
        if (!cancelled) setLoading(false);
        return;
      }

      const { doc, onSnapshot } = await import("firebase/firestore");
      if (cancelled) return;

      const docRef = doc(db, EVENT_DOC_COLLECTION, EVENT_DOC_ID);

      // Single onSnapshot listener with proper unsubscribe cleanup
      unsubscribe = onSnapshot(
        docRef,
        { includeMetadataChanges: true },
        (snapshot) => {
          setLoading(false);
          setError(null);

          if (snapshot.exists()) {
            const normalized = normalizeEventDoc(
              snapshot.data() as Partial<PaduraEventDoc>
            );
            setEvent(normalized);
            setDocExistsInFirestore(true);
            writeCachedEvent(normalized);
            setLastSyncedAt(new Date().toISOString());
            setUsingCache(snapshot.metadata.fromCache);
          } else {
            setDocExistsInFirestore(false);
            // Keep cached or default schedule until committee seeds Firestore
            setUsingCache(snapshot.metadata.fromCache);
          }
        },
        (err) => {
          setLoading(false);
          setUsingCache(true);
          setError(err.message || "Unable to connect to live schedule.");
        }
      );
    })();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [configured]);

  const saveEvent = useCallback(
    async (nextDoc: PaduraEventDoc) => {
      const payload: PaduraEventDoc = {
        ...normalizeEventDoc(nextDoc),
        updatedAt: new Date().toISOString(),
      };

      writeCachedEvent(payload);
      setEvent(payload);
      setLastSyncedAt(payload.updatedAt ?? new Date().toISOString());

      if (!configured) {
        window.dispatchEvent(new Event(LOCAL_UPDATE_EVENT));
        return;
      }

      const res = await fetch("/api/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(
          errData.error || `Unable to save schedule (${res.status}).`
        );
      }
      setDocExistsInFirestore(true);
    },
    [configured]
  );

  return {
    event,
    loading,
    isOfflineCached: isOffline || (configured && usingCache),
    isDemoMode: !configured,
    docExistsInFirestore,
    lastSyncedAt,
    error,
    saveEvent,
  };
}
