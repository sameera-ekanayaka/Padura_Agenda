"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Play,
  Radio,
  RotateCcw,
  ShieldAlert,
  Undo2,
  Wrench,
} from "lucide-react";
import {
  BackstageLineupManager,
  type CommitLineupOptions,
} from "@/components/BackstageLineupManager";
import { StageBackground } from "@/components/StageBackground";
import { TopNav } from "@/components/TopNav";
import { VenueQRCode } from "@/components/VenueQRCode";
import { usePaduraEvent } from "@/hooks/usePaduraEvent";
import { formatWebOrder, getAgendaNumber } from "@/lib/agendaNumber";
import { DEFAULT_EVENT_DATA, DEFAULT_REHEARSAL_VENUE } from "@/lib/config";
import { isFirebaseConfigured } from "@/lib/firebase";
import {
  datetimeLocalToColomboISO,
  isoToDatetimeLocal,
} from "@/lib/time";
import type {
  AgendaItem,
  ItemStatus,
  PaduraEventDoc,
} from "@/types/event";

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
  const [undoSnapshot, setUndoSnapshot] = useState<{
    items: AgendaItem[];
    removedItems: AgendaItem[];
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Rehearsal date/venue local state synced from live snapshot
  const [rehearsalDateLocal, setRehearsalDateLocal] = useState(() =>
    isoToDatetimeLocal(event.rehearsalDateISO || event.eventDateISO)
  );
  const [rehearsalVenue, setRehearsalVenue] = useState(
    event.rehearsalVenue || DEFAULT_REHEARSAL_VENUE
  );

  useEffect(() => {
    setRehearsalDateLocal(
      isoToDatetimeLocal(event.rehearsalDateISO || event.eventDateISO)
    );
    setRehearsalVenue(event.rehearsalVenue || DEFAULT_REHEARSAL_VENUE);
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

  const showFeedback = (
    msg: string,
    undoState: { items: AgendaItem[]; removedItems: AgendaItem[] } | null = null
  ) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(msg);
    setUndoSnapshot(undoState);
    toastTimerRef.current = window.setTimeout(
      () => {
        setToast(null);
        setUndoSnapshot(null);
      },
      undoState ? 5200 : 3500
    );
  };

  const commitChange = async (
    nextDoc: PaduraEventDoc,
    message: string,
    undoState: { items: AgendaItem[]; removedItems: AgendaItem[] } | null = null
  ) => {
    setSaving(true);
    try {
      await saveEvent(nextDoc);
      showFeedback(message, undoState);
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
      window.dispatchEvent(new Event("padura-backstage-auth-change"));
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
    window.dispatchEvent(new Event("padura-backstage-auth-change"));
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

  const handleCommitLineup = (
    nextItems: AgendaItem[],
    message: string,
    options?: CommitLineupOptions
  ) => {
    const undoState = options?.withUndo
      ? {
          items: sortedItems,
          removedItems: event.removedItems ?? [],
        }
      : null;

    void commitChange(
      {
        ...event,
        items: nextItems,
        removedItems:
          options?.nextRemoved !== undefined
            ? options.nextRemoved
            : event.removedItems ?? [],
      },
      message,
      undoState
    );
  };

  const handleUndoLastDelete = () => {
    if (!undoSnapshot) return;
    const snap = undoSnapshot;
    setUndoSnapshot(null);
    void commitChange(
      {
        ...event,
        items: snap.items,
        removedItems: snap.removedItems,
      },
      "Deletion undone — lineup restored."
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

      {/* Toast notification (with optional Undo button) */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 z-50 flex max-w-[92vw] -translate-x-1/2 items-center gap-2.5 rounded-2xl border border-amber-600/40 bg-white/95 px-4 py-2.5 text-xs font-semibold text-amber-900 shadow-xl backdrop-blur-md dark:border-amber-400/50 dark:bg-[#1a0a12]/95 dark:text-amber-200">
          <span className="break-words">{toast}</span>
          {undoSnapshot && (
            <button
              type="button"
              onClick={handleUndoLastDelete}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-600 dark:bg-amber-400 dark:text-stone-950"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Undo</span>
            </button>
          )}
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
          </div>

          {/* Current vs Next summary */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-rose-500/35 bg-rose-50/90 p-3 dark:bg-rose-950/30">
              <div className="text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                Currently On Stage
              </div>
              <div className="mt-1 break-words text-sm font-semibold text-stone-900 dark:text-stone-100">
                {currentOngoing
                  ? `${formatWebOrder(currentOngoing.order)} (Agenda ${getAgendaNumber(currentOngoing)}) ${currentOngoing.title}`
                  : "None (Standby / Intermission)"}
              </div>
            </div>

            <div className="rounded-xl border border-amber-600/30 bg-amber-50/90 p-3 dark:border-amber-400/30 dark:bg-amber-950/25">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                Up Next
              </div>
              <div className="mt-1 break-words text-sm font-semibold text-stone-900 dark:text-stone-100">
                {nextUpcoming
                  ? `${formatWebOrder(nextUpcoming.order)} (Agenda ${getAgendaNumber(nextUpcoming)}) ${nextUpcoming.title}`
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
        </section>

        {/* Lineup Manager */}
        <BackstageLineupManager
          items={sortedItems}
          removedItems={event.removedItems ?? []}
          saving={saving}
          onCommitLineup={handleCommitLineup}
          onFeedback={(msg) => showFeedback(msg)}
        />

        {/* Collapsible Venue QR Code Helper */}
        <VenueQRCode />
      </main>
    </div>
  );
}
