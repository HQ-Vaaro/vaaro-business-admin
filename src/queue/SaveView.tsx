"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { deleteView, saveView, type SavedView } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { list as t } from "../strings/approvals";
import { viewParams, type QueueFilter } from "./list";
import { errorText } from "./run";

/** A-018 "Save view": the current tab, search and filters, stored per admin in the database (private to them). The same
 *  name replaces a view. Views show under Salon approvals in the sidebar; they are deleted here. */
export function SaveView({ filter, views, icon, close }: { filter: QueueFilter; views: SavedView[]; icon: ReactNode; close: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="plain fsave" onClick={() => setOpen(true)}>{icon}{t.saveView}</button>
      {open && <Dialog filter={filter} views={views} close={close} onClose={() => setOpen(false)} />}
    </>
  );
}

function Dialog({ filter, views, close, onClose }: { filter: QueueFilter; views: SavedView[]; close: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const router = useRouter();
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(work: () => Promise<unknown>, done: string | null) {
    setBusy(true); setErr(null); setMsg(null);
    try { await work(); setMsg(done); router.refresh(); } catch (e) { setErr(errorText(e)); }
    setBusy(false);
  }
  const save = () => { const n = name.trim(); if (n) void run(() => saveView(browserClient(), "queue", n, viewParams(filter)), t.saved(n)); };

  return (
    <dialog ref={ref} className="dlg" aria-labelledby="sv-h" aria-describedby="sv-d" onClose={onClose}>
      <div className="dlg-h"><div><h2 id="sv-h">{t.saveTitle}</h2><p id="sv-d">{t.saveBody}</p></div>
        <button type="button" className="icon-btn" aria-label={t.cancel} onClick={() => ref.current?.close()}>{close}</button></div>
      <form onSubmit={(e) => { e.preventDefault(); save(); }}>
        <label className="field">{t.viewName}
          <input value={name} maxLength={40} required onChange={(e) => setName(e.target.value)} /></label>
        <p role="status" className="fine">{msg}</p>
        {err && <p role="alert" className="err">{err}</p>}
        <div className="dlg-f">
          <button type="button" className="plain" onClick={() => ref.current?.close()}>{t.cancel}<kbd>Esc</kbd></button>
          <button type="submit" disabled={busy || !name.trim()}>{t.save}</button>
        </div>
      </form>
      {views.length > 0 && (
        <section aria-labelledby="sv-l">
          <h3 id="sv-l" className="lbl">{t.yourViews}</h3>
          <ul className="dlg-list">
            {views.map((v) => (
              <li key={v.id}><span>{v.name}</span>
                <button type="button" className="plain" disabled={busy} aria-label={t.deleteView(v.name)} onClick={() => run(() => deleteView(browserClient(), v.id), null)}>{t.delete}</button></li>
            ))}
          </ul>
        </section>
      )}
    </dialog>
  );
}
