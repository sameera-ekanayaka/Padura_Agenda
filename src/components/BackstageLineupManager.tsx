"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Reorder, useDragControls } from "framer-motion";
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  FileUp,
  GripVertical,
  Pencil,
  Plus,
  Radio,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { BulkLineupImporter } from "@/components/BulkLineupImporter";
import {
  formatWebOrder,
  getAgendaNumber,
  matchesAgendaQuery,
  normalizeAgendaNumber,
  reindexPreserveAgenda,
} from "@/lib/agendaNumber";
import type { ImportedActDraft } from "@/lib/lineupImport";
import type { AgendaItem } from "@/types/event";

export interface CommitLineupOptions {
  nextRemoved?: AgendaItem[];
  highlightId?: string;
  withUndo?: boolean;
}

interface BackstageLineupManagerProps {
  items: AgendaItem[];
  removedItems: AgendaItem[];
  saving: boolean;
  onCommitLineup: (
    nextItems: AgendaItem[],
    message: string,
    options?: CommitLineupOptions
  ) => void;
  onFeedback: (msg: string) => void;
}

interface LineupRowProps {
  item: AgendaItem;
  isFirst: boolean;
  isLast: boolean;
  canDrag: boolean;
  isHighlighted: boolean;
  isEditing: boolean;
  editTitle: string;
  editAgendaNumber: string;
  onStartEdit: () => void;
  onChangeEditTitle: (val: string) => void;
  onChangeEditAgendaNumber: (val: string) => void;
  onSaveEdit: (e: FormEvent) => void;
  onCancelEdit: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onSendToEnd: () => void;
  onDelete: () => void;
  onDragEndSave: () => void;
  registerRowRef: (el: HTMLElement | null) => void;
}

const TOUCH_HOLD_MS = 230;
const TOUCH_MOVE_CANCEL_PX = 8;

function LineupRowContent({
  item,
  canDrag,
  isFirst,
  isLast,
  isEditing,
  editTitle,
  editAgendaNumber,
  dragArmed,
  onStartEdit,
  onChangeEditTitle,
  onChangeEditAgendaNumber,
  onSaveEdit,
  onCancelEdit,
  onMoveUp,
  onMoveDown,
  onSendToEnd,
  onDelete,
  handleRef,
  onHandlePointerDown,
  onHandlePointerMove,
  onHandlePointerUpOrCancel,
}: {
  item: AgendaItem;
  canDrag: boolean;
  isFirst: boolean;
  isLast: boolean;
  isEditing: boolean;
  editTitle: string;
  editAgendaNumber: string;
  dragArmed: boolean;
  onStartEdit: () => void;
  onChangeEditTitle: (val: string) => void;
  onChangeEditAgendaNumber: (val: string) => void;
  onSaveEdit: (e: FormEvent) => void;
  onCancelEdit: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onSendToEnd: () => void;
  onDelete: () => void;
  handleRef?: React.RefObject<HTMLButtonElement | null>;
  onHandlePointerDown?: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onHandlePointerMove?: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onHandlePointerUpOrCancel?: () => void;
}) {
  const isOngoing = item.status === "ongoing";
  const isPrevious = item.status === "previous";
  const isDelayed = item.status === "delayed";

  if (isEditing) {
    return (
      <form onSubmit={onSaveEdit} className="w-full space-y-2 py-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-24">
            <label className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Agenda Ref #
            </label>
            <input
              type="text"
              value={editAgendaNumber}
              onChange={(e) => onChangeEditAgendaNumber(e.target.value)}
              placeholder="01"
              className="tabular-nums min-h-[38px] w-full rounded-lg border border-amber-900/20 bg-white px-2 text-xs font-bold text-stone-900 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-black/50 dark:text-stone-100"
            />
          </div>
          <div className="min-w-[180px] flex-1">
            <label className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Act Title
            </label>
            <input
              type="text"
              required
              autoFocus
              value={editTitle}
              onChange={(e) => onChangeEditTitle(e.target.value)}
              className="min-h-[38px] w-full rounded-lg border border-amber-900/20 bg-white px-2.5 text-sm font-medium text-stone-900 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-black/50 dark:text-stone-100"
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-white/15 dark:bg-white/[0.05] dark:text-stone-300"
          >
            <X className="h-3.5 w-3.5" />
            <span>Cancel</span>
          </button>
          <button
            type="submit"
            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-amber-500 px-3 text-xs font-bold text-white hover:bg-amber-600 dark:bg-amber-400 dark:text-stone-950"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Save</span>
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      {/* Left/Top: Hold-to-Drag Handle + Web # + Agenda Ref # + Full Wrapped Title */}
      <div className="flex min-w-0 flex-1 items-start gap-2 sm:items-center">
        {canDrag && (
          <button
            ref={handleRef}
            type="button"
            aria-label={`Hold and drag to reorder ${item.title}`}
            title="Hold briefly then drag to reorder"
            onPointerDown={onHandlePointerDown}
            onPointerMove={onHandlePointerMove}
            onPointerUp={onHandlePointerUpOrCancel}
            onPointerCancel={onHandlePointerUpOrCancel}
            className={`mt-0.5 flex h-9 w-8 shrink-0 touch-pan-y select-none items-center justify-center rounded-lg border transition sm:mt-0 ${
              dragArmed
                ? "scale-105 cursor-grabbing border-amber-500 bg-amber-100 text-amber-900 shadow-sm dark:border-amber-400 dark:bg-amber-400/25 dark:text-amber-200"
                : "cursor-grab border-transparent text-stone-400 hover:bg-amber-900/10 hover:text-amber-800 dark:text-stone-500 dark:hover:bg-white/10 dark:hover:text-amber-300"
            }`}
          >
            <GripVertical className="h-4 w-4" />
          </button>
        )}

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="tabular-nums rounded-md bg-amber-900/10 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-white/10 dark:text-amber-300">
              {formatWebOrder(item.order)}
            </span>

            <span className="tabular-nums rounded-md border border-stone-300/80 bg-stone-100/80 px-1.5 py-0.5 text-[11px] font-semibold text-stone-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-stone-400">
              Agenda {getAgendaNumber(item)}
            </span>

            {isOngoing && (
              <span className="rounded-full border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-800 dark:border-rose-400/50 dark:text-rose-200">
                Live
              </span>
            )}
            {isPrevious && (
              <span className="rounded-full border border-stone-300 bg-stone-100 px-2 py-0.5 text-[10px] font-bold uppercase text-stone-600 dark:border-white/10 dark:bg-white/5 dark:text-stone-400">
                Ended
              </span>
            )}
            {isDelayed && (
              <span className="rounded-full border border-orange-500/40 bg-orange-100 px-2 py-0.5 text-[10px] font-bold uppercase text-orange-900 dark:border-orange-400/40 dark:bg-orange-500/20 dark:text-orange-200">
                Delayed
              </span>
            )}
          </div>

          <p className="break-words text-sm font-semibold leading-snug text-stone-900 dark:text-stone-100">
            {item.title}
          </p>
        </div>
      </div>

      {/* Right/Bottom: Edit, Move Up, Move Down, Send to End, Soft-Delete */}
      <div className="flex shrink-0 items-center justify-end gap-1">
        <button
          type="button"
          title="Edit title / agenda number"
          onClick={onStartEdit}
          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-600 hover:border-amber-500/50 hover:text-amber-800 dark:border-white/10 dark:bg-white/[0.04] dark:text-stone-300 dark:hover:border-amber-400/40 dark:hover:text-amber-200"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          title="Move Up"
          disabled={isFirst}
          onClick={onMoveUp}
          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-600 hover:border-amber-500/50 disabled:opacity-30 dark:border-white/10 dark:bg-white/[0.04] dark:text-stone-300 dark:hover:border-amber-400/40"
        >
          <ArrowUp className="h-4 w-4" />
        </button>

        <button
          type="button"
          title="Move Down"
          disabled={isLast}
          onClick={onMoveDown}
          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-600 hover:border-amber-500/50 disabled:opacity-30 dark:border-white/10 dark:bg-white/[0.04] dark:text-stone-300 dark:hover:border-amber-400/40"
        >
          <ArrowDown className="h-4 w-4" />
        </button>

        <button
          type="button"
          title="Send to End of Lineup"
          disabled={isLast}
          onClick={onSendToEnd}
          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-600 hover:border-amber-500/50 disabled:opacity-30 dark:border-white/10 dark:bg-white/[0.04] dark:text-stone-300 dark:hover:border-amber-400/40"
        >
          <ArrowDownToLine className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          title="Move to Deleted Items"
          onClick={onDelete}
          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-stone-300 bg-white text-rose-600 hover:border-rose-400/60 hover:bg-rose-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-rose-300 dark:hover:border-rose-400/50 dark:hover:bg-rose-500/20"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function SortableLineupRow(props: LineupRowProps) {
  const dragControls = useDragControls();
  const handleRef = useRef<HTMLButtonElement | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const holdActiveRef = useRef(false);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const [dragArmed, setDragArmed] = useState(false);

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  useEffect(() => {
    const el = handleRef.current;
    if (!el) return;

    const preventTouchScrollWhenArmed = (ev: TouchEvent) => {
      if (holdActiveRef.current) {
        ev.preventDefault();
      }
    };

    el.addEventListener("touchmove", preventTouchScrollWhenArmed, {
      passive: false,
    });
    return () => {
      el.removeEventListener("touchmove", preventTouchScrollWhenArmed);
      clearHoldTimer();
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    clearHoldTimer();
    holdActiveRef.current = false;

    // Desktop mouse drags immediately; touch/pen requires steady 230ms hold so scrolling never drags
    if (e.pointerType === "mouse") {
      holdActiveRef.current = true;
      setDragArmed(true);
      dragControls.start(e);
      return;
    }

    const nativeEvent = e.nativeEvent;
    startPosRef.current = { x: e.clientX, y: e.clientY };

    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      holdActiveRef.current = true;
      setDragArmed(true);
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        try {
          navigator.vibrate(14);
        } catch {
          // Ignore vibration errors
        }
      }
      dragControls.start(nativeEvent);
    }, TOUCH_HOLD_MS);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (holdTimerRef.current === null || !startPosRef.current) return;
    const dx = Math.abs(e.clientX - startPosRef.current.x);
    const dy = Math.abs(e.clientY - startPosRef.current.y);
    if (dx > TOUCH_MOVE_CANCEL_PX || dy > TOUCH_MOVE_CANCEL_PX) {
      clearHoldTimer();
      startPosRef.current = null;
    }
  };

  const handlePointerUpOrCancel = () => {
    clearHoldTimer();
    holdActiveRef.current = false;
    startPosRef.current = null;
    setDragArmed(false);
  };

  const handleDragEnd = () => {
    handlePointerUpOrCancel();
    props.onDragEndSave();
  };

  const rowToneClass = props.isHighlighted
    ? "ring-2 ring-inset ring-amber-500 bg-amber-100/80 dark:ring-amber-400 dark:bg-amber-500/20"
    : props.item.status === "ongoing"
    ? "border-l-[3px] border-l-rose-500 bg-rose-50/95 dark:bg-rose-950/45"
    : props.item.status === "previous"
    ? "bg-stone-50/60 opacity-65 dark:bg-black/20"
    : "bg-white/80 dark:bg-[#140a10]/85";

  return (
    <Reorder.Item
      value={props.item}
      dragListener={false}
      dragControls={dragControls}
      onDragEnd={handleDragEnd}
      className={`px-3 py-2.5 transition-colors ${rowToneClass}`}
    >
      <div ref={props.registerRowRef}>
        <LineupRowContent
          item={props.item}
          canDrag={props.canDrag}
          isFirst={props.isFirst}
          isLast={props.isLast}
          isEditing={props.isEditing}
          editTitle={props.editTitle}
          editAgendaNumber={props.editAgendaNumber}
          dragArmed={dragArmed}
          handleRef={handleRef}
          onHandlePointerDown={handlePointerDown}
          onHandlePointerMove={handlePointerMove}
          onHandlePointerUpOrCancel={handlePointerUpOrCancel}
          onStartEdit={props.onStartEdit}
          onChangeEditTitle={props.onChangeEditTitle}
          onChangeEditAgendaNumber={props.onChangeEditAgendaNumber}
          onSaveEdit={props.onSaveEdit}
          onCancelEdit={props.onCancelEdit}
          onMoveUp={props.onMoveUp}
          onMoveDown={props.onMoveDown}
          onSendToEnd={props.onSendToEnd}
          onDelete={props.onDelete}
        />
      </div>
    </Reorder.Item>
  );
}

export function BackstageLineupManager({
  items,
  removedItems,
  saving,
  onCommitLineup,
  onFeedback,
}: BackstageLineupManagerProps) {
  const [showImporter, setShowImporter] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showQuickSwitch, setShowQuickSwitch] = useState(false);
  const [showTrash, setShowTrash] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newTime, setNewTime] = useState("19:00");
  const [newAgendaRef, setNewAgendaRef] = useState("");

  const [lineupSearch, setLineupSearch] = useState("");
  const [hideEnded, setHideEnded] = useState(false);

  // Quick Swap / Move-to-Position controls
  const [switchAction, setSwitchAction] = useState<"swap" | "move">("move");
  const [lookupBy, setLookupBy] = useState<"web" | "agenda">("web");
  const [switchFromInput, setSwitchFromInput] = useState("");
  const [switchToInput, setSwitchToInput] = useState("");

  // Inline Edit row state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editAgendaNumber, setEditAgendaNumber] = useState("");

  // Drag & Row flash highlight
  const [dragItems, setDragItems] = useState<AgendaItem[] | null>(null);
  const dragOrderRef = useRef<AgendaItem[] | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const rowRefs = useRef<Record<string, HTMLElement | null>>({});

  const sortedItems = useMemo(
    () => [...items].sort((a, b) => a.order - b.order),
    [items]
  );

  const endedCount = sortedItems.filter((i) => i.status === "previous").length;
  const ongoingItem = sortedItems.find((i) => i.status === "ongoing") ?? null;

  // Next suggested printed agenda ref # when adding a new act
  const suggestedNextAgendaRef = useMemo(() => {
    let maxNum = sortedItems.length + removedItems.length;
    for (const it of [...sortedItems, ...removedItems]) {
      const parsed = Number.parseInt(getAgendaNumber(it), 10);
      if (!Number.isNaN(parsed) && parsed > maxNum) maxNum = parsed;
    }
    return String(maxNum + 1).padStart(2, "0");
  }, [sortedItems, removedItems]);

  const flashAndScrollToRow = (id: string, shouldScroll = false) => {
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    setHighlightedId(id);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedId((prev) => (prev === id ? null : prev));
    }, 2200);

    if (shouldScroll) {
      window.requestAnimationFrame(() => {
        rowRefs.current[id]?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      });
    }
  };

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const handleAddItem = (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const assignedRef = normalizeAgendaNumber(
      newAgendaRef || suggestedNextAgendaRef,
      sortedItems.length + 1
    );

    const newItem: AgendaItem = {
      id: `item-${Date.now()}`,
      order: sortedItems.length + 1,
      agendaNumber: assignedRef,
      title: newTitle.trim(),
      category: "Music",
      performers: "",
      plannedTime: newTime || "19:00",
      status: "upcoming",
    };

    const nextItems = reindexPreserveAgenda([...sortedItems, newItem]);
    setNewTitle("");
    setNewAgendaRef("");
    setShowAddForm(false);
    flashAndScrollToRow(newItem.id, true);

    onCommitLineup(
      nextItems,
      `Added "${newItem.title}" at ${formatWebOrder(nextItems.length)} (Agenda ${assignedRef}).`,
      { highlightId: newItem.id }
    );
  };

  const handleBulkImport = (
    drafts: ImportedActDraft[],
    mode: "replace" | "append"
  ) => {
    if (drafts.length === 0) return;
    const baseTimestamp = Date.now();
    const created: AgendaItem[] = drafts.map((draft, idx) => ({
      id: `item-${baseTimestamp}-${idx}`,
      order: idx + 1,
      agendaNumber: normalizeAgendaNumber(draft.agendaNumber, idx + 1),
      title: draft.title.trim(),
      category: "Music",
      performers: "",
      plannedTime: draft.plannedTime || "19:00",
      status: "upcoming",
    }));

    const nextItems =
      mode === "replace"
        ? reindexPreserveAgenda(created)
        : reindexPreserveAgenda([...sortedItems, ...created]);

    setShowImporter(false);
    onCommitLineup(
      nextItems,
      mode === "replace"
        ? `Replaced lineup with ${created.length} items.`
        : `Appended ${created.length} items to lineup.`,
      mode === "replace" ? { nextRemoved: removedItems } : undefined
    );
  };

  const handleMoveItem = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sortedItems.length) return;

    const copyItems = [...sortedItems];
    const movedItem = copyItems[index];
    copyItems[index] = copyItems[targetIdx];
    copyItems[targetIdx] = movedItem;

    const nextItems = reindexPreserveAgenda(copyItems);
    const fromOrder = formatWebOrder(index + 1);
    const toOrder = formatWebOrder(targetIdx + 1);
    flashAndScrollToRow(movedItem.id);

    onCommitLineup(
      nextItems,
      `Moved "${movedItem.title}" (Agenda ${getAgendaNumber(movedItem)}): ${fromOrder} → ${toOrder}`,
      { highlightId: movedItem.id }
    );
  };

  const handleSendToEnd = (index: number) => {
    if (index < 0 || index >= sortedItems.length - 1) return;
    const copyItems = [...sortedItems];
    const [movedItem] = copyItems.splice(index, 1);
    copyItems.push(movedItem);

    const nextItems = reindexPreserveAgenda(copyItems);
    const fromOrder = formatWebOrder(index + 1);
    const toOrder = formatWebOrder(nextItems.length);
    flashAndScrollToRow(movedItem.id, true);

    onCommitLineup(
      nextItems,
      `Sent "${movedItem.title}" (Agenda ${getAgendaNumber(movedItem)}) to end: ${fromOrder} → ${toOrder}`,
      { highlightId: movedItem.id }
    );
  };

  const handleDragReorder = (reordered: AgendaItem[]) => {
    dragOrderRef.current = reordered;
    setDragItems(reordered);
  };

  const handleDragEndSave = () => {
    const latest = dragOrderRef.current;
    dragOrderRef.current = null;
    setDragItems(null);
    if (!latest) return;

    // Identify the primary item moved by comparing old vs new indices
    let movedId: string | null = null;
    let maxDisplacement = 0;
    let fromIdx = -1;
    let toIdx = -1;

    for (let newIdx = 0; newIdx < latest.length; newIdx++) {
      const candidate = latest[newIdx];
      const oldIdx = sortedItems.findIndex((it) => it.id === candidate.id);
      const disp = Math.abs(newIdx - oldIdx);
      if (disp > maxDisplacement) {
        maxDisplacement = disp;
        movedId = candidate.id;
        fromIdx = oldIdx;
        toIdx = newIdx;
      }
    }

    if (!movedId || maxDisplacement === 0) return;
    const movedItem = latest[toIdx];
    const nextItems = reindexPreserveAgenda(latest);
    flashAndScrollToRow(movedItem.id);

    onCommitLineup(
      nextItems,
      `Moved "${movedItem.title}" (Agenda ${getAgendaNumber(movedItem)}): ${formatWebOrder(fromIdx + 1)} → ${formatWebOrder(toIdx + 1)}`,
      { highlightId: movedItem.id }
    );
  };

  const resolveItemIndex = (rawInput: string, mode: "web" | "agenda"): number => {
    const cleaned = rawInput.trim().replace(/^#/, "").toLowerCase();
    if (!cleaned) return -1;

    if (mode === "web") {
      const num = Number.parseInt(cleaned, 10);
      if (Number.isNaN(num) || num < 1 || num > sortedItems.length) return -1;
      return num - 1;
    }

    // Match by printed agendaNumber (exact normalized match or unpadded numeric match)
    return sortedItems.findIndex((it) => {
      const ref = getAgendaNumber(it).toLowerCase();
      const unpaddedRef = ref.replace(/^0+/, "") || ref;
      const unpaddedQuery = cleaned.replace(/^0+/, "") || cleaned;
      return ref === cleaned || unpaddedRef === unpaddedQuery;
    });
  };

  const handleQuickSwitchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const fromIdx = resolveItemIndex(switchFromInput, lookupBy);
    if (fromIdx === -1) {
      onFeedback(
        `Could not find item "${switchFromInput.trim()}" by ${
          lookupBy === "web" ? "Web #" : "Agenda Ref #"
        }.`
      );
      return;
    }

    const fromItem = sortedItems[fromIdx];

    if (switchAction === "swap") {
      const toIdx = resolveItemIndex(switchToInput, lookupBy);
      if (toIdx === -1) {
        onFeedback(
          `Could not find second item "${switchToInput.trim()}" by ${
            lookupBy === "web" ? "Web #" : "Agenda Ref #"
          }.`
        );
        return;
      }
      if (fromIdx === toIdx) {
        onFeedback("Both numbers refer to the same item.");
        return;
      }

      const copyItems = [...sortedItems];
      const toItem = copyItems[toIdx];
      copyItems[fromIdx] = toItem;
      copyItems[toIdx] = fromItem;

      const nextItems = reindexPreserveAgenda(copyItems);
      setSwitchFromInput("");
      setSwitchToInput("");
      flashAndScrollToRow(fromItem.id, true);

      onCommitLineup(
        nextItems,
        `Swapped ${formatWebOrder(fromIdx + 1)} "${fromItem.title}" ⇄ ${formatWebOrder(toIdx + 1)} "${toItem.title}"`,
        { highlightId: fromItem.id }
      );
      return;
    }

    // Move item A -> target Web Position B (1..N)
    const targetPos = Number.parseInt(
      switchToInput.trim().replace(/^#/, ""),
      10
    );
    if (
      Number.isNaN(targetPos) ||
      targetPos < 1 ||
      targetPos > sortedItems.length
    ) {
      onFeedback(
        `Target position must be between 1 and ${sortedItems.length}.`
      );
      return;
    }

    const toIdx = targetPos - 1;
    if (fromIdx === toIdx) {
      onFeedback(`"${fromItem.title}" is already at ${formatWebOrder(targetPos)}.`);
      return;
    }

    const copyItems = [...sortedItems];
    const [picked] = copyItems.splice(fromIdx, 1);
    copyItems.splice(toIdx, 0, picked);

    const nextItems = reindexPreserveAgenda(copyItems);
    setSwitchFromInput("");
    setSwitchToInput("");
    flashAndScrollToRow(picked.id, true);

    onCommitLineup(
      nextItems,
      `Moved "${picked.title}" (Agenda ${getAgendaNumber(picked)}): ${formatWebOrder(fromIdx + 1)} → ${formatWebOrder(targetPos)}`,
      { highlightId: picked.id }
    );
  };

  const handleStartEdit = (item: AgendaItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditAgendaNumber(getAgendaNumber(item));
  };

  const handleSaveEdit = (e: FormEvent, item: AgendaItem) => {
    e.preventDefault();
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) return;

    const nextAgendaNum = normalizeAgendaNumber(editAgendaNumber, item.order);
    const nextItems = sortedItems.map((it) =>
      it.id === item.id
        ? { ...it, title: trimmedTitle, agendaNumber: nextAgendaNum }
        : it
    );
    setEditingId(null);
    flashAndScrollToRow(item.id);

    onCommitLineup(
      nextItems,
      `Updated ${formatWebOrder(item.order)} (Agenda ${nextAgendaNum}): "${trimmedTitle}"`,
      { highlightId: item.id }
    );
  };

  const handleSoftDeleteItem = (item: AgendaItem) => {
    const remaining = sortedItems.filter((it) => it.id !== item.id);
    const nextItems = reindexPreserveAgenda(remaining);
    const archivedItem: AgendaItem = {
      ...item,
      agendaNumber: getAgendaNumber(item),
    };
    const nextRemoved = [archivedItem, ...removedItems].slice(0, 60);

    onCommitLineup(
      nextItems,
      `Deleted "${item.title}" (${formatWebOrder(item.order)} / Agenda ${getAgendaNumber(item)})`,
      { nextRemoved, withUndo: true }
    );
  };

  const handleRestoreItem = (deletedItem: AgendaItem) => {
    const remainingTrash = removedItems.filter((it) => it.id !== deletedItem.id);
    const copyItems = [...sortedItems];
    // Restore near original position if possible, otherwise end of list
    const insertIdx = Math.max(
      0,
      Math.min(deletedItem.order - 1, copyItems.length)
    );
    const restored: AgendaItem = {
      ...deletedItem,
      agendaNumber: getAgendaNumber(deletedItem),
      status: deletedItem.status === "ongoing" ? "upcoming" : deletedItem.status,
    };
    copyItems.splice(insertIdx, 0, restored);

    const nextItems = reindexPreserveAgenda(copyItems);
    flashAndScrollToRow(restored.id, true);

    onCommitLineup(
      nextItems,
      `Restored "${restored.title}" (Agenda ${getAgendaNumber(restored)}) to ${formatWebOrder(insertIdx + 1)}`,
      { nextRemoved: remainingTrash, highlightId: restored.id }
    );
  };

  const handlePermanentDelete = (id: string, title: string) => {
    const remainingTrash = removedItems.filter((it) => it.id !== id);
    onCommitLineup(
      sortedItems,
      `Permanently deleted "${title}" from Trash.`,
      { nextRemoved: remainingTrash }
    );
  };

  const handleEmptyTrash = () => {
    onCommitLineup(sortedItems, "Cleared all deleted items.", {
      nextRemoved: [],
    });
    setShowTrash(false);
  };

  const handleJumpToLive = () => {
    if (!ongoingItem) return;
    if (lineupSearch) setLineupSearch("");
    if (hideEnded) setHideEnded(false);
    flashAndScrollToRow(ongoingItem.id, true);
  };

  const isFiltered = Boolean(lineupSearch.trim()) || hideEnded;
  const displayedItems = useMemo(() => {
    const base = dragItems ?? sortedItems;
    return base.filter((item) => {
      if (hideEnded && item.status === "previous") return false;
      return matchesAgendaQuery(item, lineupSearch);
    });
  }, [dragItems, sortedItems, hideEnded, lineupSearch]);

  return (
    <section className="glass-card space-y-4 rounded-2xl p-4">
      {/* Section Header & Primary Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-800 dark:text-amber-300">
          Lineup Manager ({sortedItems.length} items)
        </h2>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setShowQuickSwitch((prev) => !prev);
              setShowImporter(false);
              setShowAddForm(false);
            }}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
              showQuickSwitch
                ? "border-amber-600/50 bg-amber-100 text-amber-950 dark:border-amber-400/60 dark:bg-amber-400/20 dark:text-amber-100"
                : "border-amber-900/20 bg-white text-stone-800 hover:border-amber-600/50 dark:border-white/15 dark:bg-white/[0.06] dark:text-stone-100 dark:hover:border-amber-400/50"
            }`}
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300" />
            <span>Quick Switch</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowImporter((prev) => !prev);
              setShowAddForm(false);
              setShowQuickSwitch(false);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-900/20 bg-white px-3 text-xs font-bold text-stone-800 transition hover:border-amber-600/50 dark:border-white/15 dark:bg-white/[0.06] dark:text-stone-100 dark:hover:border-amber-400/50"
          >
            <FileUp className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300" />
            <span>{showImporter ? "Close Import" : "Import PDF / List"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowAddForm((prev) => !prev);
              setShowImporter(false);
              setShowQuickSwitch(false);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-500 px-3 text-xs font-bold text-white hover:bg-amber-600 dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
          >
            <Plus className="h-4 w-4" />
            <span>{showAddForm ? "Close Form" : "Add Act"}</span>
          </button>
        </div>
      </div>

      {/* Quick Switch / Jump Bar (No Dragging Needed for 50+ Lists) */}
      {showQuickSwitch && sortedItems.length > 1 && (
        <form
          onSubmit={handleQuickSwitchSubmit}
          className="space-y-3 rounded-2xl border border-amber-600/30 bg-amber-50/75 p-3.5 dark:border-amber-400/30 dark:bg-black/45"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-amber-900/15 bg-white/85 p-0.5 dark:border-white/10 dark:bg-black/40">
              <button
                type="button"
                onClick={() => setSwitchAction("move")}
                className={`min-h-[32px] rounded-lg px-2.5 text-xs font-bold transition ${
                  switchAction === "move"
                    ? "bg-amber-500/15 text-amber-900 ring-1 ring-amber-600/35 dark:bg-amber-400/20 dark:text-amber-200"
                    : "text-stone-600 dark:text-stone-400"
                }`}
              >
                Move to Pos
              </button>
              <button
                type="button"
                onClick={() => setSwitchAction("swap")}
                className={`min-h-[32px] rounded-lg px-2.5 text-xs font-bold transition ${
                  switchAction === "swap"
                    ? "bg-amber-500/15 text-amber-900 ring-1 ring-amber-600/35 dark:bg-amber-400/20 dark:text-amber-200"
                    : "text-stone-600 dark:text-stone-400"
                }`}
              >
                Swap Two
              </button>
            </div>

            <div className="inline-flex items-center gap-1 text-[11px]">
              <span className="text-stone-500 dark:text-stone-400">Pick by:</span>
              <button
                type="button"
                onClick={() => setLookupBy("web")}
                className={`rounded-lg px-2 py-1 font-semibold ${
                  lookupBy === "web"
                    ? "bg-amber-500 text-white dark:bg-amber-400 dark:text-stone-950"
                    : "bg-white text-stone-700 dark:bg-white/10 dark:text-stone-300"
                }`}
              >
                Web #
              </button>
              <button
                type="button"
                onClick={() => setLookupBy("agenda")}
                className={`rounded-lg px-2 py-1 font-semibold ${
                  lookupBy === "agenda"
                    ? "bg-amber-500 text-white dark:bg-amber-400 dark:text-stone-950"
                    : "bg-white text-stone-700 dark:bg-white/10 dark:text-stone-300"
                }`}
              >
                Agenda #
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[110px] flex-1">
              <label className="mb-1 block text-[11px] font-medium text-stone-600 dark:text-stone-400">
                {switchAction === "move"
                  ? `Item (${lookupBy === "web" ? "Web #" : "Agenda #"})`
                  : `First (${lookupBy === "web" ? "Web #" : "Agenda #"})`}
              </label>
              <input
                type="text"
                required
                value={switchFromInput}
                onChange={(e) => setSwitchFromInput(e.target.value)}
                placeholder={lookupBy === "web" ? "e.g. 42" : "e.g. 12"}
                className="tabular-nums min-h-[42px] w-full rounded-xl border border-amber-900/20 bg-white px-3 text-sm font-semibold text-stone-900 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-black/50 dark:text-stone-100"
              />
            </div>

            <span className="pb-2.5 text-stone-500 dark:text-stone-400">
              {switchAction === "move" ? (
                <ArrowRight className="h-4 w-4" />
              ) : (
                <ArrowLeftRight className="h-4 w-4" />
              )}
            </span>

            <div className="min-w-[110px] flex-1">
              <label className="mb-1 block text-[11px] font-medium text-stone-600 dark:text-stone-400">
                {switchAction === "move"
                  ? `To Web Pos (1–${sortedItems.length})`
                  : `Second (${lookupBy === "web" ? "Web #" : "Agenda #"})`}
              </label>
              <input
                type="text"
                required
                value={switchToInput}
                onChange={(e) => setSwitchToInput(e.target.value)}
                placeholder={switchAction === "move" ? "e.g. 5" : "e.g. 18"}
                className="tabular-nums min-h-[42px] w-full rounded-xl border border-amber-900/20 bg-white px-3 text-sm font-semibold text-stone-900 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-black/50 dark:text-stone-100"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-bold text-white hover:bg-amber-600 disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
            >
              <Check className="h-4 w-4" />
              <span>{switchAction === "move" ? "Move" : "Swap"}</span>
            </button>
          </div>
        </form>
      )}

      {showImporter && (
        <BulkLineupImporter
          existingCount={sortedItems.length}
          busy={saving}
          onImport={handleBulkImport}
          onClose={() => setShowImporter(false)}
        />
      )}

      {showAddForm && (
        <form
          onSubmit={handleAddItem}
          className="space-y-3 rounded-2xl border border-amber-600/25 bg-amber-50/70 p-4 dark:border-amber-400/30 dark:bg-black/40"
        >
          <div className="grid gap-3 sm:grid-cols-4">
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
                Agenda Ref #
              </label>
              <input
                type="text"
                value={newAgendaRef}
                onChange={(e) => setNewAgendaRef(e.target.value)}
                placeholder={suggestedNextAgendaRef}
                className="tabular-nums min-h-[44px] w-full rounded-xl border border-amber-900/20 bg-white px-3 text-sm text-stone-900 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-black/50 dark:text-stone-100 dark:focus:border-amber-400"
              />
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
                className="tabular-nums min-h-[44px] w-full rounded-xl border border-amber-900/20 bg-white px-3 text-sm text-stone-900 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-black/50 dark:text-stone-100 dark:focus:border-amber-400 dark:[color-scheme:dark]"
              />
            </div>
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

      {/* Search + Jump to Live + Hide Ended Controls */}
      {sortedItems.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400 dark:text-stone-500"
              />
              <input
                type="text"
                value={lineupSearch}
                onChange={(e) => setLineupSearch(e.target.value)}
                placeholder="Search by Web #, Agenda #, or act title..."
                aria-label="Search backstage lineup by web number, agenda number, or title"
                className="min-h-[40px] w-full rounded-xl border border-amber-900/15 bg-white/85 pl-9 pr-9 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-amber-600 dark:border-white/12 dark:bg-black/40 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-amber-400"
              />
              {lineupSearch && (
                <button
                  type="button"
                  onClick={() => setLineupSearch("")}
                  aria-label="Clear lineup search"
                  className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-200/70 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {ongoingItem && (
                <button
                  type="button"
                  onClick={handleJumpToLive}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-50 px-3 text-xs font-semibold text-rose-800 hover:bg-rose-100 dark:border-rose-400/50 dark:bg-rose-500/15 dark:text-rose-200"
                >
                  <Radio className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                  <span>Jump to Live</span>
                </button>
              )}

              {endedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setHideEnded((prev) => !prev)}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
                    hideEnded
                      ? "border-amber-600/45 bg-amber-100 text-amber-950 dark:border-amber-400/50 dark:bg-amber-400/20 dark:text-amber-100"
                      : "border-stone-300 bg-white text-stone-700 hover:border-amber-500/50 dark:border-white/12 dark:bg-white/[0.04] dark:text-stone-300"
                  }`}
                >
                  {hideEnded ? (
                    <Eye className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5 text-stone-500 dark:text-stone-400" />
                  )}
                  <span>
                    {hideEnded ? `Show Ended (${endedCount})` : `Hide Ended (${endedCount})`}
                  </span>
                </button>
              )}
            </div>
          </div>

          <p className="text-[11px] text-stone-500 dark:text-stone-400">
            Hold the drag handle briefly before dragging on mobile to prevent
            accidental moves while scrolling, or use <strong>Quick Switch</strong>{" "}
            for instant jumps.
          </p>
        </div>
      )}

      {/* Drag-and-Drop / Reorder / Delete List */}
      {displayedItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50/70 p-6 text-center text-xs text-stone-500 dark:border-white/10 dark:bg-black/25 dark:text-stone-400">
          {sortedItems.length === 0
            ? "No acts in the lineup yet. Add an act or import a PDF/CSV list above."
            : "No acts match your current filter."}
        </div>
      ) : isFiltered ? (
        <div className="divide-y divide-amber-900/10 overflow-hidden rounded-xl border border-amber-900/12 bg-white/75 dark:divide-white/10 dark:border-white/10 dark:bg-black/30">
          {displayedItems.map((item) => {
            const idx = sortedItems.findIndex((x) => x.id === item.id);
            const rowTone =
              highlightedId === item.id
                ? "ring-2 ring-inset ring-amber-500 bg-amber-100/80 dark:ring-amber-400 dark:bg-amber-500/20"
                : item.status === "ongoing"
                ? "border-l-[3px] border-l-rose-500 bg-rose-50/95 dark:bg-rose-950/45"
                : item.status === "previous"
                ? "bg-stone-50/60 opacity-65 dark:bg-black/20"
                : "";

            return (
              <div
                key={item.id}
                ref={(el) => {
                  rowRefs.current[item.id] = el;
                }}
                className={`px-3 py-2.5 transition-colors ${rowTone}`}
              >
                <LineupRowContent
                  item={item}
                  canDrag={false}
                  isFirst={idx === 0}
                  isLast={idx === sortedItems.length - 1}
                  isEditing={editingId === item.id}
                  editTitle={editTitle}
                  editAgendaNumber={editAgendaNumber}
                  dragArmed={false}
                  onStartEdit={() => handleStartEdit(item)}
                  onChangeEditTitle={setEditTitle}
                  onChangeEditAgendaNumber={setEditAgendaNumber}
                  onSaveEdit={(e) => handleSaveEdit(e, item)}
                  onCancelEdit={() => setEditingId(null)}
                  onMoveUp={() => handleMoveItem(idx, -1)}
                  onMoveDown={() => handleMoveItem(idx, 1)}
                  onSendToEnd={() => handleSendToEnd(idx)}
                  onDelete={() => handleSoftDeleteItem(item)}
                />
              </div>
            );
          })}
        </div>
      ) : (
        <Reorder.Group
          axis="y"
          values={dragItems ?? sortedItems}
          onReorder={handleDragReorder}
          className="divide-y divide-amber-900/10 overflow-hidden rounded-xl border border-amber-900/12 bg-white/75 dark:divide-white/10 dark:border-white/10 dark:bg-black/30"
        >
          {(dragItems ?? sortedItems).map((item, idx, arr) => (
            <SortableLineupRow
              key={item.id}
              item={item}
              isFirst={idx === 0}
              isLast={idx === arr.length - 1}
              canDrag={editingId !== item.id}
              isHighlighted={highlightedId === item.id}
              isEditing={editingId === item.id}
              editTitle={editTitle}
              editAgendaNumber={editAgendaNumber}
              onStartEdit={() => handleStartEdit(item)}
              onChangeEditTitle={setEditTitle}
              onChangeEditAgendaNumber={setEditAgendaNumber}
              onSaveEdit={(e) => handleSaveEdit(e, item)}
              onCancelEdit={() => setEditingId(null)}
              onMoveUp={() => handleMoveItem(idx, -1)}
              onMoveDown={() => handleMoveItem(idx, 1)}
              onSendToEnd={() => handleSendToEnd(idx)}
              onDelete={() => handleSoftDeleteItem(item)}
              onDragEndSave={handleDragEndSave}
              registerRowRef={(el) => {
                rowRefs.current[item.id] = el;
              }}
            />
          ))}
        </Reorder.Group>
      )}

      {/* Recently Deleted Items (Recovery Tray) */}
      {removedItems.length > 0 && (
        <div className="rounded-xl border border-stone-300/80 bg-stone-50/75 dark:border-white/10 dark:bg-black/25">
          <div className="flex items-center justify-between gap-2 px-3 py-2.5">
            <button
              type="button"
              onClick={() => setShowTrash((prev) => !prev)}
              className="flex flex-1 items-center gap-2 text-left text-xs font-bold text-stone-700 dark:text-stone-300"
            >
              <Trash2 className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
              <span>Deleted Items ({removedItems.length}) — Tap to Recover</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  showTrash ? "rotate-180" : ""
                }`}
              />
            </button>

            {showTrash && (
              <button
                type="button"
                onClick={handleEmptyTrash}
                className="rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/20"
              >
                Clear All
              </button>
            )}
          </div>

          {showTrash && (
            <div className="divide-y divide-stone-200 border-t border-stone-200 dark:divide-white/10 dark:border-white/10">
              {removedItems.map((del) => (
                <div
                  key={del.id}
                  className="flex items-center justify-between gap-2 px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="tabular-nums rounded border border-stone-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-stone-700 dark:border-white/15 dark:bg-white/5 dark:text-stone-300">
                        Agenda {getAgendaNumber(del)}
                      </span>
                      <span className="break-words text-xs font-semibold text-stone-800 dark:text-stone-200">
                        {del.title}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleRestoreItem(del)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-bold text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-stone-950"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Restore</span>
                    </button>

                    <button
                      type="button"
                      title="Delete permanently"
                      onClick={() => handlePermanentDelete(del.id, del.title)}
                      className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg text-stone-500 hover:bg-rose-50 hover:text-rose-600 dark:text-stone-400 dark:hover:bg-rose-500/20 dark:hover:text-rose-300"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
