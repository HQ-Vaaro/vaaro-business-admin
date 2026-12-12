import type { ReactNode } from "react";
import { t } from "@vaaro/i18n";

export const metadata = { title: t("gu", "brand.name") };

// rule: BR-06 — shortcut: Gujarati only for now; follow the browser language (gu, en, hi, else en) with a switch when this app is built out.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="gu">
      <body>{children}</body>
    </html>
  );
}
