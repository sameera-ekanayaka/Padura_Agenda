"use client";

import { useRef, useState, type ChangeEvent } from "react";
import {
  AlertCircle,
  Check,
  FileSpreadsheet,
  FileText,
  FileUp,
  Loader2,
  Plus,
  Replace,
  Trash2,
  X,
} from "lucide-react";
import {
  extractLinesFromPdfFile,
  parseLineupFromText,
  parseLineupLines,
  type ImportedActDraft,
} from "@/lib/lineupImport";

interface BulkLineupImporterProps {
  existingCount: number;
  busy?: boolean;
  onImport: (drafts: ImportedActDraft[], mode: "replace" | "append") => void;
  onClose: () => void;
}

export function BulkLineupImporter({
  existingCount,
  busy = false,
  onImport,
  onClose,
}: BulkLineupImporterProps) {
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const textFileInputRef = useRef<HTMLInputElement | null>(null);

  const [rawText, setRawText] = useState("");
  const [drafts, setDrafts] = useState<ImportedActDraft[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sourceLabel, setSourceLabel] = useState<string | null>(null);
  const [confirmReplace, setConfirmReplace] = useState(false);

  const handleTextChange = (nextText: string) => {
    setRawText(nextText);
    setErrorMsg(null);
    setConfirmReplace(false);
    setDrafts(parseLineupFromText(nextText));
  };

  const handlePdfPicked = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setExtracting(true);
    setErrorMsg(null);
    setConfirmReplace(false);
    setSourceLabel(file.name);

    try {
      const lines = await extractLinesFromPdfFile(file);
      const joined = lines.join("\n");
      setRawText(joined);
      const parsed = parseLineupLines(lines);
      setDrafts(parsed);
      if (parsed.length === 0) {
        setErrorMsg(
          "Extracted text from the PDF, but no lineup items could be matched automatically. You can edit the lines below."
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to read this PDF. Try a text-based PDF, CSV, or copy-paste."
      );
      setDrafts([]);
    } finally {
      setExtracting(false);
    }
  };

  const handleCsvOrTextPicked = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setErrorMsg(null);
    setConfirmReplace(false);
    setSourceLabel(file.name);

    try {
      const text = await file.text();
      setRawText(text);
      const parsed = parseLineupFromText(text);
      setDrafts(parsed);
      if (parsed.length === 0) {
        setErrorMsg("No lineup items found in that file.");
      }
    } catch {
      setErrorMsg("Could not read that file.");
    }
  };

  const updateDraftField = (
    id: string,
    field: "title" | "plannedTime" | "agendaNumber",
    value: string
  ) => {
    setDrafts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, [field]: value } : d))
    );
  };

  const removeDraft = (id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  const validDrafts = drafts.filter((d) => d.title.trim() !== "");

  const handleReplaceClick = () => {
    if (validDrafts.length === 0) return;
    if (existingCount > 0 && !confirmReplace) {
      setConfirmReplace(true);
      window.setTimeout(() => setConfirmReplace(false), 4500);
      return;
    }
    setConfirmReplace(false);
    onImport(validDrafts, "replace");
  };

  const handleAppendClick = () => {
    if (validDrafts.length === 0) return;
    onImport(validDrafts, "append");
  };

  return (
    <div className="space-y-4 rounded-2xl border border-amber-600/30 bg-amber-50/75 p-4 dark:border-amber-400/30 dark:bg-black/45">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
            Bulk Import Lineup (PDF / CSV / Paste)
          </h3>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            Upload a text-based PDF, CSV file, or paste your list directly from
            Google Sheets, Excel, or Word.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close bulk importer"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-200/70 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-200"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Upload Triggers */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={pdfInputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handlePdfPicked}
          className="hidden"
        />
        <input
          ref={textFileInputRef}
          type="file"
          accept=".csv,.txt,.tsv,text/csv,text/plain"
          onChange={handleCsvOrTextPicked}
          className="hidden"
        />

        <button
          type="button"
          disabled={extracting || busy}
          onClick={() => pdfInputRef.current?.click()}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-amber-500 px-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-amber-600 disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
        >
          {extracting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileUp className="h-4 w-4" />
          )}
          <span>{extracting ? "Extracting PDF..." : "Upload PDF"}</span>
        </button>

        <button
          type="button"
          disabled={extracting || busy}
          onClick={() => textFileInputRef.current?.click()}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-amber-900/20 bg-white px-3.5 text-xs font-semibold text-stone-800 transition hover:border-amber-600/50 dark:border-white/15 dark:bg-white/[0.06] dark:text-stone-200 dark:hover:border-amber-400/50"
        >
          <FileSpreadsheet className="h-4 w-4 text-amber-700 dark:text-amber-300" />
          <span>Upload CSV / TXT</span>
        </button>

        {sourceLabel && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 dark:text-amber-300">
            <FileText className="h-3.5 w-3.5" />
            <span className="max-w-[200px] truncate">{sourceLabel}</span>
          </span>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-50 px-3 py-2.5 text-xs text-rose-900 dark:border-rose-400/40 dark:bg-rose-950/45 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Raw Text / Paste Box */}
      <div>
        <label
          htmlFor="bulk-lineup-paste"
          className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300"
        >
          Extracted / Pasted Lines (one item per line, optional time like{" "}
          <code>18:30</code> or <code>6:30 PM</code>)
        </label>
        <textarea
          id="bulk-lineup-paste"
          rows={5}
          value={rawText}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder={"1. Oil Lamp Lighting  18:00\n2. Welcome Dance  18:15\n3. Classical Vocal  18:30"}
          className="w-full rounded-xl border border-amber-900/20 bg-white p-3 font-mono text-xs text-stone-900 placeholder:text-stone-400 outline-none focus:border-amber-600 dark:border-white/15 dark:bg-black/50 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-amber-400"
        />
      </div>

      {/* Preview Table */}
      {validDrafts.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-amber-900 dark:text-amber-200">
              Preview ({validDrafts.length} item
              {validDrafts.length === 1 ? "" : "s"} ready)
            </span>
            <span className="text-stone-500 dark:text-stone-400">
              Edit titles/times or remove extra lines before importing
            </span>
          </div>

          <div className="max-h-64 divide-y divide-amber-900/10 overflow-y-auto rounded-xl border border-amber-900/15 bg-white/90 dark:divide-white/10 dark:border-white/10 dark:bg-[#12070d]/85">
            {drafts.map((draft, idx) => (
              <div
                key={draft.id}
                className="flex items-center gap-1.5 px-2.5 py-1.5"
              >
                <span className="tabular-nums w-8 shrink-0 text-center text-xs font-bold text-amber-800 dark:text-amber-300">
                  #{String(idx + 1).padStart(2, "0")}
                </span>
                <input
                  type="text"
                  aria-label="Agenda Ref Number"
                  title="Permanent Agenda Ref #"
                  value={draft.agendaNumber}
                  onChange={(e) =>
                    updateDraftField(draft.id, "agendaNumber", e.target.value)
                  }
                  className="tabular-nums min-h-[34px] w-12 shrink-0 rounded-lg border border-amber-900/15 bg-white/70 px-1.5 text-center text-xs font-semibold text-stone-700 outline-none focus:border-amber-500 dark:border-white/10 dark:bg-black/40 dark:text-stone-300"
                />
                <input
                  type="text"
                  value={draft.title}
                  onChange={(e) =>
                    updateDraftField(draft.id, "title", e.target.value)
                  }
                  className="min-h-[34px] min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 text-xs font-medium text-stone-900 outline-none focus:border-amber-500/50 focus:bg-white dark:text-stone-100 dark:focus:bg-black/50"
                />
                <input
                  type="time"
                  value={draft.plannedTime}
                  onChange={(e) =>
                    updateDraftField(draft.id, "plannedTime", e.target.value)
                  }
                  className="tabular-nums min-h-[34px] w-24 shrink-0 rounded-lg border border-amber-900/15 bg-white/70 px-1.5 text-xs text-stone-800 outline-none focus:border-amber-500 dark:border-white/10 dark:bg-black/40 dark:text-stone-200 dark:[color-scheme:dark]"
                />
                <button
                  type="button"
                  title="Remove line"
                  onClick={() => removeDraft(draft.id)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={handleReplaceClick}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold transition disabled:opacity-50 ${
                confirmReplace
                  ? "bg-rose-600 text-white hover:bg-rose-700"
                  : "bg-amber-500 text-white hover:bg-amber-600 dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
              }`}
            >
              {confirmReplace ? (
                <Check className="h-4 w-4" />
              ) : (
                <Replace className="h-4 w-4" />
              )}
              <span>
                {confirmReplace
                  ? `Tap Again to Replace (${validDrafts.length})`
                  : `Replace Entire Lineup (${validDrafts.length})`}
              </span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={handleAppendClick}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-900/20 bg-white px-4 text-xs font-bold text-stone-800 transition hover:border-amber-600/50 disabled:opacity-50 dark:border-white/15 dark:bg-white/[0.06] dark:text-stone-100 dark:hover:border-amber-400/50"
            >
              <Plus className="h-4 w-4 text-amber-700 dark:text-amber-300" />
              <span>Append to End (+{validDrafts.length})</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
