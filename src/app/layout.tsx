import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Sinhala } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoSansSinhala = Noto_Sans_Sinhala({
  subsets: ["sinhala"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sinhala",
  display: "swap",
});

const tharuNikini = localFont({
  src: "../fonts/TharuDigitalNikini.ttf",
  variable: "--font-nikini",
  display: "swap",
});

export const metadata: Metadata = {
  title: "පැදුර (Padura) 2026 — Live Event Agenda",
  description:
    "Official real-time event agenda & backstage stage-flow tracker for පැදුර (Padura) 2026 — Students' Council, Faculty of Science, University of Kelaniya.",
  applicationName: "Padura 2026",
  icons: {
    icon: "/favicon.ico",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0408",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${notoSansSinhala.variable} ${tharuNikini.variable} dark`}
    >
      <body className="min-h-dvh bg-[#0b0408] text-stone-100 antialiased selection:bg-amber-400/30 selection:text-amber-100">
        {children}
      </body>
    </html>
  );
}
