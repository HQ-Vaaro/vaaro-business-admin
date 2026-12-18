"use client";
import { usePathname } from "next/navigation";

/** Top bar trail: the nav group of the current page (the page itself carries the one title). */
export function Crumb({ items }: { items: { href: string; group: string }[] }) {
  const path = usePathname();
  const hit = items.find((i) => (i.href === "/" ? path === "/" : path.startsWith(i.href)));
  return <div className="bar-crumb">{hit?.group ?? (path.startsWith("/preferences") ? "Preferences" : "")}</div>;
}
