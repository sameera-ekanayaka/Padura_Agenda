"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { ChevronDown, Download, QrCode } from "lucide-react";

export function VenueQRCode() {
  const [isOpen, setIsOpen] = useState(false);
  const [targetUrl, setTargetUrl] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setTargetUrl(`${window.location.origin}/agenda`);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !targetUrl) return;

    let cancelled = false;
    QRCode.toDataURL(targetUrl, {
      width: 640,
      margin: 2,
      color: {
        dark: "#0b0408",
        light: "#ffffff",
      },
      errorCorrectionLevel: "H",
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, targetUrl]);

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = "padura-2026-agenda-qr.png";
    link.click();
  };

  return (
    <section className="glass-card rounded-2xl">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
            <QrCode className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-stone-100">
              Venue QR Code
            </h2>
            <p className="text-xs text-stone-400">
              Printable QR linking straight to /agenda
            </p>
          </div>
        </div>
        <ChevronDown
          className={`h-5 w-5 text-stone-400 transition-transform ${
            isOpen ? "rotate-180 text-amber-300" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="space-y-4 border-t border-white/10 p-4">
          <div>
            <label
              htmlFor="qr-target-url"
              className="mb-1.5 block text-xs font-medium text-stone-300"
            >
              Target Agenda URL
            </label>
            <input
              id="qr-target-url"
              type="url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://padura2026.vercel.app/agenda"
              className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-stone-100 outline-none focus:border-amber-400"
            />
          </div>

          {qrDataUrl && (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-black/40 p-4">
              <div className="rounded-xl bg-white p-3 shadow-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrDataUrl}
                  alt="Padura 2026 Live Agenda QR Code"
                  className="h-48 w-48 object-contain"
                />
              </div>
              <p className="break-all text-center text-xs text-stone-400">
                {targetUrl}
              </p>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-400 px-5 text-sm font-bold text-stone-950 transition hover:bg-amber-300 active:scale-[0.98]"
              >
                <Download className="h-4 w-4" />
                <span>Download PNG for Print</span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
