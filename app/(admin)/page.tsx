import Link from "next/link";
import { requireAdmin } from "../../src/auth/session";
import { hasAny } from "../../src/auth/gate";
import { serverClient } from "../../src/supabase/server";
import { auditLog, dashboardStats, dpdpQueue, feePreview, ratingsQueue, templatesList } from "../../src/admin-client";
import { countLabel, safe } from "../../src/dashboard/summary";
import { bookingTotals, feeCell, percent, rupees } from "../../src/dashboard/stats";
import { actionWords, formatIst } from "../../src/audit/query";
import { waitingLabel } from "../../src/queue/format";
import { NotConnected, PageHead } from "../../src/ui";

const LIMIT = 100;
const DAYS = 14;

// Every tile reads only what the role may read; a refused read shows "–" (the database is the control, ADM-11).
export default async function Home() {
  const me = await requireAdmin();
  const c = await serverClient();
  const has = (...caps: string[]) => hasAny(me.capabilities, caps);
  const [stats, flagged, privacy, templates, activity, fees] = await Promise.all([
    safe(() => dashboardStats(c, { days: DAYS })),
    has("rating_moderation") ? safe(() => ratingsQueue(c, { filter: "flagged", limit: LIMIT })) : null,
    has("privacy_requests") ? safe(() => dpdpQueue(c, { limit: LIMIT })) : null,
    safe(() => templatesList(c)),
    has("audit_view") ? safe(() => auditLog(c, { limit: 5 })) : null,
    has("shadow_fee_analytics") ? safe(() => feePreview(c, { days: 7 })) : null, // rule: FE-01 preview only
  ]);
  const rejected = templates?.filter((t) => t.meta_status === "rejected") ?? [];
  const t = stats ? bookingTotals(stats) : null;
  const first = (me.name ?? "").split(" ")[0];
  const waiting = stats?.applications_waiting ?? null;
  return (
    <div className="stack">
      <PageHead title={first ? `Hello, ${first}` : "Dashboard"} sub={`Rajkot pilot · last ${DAYS} days · all times IST`} actions={has("salon_review") ? <Link className="btn p" href="/queue">Review applications</Link> : null} />
      {stats === null && <p className="note" role="alert">The numbers could not be loaded. Reload the page; if it keeps failing, tell the engineering team.</p>}
      <section className="kpis" aria-label="Key numbers">
        <Link href="/queue" className="card"><div className="lbl">Salon applications waiting</div><div className="kpi">{waiting ?? "–"}</div>
          {stats?.oldest_application_hours != null && <span className="chip warn">Oldest {waitingLabel(stats.oldest_application_hours)}</span>}</Link>
        <Link href="/salons" className="card"><div className="lbl">Salons live</div><div className="kpi">{stats?.salons_live ?? "–"}{stats?.salons_goal ? <span className="lbl"> of {stats.salons_goal}</span> : null}</div>
          {stats?.salons_goal ? <div className="meter" aria-hidden="true"><div style={{ width: `${Math.min(100, (stats.salons_live / stats.salons_goal) * 100)}%` }} /></div> : null}</Link>
        <Link href="/bookings" className="card"><div className="lbl">Bookings, last {DAYS} days</div><div className="kpi">{t?.total ?? "–"}</div>
          {t && <span className="lbl">{t.other} walk-in or phone · {t.fromApp} from the app</span>}</Link>
        <div className="card"><div className="lbl">No-shows, last {DAYS} days</div><div className="kpi">{stats ? percent(stats.no_show_rate) : "–"}</div>{stats && <span className="lbl">{stats.no_shows} no-shows</span>}</div>
      </section>
      <div className="row">
        <section className="card grow2" aria-labelledby="c1"><h2 id="c1">Bookings per day</h2>
          {stats && t ? (<>
            <div className="lbl legend"><span><i className="sw dark" />Walk-in and phone</span><span><i className="sw light" />From the app (BK-01)</span></div>
            <div role="img" className="bars" aria-label={`Bar chart of daily bookings, ${stats.days.length} days. Total ${t.total}, of which ${t.fromApp} from the app.`}>
              {stats.days.map((d) => { const app = d.marketplace + d.own_channel, other = d.walk_in + d.phone; return (
                <div key={d.day} className="bcol" title={`${d.day}: ${app + other} bookings (${app} from the app)`}><div className="b-app" style={{ height: `${(app / t.max) * 100}%` }} /><div className="b-oth" style={{ height: `${(other / t.max) * 100}%` }} /></div>); })}
            </div>
            <p className="lbl">{stats.days[0]?.day} to {stats.days.at(-1)?.day}. Queue joins in the period: {stats.queue_joins}.</p>
          </>) : <NotConnected what="The booking numbers could not be loaded." />}
        </section>
        <section className="card grow" aria-labelledby="att"><h2 id="att">Needs your attention</h2>
          {waiting === null && flagged === null && privacy === null && rejected.length === 0 && <p className="muted">Nothing to show for your role.</p>}
          {has("salon_review") && waiting !== null && <div className="li"><b>{waiting} salon application{waiting === 1 ? "" : "s"}</b><Link className="btn p" href="/queue">Review</Link></div>}
          {flagged && <div className="li"><b>{countLabel(flagged.length, LIMIT)} ratings flagged</b><Link className="btn" href="/ratings">Open</Link></div>}
          {privacy && <div className="li"><b>{countLabel(privacy.length, LIMIT)} open privacy requests</b><Link className="btn" href="/privacy">Open</Link></div>}
          {rejected.length > 0 && <div className="li"><b>{rejected.length} WhatsApp template{rejected.length === 1 ? "" : "s"} rejected</b><Link className="btn" href="/templates">Fix</Link></div>}
        </section>
      </div>
      <div className="row">
        <section className="card grow2" aria-labelledby="act"><h2 id="act">Recent activity</h2>
          {activity === null ? <p className="muted">The audit log is for super admins.</p> : activity.length === 0 ? <p className="muted">No activity yet.</p> : activity.map((a) => (
            <div className="li" key={a.id}><span>{a.actor_name ?? "System"} · {actionWords(a.action)}</span><span className="lbl">{formatIst(a.created_at)}</span></div>
          ))}
          {activity && <Link href="/audit" className="lbl ul">Full audit log</Link>}
        </section>
        {has("shadow_fee_analytics") && (
          <section className="card grow" aria-labelledby="fp"><h2 id="fp">Fee preview, last 7 days</h2>
            <p className="sub">Analysis only. Nobody is charged during the pilot (FE-01).</p>
            {fees === null ? <NotConnected what="The preview could not be loaded." /> : (<>
              <div className="li"><span>If the fee applied to app bookings</span><b>{rupees(feeCell(fees, "marketplace_only", "all")?.amount_paise ?? 0)}</b></div>
              <div className="li"><span>If it applied to every online booking</span><b>{rupees(feeCell(fees, "every_online", "all")?.amount_paise ?? 0)}</b></div></>)}
            <Link className="btn" href="/revenue">Open fees and revenue</Link>
          </section>)}
      </div>
    </div>
  );
}
