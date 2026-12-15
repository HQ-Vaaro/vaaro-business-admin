"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; label: string; group: string; icon: string; badge?: string };

/** Grouped sidebar from the approved design. A link is never the control: the database still refuses (CLAUDE.md). */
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
              <Link key={i.href} href={i.href} className={on ? "nv on" : "nv"} aria-current={on ? "page" : undefined}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={i.icon} /></svg>
                <span>{i.label}</span>
                {i.badge && <span className="bd off">{i.badge}</span>}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
