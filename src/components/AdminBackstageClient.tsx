"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Calendar,
  Check,
  Clock,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Megaphone,
  PauseCircle,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Save,
  ShieldAlert,
  Trash2,
  Undo2,
  Wrench,
} from "lucide-react";
import { StageBackground } from "@/components/StageBackground";
import { TopNav } from "@/components/TopNav";
import { VenueQRCode } from "@/components/VenueQRCode";
import { usePaduraEvent } from "@/hooks/usePaduraEvent";
import { DEFAULT_EVENT_DATA, DEFAULT_REHEARSAL_VENUE } from "@/lib/config";
import { isFirebaseConfigured } from "@/lib/firebase";
import {
  datetimeLocalToColomboISO,
  formatAdjustedTime,
  isoToDatetimeLocal,
} from "@/lib/time";
import type {
  AgendaItem,
  ItemCategory,
  ItemStatus,
  PaduraEventDoc,
} from "@/types/event";

const CATEGORIES: ItemCategory[] = [
  "Ceremony",
  "Drama",
  "Music",
  "Dance",
  "Art",
];

function reindexItems(items: AgendaItem[]): AgendaItem[] {
  return items.map((item, idx) => ({ ...item, order: idx + 1 }));
}

export default function AdminBackstagePage() {
  const configured = isFirebaseConfigured();
  const {
    event,
    isDemoMode,
    docExistsInFirestore,
    saveEvent,
  } = usePaduraEvent();

  const [pinChecking, setPinChecking] = useState<boolean>(true);
  const [pinUnlocked, setPinUnlocked] = useState<boolean>(false);
  const [usingDefaultPin, setUsingDefaultPin] = useState<boolean>(false);
  const [pinInput, setPinInput] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinBusy, setPinBusy] = useState(false);

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Editable Event Meta & Banner local state synced from live snapshot
  const [eventDateISO, setEventDateISO] = useState(event.eventDateISO);
  const [rehearsalDateLocal, setRehearsalDateLocal] = useState(() =>
    isoToDatetimeLocal(event.rehearsalDateISO || event.eventDateISO)
  );
  const [rehearsalVenue, setRehearsalVenue] = useState(
    event.rehearsalVenue || DEFAULT_REHEARSAL_VENUE
  );
  const [venue, setVenue] = useState(event.venue);
  const [taglineSi, setTaglineSi] = useState(event.taglineSi);
  const [bannerEnabled, setBannerEnabled] = useState(event.announcement.enabled);
  const [bannerMessage, setBannerMessage] = useState(event.announcement.message);

  // Add Item Form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<ItemCategory>("Music");
  const [newPerformers, setNewPerformers] = useState("");
  const [newTime, setNewTime] = useState("19:00");
  const [newNotes, setNewNotes] = useState("");

  useEffect(() => {
    setEventDateISO(event.eventDateISO);
    setRehearsalDateLocal(
      isoToDatetimeLocal(event.rehearsalDateISO || event.eventDateISO)
    );
    setRehearsalVenue(event.rehearsalVenue || DEFAULT_REHEARSAL_VENUE);
    setVenue(event.venue);
    setTaglineSi(event.taglineSi);
    setBannerEnabled(event.announcement.enabled);
    setBannerMessage(event.announcement.message);
  }, [event]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin-pin")
      .then((res) => res.json())
      .then((data: { unlocked?: boolean; usingDefaultPin?: boolean }) => {
        if (!cancelled) {
          setPinUnlocked(Boolean(data.unlocked));
          setUsingDefaultPin(Boolean(data.usingDefaultPin));
        }
      })
      .catch(() => {
        if (!cancelled) setPinUnlocked(false);
      })
      .finally(() => {
        if (!cancelled) setPinChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const showFeedback = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const commitChange = async (nextDoc: PaduraEventDoc, message: string) => {
    setSaving(true);
    try {
      await saveEvent(nextDoc);
      showFeedback(message);
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : "Failed to save changes.";
      showFeedback(`Error: ${errorMsg}`);
    } finally {
      setSaving(false);
    }
  };

  const handlePinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPinError(null);
    setPinBusy(true);
    try {
      const res = await fetch("/api/admin-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinInput }),
      });
      const data = (await res.json()) as {
        unlocked?: boolean;
        error?: string;
        usingDefaultPin?: boolean;
      };
      if (!res.ok || !data.unlocked) {
        setPinError(data.error || "Incorrect backstage PIN.");
        return;
      }
      setPinUnlocked(true);
      setUsingDefaultPin(Boolean(data.usingDefaultPin));
      setPinInput("");
    } catch {
      setPinError("Unable to verify PIN. Check connection.");
    } finally {
      setPinBusy(false);
    }
  };

  const handleLockPin = async () => {
    await fetch("/api/admin-pin", { method: "DELETE" }).catch(() => { });
    setPinUnlocked(false);
    setPinInput("");
    setPinError(null);
  };

  const sortedItems = [...event.items].sort((a, b) => a.order - b.order);
  const ongoingIndex = sortedItems.findIndex((i) => i.status === "ongoing");
  const currentOngoing = ongoingIndex !== -1 ? sortedItems[ongoingIndex] : null;
  const nextUpcoming =
    ongoingIndex !== -1
      ? sortedItems
        .slice(ongoingIndex + 1)
        .find((i) => i.status === "upcoming" || i.status === "delayed") ?? null
      : sortedItems.find(
        (i) => i.status === "upcoming" || i.status === "delayed"
      ) ?? null;

  // 1-Tap Stage Controls
  const handleStartNext = () => {
    if (!nextUpcoming) {
      showFeedback("No upcoming items left to start.");
      return;
    }

    const updated = sortedItems.map((item) => {
      if (item.status === "ongoing") {
        return { ...item, status: "previous" as ItemStatus };
      }
      if (item.id === nextUpcoming.id) {
        return { ...item, status: "ongoing" as ItemStatus };
      }
      return item;
    });

    void commitChange(
      { ...event, items: updated },
      `Now LIVE: #${nextUpcoming.order} ${nextUpcoming.title}`
    );
  };

  const handleStepBack = () => {
    const updated = [...sortedItems];

    if (ongoingIndex !== -1) {
      updated[ongoingIndex] = {
        ...updated[ongoingIndex],
        status: "upcoming",
      };
      if (ongoingIndex > 0 && updated[ongoingIndex - 1].status === "previous") {
        updated[ongoingIndex - 1] = {
          ...updated[ongoingIndex - 1],
          status: "ongoing",
        };
      }
      void commitChange({ ...event, items: updated }, "Stepped back 1 item.");
      return;
    }

    // No item currently ongoing — restore last previous item if any
    const lastPrevIdx = [...updated]
      .reverse()
      .findIndex((i) => i.status === "previous");
    if (lastPrevIdx !== -1) {
      const actualIdx = updated.length - 1 - lastPrevIdx;
      updated[actualIdx] = { ...updated[actualIdx], status: "ongoing" };
      void commitChange(
        { ...event, items: updated },
        `Restored #${updated[actualIdx].order} to LIVE.`
      );
      return;
    }

    showFeedback("Already at the beginning of the lineup.");
  };

  const handleDelayShift = (delta: number | "clear") => {
    const nextDelay = delta === "clear" ? 0 : Math.max(0, event.delayMinutes + delta);
    void commitChange(
      { ...event, delayMinutes: nextDelay },
      nextDelay === 0 ? "Stage delay cleared." : `Stage delay set to +${nextDelay} min.`
    );
  };

  const handleModeToggle = (mode: "live" | "rehearsal") => {
    void commitChange(
      { ...event, mode },
      mode === "live" ? "Switched to Actual Event mode." : "Switched to Rehearsal mode."
    );
  };

  const handleSaveRehearsalDate = (e: FormEvent) => {
    e.preventDefault();
    const nextISO = datetimeLocalToColomboISO(rehearsalDateLocal);
    if (!nextISO) {
      showFeedback("Please pick a valid rehearsal date & time.");
      return;
    }
    void commitChange(
      {
        ...event,
        mode: "rehearsal",
        rehearsalDateISO: nextISO,
        rehearsalVenue: rehearsalVenue.trim() || DEFAULT_REHEARSAL_VENUE,
      },
      "Rehearsal date & location updated on landing page."
    );
  };

  const handleResetAllUpcoming = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 4000);
      return;
    }

    setConfirmReset(false);
    const resetItems = sortedItems.map((item) => ({
      ...item,
      status: "upcoming" as ItemStatus,
    }));
    void commitChange(
      { ...event, delayMinutes: 0, items: resetItems },
      "All items reset to Upcoming & delay cleared."
    );
  };

  const handleSaveSettingsAndBanner = (e: FormEvent) => {
    e.preventDefault();
    const nextVenue = venue.trim();
    const nextMessage = bannerMessage.trim();
    void commitChange(
      {
        ...event,
        eventDateISO: eventDateISO.trim(),
        venue: nextVenue,
        venueSi: event.venueSi || nextVenue,
        taglineSi: taglineSi.trim(),
        announcement: {
          enabled: bannerEnabled,
          message: nextMessage,
          messageSi: nextMessage,
        },
      },
      "Event details & banner saved."
    );
  };

  const handleAddItem = (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newPerformers.trim()) return;

    const newItem: AgendaItem = {
      id: `item-${Date.now()}`,
      order: sortedItems.length + 1,
      title: newTitle.trim(),
      category: newCategory,
      performers: newPerformers.trim(),
      plannedTime: newTime || "19:00",
      status: "upcoming",
      stageNotes: newNotes.trim() || undefined,
    };

    const nextItems = reindexItems([...sortedItems, newItem]);
    setNewTitle("");
    setNewPerformers("");
    setNewNotes("");
    setShowAddForm(false);

    void commitChange({ ...event, items: nextItems }, `Added "${newItem.title}".`);
  };

  const handleMoveItem = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sortedItems.length) return;

    const copyItems = [...sortedItems];
    const temp = copyItems[index];
    copyItems[index] = copyItems[targetIdx];
    copyItems[targetIdx] = temp;

    void commitChange(
      { ...event, items: reindexItems(copyItems) },
      "Lineup order updated."
    );
  };

  const handleToggleDelayed = (id: string) => {
    const nextItems = sortedItems.map((item) => {
      if (item.id !== id) return item;
      const nextStatus: ItemStatus =
        item.status === "delayed" ? "upcoming" : "delayed";
      return { ...item, status: nextStatus };
    });

    void commitChange({ ...event, items: nextItems }, "Item status updated.");
  };

  const handleSetItemStatus = (id: string, status: ItemStatus) => {
    const nextItems = sortedItems.map((item) => {
      if (item.id === id) return { ...item, status };
      if (status === "ongoing" && item.status === "ongoing") {
        return { ...item, status: "previous" as ItemStatus };
      }
      return item;
    });

    void commitChange({ ...event, items: nextItems }, `Status set to ${status}.`);
  };

  const handleDeleteItem = (id: string, title: string) => {
    const filtered = sortedItems.filter((item) => item.id !== id);
    void commitChange(
      { ...event, items: reindexItems(filtered) },
      `Deleted "${title}".`
    );
  };

  const handleSeedDefault = () => {
    void commitChange(
      DEFAULT_EVENT_DATA,
      "Seeded sample Padura 2026 schedule to Firestore!"
    );
  };

  if (pinChecking) {
    return (
      <div className="relative flex min-h-dvh items-center justify-center p-4">
        <StageBackground intense={false} />
        <div className="glass-card rounded-2xl px-6 py-5 text-sm text-stone-700 dark:text-stone-300">
          Verifying backstage access...
        </div>
      </div>
    );
  }

  // Secured Backstage PIN Gate (blocks all unauthorized visitors)
  if (!pinUnlocked) {
    return (
      <div className="relative flex min-h-dvh flex-col">
        <StageBackground intense={false} />

        <TopNav />

        <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-8">
          <form
            onSubmit={handlePinSubmit}
            className="glass-card w-full space-y-5 rounded-3xl p-6 shadow-2xl"
          >
            <div className="space-y-1.5 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-600/30 bg-amber-100 text-amber-800 shadow-sm dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-300 dark:shadow-[0_0_24px_rgba(251,191,36,0.2)]">
                <KeyRound className="h-6 w-6" />
              </div>
              <h1 className="text-xl font-bold text-stone-900 dark:text-stone-50">
                Backstage PIN Required
              </h1>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                This area is restricted to the Padura 2026 organizing committee.
                Enter the backstage security PIN to continue.
              </p>
            </div>

            {usingDefaultPin && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-600/30 bg-amber-50 px-3.5 py-2.5 text-[11px] text-amber-900 dark:border-amber-400/30 dark:bg-amber-950/35 dark:text-amber-200">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
                <span>
                  Using default dev PIN (<code className="font-bold">2026</code>
                  ). Set <code className="font-bold">ADMIN_PIN</code> in{" "}
                  <code>.env.local</code> before going live.
                </span>
              </div>
            )}

            {pinError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/45 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:bg-rose-950/55 dark:text-rose-200"
              >
                {pinError}
              </div>
            )}

            <div>
              <label
                htmlFor="backstage-pin"
                className="mb-1.5 block text-xs font-medium text-stone-700 dark:text-stone-300"
              >
                Security PIN
              </label>
              <div className="relative">
                <input
                  id="backstage-pin"
                  type={showPin ? "text" : "password"}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  autoFocus
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Enter backstage PIN"
                  className="tabular-nums min-h-[48px] w-full rounded-xl border border-amber-900/20 bg-white pl-4 pr-12 text-center text-lg font-bold tracking-[0.35em] text-amber-900 placeholder:text-xs placeholder:font-normal placeholder:tracking-normal placeholder:text-stone-400 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 dark:border-white/15 dark:bg-black/50 dark:text-amber-200 dark:placeholder:text-stone-500 dark:focus:border-amber-400 dark:focus:ring-amber-400/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((prev) => !prev)}
                  aria-label={showPin ? "Hide PIN" : "Show PIN"}
                  className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-200"
                >
                  {showPin ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={pinBusy || !pinInput.trim()}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 text-sm font-bold text-white shadow-[0_8px_24px_rgba(245,158,11,0.28)] transition hover:bg-amber-600 disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
            >
              <Lock className="h-4 w-4" />
              <span>{pinBusy ? "Verifying..." : "Unlock Backstage"}</span>
            </button>
          </form>
        </main>
      </div>
    );
  }

  return (
    <div className="relative min-h-dvh pb-16">
      <StageBackground intense={false} />

      <TopNav
        rightSlot={
          <>
            {saving && (
              <span className="hidden text-xs font-medium text-amber-800 dark:text-amber-300 sm:inline">
                Saving...
              </span>
            )}
            <button
              type="button"
              onClick={handleLockPin}
              title="Lock Backstage PIN"
              aria-label="Lock Backstage PIN"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-amber-900/15 bg-white/85 px-3 text-xs font-medium text-stone-700 shadow-sm hover:border-amber-600/40 hover:text-amber-800 dark:border-white/15 dark:bg-white/[0.05] dark:text-stone-300 dark:shadow-none dark:hover:border-amber-400/40 dark:hover:text-amber-200"
            >
              <Lock className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
              <span className="hidden sm:inline">Lock</span>
            </button>
          </>
        }
      />

      {/* Toast notification */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full border border-amber-600/40 bg-white/95 px-4 py-2 text-xs font-semibold text-amber-900 shadow-xl backdrop-blur-md dark:border-amber-400/50 dark:bg-[#1a0a12]/95 dark:text-amber-200">
          {toast}
        </div>
      )}

      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 pt-5">
        {/* Setup / Demo / Unseeded Firestore Alerts */}
        {isDemoMode && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-600/35 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-400/40 dark:bg-amber-950/40 dark:text-amber-100">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
            <div className="space-y-1">
              <p className="font-bold">
                Local Preview Mode (Firebase not configured)
              </p>
              <p className="text-amber-900/80 dark:text-amber-200/80">
                Changes save to your browser&apos;s localStorage so you can test{" "}
                <code className="rounded bg-amber-200/60 px-1 dark:bg-black/40">backstage</code> and{" "}
                <code className="rounded bg-amber-200/60 px-1 dark:bg-black/40">/agenda</code> right
                now. Add <code className="rounded bg-amber-200/60 px-1 dark:bg-black/40">.env.local</code>{" "}
                Firebase credentials for live multi-device sync.
              </p>
            </div>
          </div>
        )}

        {configured && !docExistsInFirestore && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-600/35 bg-cyan-50 p-4 text-xs text-cyan-950 dark:border-cyan-400/40 dark:bg-cyan-950/35 dark:text-cyan-100">
            <div className="flex items-start gap-2.5">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700 dark:text-cyan-300" />
              <div>
                <p className="font-bold">Firestore document not created yet</p>
                <p className="text-cyan-900/80 dark:text-cyan-200/80">
                  Initialize <code className="rounded bg-cyan-200/60 px-1 dark:bg-black/40">events/padura2026</code>{" "}
                  with the starter schedule so attendees see live updates.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSeedDefault}
              className="min-h-[44px] rounded-xl bg-cyan-600 px-4 text-xs font-bold text-white hover:bg-cyan-700 dark:bg-cyan-400 dark:text-stone-950 dark:hover:bg-cyan-300"
            >
              Seed Sample Schedule
            </button>
          </div>
        )}

        {/* Mode Switcher & Reset */}
        <section className="glass-card space-y-3 rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-800 dark:text-amber-300">
              Show Mode &amp; Reset
            </h2>
            <button
              type="button"
              onClick={handleResetAllUpcoming}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition ${confirmReset
                ? "border-rose-500 bg-rose-100 text-rose-900 dark:border-rose-400 dark:bg-rose-500/25 dark:text-rose-100"
                : "border-stone-300 bg-white text-stone-700 hover:border-rose-400/60 dark:border-white/15 dark:bg-white/[0.05] dark:text-stone-200 dark:hover:border-rose-400/40"
                }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>
                {confirmReset
                  ? "Tap Again to Confirm Reset"
                  : "Reset All to Upcoming"}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleModeToggle("live")}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border text-sm font-bold transition ${event.mode === "live"
                ? "border-rose-500/60 bg-rose-50 text-rose-900 shadow-sm dark:border-rose-400/70 dark:bg-rose-500/20 dark:text-rose-100 dark:shadow-[0_0_20px_rgba(225,29,72,0.2)]"
                : "border-stone-300 bg-white/70 text-stone-600 hover:text-stone-900 dark:border-white/10 dark:bg-black/30 dark:text-stone-400 dark:hover:text-stone-200"
                }`}
            >
              <Radio className="h-4 w-4" />
              <span>Actual Event</span>
            </button>

            <button
              type="button"
              onClick={() => handleModeToggle("rehearsal")}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border text-sm font-bold transition ${event.mode === "rehearsal"
                ? "border-amber-600/55 bg-amber-100 text-amber-950 shadow-sm dark:border-amber-400/70 dark:bg-amber-400/20 dark:text-amber-100 dark:shadow-[0_0_20px_rgba(251,191,36,0.16)]"
                : "border-stone-300 bg-white/70 text-stone-600 hover:text-stone-900 dark:border-white/10 dark:bg-black/30 dark:text-stone-400 dark:hover:text-stone-200"
                }`}
            >
              <Wrench className="h-4 w-4" />
              <span>Rehearsal Run-Through</span>
            </button>
          </div>

          {event.mode === "rehearsal" && (
            <form
              onSubmit={handleSaveRehearsalDate}
              className="mt-2 space-y-2.5 rounded-xl border border-amber-600/30 bg-amber-50/80 p-3.5 dark:border-amber-400/35 dark:bg-amber-950/25"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
                <Calendar className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                <span>Rehearsal Date, Time &amp; Location (Shown on Landing Page)</span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  id="rehearsal-datetime"
                  type="datetime-local"
                  required
                  value={rehearsalDateLocal}
                  onChange={(e) => setRehearsalDateLocal(e.target.value)}
                  className="tabular-nums min-h-[44px] w-full rounded-xl border border-amber-900/20 bg-white px-3 text-sm text-stone-900 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-black/50 dark:text-stone-100 dark:focus:border-amber-400 dark:[color-scheme:dark]"
                />
                <input
                  id="rehearsal-venue"
                  type="text"
                  required
                  value={rehearsalVenue}
                  onChange={(e) => setRehearsalVenue(e.target.value)}
                  placeholder="A7 Building"
                  className="min-h-[44px] w-full rounded-xl border border-amber-900/20 bg-white px-3 text-sm text-stone-900 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-black/50 dark:text-stone-100 dark:focus:border-amber-400"
                />
              </div>
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-bold text-white transition hover:bg-amber-600 active:scale-[0.98] dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
              >
                <Check className="h-4 w-4" />
                <span>Save Rehearsal Details</span>
              </button>
            </form>
          )}
        </section>

        {/* 1-Tap Stage Controls */}
        <section className="glass-card space-y-4 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-800 dark:text-amber-300">
              1-Tap Stage Controls
            </h2>
            <span className="tabular-nums text-xs font-semibold text-stone-700 dark:text-stone-300">
              Delay:{" "}
              <span
                className={
                  event.delayMinutes > 0
                    ? "text-orange-700 dark:text-orange-300"
                    : "text-emerald-700 dark:text-emerald-300"
                }
              >
                {event.delayMinutes > 0
                  ? `+${event.delayMinutes} min`
                  : "On Time (0m)"}
              </span>
            </span>
          </div>

          {/* Current vs Next summary */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-rose-500/35 bg-rose-50/90 p-3 dark:bg-rose-950/30">
              <div className="text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                Currently On Stage
              </div>
              <div className="mt-1 truncate text-sm font-semibold text-stone-900 dark:text-stone-100">
                {currentOngoing
                  ? `#${currentOngoing.order} ${currentOngoing.title}`
                  : "None (Standby / Intermission)"}
              </div>
            </div>

            <div className="rounded-xl border border-amber-600/30 bg-amber-50/90 p-3 dark:border-amber-400/30 dark:bg-amber-950/25">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                Up Next
              </div>
              <div className="mt-1 truncate text-sm font-semibold text-stone-900 dark:text-stone-100">
                {nextUpcoming
                  ? `#${nextUpcoming.order} ${nextUpcoming.title}`
                  : "End of Lineup"}
              </div>
            </div>
          </div>

          {/* Big Primary Action + Undo */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <button
              type="button"
              onClick={handleStartNext}
              disabled={!nextUpcoming}
              className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-400 px-5 text-base font-extrabold text-stone-950 shadow-[0_8px_28px_rgba(245,158,11,0.35)] transition hover:brightness-105 active:scale-[0.98] disabled:opacity-45 sm:col-span-2"
            >
              <Play className="h-5 w-5 fill-stone-950" />
              <span>Start Next Item</span>
              <ArrowRight className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={handleStepBack}
              className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border border-stone-300 bg-white px-4 text-sm font-bold text-stone-800 transition hover:border-amber-600/40 active:scale-[0.98] dark:border-white/15 dark:bg-white/[0.06] dark:text-stone-100 dark:hover:border-amber-400/40"
            >
              <Undo2 className="h-4 w-4 text-amber-700 dark:text-amber-300" />
              <span>Step Back</span>
            </button>
          </div>

          {/* Delay Shifter */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="mr-1 flex items-center gap-1 text-xs font-medium text-stone-600 dark:text-stone-400">
              <Clock className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
              Shift Schedule:
            </span>
            <button
              type="button"
              onClick={() => handleDelayShift(5)}
              className="min-h-[44px] rounded-xl border border-orange-500/40 bg-orange-100 px-4 text-xs font-bold text-orange-900 hover:bg-orange-200/80 active:scale-[0.97] dark:border-orange-400/35 dark:bg-orange-500/15 dark:text-orange-200 dark:hover:bg-orange-500/25"
            >
              +5m
            </button>
            <button
              type="button"
              onClick={() => handleDelayShift(10)}
              className="min-h-[44px] rounded-xl border border-orange-500/40 bg-orange-100 px-4 text-xs font-bold text-orange-900 hover:bg-orange-200/80 active:scale-[0.97] dark:border-orange-400/35 dark:bg-orange-500/15 dark:text-orange-200 dark:hover:bg-orange-500/25"
            >
              +10m
            </button>
            <button
              type="button"
              onClick={() => handleDelayShift("clear")}
              className="min-h-[44px] rounded-xl border border-stone-300 bg-white px-4 text-xs font-semibold text-stone-700 hover:bg-stone-100 active:scale-[0.97] dark:border-white/15 dark:bg-white/[0.05] dark:text-stone-300 dark:hover:bg-white/10"
            >
              Clear
            </button>
          </div>
        </section>

        {/* Lineup Manager */}
        <section className="glass-card space-y-4 rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-800 dark:text-amber-300">
              Lineup Manager ({sortedItems.length} items)
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 text-xs font-bold text-white hover:bg-amber-600 dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
            >
              <Plus className="h-4 w-4" />
              <span>{showAddForm ? "Close Form" : "Add Act"}</span>
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAddItem}
              className="space-y-3 rounded-2xl border border-amber-600/25 bg-amber-50/70 p-4 dark:border-amber-400/30 dark:bg-black/40"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-stone-600 dark:text-stone-400">
                    Act Title (English or සිංහල) *
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g., Solo Violin Recital or ඒකල වයලීන වාදනය"
                    className="min-h-[44px] w-full rounded-xl border border-amber-900/20 bg-white px-3 text-sm text-stone-900 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-black/50 dark:text-stone-100 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-stone-600 dark:text-stone-400">
                    Performers *
                  </label>
                  <input
                    type="text"
                    required
                    value={newPerformers}
                    onChange={(e) => setNewPerformers(e.target.value)}
                    placeholder="e.g., 2nd Year Music Crew"
                    className="min-h-[44px] w-full rounded-xl border border-amber-900/20 bg-white px-3 text-sm text-stone-900 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-black/50 dark:text-stone-100 dark:focus:border-amber-400"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs text-stone-600 dark:text-stone-400">
                      Category
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) =>
                        setNewCategory(e.target.value as ItemCategory)
                      }
                      className="min-h-[44px] w-full rounded-xl border border-amber-900/20 bg-white px-3 text-sm text-stone-900 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-[#12070d] dark:text-stone-100 dark:focus:border-amber-400"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-stone-600 dark:text-stone-400">
                      Planned Time (24h)
                    </label>
                    <input
                      type="time"
                      required
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      className="tabular-nums min-h-[44px] w-full rounded-xl border border-amber-900/20 bg-white px-3 text-sm text-stone-900 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-black/50 dark:text-stone-100 dark:focus:border-amber-400"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-stone-600 dark:text-stone-400">
                  Stage Notes (mics, props, lighting)
                </label>
                <textarea
                  rows={2}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Optional backstage/FOH cue notes..."
                  className="w-full rounded-xl border border-amber-900/20 bg-white p-3 text-sm text-stone-900 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-black/50 dark:text-stone-100 dark:focus:border-amber-400"
                />
              </div>

              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-500 px-5 text-xs font-bold text-white hover:bg-amber-600 dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
              >
                <Check className="h-4 w-4" />
                <span>Add to Lineup</span>
              </button>
            </form>
          )}

          {/* Reorder / Toggle Delay / Delete List */}
          <div className="space-y-2.5">
            {sortedItems.map((item, idx) => (
              <div
                key={item.id}
                className={`flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${item.status === "ongoing"
                  ? "border-rose-500/45 bg-rose-50/90 dark:border-rose-500/50 dark:bg-rose-950/30"
                  : "border-amber-900/12 bg-white/80 dark:border-white/10 dark:bg-black/30"
                  }`}
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="tabular-nums font-bold text-amber-800 dark:text-amber-300">
                      #{String(item.order).padStart(2, "0")}
                    </span>
                    <span className="tabular-nums text-stone-700 dark:text-stone-300">
                      {formatAdjustedTime(item.plannedTime, event.delayMinutes)}
                    </span>
                    <span className="rounded bg-stone-200/80 px-1.5 py-0.5 text-[10px] text-stone-700 dark:bg-white/10 dark:text-stone-300">
                      {item.category}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${item.status === "ongoing"
                        ? "bg-rose-500/15 text-rose-800 dark:bg-rose-500/25 dark:text-rose-200"
                        : item.status === "delayed"
                          ? "bg-orange-500/15 text-orange-900 dark:bg-orange-500/25 dark:text-orange-200"
                          : item.status === "previous"
                            ? "bg-stone-200 text-stone-600 dark:bg-white/10 dark:text-stone-400"
                            : "bg-amber-500/15 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200"
                        }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="truncate text-sm font-semibold text-stone-900 dark:text-stone-100">
                    {item.title}
                  </p>
                  <p className="truncate text-xs text-stone-600 dark:text-stone-400">
                    {item.performers}
                  </p>
                </div>

                {/* Item Controls */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    aria-label={`Status for ${item.title}`}
                    value={item.status}
                    onChange={(e) =>
                      handleSetItemStatus(item.id, e.target.value as ItemStatus)
                    }
                    className="min-h-[40px] rounded-lg border border-amber-900/15 bg-white px-2 text-xs text-stone-800 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-[#12070d] dark:text-stone-200 dark:focus:border-amber-400"
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="ongoing">Live Now</option>
                    <option value="previous">Previous</option>
                    <option value="delayed">Delayed</option>
                  </select>

                  <button
                    type="button"
                    title="Toggle Delayed"
                    onClick={() => handleToggleDelayed(item.id)}
                    className={`inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border px-2 text-xs font-semibold ${item.status === "delayed"
                      ? "border-orange-500/50 bg-orange-100 text-orange-900 dark:border-orange-400/60 dark:bg-orange-500/25 dark:text-orange-200"
                      : "border-stone-300 bg-white text-stone-600 hover:border-orange-400/60 dark:border-white/10 dark:bg-white/[0.04] dark:text-stone-300 dark:hover:border-orange-400/40"
                      }`}
                  >
                    <PauseCircle className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    title="Move Up"
                    disabled={idx === 0}
                    onClick={() => handleMoveItem(idx, -1)}
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-600 hover:border-amber-500/50 disabled:opacity-30 dark:border-white/10 dark:bg-white/[0.04] dark:text-stone-300 dark:hover:border-amber-400/40"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    title="Move Down"
                    disabled={idx === sortedItems.length - 1}
                    onClick={() => handleMoveItem(idx, 1)}
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-600 hover:border-amber-500/50 disabled:opacity-30 dark:border-white/10 dark:bg-white/[0.04] dark:text-stone-300 dark:hover:border-amber-400/40"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    title="Delete Item"
                    onClick={() => handleDeleteItem(item.id, item.title)}
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-stone-300 bg-white text-rose-600 hover:border-rose-400/60 hover:bg-rose-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-rose-300 dark:hover:border-rose-400/50 dark:hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Banner & Event Settings Manager */}
        <form
          onSubmit={handleSaveSettingsAndBanner}
          className="glass-card space-y-4 rounded-2xl p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-amber-700 dark:text-amber-400" />
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-800 dark:text-amber-300">
                Announcement Banner &amp; Event Info
              </h2>
            </div>

            <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 text-xs font-semibold text-stone-700 dark:text-stone-200">
              <input
                type="checkbox"
                checked={bannerEnabled}
                onChange={(e) => setBannerEnabled(e.target.checked)}
                className="h-4 w-4 accent-amber-600 dark:accent-amber-400"
              />
              <span>Show Banner</span>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="banner-en"
                className="mb-1 block text-xs text-stone-600 dark:text-stone-400"
              >
                Banner Message (English or සිංහල)
              </label>
              <input
                id="banner-en"
                type="text"
                value={bannerMessage}
                onChange={(e) => setBannerMessage(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-amber-900/20 bg-white px-3 text-sm text-stone-900 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-black/40 dark:text-stone-100 dark:focus:border-amber-400"
              />
            </div>

            <div>
              <label
                htmlFor="event-date-iso"
                className="mb-1 block text-xs text-stone-600 dark:text-stone-400"
              >
                Event Date &amp; Time (ISO-8601)
              </label>
              <input
                id="event-date-iso"
                type="text"
                value={eventDateISO}
                onChange={(e) => setEventDateISO(e.target.value)}
                placeholder="2026-12-04T18:00:00+05:30"
                className="tabular-nums min-h-[44px] w-full rounded-xl border border-amber-900/20 bg-white px-3 text-sm text-stone-900 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-black/40 dark:text-stone-100 dark:focus:border-amber-400"
              />
            </div>

            <div>
              <label
                htmlFor="event-venue"
                className="mb-1 block text-xs text-stone-600 dark:text-stone-400"
              >
                Venue (English or සිංහල)
              </label>
              <input
                id="event-venue"
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-amber-900/20 bg-white px-3 text-sm text-stone-900 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-black/40 dark:text-stone-100 dark:focus:border-amber-400"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="event-tagline-si"
                className="mb-1 block text-xs text-stone-600 dark:text-stone-400"
              >
                Sinhala Tagline
              </label>
              <input
                id="event-tagline-si"
                type="text"
                value={taglineSi}
                onChange={(e) => setTaglineSi(e.target.value)}
                className="font-sinhala min-h-[44px] w-full rounded-xl border border-amber-900/20 bg-white px-3 text-sm text-stone-900 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-black/40 dark:text-stone-100 dark:focus:border-amber-400"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-500/15 px-4 text-xs font-bold text-amber-900 ring-1 ring-amber-600/35 transition hover:bg-amber-500/25 dark:bg-amber-400/20 dark:text-amber-200 dark:ring-amber-400/40 dark:hover:bg-amber-400/30"
          >
            <Save className="h-4 w-4" />
            <span>Save Event &amp; Banner Settings</span>
          </button>
        </form>

        {/* Collapsible Venue QR Code Helper */}
        <VenueQRCode />
      </main>
    </div>
  );
}
