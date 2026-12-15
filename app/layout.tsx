import type { ReactNode } from "react";
import type { Metadata } from "next";
import { shell } from "../src/strings/shell";
import { Poppins, Hind_Vadodara } from "next/font/google";
import "./globals.css";

// Self-hosted at build time by next/font: no runtime call to Google, and font files are not JS (TE-06).
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-poppins", display: "swap" });
const hind = Hind_Vadodara({ subsets: ["gujarati", "latin"], weight: ["400", "500", "600"], variable: "--font-hind", display: "swap" });

export const metadata: Metadata = { title: shell.brand, robots: { index: false, follow: false } };

// Admin UI is English only (Question 4 default); WhatsApp messages stay gu/en/hi (BR-06).
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${poppins.variable} ${hind.variable}`}>
      <body>{children}</body>
    </html>
  );
}
