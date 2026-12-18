import type { ReactNode } from "react";
import type { Metadata } from "next";
import { shell } from "../src/strings/shell";
import { Poppins, Hind_Vadodara } from "next/font/google";
import "./globals.css";

// Self-hosted at build time by next/font: no runtime call to Google, and font files are not JS (TE-06).
// Approved Admin v2 design: Poppins 400 and 600 only (HANDOFF §2). Hind Vadodara only renders the Gujarati names in
// catalogue and template rows (WhatsApp stays gu/en/hi, BR-06); not preloaded, so English pages never fetch it.
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-poppins", display: "swap" });
const hind = Hind_Vadodara({ subsets: ["gujarati"], weight: ["400"], variable: "--font-hind", display: "swap", preload: false });

export const metadata: Metadata = { title: shell.brand, robots: { index: false, follow: false } };

// Admin UI is English only (PR-19).
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${poppins.variable} ${hind.variable}`}>
      <body>{children}</body>
    </html>
  );
}
