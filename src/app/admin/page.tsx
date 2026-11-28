"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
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
  LogOut,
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
import { useLocale } from "@/hooks/useLocale";
import { DEFAULT_EVENT_DATA } from "@/lib/config";
import { getFirebaseServices, isFirebaseConfigured } from "@/lib/firebase";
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
  const { locale, toggleLocale } = useLocale();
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

  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(configured);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Editable Event Meta & Banner local state synced from live snapshot
  const [eventDateISO, setEventDateISO] = useState(event.eventDateISO);
  const [rehearsalDateLocal, setRehearsalDateLocal] = useState(() =>
    isoToDatetimeLocal(event.rehearsalDateISO || event.eventDateISO)
  );
  const [venue, setVenue] = useState(event.venue);
  const [venueSi, setVenueSi] = useState(event.venueSi);
  const [taglineSi, setTaglineSi] = useState(event.taglineSi);
  const [bannerEnabled, setBannerEnabled] = useState(event.announcement.enabled);
  const [bannerMessage, setBannerMessage] = useState(event.announcement.message);
  const [bannerMessageSi, setBannerMessageSi] = useState(
    event.announcement.messageSi ?? ""
  );

  // Add Item Form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newTitleSi, setNewTitleSi] = useState("");
  const [newCategory, setNewCategory] = useState<ItemCategory>("Music");
  const [newPerformers, setNewPerformers] = useState("");
  const [newTime, setNewTime] = useState("19:00");
  const [newNotes, setNewNotes] = useState("");

  useEffect(() => {
    setEventDateISO(event.eventDateISO);
    setRehearsalDateLocal(
      isoToDatetimeLocal(event.rehearsalDateISO || event.eventDateISO)
    );
    setVenue(event.venue);
    setVenueSi(event.venueSi);
    setTaglineSi(event.taglineSi);
    setBannerEnabled(event.announcement.enabled);
    setBannerMessage(event.announcement.message);
    setBannerMessageSi(event.announcement.messageSi ?? "");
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

  useEffect(() => {
    if (!configured) {
      setAuthChecking(false);
      return;
    }

    const { auth } = getFirebaseServices();
    if (!auth) {
      setAuthChecking(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthChecking(false);
    });

    return () => unsubscribe();
  }, [configured]);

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

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const { auth } = getFirebaseServices();
      if (!auth) throw new Error("Firebase Auth not configured.");
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Invalid committee credentials."
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const { auth } = getFirebaseServices();
      if (!auth) throw new Error("Firebase Auth not configured.");
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await signInWithPopup(auth, provider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Google Sign-In failed."
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    const { auth } = getFirebaseServices();
    if (auth) await signOut(auth);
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
      { ...event, mode: "rehearsal", rehearsalDateISO: nextISO },
      "Rehearsal date & time updated on landing page."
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
    void commitChange(
      {
        ...event,
        eventDateISO: eventDateISO.trim(),
        venue: venue.trim(),
        venueSi: venueSi.trim(),
        taglineSi: taglineSi.trim(),
        announcement: {
          enabled: bannerEnabled,
          message: bannerMessage.trim(),
          messageSi: bannerMessageSi.trim(),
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
      titleSi: newTitleSi.trim() || undefined,
      category: newCategory,
      performers: newPerformers.trim(),
      plannedTime: newTime || "19:00",
      status: "upcoming",
      stageNotes: newNotes.trim() || undefined,
    };

    const nextItems = reindexItems([...sortedItems, newItem]);
    setNewTitle("");
    setNewTitleSi("");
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

  if (pinChecking || (pinUnlocked && authChecking)) {
    return (
      <div className="relative flex min-h-dvh items-center justify-center p-4">
        <StageBackground intense={false} />
        <div className="glass-card rounded-2xl px-6 py-5 text-sm text-stone-300">
          Verifying backstage access...
        </div>
      </div>
    );
  }

  // Secured Backstage PIN Gate (blocks all unauthorized visitors from /admin)
  if (!pinUnlocked) {
    return (
      <div className="relative flex min-h-dvh flex-col">
        <StageBackground intense={false} />

        <TopNav locale={locale} onToggleLocale={toggleLocale} />

        <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-8">
          <form
            onSubmit={handlePinSubmit}
            className="glass-card w-full space-y-5 rounded-3xl p-6 shadow-2xl"
          >
            <div className="space-y-1.5 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-400/15 text-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.2)]">
                <KeyRound className="h-6 w-6" />
              </div>
              <h1 className="text-xl font-bold text-stone-50">
                Backstage PIN Required
              </h1>
              <p className="text-xs text-stone-400">
                This area is restricted to the Padura 2026 organizing committee.
                Enter the backstage security PIN to continue.
              </p>
            </div>

            {usingDefaultPin && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-950/35 px-3.5 py-2.5 text-[11px] text-amber-200">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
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
                className="rounded-xl border border-rose-500/45 bg-rose-950/55 px-3.5 py-2.5 text-xs font-medium text-rose-200"
              >
                {pinError}
              </div>
            )}

            <div>
              <label
                htmlFor="backstage-pin"
                className="mb-1.5 block text-xs font-medium text-stone-300"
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
                  className="tabular-nums min-h-[48px] w-full rounded-xl border border-white/15 bg-black/50 pl-4 pr-12 text-center text-lg font-bold tracking-[0.35em] text-amber-200 placeholder:text-xs placeholder:font-normal placeholder:tracking-normal placeholder:text-stone-500 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((prev) => !prev)}
                  aria-label={showPin ? "Hide PIN" : "Show PIN"}
                  className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-stone-400 hover:bg-white/10 hover:text-stone-200"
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
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-400 text-sm font-bold text-stone-950 shadow-[0_8px_24px_rgba(251,191,36,0.28)] transition hover:bg-amber-300 disabled:opacity-50"
            >
              <Lock className="h-4 w-4" />
              <span>{pinBusy ? "Verifying..." : "Unlock Backstage"}</span>
            </button>
          </form>
        </main>
      </div>
    );
  }

  // Firebase Auth Login Screen (enforced whenever Firebase is configured)
  if (configured && !user) {
    return (
      <div className="relative flex min-h-dvh flex-col">
        <StageBackground intense={false} />

        <TopNav locale={locale} onToggleLocale={toggleLocale} />

        <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-8">
          <form
            onSubmit={handleLogin}
            className="glass-card w-full space-y-5 rounded-3xl p-6 shadow-2xl"
          >
            <div className="space-y-1 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-400/10 text-amber-300">
                <Lock className="h-6 w-6" />
              </div>
              <h1 className="text-xl font-bold text-stone-50">
                Backstage Control Login
              </h1>
              <p className="text-xs text-stone-400">
                Sign in with an authorized Students&apos; Council committee
                account to manage the live stage flow.
              </p>
            </div>

            {authError && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-200">
                {authError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-1 block text-xs font-medium text-stone-300"
                >
                  Committee Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="committee@kln.ac.lk"
                  className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black/45 px-3.5 text-sm text-stone-100 outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1 block text-xs font-medium text-stone-300"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black/45 px-3.5 text-sm text-stone-100 outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-amber-400 text-sm font-bold text-stone-950 transition hover:bg-amber-300 disabled:opacity-60"
            >
              {authBusy ? "Signing in..." : "Enter Backstage Console"}
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-white/10" />
              <span className="mx-3 text-[11px] uppercase tracking-wider text-stone-500">
                or
              </span>
              <div className="flex-grow border-t border-white/10" />
            </div>

            <button
              type="button"
              disabled={authBusy}
              onClick={handleGoogleLogin}
              className="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl border border-white/15 bg-white/[0.06] text-sm font-semibold text-stone-100 transition hover:border-amber-400/40 hover:bg-white/[0.1] disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>Sign in with Google</span>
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
        locale={locale}
        onToggleLocale={toggleLocale}
        rightSlot={
          <>
            {saving && (
              <span className="hidden text-xs font-medium text-amber-300 sm:inline">
                Saving...
              </span>
            )}
            <button
              type="button"
              onClick={handleLockPin}
              title="Lock Backstage PIN"
              aria-label="Lock Backstage PIN"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 text-xs font-medium text-stone-300 hover:border-amber-400/40 hover:text-amber-200"
            >
              <Lock className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">Lock</span>
            </button>
            {user && (
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 text-xs font-medium text-stone-300 hover:border-rose-400/40 hover:text-rose-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
          </>
        }
      />

      {/* Toast notification */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full border border-amber-400/50 bg-[#1a0a12]/95 px-4 py-2 text-xs font-semibold text-amber-200 shadow-xl backdrop-blur-md">
          {toast}
        </div>
      )}

      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 pt-5">
        {/* Setup / Demo / Unseeded Firestore Alerts */}
        {isDemoMode && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/40 bg-amber-950/40 p-4 text-xs text-amber-100">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div className="space-y-1">
              <p className="font-bold">
                Local Preview Mode (Firebase not configured)
              </p>
              <p className="text-amber-200/80">
                Changes save to your browser&apos;s localStorage so you can test{" "}
                <code className="rounded bg-black/40 px-1">/admin</code> and{" "}
                <code className="rounded bg-black/40 px-1">/agenda</code> right
                now. Add <code className="rounded bg-black/40 px-1">.env.local</code>{" "}
                Firebase credentials for live multi-device sync and Auth
                protection.
              </p>
            </div>
          </div>
        )}

        {configured && !docExistsInFirestore && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/40 bg-cyan-950/35 p-4 text-xs text-cyan-100">
            <div className="flex items-start gap-2.5">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
              <div>
                <p className="font-bold">Firestore document not created yet</p>
                <p className="text-cyan-200/80">
                  Initialize <code className="rounded bg-black/40 px-1">events/padura2026</code>{" "}
                  with the starter schedule so attendees see live updates.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSeedDefault}
              className="min-h-[44px] rounded-xl bg-cyan-400 px-4 text-xs font-bold text-stone-950 hover:bg-cyan-300"
            >
              Seed Sample Schedule
            </button>
          </div>
        )}

        {/* Mode Switcher & Reset */}
        <section className="glass-card space-y-3 rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">
              Show Mode &amp; Reset
            </h2>
            <button
              type="button"
              onClick={handleResetAllUpcoming}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition ${confirmReset
                ? "border-rose-400 bg-rose-500/25 text-rose-100"
                : "border-white/15 bg-white/[0.05] text-stone-200 hover:border-rose-400/40"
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
                ? "border-rose-400/70 bg-rose-500/20 text-rose-100 shadow-[0_0_20px_rgba(225,29,72,0.2)]"
                : "border-white/10 bg-black/30 text-stone-400 hover:text-stone-200"
                }`}
            >
              <Radio className="h-4 w-4" />
              <span>Actual Event</span>
            </button>

            <button
              type="button"
              onClick={() => handleModeToggle("rehearsal")}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border text-sm font-bold transition ${event.mode === "rehearsal"
                ? "border-amber-400/70 bg-amber-400/20 text-amber-100 shadow-[0_0_20px_rgba(251,191,36,0.16)]"
                : "border-white/10 bg-black/30 text-stone-400 hover:text-stone-200"
                }`}
            >
              <Wrench className="h-4 w-4" />
              <span>Rehearsal Run-Through</span>
            </button>
          </div>

          {event.mode === "rehearsal" && (
            <form
              onSubmit={handleSaveRehearsalDate}
              className="mt-2 space-y-2.5 rounded-xl border border-amber-400/35 bg-amber-950/25 p-3.5"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
                <Calendar className="h-4 w-4 text-amber-400" />
                <span>Rehearsal Date &amp; Time (Shown on Landing Page)</span>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  id="rehearsal-datetime"
                  type="datetime-local"
                  required
                  value={rehearsalDateLocal}
                  onChange={(e) => setRehearsalDateLocal(e.target.value)}
                  className="tabular-nums min-h-[44px] flex-1 rounded-xl border border-white/15 bg-black/50 px-3 text-sm text-stone-100 outline-none focus:border-amber-400 [color-scheme:dark]"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 text-xs font-bold text-stone-950 transition hover:bg-amber-300 active:scale-[0.98]"
                >
                  <Check className="h-4 w-4" />
                  <span>Set Rehearsal Date</span>
                </button>
              </div>
            </form>
          )}
        </section>

        {/* 1-Tap Stage Controls */}
        <section className="glass-card space-y-4 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">
              1-Tap Stage Controls
            </h2>
            <span className="tabular-nums text-xs font-semibold text-stone-300">
              Delay:{" "}
              <span
                className={
                  event.delayMinutes > 0 ? "text-orange-300" : "text-emerald-300"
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
            <div className="rounded-xl border border-rose-500/35 bg-rose-950/30 p-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                Currently On Stage
              </div>
              <div className="mt-1 truncate text-sm font-semibold text-stone-100">
                {currentOngoing
                  ? `#${currentOngoing.order} ${currentOngoing.title}`
                  : "None (Standby / Intermission)"}
              </div>
            </div>

            <div className="rounded-xl border border-amber-400/30 bg-amber-950/25 p-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Up Next
              </div>
              <div className="mt-1 truncate text-sm font-semibold text-stone-100">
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
              className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-4 text-sm font-bold text-stone-100 transition hover:border-amber-400/40 active:scale-[0.98]"
            >
              <Undo2 className="h-4 w-4 text-amber-300" />
              <span>Step Back</span>
            </button>
          </div>

          {/* Delay Shifter */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="mr-1 flex items-center gap-1 text-xs font-medium text-stone-400">
              <Clock className="h-3.5 w-3.5 text-amber-400" />
              Shift Schedule:
            </span>
            <button
              type="button"
              onClick={() => handleDelayShift(5)}
              className="min-h-[44px] rounded-xl border border-orange-400/35 bg-orange-500/15 px-4 text-xs font-bold text-orange-200 hover:bg-orange-500/25 active:scale-[0.97]"
            >
              +5m
            </button>
            <button
              type="button"
              onClick={() => handleDelayShift(10)}
              className="min-h-[44px] rounded-xl border border-orange-400/35 bg-orange-500/15 px-4 text-xs font-bold text-orange-200 hover:bg-orange-500/25 active:scale-[0.97]"
            >
              +10m
            </button>
            <button
              type="button"
              onClick={() => handleDelayShift("clear")}
              className="min-h-[44px] rounded-xl border border-white/15 bg-white/[0.05] px-4 text-xs font-semibold text-stone-300 hover:bg-white/10 active:scale-[0.97]"
            >
              Clear
            </button>
          </div>
        </section>

        {/* Lineup Manager */}
        <section className="glass-card space-y-4 rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">
              Lineup Manager ({sortedItems.length} items)
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 text-xs font-bold text-stone-950 hover:bg-amber-300"
            >
              <Plus className="h-4 w-4" />
              <span>{showAddForm ? "Close Form" : "Add Act"}</span>
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAddItem}
              className="space-y-3 rounded-2xl border border-amber-400/30 bg-black/40 p-4"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-stone-400">
                    Act Title (EN) *
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g., Solo Violin Recital"
                    className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black/50 px-3 text-sm text-stone-100 outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-stone-400">
                    Act Title (සිංහල - optional)
                  </label>
                  <input
                    type="text"
                    value={newTitleSi}
                    onChange={(e) => setNewTitleSi(e.target.value)}
                    placeholder="ඒකල වයලීන වාදනය"
                    className="font-sinhala min-h-[44px] w-full rounded-xl border border-white/15 bg-black/50 px-3 text-sm text-stone-100 outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-stone-400">
                    Performers *
                  </label>
                  <input
                    type="text"
                    required
                    value={newPerformers}
                    onChange={(e) => setNewPerformers(e.target.value)}
                    placeholder="e.g., 2nd Year Music Crew"
                    className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black/50 px-3 text-sm text-stone-100 outline-none focus:border-amber-400"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs text-stone-400">
                      Category
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) =>
                        setNewCategory(e.target.value as ItemCategory)
                      }
                      className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#12070d] px-3 text-sm text-stone-100 outline-none focus:border-amber-400"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-stone-400">
                      Planned Time (24h)
                    </label>
                    <input
                      type="time"
                      required
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      className="tabular-nums min-h-[44px] w-full rounded-xl border border-white/15 bg-black/50 px-3 text-sm text-stone-100 outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-stone-400">
                  Stage Notes (mics, props, lighting)
                </label>
                <textarea
                  rows={2}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Optional backstage/FOH cue notes..."
                  className="w-full rounded-xl border border-white/15 bg-black/50 p-3 text-sm text-stone-100 outline-none focus:border-amber-400"
                />
              </div>

              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-400 px-5 text-xs font-bold text-stone-950 hover:bg-amber-300"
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
                  ? "border-rose-500/50 bg-rose-950/30"
                  : "border-white/10 bg-black/30"
                  }`}
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="tabular-nums font-bold text-amber-300">
                      #{String(item.order).padStart(2, "0")}
                    </span>
                    <span className="tabular-nums text-stone-300">
                      {formatAdjustedTime(item.plannedTime, event.delayMinutes)}
                    </span>
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-stone-300">
                      {item.category}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${item.status === "ongoing"
                        ? "bg-rose-500/25 text-rose-200"
                        : item.status === "delayed"
                          ? "bg-orange-500/25 text-orange-200"
                          : item.status === "previous"
                            ? "bg-white/10 text-stone-400"
                            : "bg-amber-400/15 text-amber-200"
                        }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="truncate text-sm font-semibold text-stone-100">
                    {item.title}
                  </p>
                  <p className="truncate text-xs text-stone-400">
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
                    className="min-h-[40px] rounded-lg border border-white/15 bg-[#12070d] px-2 text-xs text-stone-200 outline-none focus:border-amber-400"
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
                      ? "border-orange-400/60 bg-orange-500/25 text-orange-200"
                      : "border-white/10 bg-white/[0.04] text-stone-300 hover:border-orange-400/40"
                      }`}
                  >
                    <PauseCircle className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    title="Move Up"
                    disabled={idx === 0}
                    onClick={() => handleMoveItem(idx, -1)}
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-stone-300 hover:border-amber-400/40 disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    title="Move Down"
                    disabled={idx === sortedItems.length - 1}
                    onClick={() => handleMoveItem(idx, 1)}
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-stone-300 hover:border-amber-400/40 disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    title="Delete Item"
                    onClick={() => handleDeleteItem(item.id, item.title)}
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-rose-300 hover:border-rose-400/50 hover:bg-rose-500/20"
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
              <Megaphone className="h-4 w-4 text-amber-400" />
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">
                Announcement Banner &amp; Event Info
              </h2>
            </div>

            <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 text-xs font-semibold text-stone-200">
              <input
                type="checkbox"
                checked={bannerEnabled}
                onChange={(e) => setBannerEnabled(e.target.checked)}
                className="h-4 w-4 accent-amber-400"
              />
              <span>Show Banner</span>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="banner-en"
                className="mb-1 block text-xs text-stone-400"
              >
                Banner Message (EN)
              </label>
              <input
                id="banner-en"
                type="text"
                value={bannerMessage}
                onChange={(e) => setBannerMessage(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-stone-100 outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label
                htmlFor="banner-si"
                className="mb-1 block text-xs text-stone-400"
              >
                Banner Message (සිංහල)
              </label>
              <input
                id="banner-si"
                type="text"
                value={bannerMessageSi}
                onChange={(e) => setBannerMessageSi(e.target.value)}
                className="font-sinhala min-h-[44px] w-full rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-stone-100 outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label
                htmlFor="event-date-iso"
                className="mb-1 block text-xs text-stone-400"
              >
                Event Date &amp; Time (ISO-8601)
              </label>
              <input
                id="event-date-iso"
                type="text"
                value={eventDateISO}
                onChange={(e) => setEventDateISO(e.target.value)}
                placeholder="2026-12-12T18:00:00+05:30"
                className="tabular-nums min-h-[44px] w-full rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-stone-100 outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label
                htmlFor="event-venue"
                className="mb-1 block text-xs text-stone-400"
              >
                Venue (EN)
              </label>
              <input
                id="event-venue"
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-stone-100 outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label
                htmlFor="event-venue-si"
                className="mb-1 block text-xs text-stone-400"
              >
                Venue (සිංහල)
              </label>
              <input
                id="event-venue-si"
                type="text"
                value={venueSi}
                onChange={(e) => setVenueSi(e.target.value)}
                className="font-sinhala min-h-[44px] w-full rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-stone-100 outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label
                htmlFor="event-tagline-si"
                className="mb-1 block text-xs text-stone-400"
              >
                Sinhala Tagline
              </label>
              <input
                id="event-tagline-si"
                type="text"
                value={taglineSi}
                onChange={(e) => setTaglineSi(e.target.value)}
                className="font-sinhala min-h-[44px] w-full rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-stone-100 outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-400/20 px-4 text-xs font-bold text-amber-200 ring-1 ring-amber-400/40 transition hover:bg-amber-400/30"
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
