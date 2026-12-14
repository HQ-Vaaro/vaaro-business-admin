"use client";
import { useState } from "react";
import { searchCustomers, type CustomerSearchRow } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { search } from "../strings/search";
import { messageFor } from "./logic";

const PAGE = 25;

/** Customer search (ADM-02, DA-12). The query stays in component state, never the URL: it may be a full phone number.
 * `last4Only`: ops may only identify a caller by the last four digits (server enforces it too). */
export function CustomerSearch({ last4Only }: { last4Only: boolean }) {
  const [rows, setRows] = useState<CustomerSearchRow[] | null>(null);
  const [q, setQ] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(after: string | null) {
    setBusy(true);
    setErr(null);
    try {
      const r = await searchCustomers(browserClient(), { q, after, limit: PAGE });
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
      <p>{search.customers.hint}</p>
      <form onSubmit={(e) => { e.preventDefault(); void run(null); }} className="searchbar">
        <label htmlFor="cust-q">{last4Only ? search.customers.queryLabelLast4 : search.customers.queryLabel}</label>
        <input id="cust-q" className="plainin" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" inputMode={last4Only ? "numeric" : "text"} maxLength={last4Only ? 4 : 60} required />
        <p><button type="submit" disabled={busy}>{search.customers.submit}</button></p>
      </form>
      <div aria-live="polite">
        {busy && <p>{search.loading}</p>}
        {err && <p role="alert" className="err">{err}</p>}
        {rows && !err && rows.length === 0 && <p>{search.customers.empty}</p>}
      </div>
      {rows && rows.length > 0 && (
        <>
          <table>
            <thead>
              <tr>{Object.values(search.customers.cols).map((c) => <th key={c} scope="col">{c}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <th scope="row">
                    {/* ops cannot open a customer (the server refuses), so no link for them */}
                    {last4Only ? c.display_name : <a href={`/customers/${c.id}`} aria-label={search.customers.open(c.display_name)}>{c.display_name}</a>}
                  </th>
                  <td>{c.phone}</td>
                  <td>{c.booking_count}</td>
                  <td>{c.last_booking ? new Date(c.last_booking).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }) : search.customers.never}</td>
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
