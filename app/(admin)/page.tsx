import Link from "next/link";
import { requireAdmin } from "../../src/auth/session";
import { hasAny } from "../../src/auth/gate";
import { serverClient } from "../../src/supabase/server";
import { auditLog, citiesList, dpdpQueue, ratingsQueue, reviewQueue, settingsList, templatesList } from "../../src/admin-client";
import { countLabel, ruleNumber, safe } from "../../src/dashboard/summary";
import { formatIst } from "../../src/audit/query";
import { NotConnected, PageHead } from "../../src/ui";
import { waitingLabel } from "../../src/queue/format";

const LIMIT = 100;

// Every tile reads only what the role may read; a refused read shows "–" (the database is the control, ADM-11).
export default async function Home() {
  const me = await requireAdmin();
  const c = await serverClient();
  const has = (...caps: string[]) => hasAny(me.capabilities, caps);
  const [queue, flagged, privacy, templates, cities, rules, activity] = await Promise.all([
    has("salon_review") ? safe(() => reviewQueue(c, { limit: LIMIT })) : null,
    has("rating_moderation") ? safe(() => ratingsQueue(c, { filter: "flagged", limit: LIMIT })) : null,
    has("privacy_requests") ? safe(() => dpdpQueue(c, { limit: LIMIT })) : null,
    safe(() => templatesList(c)),
    safe(() => citiesList(c)),
    safe(() => settingsList(c)),
    has("audit_view") ? safe(() => auditLog(c, { limit: 5 })) : null,
  ]);
  const live = cities?.reduce((n, r) => n + (r.kind === "city" ? r.salons : 0), 0) ?? null;
  const goal = ruleNumber(rules, "PR-03"); // rule: PR-03 pilot goal, from Admin settings
  const rejected = templates?.filter((t) => t.meta_status === "rejected") ?? [];
  const oldest = queue && queue.length ? Math.max(...queue.map((r) => r.waiting_hours)) : null;
  const first = (me.name ?? "").split(" ")[0];
  return (
    <div className="stack">
      <PageHead title={first ? `Hello, ${first}` : "Dashboard"} sub="Rajkot pilot · all times IST" actions={queue ? <Link className="btn p" href="/queue">Review applications</Link> : null} />
      <section className="kpis" aria-label="Key numbers">
        <Link href="/queue" className="card"><div className="lbl">Salon applications waiting</div><div className="kpi">{queue ? countLabel(queue.length, LIMIT) : "–"}</div>
          {oldest !== null && <span className={queue!.some((r) => r.overdue) ? "chip bad" : "chip warn"}>Oldest {waitingLabel(oldest)}</span>}</Link>
        <Link href="/salons" className="card"><div className="lbl">Salons live</div><div className="kpi">{live ?? "–"}{goal ? <span className="lbl"> of {goal}</span> : null}</div>
          {goal && live !== null && <div className="meter" aria-hidden="true"><div style={{ width: `${Math.min(100, (live / goal) * 100)}%` }} /></div>}</Link>
        <div className="card"><div className="lbl">Bookings and no-shows, last 7 days</div><div className="kpi">–</div><NotConnected what="No admin function returns booking totals yet." /></div>
      </section>
      <div className="row">
        <section className="card grow" aria-labelledby="att"><h2 id="att">Needs your attention</h2>
          {queue === null && flagged === null && privacy === null && rejected.length === 0 && <p className="muted">Nothing to show for your role.</p>}
          {queue && <div className="li"><div><b>{countLabel(queue.length, LIMIT)} salon applications</b></div><Link className="btn p" href="/queue">Review</Link></div>}
          {flagged && <div className="li"><div><b>{countLabel(flagged.length, LIMIT)} ratings flagged</b></div><Link className="btn" href="/ratings">Open</Link></div>}
          {privacy && <div className="li"><div><b>{countLabel(privacy.length, LIMIT)} open privacy requests</b></div><Link className="btn" href="/privacy">Open</Link></div>}
          {rejected.length > 0 && <div className="li"><div><b>{rejected.length} WhatsApp template{rejected.length === 1 ? "" : "s"} rejected</b></div><Link className="btn" href="/templates">Fix</Link></div>}
        </section>
        <section className="card grow" aria-labelledby="act"><h2 id="act">Recent activity</h2>
          {activity === null ? <p className="muted">The audit log is for super admins.</p> : activity.length === 0 ? <p className="muted">No activity yet.</p> : activity.map((a) => (
            <div className="li" key={a.id}><span>{a.actor_name ?? "System"} · {a.action}</span><span className="lbl">{formatIst(a.created_at)}</span></div>
          ))}
          {activity && <Link href="/audit" className="lbl ul">Full audit log</Link>}
        </section>
      </div>
      {has("shadow_fee_analytics") && <section className="card"><h2>Fee preview</h2><p className="sub">Off during the pilot. Nobody is charged (FE-01). <Link href="/revenue" className="ul">Open fees and revenue</Link></p></section>}
    </div>
  );
}
