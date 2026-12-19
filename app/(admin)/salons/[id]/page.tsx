import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCapability } from "../../../../src/auth/session";
import { serverClient } from "../../../../src/supabase/server";
import { AdminError, reviewNextFree, salonDetail, suspendPreview, SUSPEND_CODES, type SalonDetail as Detail } from "../../../../src/admin-client";
import { SUPABASE_URL } from "../../../../src/supabase/config";
import { decisionMode, typeLabel } from "../../../../src/queue/format";
import { duration } from "../../../../src/dashboard/week";
import { rupees } from "../../../../src/dashboard/stats";
import { ReviewPage } from "../../../../src/queue/ReviewPage";
import { reviewPage as review } from "../../../../src/strings/review";
import { detail as old } from "../../../../src/strings/salon";
import { salonDetail as t, suspendText as su } from "../../../../src/strings/salons";
import { hoursLine, statusChip, whenIst } from "../../../../src/salons/format";
import { OwnerContact, SalonActions, type SuspendDialogText } from "../../../../src/salons/SalonActions";
import { Icon } from "../../../../src/ui/icons";
import "../../../../src/salons/salons.css";

const queueBack = old.back;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const day = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }).format(new Date(iso)) : null;

/** A-036 salon detail, A-040 suspended (approved Admin v2 design). A sent application opens the review screen instead (A-024..A-029). */
export default async function SalonPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string }> }) {
  await requireCapability(["salon_review"]);
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const c = await serverClient();
  const d = await salonDetail(c, id).catch((e) => { if (e instanceof AdminError && e.code === "not_found") notFound(); throw e; });
  const s = d.salon;
  if (s.status === "pending" && s.submitted_at) return <ReviewPage c={c} d={d} />;
  const done = (await searchParams).done; // after a decision on the review screen (A-029 / A-028)
  // rule: PR-28 the next free application is picked by the database; resolved here so this page ships no extra script (TE-06)
  const next = done === "approved" || done === "rejected" ? await reviewNextFree(c).catch(() => null) : null;
  const mode = decisionMode(s.status);
  const action = mode === "suspend" || mode === "unsuspend" ? mode : null;
  const x = action ? await dialogText(c, s.id, s.name, action) : null;
  const chip = statusChip(s.status);
  const cover = d.photos.find((p) => p.kind === "cover") ?? d.photos[0];
  const img = (p: Detail["photos"][number]) => `${SUPABASE_URL}/storage/v1/object/public/${p.bucket}/${p.thumb_path ?? p.path}`;
  const owner = d.staff.find((m) => m.role === "owner")?.name ?? d.owner.name;
  const susp = s.status === "suspended" ? d.suspension : null;
  const live = s.status === "live"; // rule: DA-19 (Q64) Show and Message owner on a live salon only
  const i = (name: Parameters<typeof Icon>[0]["name"], size = 16) => <Icon name={name} size={size} />;

  return (
    <div className="stack sd">
      {(done === "approved" || done === "rejected") && (
        <div className="stack">
          <p role="status" className="alert ok-alert">{done === "approved" ? review.doneApproved(s.name) : review.doneRejected(s.name)}</p>
          <p className="btn-pair">{next && <Link className="btn p" href={`/salons/${next}`}>{review.nextFree}</Link>}<Link className="btn" href="/queue">{queueBack}</Link></p>
        </div>
      )}
      <div className="sd-head">
        {cover ? <img className="sd-av" src={img(cover)} alt="" /> : <span className="sd-av" aria-hidden="true">{i("building", 22)}</span>}
        <div>
          <h1 className="h-tags">{s.name}<span className={`chip ${chip.tone}`}>{s.status === "suspended" ? i("ban", 13) : s.status === "live" ? i("check", 13) : null}{chip.label}</span>
            <span className="chip">{typeLabel(s.type)}</span><span className="chip">{s.area}</span></h1>
          <p className="sub">{t.sub(day(d.live_since), owner, s.id)}</p>
        </div>
        <div className="sd-acts">
          {live && <OwnerContact salonId={s.id} label={t.message} icon={i("wa")} />}
          {action && x && <SalonActions salonId={s.id} mode={action} x={x}
            icons={{ ban: i("ban"), undo: i("undo"), x: i("close"), check: i("check", 13), hourglass: i("hourglass", 13), wa: i("wa") }} />}
        </div>
      </div>

      {susp && (
        <section className="alert sd-susp" aria-labelledby="susp-h">
          {i("ban")}
          <div><b id="susp-h">{t.suspendedTitle(whenIst(susp.at), susp.by_name)}</b>
            <p>{t.suspendedBody({ reason: susp.reason, code: susp.reason_code, kept: susp.upcoming_kept, messaged: susp.messaged, waiting: susp.waiting_meta })}</p></div>
        </section>
      )}

      <dl className="sd-figs">
        <div><dt>{t.figs.bookings}</dt><dd><b>{d.bookings_28d?.total ?? 0}</b>
          {d.bookings_28d && <span>{t.figs.bookingsSub(d.bookings_28d.marketplace, d.bookings_28d.own_channel, d.bookings_28d.walk_in_phone)}</span>}</dd></div>
        <div><dt>{t.figs.rating}</dt><dd><b>{d.rating?.average != null ? Number(d.rating.average).toFixed(1) : t.figs.noRating}</b><span>{t.figs.ratingSub(d.rating?.count ?? 0, !!d.rating?.flagged)}</span></dd></div>
        <div><dt>{t.figs.today}</dt><dd><b>{s.status === "suspended" ? 0 : d.today?.total ?? 0}</b>
          <span>{s.status === "suspended" ? t.figs.todaySuspended : t.figs.todaySub(d.today?.booked ?? 0, d.today?.walk_in ?? 0)}</span></dd></div>
        <div><dt>{t.figs.last}</dt><dd><b>{whenIst(d.last_active?.at) || t.figs.never}</b><span>{t.figs.lastSub}</span></dd></div>
        <div><dt>{t.figs.approval}</dt><dd><b>{d.approval ? duration(d.approval.minutes) : t.figs.noApproval}</b>
          {d.approval && <span>{t.figs.approvalSub(d.approval.by_name)}</span>}</dd></div>
      </dl>

      <nav className="sd-tabs" aria-label={t.tabsLabel}>
        <a href="#overview" aria-current="page">{t.tabs.overview}</a>
        <Link href={`/bookings?salon=${s.id}`}>{t.tabs.bookings}</Link>
        <Link href={`/ratings?salon=${s.id}`}>{t.tabs.ratings}</Link>
        <a href="#media">{t.tabs.media}</a>
        <a href="#team">{t.tabs.team}</a>
        <a href="#activity">{t.tabs.activity}</a>
      </nav>

      <div className="sd-cols" id="overview">
        <div className="stack">
          <section className="pnl" aria-labelledby="pf-h">
            <div className="pnl-h"><h2 id="pf-h">{t.profile}</h2></div>
            <dl className="sd-dl">
              <dt>{t.rows.address}</dt><dd>{s.address ?? t.none}</dd>
              <dt>{t.rows.phone}</dt><dd>{s.whatsapp ?? t.none}</dd>
              <dt>{t.rows.hours}</dt><dd>{hoursLine(d.hours) || t.none}</dd>
              <dt>{t.rows.services}</dt><dd>{t.services(d.profile?.services_count ?? d.services.length, d.profile?.from_price_paise != null ? rupees(d.profile.from_price_paise) : null)}</dd>
              <dt id="team">{t.rows.team}</dt><dd>{d.staff.length ? d.staff.map((m) => (m.role === "owner" ? "Owner" : `${m.name ?? "Staff"}${m.role === "reception" ? " (reception)" : ""}`)).join(", ") : t.none}</dd>
              <dt>{t.rows.auto}</dt><dd>{t.autoAccept(!!d.profile?.auto_accept)}</dd>
              <dt>{t.rows.joins}</dt><dd>{t.joins(d.profile?.app_joins_28d ?? 0)}</dd>
              {/* rule: DA-03 / DA-19 (Q64) masked; ops and super_admin may show it on a live salon, each view logged by the database */}
              <dt>{t.rows.owner}</dt><dd>{live && d.owner_phone_masked ? <OwnerContact salonId={s.id} masked={d.owner_phone_masked} x={t.phone} /> : d.owner_phone_masked ?? t.none}</dd>
            </dl>
          </section>
          <section className="pnl" aria-labelledby="media">
            <div className="pnl-h"><h2 id="media">{t.media}</h2></div>
            {d.photos.length === 0 ? <p className="muted">{t.noMedia}</p> : (
              <>
                {d.media && <p className="fine">{t.mediaSub(d.media.photos, d.media.logo, d.media.front)}</p>}
                <ul className="sd-thumbs">{d.photos.slice(0, 4).map((p) => <li key={p.id}><img src={img(p)} alt={p.kind === "cover" ? `${s.name}: shop front` : `${s.name}: photo`} /></li>)}</ul>
              </>
            )}
          </section>
        </div>
        <div className="stack">
          <section className="pnl" aria-labelledby="bk-h">
            <div className="pnl-h row-h"><h2 id="bk-h">{t.bookings}</h2><Link href={`/bookings?salon=${s.id}`}>{t.all}<span className="sr-only"> {t.bookings.toLowerCase()}</span></Link></div>
            {(d.recent_bookings ?? []).length === 0 ? <p className="muted">{t.noBookings}</p> : (
              <ul className="sd-list">{d.recent_bookings!.map((b) => (
                <li key={b.id}><span>{whenIst(b.slot_start)}</span><span>{b.service ?? ""}</span>
                  <b className={`st-${b.status}`}>{t.bookingStatus[b.status] ?? b.status}</b></li>
              ))}</ul>
            )}
          </section>
          <section className="pnl" aria-labelledby="rt-h">
            <div className="pnl-h row-h"><h2 id="rt-h">{t.ratings}</h2><Link href={`/ratings?salon=${s.id}`}>{t.all}<span className="sr-only"> {t.ratings.toLowerCase()}</span></Link></div>
            {(d.recent_ratings ?? []).length === 0 ? <p className="muted">{t.noRatings}</p> : (
              <ul className="sd-rates">{d.recent_ratings!.map((r, k) => (
                <li key={k}><p>{i("star", 14)}<b>{r.stars.toFixed(1)}</b><span className="muted">{[r.name, whenIst(r.at, Date.now(), false)].filter(Boolean).join(" · ")}</span></p>
                  {r.comment && <p>{r.comment}</p>}</li>
              ))}</ul>
            )}
          </section>
        </div>
        <section className="pnl" aria-labelledby="activity">
          <div className="pnl-h"><h2 id="activity">{t.activity}</h2></div>
          {(d.activity ?? []).length === 0 ? <p className="muted">{t.noActivity}</p> : (
            <ol className="sd-feed">{d.activity!.map((a, k) => (
              <li key={k} className={k === 0 ? "now" : undefined}><b>{t.actions[a.action] ?? a.action.replace(/_/g, " ")}</b>
                <span>{t.activityBy(a.by_name, whenIst(a.at), a.action === "salon_suspended" ? null : a.reason)}</span></li>
            ))}</ol>
          )}
        </section>
      </div>
    </div>
  );
}

/** Suspend / reinstate dialog text, with the A-038 preview counted now by the database (same rules as the suspend call). */
async function dialogText(c: Awaited<ReturnType<typeof serverClient>>, id: string, name: string, mode: "suspend" | "unsuspend"): Promise<SuspendDialogText> {
  const p = mode === "suspend" ? await suspendPreview(c, id).catch(() => null) : null;
  const rows = ["gu", "en", "hi"].map((k) => ({ k, n: p?.by_language?.[k] ?? 0, ready: !!p?.template_ready?.[k] }));
  return {
    open: su.open, title: su.title(name), body: su.body, reason: su.reason, reasons: SUSPEND_CODES.map((k) => [k, su.reasons[k]!]),
    note: su.note, notePlaceholder: su.notePlaceholder, noteHint: su.noteHint,
    who: p ? su.who(p.customers) : null, previewFailed: su.previewFailed,
    rows: rows.map((r) => ({ lang: su.langs[r.k]!, count: su.count(r.n), ready: r.ready })),
    ready: su.approved, waiting: su.waiting, sent: su.sent, notSent: su.notSent,
    warnings: rows.filter((r) => r.n > 0 && !r.ready).map((r) => ({ title: su.warnTitle(su.langs[r.k]!), body: su.warnBody(su.langs[r.k]!) })),
    code: su.code, codePlaceholder: su.codePlaceholder, codeHint: su.codeHint, wrongCode: su.wrongCode,
    cancel: su.cancel, notReady: su.notReady, confirm: su.confirm, working: su.working,
    reinstate: su.reinstate, reinstateSpec: { title: su.reinstateTitle(name), body: su.reinstateBody, confirm: su.reinstate, reason: { hint: su.reinstateHint } },
  };
}
