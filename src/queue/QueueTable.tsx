"use client";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReviewQueueRow, SavedView } from "../admin-client";
import { shortcutsOn } from "../shell/shortcuts";
import { list as t } from "../strings/approvals";
import { typeLabel, waitingLabel } from "./format";
import { docsOf, filterQueue, tabCounts, type Docs, type QueueFilter, type QueueTab } from "./list";
import { SaveView } from "./SaveView";

type Icons = Record<"clock" | "alert" | "repeat" | "doc" | "eye" | "chev" | "search" | "plus" | "x" | "filter" | "hourglass", ReactNode>;

/** A-018: tabs, search and filters over the loaded page; J and K move the row cursor only while focus is inside the table
 *  (no global single-key shortcut, WCAG 2.1.4). Icons are rendered on the server and passed in (TE-06). */
export function QueueTable({ rows, me, initial, target, soon, views, icons }: {
  rows: ReviewQueueRow[]; me: string; initial: QueueFilter; target: string | null; soon: number | null; views: SavedView[]; icons: Icons;
}) {
  const router = useRouter();
  const [f, setF] = useState<QueueFilter>(initial);
  const key = JSON.stringify(initial);
  // a sidebar view link changes the URL, not this component; a refresh with the same URL keeps what is typed
  useEffect(() => { setF(JSON.parse(key) as QueueFilter); setCursor(0); }, [key]);
  const [keysOn, setKeysOn] = useState(true);
  useEffect(() => setKeysOn(shortcutsOn()), []);
  const search = useRef<HTMLInputElement>(null);
  const [cursor, setCursor] = useState(0);
  const body = useRef<HTMLTableSectionElement>(null);
  const shown = useMemo(() => filterQueue(rows, f, me), [rows, f, me]);
  const counts = tabCounts(rows, me);
  const options = (k: "area" | "type") => [...new Set(rows.map((r) => r[k]))].sort();
  const set = (p: Partial<QueueFilter>) => { setF((o) => ({ ...o, ...p })); setCursor(0); };

  function keys(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || !keysOn || !shortcutsOn()) return; // WCAG 2.1.4: switch in Preferences
    if (e.key === "/") { e.preventDefault(); search.current?.focus(); return; }
    const k = e.key.toLowerCase();
    if ((k !== "j" && k !== "k") || !shown.length) return;
    e.preventDefault();
    const next = Math.min(shown.length - 1, Math.max(0, cursor + (k === "j" ? 1 : -1)));
    setCursor(next);
    body.current?.querySelectorAll<HTMLAnchorElement>("a.row-link")[next]?.focus(); // Enter on the focused link opens it
  }

  return (
    <>
      <div className="fbar">
        <div className="seg" role="group" aria-label="Show">
          {(["all", "overdue", "resubmitted", "mine"] as QueueTab[]).map((k) => (
            <button key={k} type="button" aria-pressed={f.tab === k} onClick={() => set({ tab: k })}>{t.tabs[k]} ({counts[k]})</button>
          ))}
        </div>
        <label className="fsearch">
          {icons.search}<span className="sr-only">{t.search}</span>
          <input ref={search} type="search" placeholder={t.search} value={f.q ?? ""} onChange={(e) => set({ q: e.target.value })} />
        </label>
        <Pick label={t.filters.area} value={f.area} options={options("area").map((a) => [a, a])} onPick={(v) => set({ area: v })} icons={icons} />
        <Pick label={t.filters.type} value={f.type} options={options("type").map((v) => [v, typeLabel(v)])} onPick={(v) => set({ type: v })} icons={icons} />
        <Pick label={t.filters.docs} value={f.docs} options={(["complete", "new_proof", "missing"] as Docs[]).map((d) => [d, t.docs[d]!])} onPick={(v) => set({ docs: v as Docs | undefined })} icons={icons} />
        <SaveView filter={f} views={views} icon={icons.filter} close={icons.x} />
      </div>
      <div className="tw qtable" onKeyDown={keys}>
        <table>
          <caption className="sr-only">{t.title}</caption>
          <thead>
            <tr>
              <th scope="col">{t.cols.salon}</th><th scope="col" aria-sort="descending">{t.cols.waiting}</th><th scope="col">{t.cols.area}</th>
              <th scope="col">{t.cols.type}</th><th scope="col">{t.cols.docs}</th><th scope="col">{t.cols.review}</th><th scope="col"><span className="sr-only">Open</span></th>
            </tr>
          </thead>
          <tbody ref={body}>
            {shown.map((r, i) => {
              const docs = docsOf(r);
              return (
                <tr key={r.salon_id} aria-selected={i === cursor} onClick={() => router.push(`/salons/${r.salon_id}`)} className="click">
                  <th scope="row">
                    <Link href={`/salons/${r.salon_id}`} className="row-link" onFocus={() => setCursor(i)}>{r.name}</Link>
                    <span className="row-sub">{r.owner_name}{r.resubmission && <span className="chip warn">{icons.repeat}{t.tabs.resubmitted}</span>}</span>
                  </th>
                  <td><span className="wait">{icons.clock}<b>{waitingLabel(r.waiting_hours)}</b>{r.overdue ? <span className="chip bad">{icons.alert}Overdue</span>
                    : r.due_soon && <span className="chip warn">{icons.hourglass}{t.dueSoon}</span>}</span></td>
                  <td>{r.area}</td>
                  <td>{typeLabel(r.type)}</td>
                  <td><span className={docs === "complete" ? "docs" : "docs strong"}>{docs === "new_proof" ? icons.repeat : docs === "missing" ? icons.alert : icons.doc}{t.docs[docs]}</span></td>
                  <td>{r.locked_by_name ? <span className="lockby">{icons.eye}{t.reviewing(r.locked_by_name)}</span> : <span className="muted">{t.notOpened}</span>}</td>
                  <td className="chev">{icons.chev}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {shown.length === 0 && <p className="panel-empty">{t.noMatch} <button type="button" className="plain" onClick={() => { setF({ tab: "all" }); setCursor(0); }}>{t.clearAll}</button></p>}
        <div className="tfoot"><span>{t.count(shown.length, rows.length)}</span><span>{t.footer(target, soon)}</span>
          <span>{keysOn ? <>{t.keys} <Link href="/preferences" className="ul strong">{t.keysOff}</Link></> : <>{t.keysOffNow} <Link href="/preferences" className="ul strong">{t.keysOn}</Link></>}</span></div>
      </div>
    </>
  );
}

/** "+ Area" chip: a small list of choices; the chosen value shows on the chip with a clear button. */
function Pick({ label, value, options, onPick, icons }: { label: string; value?: string; options: [string, string][]; onPick: (v: string | undefined) => void; icons: Icons }) {
  const [open, setOpen] = useState(false);
  const shown = options.find(([v]) => v === value)?.[1];
  if (shown) return <span className="fchip on">{label}: {shown}<button type="button" className="x" aria-label={t.clear(label)} onClick={() => onPick(undefined)}>{icons.x}</button></span>;
  return (
    <span className="fpick">
      <button type="button" className="fchip" aria-expanded={open} onClick={() => setOpen(!open)}>{icons.plus}{label}</button>
      {open && (
        <span className="fmenu" role="group" aria-label={label} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
          {options.map(([v, l]) => <button key={v} type="button" onClick={() => { onPick(v); setOpen(false); }}>{l}</button>)}
        </span>
      )}
    </span>
  );
}
