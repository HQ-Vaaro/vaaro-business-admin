import Link from "next/link";
import { requireCapability } from "../../../src/auth/session";
import { serverClient } from "../../../src/supabase/server";
import { salonAsks, type AskStatus } from "../../../src/admin-client";
import { Refresher } from "../../../src/queue/Refresher";
import { askChip, listHref, nextStep, parseAsks, shortDay, subtitle, ASK_STATUSES } from "../../../src/asks/format";
import { asks as t } from "../../../src/strings/asks";
import { Icon } from "../../../src/ui/icons";
import "../../../src/salons/salons.css";
import "../../../src/asks/asks.css";

const PAGE = 25; // TE-06: every list is 25 rows

/** A-128 Salon requests, A-129 nothing yet (PR-32). Counts and dates only: never who asked or a phone number. */
export default async function SalonRequests({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireCapability(["salon_requests"]);
  const s = parseAsks(await searchParams);
  const c = await serverClient();
  const [list, everything] = await Promise.all([
    salonAsks(c, { status: s.status, search: s.q, offset: (s.page - 1) * PAGE, limit: PAGE }).catch(() => null),
    s.status || s.q ? salonAsks(c, { limit: 1 }).catch(() => null) : null, // A-129 only when nothing was ever asked
  ]);
  if (!list) {
    return (
      <div className="stack"><div className="ph"><div><h1>{t.title}</h1></div></div>
        <section className="pnl state" role="alert"><Icon name="wifiOff" size={22} /><h2>{t.errorTitle}</h2><p>{t.errorBody}</p><Refresher label={t.retry} /></section></div>
    );
  }
  const totals = (everything ?? list).totals;
  if (totals.all === 0) {
    return (
      <div className="stack"><div className="ph"><div><h1>{t.title}</h1><p className="sub">{subtitle(totals)}</p></div></div>
        <section className="pnl state ak-empty"><span className="ak-ic"><Icon name="heart" size={22} /></span><h2>{t.emptyTitle}</h2><p>{t.emptyBody}</p></section></div>
    );
  }
  const shown = list.totals;
  const tabs: [AskStatus | null, string, number][] = [[null, t.tabs.all, shown.all], ...ASK_STATUSES.map((k): [AskStatus, string, number] => [k, t.tabs[k], shown[k]])];
  const all = s.status ? shown[s.status] : shown.all;
  const from = all === 0 ? 0 : (s.page - 1) * PAGE + 1;
  const to = Math.min(all, (s.page - 1) * PAGE + list.rows.length);
  const dup = list.rows.find((r) => r.possible_duplicates > 0);
  return (
    <div className="stack sl">
      <div className="ph">
        <div><h1>{t.title}</h1><p className="sub">{subtitle(totals)}</p></div>
        {dup && <Link className="btn" href={`/salon-requests/${dup.id}#merge`}><Icon name="repeat" size={16} />{t.mergeDuplicates}</Link>}
      </div>
      <div className="sl-bar">
        <nav className="seg" aria-label={t.tabsLabel}>
          {tabs.map(([k, label, count]) => (
            <Link key={k ?? "all"} href={listHref({ ...s, status: k, page: 1 })} aria-current={s.status === k ? "page" : undefined}>{`${label} (${count})`}</Link>
          ))}
        </nav>
        <form className="sl-search" role="search" action="/salon-requests">
          {s.status && <input type="hidden" name="status" value={s.status} />}
          <Icon name="search" size={16} />
          <input type="search" name="q" defaultValue={s.q} aria-label={t.search} placeholder={t.search} />
          <button type="submit" className="plain">{t.searchButton}</button>
        </form>
        <span className="fine ak-count">{t.count(all)}</span>
      </div>
      {list.rows.length === 0 ? (
        <section className="pnl state"><Icon name="search" size={22} /><h2>{t.noMatchTitle}</h2><p>{t.noMatchBody}</p><Link className="btn" href="/salon-requests">{t.clear}</Link></section>
      ) : (
        <div className="tw qtable">
          <table>
            <caption className="sr-only">{t.title}</caption>
            <thead><tr>
              <th scope="col">{t.cols.salon}</th><th scope="col" aria-sort="descending">{t.cols.people}<Icon name="chevD" size={14} /></th><th scope="col">{t.cols.first}</th>
              <th scope="col">{t.cols.last}</th><th scope="col">{t.cols.status}</th><th scope="col">{t.cols.next}</th>
            </tr></thead>
            <tbody>{list.rows.map((r) => {
              const chip = askChip(r.status);
              return (
                <tr key={r.id}>
                  <th scope="row"><Link href={`/salon-requests/${r.id}`}>{r.name}</Link><span className="row-sub">{r.area}</span></th>
                  <td><b>{r.count}</b></td>
                  <td>{shortDay(r.first_asked)}</td>
                  <td>{shortDay(r.last_asked)}</td>
                  <td><span className={`chip ${chip.tone}`}><Icon name={chip.icon} size={13} />{chip.label}</span>
                    {r.possible_duplicates > 0 && <span className="chip"><Icon name="repeat" size={13} />{t.duplicates(r.possible_duplicates)}</span>}</td>
                  <td>{nextStep(r, null)}</td>
                </tr>
              );
            })}</tbody>
          </table>
          <div className="ak-pager">
            <span className="fine">{t.range(from, to, all)}</span>
            <nav aria-label={t.pagesLabel} className="btn-pair">
              {s.page > 1 ? <Link className="btn" href={listHref({ ...s, page: s.page - 1 })}><Icon name="chevL" size={14} />{t.previous}</Link>
                : <span className="btn is-off" aria-disabled="true"><Icon name="chevL" size={14} />{t.previous}</span>}
              <span className="ak-pg" aria-current="page">{s.page}</span>
              {to < all ? <Link className="btn" href={listHref({ ...s, page: s.page + 1 })}>{t.next}<Icon name="chevR" size={14} /></Link>
                : <span className="btn is-off" aria-disabled="true">{t.next}<Icon name="chevR" size={14} /></span>}
            </nav>
          </div>
        </div>
      )}
      <p className="fine">{t.footnote}</p>
    </div>
  );
}
