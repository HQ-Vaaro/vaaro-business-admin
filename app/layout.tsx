import type { ReactNode } from "react";
import type { Metadata } from "next";
import { shell } from "../src/strings/shell";
import "./globals.css";

export const metadata: Metadata = { title: shell.brand, robots: { index: false, follow: false } };

// Admin UI is English only (Question 4 default); WhatsApp messages stay gu/en/hi (BR-06).
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
