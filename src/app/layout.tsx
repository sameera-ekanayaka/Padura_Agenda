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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf6ef" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0408" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

const themeInitScript = `try{if(localStorage.getItem("padura2026_theme_v1")==="dark"){document.documentElement.classList.add("dark")}}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${notoSansSinhala.variable} ${tharuNikini.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-dvh bg-[#fbf6ef] text-stone-900 antialiased transition-colors duration-200 selection:bg-amber-400/30 selection:text-amber-950 dark:bg-[#0b0408] dark:text-stone-100 dark:selection:text-amber-100">
        {children}
      </body>
    </html>
  );
}
