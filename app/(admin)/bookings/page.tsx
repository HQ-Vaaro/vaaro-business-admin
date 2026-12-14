import Link from "next/link";
import { requireCapability } from "../../../src/auth/session";
import { serverClient } from "../../../src/supabase/server";
import { findBookings } from "../../../src/admin-client";
import { cleanFilters, nextAfter, pageHref, rupees } from "../../../src/bookings/logic";
import { formatIst } from "../../../src/queue/format";
import { bookings as t } from "../../../src/strings/bookings";

// Server-rendered, newest slot first, keyset by slot_start. Filters live in the address (GET form), so there is no client JS.
export default async function Bookings({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireCapability(["booking_timeline"]);
  const f = cleanFilters(await searchParams);
  const rows = await findBookings(await serverClient(), { q: f.q, from: f.from, to: f.to, status: f.status, salon: f.salon, after: f.after });
  const more = nextAfter(rows);
  return (
    <>
      <h1>{t.title}</h1>
      <p className="muted">{t.help}</p>
      <form method="get" className="filters">
        <div><label htmlFor="b-q">{t.filters.q}</label><input id="b-q" name="q" defaultValue={f.q} className="plainin" autoComplete="off" /></div>
        <div><label htmlFor="b-from">{t.filters.from}</label><input id="b-from" name="from" type="date" defaultValue={f.from} className="plainin" /></div>
        <div><label htmlFor="b-to">{t.filters.to}</label><input id="b-to" name="to" type="date" defaultValue={f.to} className="plainin" /></div>
        <div>
          <label htmlFor="b-status">{t.filters.status}</label>
          <select id="b-status" name="status" defaultValue={f.status}>
            <option value="">{t.filters.anyStatus}</option>
            {Object.entries(t.statuses).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div><label htmlFor="b-salon">{t.filters.salon}</label><input id="b-salon" name="salon" defaultValue={f.salon} className="plainin" autoComplete="off" /></div>
        <p><button type="submit">{t.filters.submit}</button></p>
      </form>
      {rows.length === 0 ? (
        <p role="status">{t.empty}</p>
      ) : (
        <table>
          <caption className="sr-only">{t.title}</caption>
          <thead>
            <tr>
              <th scope="col">{t.cols.id}</th><th scope="col">{t.cols.slot}</th><th scope="col">{t.cols.salon}</th><th scope="col">{t.cols.customer}</th>
              <th scope="col">{t.cols.status}</th><th scope="col">{t.cols.source}</th><th scope="col">{t.cols.price}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <th scope="row"><Link href={`/bookings/${r.id}`} aria-label={t.open(r.id.slice(0, 8))}>{r.id.slice(0, 8)}</Link></th>
                <td>{formatIst(r.slot_start)}</td>
                <td>{r.salon_name}</td>
                <td>{r.customer ?? <span className="muted">{t.hiddenName}</span>}</td>
                <td><span className="badge">{t.statuses[r.status] ?? r.status}</span></td>
                <td>{t.sources[r.source] ?? r.source}</td>
                <td>{rupees(r.price_paise)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {more && <p><Link href={pageHref(f, more)} className="btn">{t.next}</Link></p>}
    </>
  );
}
