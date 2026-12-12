import type { ReactNode } from "react";
import { t } from "@vaaro/i18n";

export const metadata = { title: t("gu", "brand.name") };

// rule: BR-06 — Gujarati by default.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="gu">
      <body>{children}</body>
    </html>
  );
}
