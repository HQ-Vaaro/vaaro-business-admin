import { Suspense } from "react";
import Link from "next/link";
import { requireCapability } from "../../../src/auth/session";
import { serverClient } from "../../../src/supabase/server";
import { salonsList, type SalonTab } from "../../../src/admin-client";
import { PAGE_SIZE, typeLabel } from "../../../src/queue/format";
import { Refresher } from "../../../src/queue/Refresher";
import { listHref, parseList, statusChip, whenIst, type ListState } from "../../../src/salons/format";
import { salonsList as t, suspendText as su } from "../../../src/strings/salons";
import { ExportList } from "../../../src/salons/ExportList";
import { Icon } from "../../../src/ui/icons";
import "../../../src/salons/salons.css";

const TABS = Object.keys(t.tabs) as SalonTab[];

/** A-033 Salons: tabs, search, Type and Area filters; keyset by name. Loading keeps the same columns. */
export default async function Salons({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireCapability(["salon_search", "salon_review"]);
  const s = parseList(await searchParams);
  const base = { ...s, after: null };
  return (
    <div className="stack sl">
      <div className="ph"><div><h1>{t.title}</h1></div>
        {/* rule: DA-19 (Q65) super_admin only; the database refuses anyone else */}
        {me.role === "super_admin" && <ExportList icons={{ download: <Icon name="download" size={16} />, x: <Icon name="close" size={16} /> }} x={{
          open: t.exportOpen, title: t.exportTitle, body: t.exportBody, reason: t.exportReason, code: t.exportCode, codeHint: t.exportCodeHint,
          wrongCode: su.wrongCode, go: t.exportGo, working: t.exportWorking, cancel: su.cancel, done: t.exportDone, cols: t.exportCols,
        }} />}
      </div>
      <div className="sl-bar">
        <nav className="seg" aria-label={t.tabsLabel}>
          {TABS.map((k) => <Link key={k} href={listHref({ ...base, tab: k })} aria-current={s.tab === k ? "page" : undefined}>{t.tabs[k]}</Link>)}
        </nav>
        <form className="sl-search" role="search" action="/salons">
          {s.tab !== "all" && <input type="hidden" name="tab" value={s.tab} />}
          {s.type && <input type="hidden" name="type" value={s.type} />}
          {s.area && <input type="hidden" name="area" value={s.area} />}
          <Icon name="search" size={16} />
          <input type="search" name="q" defaultValue={s.q} aria-label={t.search} placeholder={t.search} />
          <button type="submit" className="plain">{t.searchButton}</button>
        </form>
        <details className="sl-menu">
          <summary className="chip plain">{s.type ? <>{t.type}: {typeLabel(s.type)}</> : <><Icon name="plus" size={14} />{t.type}</>}</summary>
          <ul>
            <li><Link href={listHref({ ...base, type: null })}>{t.anyType}</Link></li>
            {["barber", "parlour", "unisex"].map((k) => <li key={k}><Link href={listHref({ ...base, type: k })} aria-current={s.type === k ? "true" : undefined}>{typeLabel(k)}</Link></li>)}
          </ul>
        </details>
        {s.area
          ? <Link className="chip plain" href={listHref({ ...base, area: null })} aria-label={`${t.area}: ${s.area}. ${t.anyArea}`}>{t.area}: {s.area}<Icon name="close" size={12} /></Link>
          : <span className="fine">{t.areaHint}</span>}
      </div>
      <Suspense key={listHref(s)} fallback={<Loading />}>
        <Rows s={s} canOpen={me.capabilities.includes("salon_review")} />
      </Suspense>
    </div>
  );
}

async function Rows({ s, canOpen }: { s: ListState; canOpen: boolean }) {
  const c = await serverClient();
  const rows = await salonsList(c, { tab: s.tab, q: s.q, type: s.type, area: s.area, after: s.after, limit: PAGE_SIZE }).catch(() => null);
  if (!rows) {
    return <section className="pnl state" role="alert"><Icon name="wifiOff" size={22} /><h2>{t.errorTitle}</h2><p>{t.errorBody}</p><Refresher label={t.retry} /></section>;
  }
  if (rows.length === 0) {
    return (
      <section className="pnl state"><Icon name="building" size={22} /><h2>{t.emptyTitle}</h2><p>{t.emptyBody}</p>
        <Link className="btn" href="/salons">{t.clear}</Link></section>
    );
  }
  const last = rows[rows.length - 1]!;
  const now = Date.now();
  return (
    <>
      <p className="sub" role="status">{t.sub(rows.length, rows.length >= PAGE_SIZE)}</p>
      <div className="tw qtable">
        <table>
          <caption className="sr-only">{t.title}</caption>
          <thead><tr>
            <th scope="col">{t.cols.salon}</th><th scope="col">{t.cols.area}</th><th scope="col">{t.cols.type}</th><th scope="col">{t.cols.status}</th>
            <th scope="col" className="num">{t.cols.rating}</th><th scope="col" className="num">{t.cols.d28}</th><th scope="col" className="num">{t.cols.today}</th><th scope="col">{t.cols.last}</th>
          </tr></thead>
          <tbody>{rows.map((r) => {
            const chip = statusChip(r.status);
            return (
              <tr key={r.id}>
                <th scope="row">{canOpen ? <Link href={`/salons/${r.id}`}>{r.name}</Link> : r.name}<span className="row-sub">{r.owner_name ?? t.noOwner}</span></th>
                <td><Link href={listHref({ ...s, after: null, area: r.area })}>{r.area}</Link></td>
                <td>{typeLabel(r.type)}</td>
                <td><span className={`chip ${chip.tone}`}>{chip.label}</span>{r.flagged && <span className="chip bad">{t.flagged}</span>}</td>
                <td className="num">{r.rating_count ? `${Number(r.rating).toFixed(1)} (${r.rating_count})` : <span className="muted">{t.noRating}</span>}</td>
                <td className="num">{r.bookings_28d}</td>
                <td className="num">{r.today}</td>
                <td>{whenIst(r.last_active, now) || <span className="muted">{t.never}</span>}</td>
              </tr>
            );
          })}</tbody>
        </table>
      </div>
      {rows.length >= PAGE_SIZE && <p><Link className="btn" href={listHref({ ...s, after: { name: last.name, id: last.id } })}>{t.more}</Link></p>}
    </>
  );
}

/** A-033: the same columns while the list loads. */
function Loading() {
  return (
    <>
      <p className="sub" role="status">{t.loading}</p>
      <div className="tw qtable" aria-busy="true">
        <table aria-hidden="true">
          <thead><tr>{Object.values(t.cols).map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>{Array.from({ length: 10 }, (_, r) => <tr key={r}>{Object.keys(t.cols).map((c) => <td key={c}><span className="skel" /></td>)}</tr>)}</tbody>
        </table>
      </div>
    </>
  );
}
