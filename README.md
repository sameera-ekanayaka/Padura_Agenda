# පැදුර (Padura) 2026 — Live Event Agenda & Backstage Control App

A mobile-first, real-time event agenda and backstage stage-flow web app built for **"පැදුර (Padura) 2026"**, organized by the Students' Council, Faculty of Science, University of Kelaniya.

## Key Features & Architecture

- **Single-Document Firestore Pattern (`events/padura2026`):** The entire schedule, announcement banner, delay offset, and live mode live in one Firestore document. Each client attaches **one** `onSnapshot` listener on mount with proper `unsubscribe()` cleanup—keeping 1,000+ concurrent attendees comfortably within the Firebase Spark Free Tier.
- **Offline Resilience:** Every live snapshot is cached in `localStorage`. If auditorium mobile data drops momentarily, `/agenda` renders the last known schedule with a subtle **"Offline cached view"** badge.
- **Bilingual (`EN / සිං`):** Instant top-bar toggle switching key UI headers, labels, statuses, and act titles between English and Sinhala (`Inter` + `Noto Sans Sinhala`).
- **3 Core Pages:**
  - `/` — Theatrical landing page with blurred WebP stage curtain (`27 KB`), glowing marquee emblem, Sinhala tagline, live countdown (`tabular-nums`), and bottom-pinned CTA.
  - `/agenda` — Primary QR code target with announcement banner, mode/delay badges, snap-scroll Spotlight Carousel (auto-centered on `Ongoing`), Performer Prep Tracker (`2 acts away` / `1 act away` / `LIVE NOW`), category filters, and expandable stage notes.
  - `/admin` — Firebase Auth-protected backstage console with `Actual Event` vs `Rehearsal` mode switcher, `Reset All to Upcoming`, 1-tap `Start Next Item` / `Step Back` / `+5m` / `+10m` / `Clear` delay controls, lineup & banner manager, and a collapsible **Venue QR Code** PNG generator.

## Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Firebase:**
   - Create a Firebase project and enable **Cloud Firestore** and **Authentication (Email/Password)**.
   - Copy `.env.local.example` to `.env.local`, set a strong `ADMIN_PIN` + `ADMIN_PIN_SECRET` (for the `/admin` PIN gate), and fill in your Firebase Web App config keys and event defaults:
     ```bash
     cp .env.local.example .env.local
     ```
   - Deploy `firestore.rules` to your Firebase project:
     ```bash
     firebase deploy --only firestore:rules
     ```
   - Create organizing committee user accounts in **Firebase Console → Authentication → Users**.

3. **Run locally:**
   ```bash
   npm run dev
   ```
   - Visit `http://localhost:3000` for the landing page, `/agenda` for the live agenda, and `/admin` for backstage control.
   - Once signed into `/admin`, click **Seed Sample Schedule** if `events/padura2026` has not been created in Firestore yet.
   - *(If `.env.local` is not configured yet, the app automatically runs in Local Preview Mode using `localStorage` so you can preview all 3 pages immediately.)*

4. **Build & Deploy (Vercel / Cloudflare Pages):**
   ```bash
   npm run build
   ```
