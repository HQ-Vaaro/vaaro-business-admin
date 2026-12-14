"use client";
import { useState } from "react";
import { searchSalons, type SalonSearchRow } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { search } from "../strings/search";
import { messageFor } from "./logic";

const PAGE = 25;

/** Salon search (ADM-02). Phones arrive masked from the server (DA-03); nothing here ever holds a full number. */
export function SalonSearch() {
  const [rows, setRows] = useState<SalonSearchRow[] | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(after: string | null) {
    setBusy(true);
    setErr(null);
    try {
      const r = await searchSalons(browserClient(), { q, status: status || null, after, limit: PAGE });
      setRows(after ? [...(rows ?? []), ...r] : r);
    } catch (e) {
      setErr(messageFor(e));
    } finally {
      setBusy(false);
    }
  }
  const last = rows?.[rows.length - 1];
  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); void run(null); }} className="searchbar">
        <label htmlFor="salon-q">{search.salons.queryLabel}</label>
        <input id="salon-q" className="plainin" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
        <label htmlFor="salon-status">{search.salons.statusLabel}</label>
        <select id="salon-status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">{search.salons.statusAll}</option>
          {Object.entries(search.salons.statuses).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <p><button type="submit" disabled={busy}>{search.salons.submit}</button></p>
      </form>
      <div aria-live="polite">
        {busy && <p>{search.loading}</p>}
        {err && <p role="alert" className="err">{err}</p>}
        {rows && !err && rows.length === 0 && <p>{search.salons.empty}</p>}
      </div>
      {rows && rows.length > 0 && (
        <>
          <table>
            <thead>
              <tr>{Object.values(search.salons.cols).map((c) => <th key={c} scope="col">{c}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id}>
                  <th scope="row"><a href={`/salons/${s.id}`}>{s.name}</a></th>
                  <td>{s.area}</td>
                  <td>{s.owner_name ?? "-"}</td>
                  <td>{s.owner_phone ?? "-"}</td>
                  <td>{search.salons.statuses[s.status] ?? s.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length % PAGE === 0 && last && <p><button type="button" className="plain" disabled={busy} onClick={() => void run(last.id)}>{search.more}</button></p>}
        </>
      )}
    </>
  );
}
