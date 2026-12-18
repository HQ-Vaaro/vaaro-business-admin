"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

type Item = { href: string; label: string; group: string; icon: ReactNode };

const searchIcon = <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20.5 20.5L16 16" /></svg>;

/** Top-bar search: Ctrl K (Cmd K on a Mac) opens a menu that moves between pages (navigation only, HANDOFF §2).
 * Modifier shortcut only: no single-key shortcut is global (WCAG 2.1.4). Esc closes (native dialog). */
export function CommandMenu({ items }: { items: Item[] }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(false); // the list exists only while the menu is open
  const hits = items.filter((i) => i.label.toLowerCase().includes(q.trim().toLowerCase()));

  const open = () => { setQ(""); setAt(0); setShown(true); dlg.current?.showModal(); };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); open(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const go = (href: string) => { dlg.current?.close(); router.push(href); };

  return (
    <>
      <button type="button" className="bar-search" onClick={open} aria-haspopup="dialog" aria-keyshortcuts="Control+K">
        {searchIcon}
        <span>Search salons, customers, bookings</span>
        <kbd>Ctrl K</kbd>
      </button>
      <dialog ref={dlg} className="cmd" aria-label="Go to a page" onClose={() => setShown(false)}>
        <input
          type="search"
          aria-label="Page name"
          placeholder="Type a page name"
          value={q}
          role="combobox"
          aria-expanded="true"
          aria-controls="cmd-list"
          aria-activedescendant={hits[at] ? `cmd-${at}` : undefined}
          onChange={(e) => { setQ(e.target.value); setAt(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setAt((a) => Math.min(a + 1, hits.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setAt((a) => Math.max(a - 1, 0)); }
            if (e.key === "Enter" && hits[at]) { e.preventDefault(); go(hits[at].href); }
          }}
        />
        {shown && <ul id="cmd-list" role="listbox" aria-label="Pages">
          {hits.map((i, n) => (
            <li key={i.href} role="presentation">
              <a id={`cmd-${n}`} role="option" aria-selected={n === at} href={i.href} onClick={(e) => { e.preventDefault(); go(i.href); }}>
                {i.icon}{i.label}<span className="lbl">{i.group}</span>
              </a>
            </li>
          ))}
          {hits.length === 0 && <li className="lbl" role="presentation" style={{ padding: "8px 10px" }}>No page matches.</li>}
        </ul>}
      </dialog>
    </>
  );
}
