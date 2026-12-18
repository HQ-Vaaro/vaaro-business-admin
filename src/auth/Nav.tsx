"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type Item = { href: string; label: string; group: string; icon: ReactNode; badge?: string; sub?: { href: string; label: string }[] };

/** Sidebar of the approved design (TE-21): grouped, active item has a 3 px ink bar and aria-current. A link is never the control. Icons are rendered on the server (no icon map in the browser bundle, TE-06). */
export function Nav({ items }: { items: Item[] }) {
  const path = usePathname();
  const groups = [...new Set(items.map((i) => i.group))];
  return (
    <nav aria-label="Main" className="nav">
      {groups.map((g) => (
        <div key={g} role="group" aria-label={g} className="nav-group">
          <div className="nav-h" aria-hidden="true">{g}</div>
          {items.filter((i) => i.group === g).map((i) => {
            const on = i.href === "/" ? path === "/" : path.startsWith(i.href);
            return (
              <div key={i.href}>
                <Link href={i.href} className={on ? "nv on" : "nv"} aria-current={on ? "page" : undefined} title={i.label}>
                  {i.icon}
                  <span className="nv-t">{i.label}</span>
                  {i.badge && <span className="bd">{i.badge}</span>}
                </Link>
                {/* the admin's own saved views (A-018) */}
                {i.sub?.map((v) => <Link key={v.href} href={v.href} className="nv nv-sub" title={v.label}><span className="nv-t">{v.label}</span></Link>)}
              </div>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
