import Link from "next/link";
import type { ReactNode } from "react";
import { requireAdmin } from "../../src/auth/session";
import { hasAny } from "../../src/auth/gate";
import { serverClient } from "../../src/supabase/server";
import { dashboardStats, dashboardWeek, dpdpQueue, listAdmins, ratingsQueue, reviewQueue, settingsList, templatesList } from "../../src/admin-client";
import { countLabel, safe } from "../../src/dashboard/summary";
import { dayMonth, duration, flaggedSalons, funnel, lastFullWeek, templatesWaiting } from "../../src/dashboard/week";
import { WeeklyChart, type WeekPoint } from "../../src/dashboard/WeeklyChart";
import { waitingLabel } from "../../src/queue/format";
import { NextFree } from "../../src/queue/NextFree";
import { Icon, type IconName } from "../../src/ui/icons";

const LIMIT = 100;
const istTime = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).toUpperCase();
const LANG: Record<string, string> = { gu: "Gujarati", en: "English", hi: "Hindi" };

/** A-011 Dashboard, A-012 chart as a table, A-014 launch day (approved Admin v2 design, TE-21).
 *  Every block reads only what the role may read; a refused read shows its own empty state (the database is the control). */
export default async function Home() {
  const me = await requireAdmin();
  const c = await serverClient();
  const has = (...caps: string[]) => hasAny(me.capabilities, caps);
  const week = lastFullWeek(Date.now());
  const [stats, wk, queue, flagged, privacy, templates, settings, admins] = await Promise.all([
    safe(() => dashboardStats(c, { days: 14 })), // salons_goal (PR-03) for the launch-day preview
    safe(() => dashboardWeek(c)), // PR-24 last full IST week; support is refused and sees "–"
    has("salon_review") ? safe(() => reviewQueue(c, { limit: LIMIT })) : null,
    has("rating_moderation") ? safe(() => ratingsQueue(c, { filter: "flagged", limit: LIMIT })) : null,
    has("privacy_requests") ? safe(() => dpdpQueue(c, { limit: LIMIT })) : null,
    safe(() => templatesList(c)),
    safe(() => settingsList(c)),
    has("admin_manage") ? safe(() => listAdmins(c)) : null,
  ]);
  // rule: PR-06 approval target in working days (approval_sla_working_days)
  const sla = Number(settings?.find((s) => s.key === "approval_sla_working_days")?.value ?? NaN);
  const target = Number.isFinite(sla) ? `${sla} working day${sla === 1 ? "" : "s"}` : null;
  const k = wk?.kpi;
  const weekly: WeekPoint[] | null = wk?.active_per_week.length
    ? wk.active_per_week.map((w, i, all) => ({ week: dayMonth(w.week_start), active: w.active, plan: w.plan, last: i === all.length - 1 }))
    : null;
  const launchDay = !!wk && wk.kpi.live === 0 && wk.review.waiting === 0 && wk.kpi.bookings_total === 0;

  if (launchDay) return <LaunchDay templates={templates} admins={admins} goal={stats?.salons_goal ?? null} target={target} />;

  const tmpl = templates ? templatesWaiting(templates) : null;
  const suspendWaiting = templates?.filter((t) => t.key === "salon_suspended" && t.meta_status === "pending").map((t) => LANG[t.language] ?? t.language) ?? [];
  const salons = flagged ? flaggedSalons(flagged) : [];
  const needs: { icon: IconName; href: string; title: string; sub: string }[] = [];
  if (salons.length) needs.push({ icon: "flag", href: "/ratings", title: `${salons.length} salon${salons.length === 1 ? "" : "s"} flagged for a rating review`, sub: salons.map((s) => `${s.name} ${s.average.toFixed(1)}`).join(" · ") });
  for (const x of wk?.needs_you.suspended_today ?? []) needs.push({ icon: "ban", href: `/salons/${x.id}`, title: `1 salon suspended today: ${x.name}`,
    sub: `Suspended ${istTime(x.at)}${x.by ? ` by ${x.by}` : ""} · ${x.upcoming} upcoming booking${x.upcoming === 1 ? "" : "s"} kept · ${x.messaged} customer${x.messaged === 1 ? "" : "s"} messaged${x.waiting_meta ? `, ${x.waiting_meta} waiting on Meta` : ""}` });
  if (tmpl && tmpl.templates) needs.push({ icon: "wa", href: "/templates", title: `${tmpl.templates} WhatsApp template${tmpl.templates === 1 ? "" : "s"} waiting for Meta (${tmpl.messages} of ${tmpl.total} messages)`,
    sub: suspendWaiting.length ? `${suspendWaiting.join(" and ")} suspension message is waiting for Meta approval: ops phone the salon` : "Open Templates to update the status after Meta replies" }); // rule: PR-21
  // rule: PR-26 / PR-29 appeals wait on a Super Admin. TODO(BACKEND-NEEDS N-08): link the appeal itself once its page exists.
  const appeals = me.role === "super_admin" ? wk?.needs_you.appeals_open ?? 0 : 0;
  if (appeals) needs.push({ icon: "ban", href: "/customers", title: `${appeals} blocked customer${appeals === 1 ? "" : "s"} or salon${appeals === 1 ? "" : "s"} appealed on WhatsApp`, sub: "Nothing changes until a Super Admin who did not block them decides" });
  if (privacy?.length) needs.push({ icon: "shield", href: "/privacy", title: `${countLabel(privacy.length, LIMIT)} privacy request${privacy.length === 1 ? "" : "s"} open`,
    sub: privacy.slice(0, 3).map((p) => `${p.kind} ${p.due_state === "overdue" ? "is overdue" : p.due_state === "due_soon" ? "is due soon" : `opened ${p.created_at_ist}`}`).join(" · ") });

  const overdue = queue?.filter((r) => r.overdue).length ?? 0;
  const oldest = queue?.[0];
  return (
    <div className="stack">
      <div className="ph"><div><h1>Dashboard</h1><p className="sub">Last full week: {week.label} · all times IST</p></div></div>
      {stats === null && <div className="alert" role="alert"><Icon name="alert" size={16} sw={2} /><div><b>The numbers could not be loaded.</b><p>Reload the page. If it keeps failing, tell the engineering team.</p></div></div>}
      <div className="grid-2-1">
        {queue !== null ? (
          <section className="tk" aria-labelledby="tk-h">
            <div className="tk-stub">
              <span id="tk-h" className="tk-k">Waiting for review</span>
              <span className="tk-n">{queue.length}</span>
              {overdue > 0 && <span className="tk-over"><Icon name="flag" size={13} sw={2.2} />{overdue} overdue</span>}
              {oldest && (
                <div className="tk-foot">
                  <span><b>Oldest {waitingLabel(oldest.waiting_hours)}</b>{target && <> · {oldest.overdue ? "over" : "within"} the {target} target</>}</span>
                  {oldest.overdue && <div className="tk-bar" role="img" aria-label="Over the target" />}
                </div>
              )}
            </div>
            <div className="tk-list">
              <div className="tk-actions">
                {/* rule: PR-28; shortcut: "mine" is told by name until the queue returns locked_by_id (lead gap 4) */}
                <span className="lbl">{(() => { const x = queue.find((q) => q.locked_by_name && q.locked_by_name !== me.name); return x ? `Next free skips ${x.name}` : null; })()}</span>
                {oldest && <NextFree icon={<Icon name="arrowR" size={16} />} />}{/* rule: PR-28 skips salons another reviewer has open */}
                <Link className="btn" href="/queue">Open queue</Link>
              </div>
              {queue.length === 0 ? <p className="tk-empty">No salon is waiting for review.</p> : queue.slice(0, 5).map((r) => (
                <Link key={r.salon_id} href={`/salons/${r.salon_id}`} className="tk-row">
                  <span className="tk-name">{r.name}{r.resubmission && <span className="chip warn"><Icon name="repeat" size={13} sw={2.2} />Resubmitted</span>}
                    {r.locked_by_name && <span className="chip"><Icon name="lock" size={13} sw={2.2} />{r.locked_by_name} has it open</span>}</span>
                  <span className="tk-area">{r.area}</span>
                  <span className="tk-wait"><Icon name="clock" size={14} />{waitingLabel(r.waiting_hours)}{r.overdue && <span className="chip bad"><Icon name="alert" size={13} sw={2.2} />Overdue</span>}</span>
                  <Icon name="chevR" size={16} />
                </Link>
              ))}
            </div>
          </section>
        ) : <Panel title="Waiting for review"><p className="muted">{has("salon_review") ? "The review list could not be loaded. Reload the page." : "Salon approvals are for Ops and Super Admin."}</p></Panel>}
        <Panel title="Also needs you" id="needs-you">
          {needs.length === 0 ? <p className="muted needs-none">Nothing needs you right now.</p> : needs.map((n) => (
            <Link key={n.title} href={n.href} className="needs-row">
              <Icon name={n.icon} size={16} sw={2} />
              <span className="needs-t"><b>{n.title}</b><span>{n.sub}</span></span>
              <Icon name="chevR" size={16} />
            </Link>
          ))}
        </Panel>
      </div>
      <div className="kpi4">
        <Kpi label="Weekly active salons" value={k ? String(k.weekly_active) : null} sub={k ? `of ${k.live} live${k.plan_active != null ? ` · plan for last week: ${k.plan_active} active` : ""}` : undefined} />
        <Kpi label="Repeat rate (28 days)" value={k ? `${Math.round(k.repeat_rate * 100)}%` : null} sub={k ? `${k.repeat_num} of ${k.repeat_den} customers booked again` : undefined} />
        <Kpi label="Approval time (median)" value={k?.approval_median_minutes != null ? duration(k.approval_median_minutes) : null}
          sub={k?.approval_median_minutes == null && k ? "No decision last week" : target ? `Target: ${target}` : undefined} />
        <Kpi label="Bookings and walk-ins" value={k ? String(k.bookings_total) : null}
          sub={k ? <>{k.by_source.marketplace} marketplace · {k.by_source.own_channel} own channel<br />{k.by_source.walk_in} walk-in · {k.by_source.phone} phone</> : undefined} />
      </div>
      <div className="grid-3-2">
        {/* rule: PR-24 active = at least one booking or walk-in in the IST week. PR-03 planned pace is not a setting yet, so no plan line. */}
        <Panel title="Active salons per week" sub="At least one booking or walk-in in the IST week.">
          {weekly ? <WeeklyChart weeks={weekly} /> : <p className="panel-empty">{wk ? "The chart appears once a salon has its first booking or walk-in." : "The weekly figures are not available for your role."}</p>}
        </Panel>
        <Panel title="Salon onboarding, pilot to date">
          {wk ? <>
            <Funnel steps={funnel([["Started sign-up", wk.onboarding.started], ["Sent for review", wk.onboarding.sent], ["Approved", wk.onboarding.approved], ["Live now", wk.onboarding.live]])} />
            <h2 className="pnl-sub">Marketplace requests, last full week</h2>
            <Funnel steps={funnel([["Requests sent", wk.marketplace.sent], ["Accepted", wk.marketplace.accepted], ["Visit done", wk.marketplace.done]])} />
          </> : <p className="panel-empty">The onboarding figures are not available for your role.</p>}
        </Panel>
      </div>
    </div>
  );
}

/** Label, bar, count and share; the last step is green as drawn. The numbers are text, the bar is decoration. */
function Funnel({ steps }: { steps: { label: string; n: number; pct: number }[] }) {
  return (
    <ul className="fnl">
      {steps.map((s, i) => (
        <li key={s.label}>
          <span>{s.label}</span>
          <span className="fnl-bar" aria-hidden="true"><i className={i === steps.length - 1 ? "go" : undefined} style={{ width: `${s.pct}%` }} /></span>
          <span className="fnl-n"><b>{s.n}</b> {s.pct}%</span>
        </li>
      ))}
    </ul>
  );
}

function Panel({ title, sub, id, children }: { title: string; sub?: string; id?: string; children: ReactNode }) {
  const h = `p-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <section className="pnl" id={id} aria-labelledby={h}>
      <div className="pnl-h"><h2 id={h}>{title}</h2>{sub && <p>{sub}</p>}</div>
      {children}
    </section>
  );
}

/** "–" with a quiet line when a figure is not available: never an invented number. */
function Kpi({ label, value, sub }: { label: string; value: string | null; sub?: ReactNode }) {
  return (
    <section className="ktile">
      <span className="lbl">{label}</span>
      <span className="ktile-n">{value ?? "–"}</span>
      <span className="lbl">{value === null && !sub ? "Not available" : sub}</span>
    </section>
  );
}

/** A-014: launch day, before the first salon. Each step is checked from the database where it can be. */
function LaunchDay({ templates, admins, goal, target }: { templates: { meta_status: string }[] | null; admins: { role: string; status: string; full_name: string }[] | null; goal: number | null; target: string | null }) {
  const supers = admins?.filter((a) => a.role === "super_admin" && a.status === "active") ?? null;
  const steps: { done: boolean; title: string; sub: string; href?: string }[] = [
    { done: supers !== null && supers.length >= 2, title: "Both founder accounts created and signed in", sub: supers?.length ? supers.map((a) => a.full_name).join(" and ") : "Team lists every admin account", href: supers === null ? undefined : "/admins" }, // rule: TE-19 at most 2 Super Admins
    // TODO(BACKEND-NEEDS N-01): recovery codes left per Super Admin (admin_recovery_codes_left) once the contract is synced.
    { done: false, title: "Authenticator and recovery codes saved", sub: "Both Super Admins" },
    { done: !!templates?.length && templates.every((t) => t.meta_status === "approved"), title: "WhatsApp templates approved by Meta", sub: "Open Template status to see each language", href: "/templates" },
    { done: false, title: "First salon sent for review", sub: "Share the sign-up link in the field", href: "/queue" },
  ];
  return (
    <div className="stack">
      <div className="ph"><div><h1>Dashboard</h1><p className="sub">Launch day preview, before the first salon. Numbers start with the first salon that goes live.</p></div></div>
      <div className="grid-launch">
        <section className="pnl" aria-labelledby="launch-h">
          <div className="pnl-h row-h"><h2 id="launch-h">Before the first salon applies</h2><span className="lbl">{steps.filter((s) => s.done).length} of {steps.length} done</span></div>
          <ul className="launch">
            {steps.map((s) => {
              const body = <><span className={s.done ? "tick on" : "tick"}>{s.done ? <Icon name="check" size={12} sw={3} /> : null}<span className="sr-only">{s.done ? "Done: " : "To do: "}</span></span><span className="needs-t"><b>{s.title}</b><span>{s.sub}</span></span>{s.href && <Icon name="chevR" size={16} />}</>;
              return <li key={s.title}>{s.href ? <Link href={s.href} className="needs-row">{body}</Link> : <div className="needs-row">{body}</div>}</li>;
            })}
          </ul>
        </section>
        <div className="kpi2">
          <Kpi label="Weekly active salons" value="0" sub={goal ? `Plan: ${goal} live (PR-03)` : "All salons"} />
          <Kpi label="Bookings and walk-ins" value="0" sub="All sources" />
          <Kpi label="Repeat rate (28 days)" value={null} sub="Needs completed bookings" />
          <Kpi label="Approval time (median)" value={null} sub={target ? `Target: ${target}` : "Starts with the first decision"} />
        </div>
      </div>
      <section className="pnl" aria-labelledby="wk-h"><div className="pnl-h"><h2 id="wk-h">Weekly active salons</h2></div><p className="panel-empty tall">The chart appears once a salon has its first booking or walk-in.</p></section>
    </div>
  );
}
