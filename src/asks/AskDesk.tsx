"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { addAskNote, mergeAsks, salonAsks, salonsList, setAskStatus, type AskStatus } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { errorText } from "../queue/run";

// Salon requests actions (PR-32). Every change goes through the database, which checks the role and writes an audit row.
// All text is built on the server and passed in (TE-06).
type Settable = Exclude<AskStatus, "opt_out_pending">;

function useAct() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  async function run(act: () => Promise<unknown>, ok: string | null = null): Promise<boolean> {
    if (busy) return false;
    setBusy(true); setErr(null); setDone(null);
    try { await act(); } catch (e) { setErr(errorText(e)); setBusy(false); return false; }
    setBusy(false); setDone(ok); router.refresh();
    return true;
  }
  const out = <>{err && <p role="alert" className="err">{err}</p>}{done && <p role="status" className="fine ak-done">{done}</p>}</>;
  return { busy, run, out };
}

/** Header primary: the next status (A-130 "Mark as contacted"). */
export function AskNext({ id, to, label, icon }: { id: string; to: Settable; label: string; icon: ReactNode }) {
  const { busy, run, out } = useAct();
  return <span className="ak-next"><button type="button" disabled={busy} onClick={() => run(() => setAskStatus(browserClient(), id, to))}>{icon}{label}</button>{out}</span>;
}

/** Q73 banner buttons: confirm (Not interested) or reopen (New). */
export function AskOptOut({ id, confirm, reopen }: { id: string; confirm: string; reopen: string }) {
  const { busy, run, out } = useAct();
  return (
    <div className="btn-pair">
      <button type="button" disabled={busy} onClick={() => run(() => setAskStatus(browserClient(), id, "not_interested"))}>{confirm}</button>
      <button type="button" className="plain" disabled={busy} onClick={() => run(() => setAskStatus(browserClient(), id, "new"))}>{reopen}</button>
      {out}
    </div>
  );
}

export type StatusText = { legend: string; labels: Record<Settable, string>; saved: string; pick: string; pickHint: string; find: string; link: string; noSalon: string };

/** Status radios; a change saves at once. Joined asks which salon on Vaaro first (the contract needs it). */
export function AskStatusForm({ id, status, linked, x }: { id: string; status: AskStatus; linked: boolean; x: StatusText }) {
  const { busy, run, out } = useAct();
  const [picking, setPicking] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<{ id: string; name: string; area: string }[] | null>(null);
  const [cur, setCur] = useState<AskStatus>(status); // shows the choice at once; reverts if the database refuses it
  useEffect(() => setCur(status), [status]);
  const choose = async (k: Settable) => {
    if (k === cur) return;
    setCur(k);
    if (k === "joined" && !linked) { setPicking(true); return; }
    setPicking(false);
    if (!(await run(() => setAskStatus(browserClient(), id, k), x.saved))) setCur(status);
  };
  async function find() {
    if (!q.trim()) return;
    const rows = await salonsList(browserClient(), { tab: "all", q: q.trim(), limit: 5 }).catch(() => []);
    setHits(rows.map((r) => ({ id: r.id, name: r.name, area: r.area })));
  }
  return (
    <>
      <fieldset className="ak-radios" disabled={busy}>
        <legend className="sr-only">{x.legend}</legend>
        {(Object.keys(x.labels) as Settable[]).map((k) => (
          <label key={k}><input type="radio" name="ak-status" value={k} checked={cur === k} onChange={() => void choose(k)} />{x.labels[k]}</label>
        ))}
      </fieldset>
      {picking && (
        <div className="ak-pick">
          <label className="field">{x.pick}
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void find(); } }} aria-describedby="ak-ph" /></label>
          <span id="ak-ph" className="fine">{x.pickHint}</span>
          <button type="button" className="plain" onClick={find}>{x.find}</button>
          {hits && (hits.length === 0 ? <p className="fine">{x.noSalon}</p> : (
            <ul className="plainlist">{hits.map((h) => (
              <li key={h.id}><button type="button" className="plain" disabled={busy} onClick={() => run(() => setAskStatus(browserClient(), id, "joined", h.id), x.saved)}>
                {x.link.replace("{name}", h.name)}</button> <span className="fine">{h.area}</span></li>
            ))}</ul>
          ))}
        </div>
      )}
      {out}
    </>
  );
}

/** Staff-only field note (1 to 1000 characters). */
export function AskNote({ id, label, hint, save }: { id: string; label: string; hint: string; save: string }) {
  const { busy, run, out } = useAct();
  const [body, setBody] = useState("");
  return (
    <div className="ak-note">
      <label className="field">{label}<textarea rows={2} maxLength={1000} value={body} onChange={(e) => setBody(e.target.value)} aria-describedby="ak-nh" /></label>
      <span id="ak-nh" className="fine">{hint}</span>
      <p><button type="button" className="plain" disabled={busy || !body.trim()} onClick={async () => { if (await run(() => addAskNote(browserClient(), id, body.trim()))) setBody(""); }}>{save}</button></p>
      {out}
    </div>
  );
}

export type MergeText = {
  title: string; body: string; keep: string; keepRow: string; mergeIn: string; result: string; different: string; differentHint: string;
  sameArea: string; go: string; cancel: string; working: string; none: string; find: string;
};
type Candidate = { id: string; name: string; row: string; result: string };

/** A-132: merge a request in the same area into this one. Opens from the duplicate banner, the header, or #merge. */
export function AskMerge({ keepId, area, open: label, plain, x, first, icons }: {
  keepId: string; area: string; open: string; plain?: boolean; x: MergeText; first: Candidate | null; icons: Record<"merge" | "x" | "check" | "search", ReactNode>;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (window.location.hash === "#merge" && !plain) setOpen(true); }, [plain]);
  return (
    <>
      <button type="button" className="plain" onClick={() => setOpen(true)}>{plain && icons.merge}{label}</button>
      {open && <MergeDialog keepId={keepId} area={area} x={x} first={first} icons={icons} onClose={() => setOpen(false)} />}
    </>
  );
}

function MergeDialog({ keepId, area, x, first, icons, onClose }: { keepId: string; area: string; x: MergeText; first: Candidate | null; icons: Record<"merge" | "x" | "check" | "search", ReactNode>; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const { busy, run, out } = useAct();
  const [pick, setPick] = useState<Candidate | null>(first);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<{ id: string; name: string; count: number }[] | null>(null);
  async function find() {
    const r = await salonAsks(browserClient(), { search: q.trim(), limit: 10 }).catch(() => null);
    setHits((r?.rows ?? []).filter((a) => a.area === area && a.id !== keepId).map((a) => ({ id: a.id, name: a.name, count: a.count })));
  }
  return (
    <dialog ref={ref} className="dlg" aria-labelledby="mg-h" aria-describedby="mg-d" onClose={onClose}>
      <div className="dlg-h"><span className="dlg-i info">{icons.merge}</span><div><h2 id="mg-h">{x.title.replace("{from}", pick?.name ?? "…")}</h2><p id="mg-d">{x.body}</p></div>
        <button type="button" className="icon-btn" aria-label={x.cancel} onClick={() => ref.current?.close()}>{icons.x}</button></div>
      <div className="su-body">
        <dl className="ak-merge">
          <dt>{x.keep}</dt><dd><b>{x.keepRow}</b></dd>
          {pick && <><dt>{x.mergeIn}</dt><dd>{pick.row}</dd>{pick.result && <><dt>{x.result}</dt><dd>{pick.result}</dd></>}</>}
        </dl>
        <label className="field">{x.different}
          <span className="sl-search">{icons.search}<input type="search" value={q} placeholder={x.differentHint} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void find(); } }} /></span></label>
        {hits && (hits.length === 0 ? <p className="fine">{x.none}</p> : (
          <ul className="plainlist">{hits.map((h) => (
            <li key={h.id}><button type="button" className="plain" onClick={() => setPick({ id: h.id, name: h.name, row: `${h.name} · ${area} · ${h.count}`, result: "" })}>{h.name} · {h.count}</button></li>
          ))}</ul>
        ))}
        {out}
      </div>
      <div className="dlg-f">
        <span className="fine su-hint">{x.sameArea}</span>
        <button type="button" className="plain" onClick={() => ref.current?.close()}>{x.cancel}</button>
        <button type="button" disabled={busy || !pick} onClick={async () => { if (pick && (await run(() => mergeAsks(browserClient(), keepId, pick.id)))) ref.current?.close(); }}>
          {icons.check}{busy ? x.working : x.go}</button>
      </div>
    </dialog>
  );
}
