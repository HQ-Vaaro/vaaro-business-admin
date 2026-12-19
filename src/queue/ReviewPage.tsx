import Link from "next/link";
import { adminMe, rejectReasons, reviewOpen, reviewQueue, templatesList, type AdminClient, type SalonDetail } from "../admin-client";
import { SUPABASE_URL } from "../supabase/config";
import { detail } from "../strings/salon";
import { reviewPage as t } from "../strings/review";
import { Icon } from "../ui/icons";
import { DocFrame } from "./DocFrame";
import { formatIst, typeLabel, waitingLabel } from "./format";
import { OwnerPhone } from "./OwnerPhone";
import { ProofViewer } from "./ProofViewer";
import { ReviewDesk } from "./ReviewDesk";
import { hoursSummary, position } from "./review";

const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN")}`;
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).toUpperCase();
const day = (iso: string) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" }).format(new Date(iso));
const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

/** A-024 / A-026 review of a waiting salon (approved Admin v2 design). Opening claims the review lock when it is free (PR-28). */
export async function ReviewPage({ c, d }: { c: AdminClient; d: SalonDetail }) {
  const { salon: s, owner } = d;
  const [lock, rows, reasons, templates, me_] = await Promise.all([
    reviewOpen(c, s.id).catch(() => null), reviewQueue(c, { limit: 25 }).catch(() => []), rejectReasons(c).catch(() => []),
    templatesList(c).catch(() => []), adminMe(c).catch(() => null),
  ]);
  // rule: PR-20 the database sets the step-up window; shown so the reviewer knows whether Show number asks for a code
  const freshUntil = me_?.fresh_mfa_until && Date.parse(me_.fresh_mfa_until) > Date.now() ? time(me_.fresh_mfa_until) : null;
  // rule: PR-06 the needs_fix template's Meta status per language, as recorded on the Templates page
  const approved = templates.filter((x) => x.key === "needs_fix" && x.meta_status === "approved").map((x) => x.language);
  const me = rows.find((r) => r.salon_id === s.id);
  const pos = position(rows, s.id);
  const cover = d.photos.find((p) => p.kind === "cover");
  const coverUrl = cover && `${SUPABASE_URL}/storage/v1/object/public/${cover.bucket}/${cover.path}`;
  const i = (name: Parameters<typeof Icon>[0]["name"], size = 16) => <Icon name={name} size={size} />;
  const tools = { zoomIn: i("zoomIn"), zoomOut: i("zoomOut"), rotate: i("rotate"), external: i("external") };
  const ownerName = owner.name ?? s.name;
  const holder = lock?.locked_by_name ?? t.anotherReviewer; // the take-over text names whoever holds the lock now (PR-28)
  const spec = t.takeOverSpec(holder);
  const desk = {
    lockedTitle: lock ? t.lockedTitle(holder, time(lock.opened_at)) : "", lockedBody: t.lockedBody, lockedBar: t.lockedBar(holder),
    tookTitle: t.tookTitle(holder), tookBody: t.tookBody(holder), tookNote: t.tookNote(holder),
    takeOver: { ...spec, hint: t.takeOverHint }, approveTitle: t.approveTitle(s.name), approveBody: t.approveBody, approveAudit: t.approveAudit,
  };
  return (
    <div className="stack review">
      <div className="ph">
        <div>
          <h1 className="h-tags">{s.name}<span className="chip warn"><Icon name="hourglass" size={13} />{t.pending}</span><span className="chip">{typeLabel(s.type)}</span><span className="chip">{s.area}</span></h1>
          <p className="sub">{s.submitted_at && t.sent(`${day(s.submitted_at)}, ${time(s.submitted_at)}`, d.rejection_history.length > 0)}{pos && ` · ${t.position(pos.i, pos.n)}`}</p>
        </div>
        <nav aria-label="Queue" className="btn-pair">
          {pos?.prev ? <Link className="btn" href={`/salons/${pos.prev}`}>{t.previous}</Link> : <span className="btn is-off" aria-disabled="true">{t.previous}</span>}
          {pos?.next ? <Link className="btn" href={`/salons/${pos.next}`}>{t.next}{i("chevR")}</Link> : <span className="btn is-off" aria-disabled="true">{t.next}{i("chevR")}</span>}
        </nav>
      </div>
      <ReviewDesk salonId={s.id} x={desk} waiting={me ? waitingLabel(me.waiting_hours) : "–"} overdue={!!me?.overdue}
        lock={lock && { mine: lock.mine, by: lock.locked_by_name, at: time(lock.opened_at) }}
        note={{ title: t.noteTitle, placeholder: t.notePlaceholder, save: t.noteSave, saved: t.noteSaved, text: lock?.note?.text ?? "",
          byLine: lock?.note ? t.noteBy(lock.note.by_name ?? "Another reviewer", `${day(lock.note.at)}, ${time(lock.note.at)}`) : null }}
        reject={{
          title: t.rejectTitle(s.name), body: t.rejectBody, legend: t.reasons, previewLabel: t.previewLabel, previewTabs: t.previewTabs,
          previewEmpty: t.previewEmpty, staffNote: t.staffNote, staffNoteHelp: t.staffNoteHelp, langs: t.langs, frames: t.needsFix,
          line: t.previewNote + t.templateStatus(t.langs.filter(([k]) => approved.includes(k)).map(([, v]) => v), t.langs.filter(([k]) => !approved.includes(k)).map(([, v]) => v)),
          reasons: reasons.map((x) => ({ code: x.code, label: x.label, area: t.areas[x.area] ?? x.area, words: { gu: x.gu, en: x.en, hi: x.hi } })),
        }}
        icons={{ eye: i("eye"), clock: i("clock"), alert: i("alert", 14), check: i("check"), close: i("close"), minus: i("close", 14), key: i("key"), arrowR: i("arrowR"), x: i("close", 18) }}
        owner={
          <section className="pnl" aria-labelledby="own-h">
            <div className="pnl-h"><h2 id="own-h">{t.owner}</h2></div>
            <div className="owner-who"><span className="avatar">{initials(ownerName)}</span><span><b>{ownerName}</b><span className="lbl">{t.ownerRole}</span></span></div>
            {d.owner_phone_masked ? <OwnerPhone salonId={s.id} masked={d.owner_phone_masked} name={ownerName} icons={{ phone: i("phone"), eye: i("eye") }}
                audit={t.audited + (freshUntil ? t.stepUpOk(freshUntil) : t.stepUpAsk)} />
              : <p className="muted">{detail.none}</p>}
          </section>
        }>
        <section className="pnl" aria-labelledby="doc-h">
          <div className="pnl-h row-h"><h2 id="doc-h">{t.documents}</h2><span className="lbl">{i("lock", 14)}{t.linksExpire}</span></div>
          <div className="docs-2">
            <div>
              <h3>{t.frontPhoto}</h3>
              {coverUrl ? <DocFrame full={coverUrl} icons={tools}><img src={`${SUPABASE_URL}/storage/v1/object/public/${cover!.bucket}/${cover!.thumb_path ?? cover!.path}`} alt={`${s.name}: shop front`} /></DocFrame>
                : <p className="doc-none">{t.noFront}</p>}
            </div>
            {d.proofs.length === 0 ? <div><h3>{detail.proofs}</h3><p className="doc-none">{detail.noProofs}</p></div> : d.proofs.map((p) => {
              const label = detail.proofTypes[p.proof_type] ?? p.proof_type;
              return (
                <div key={p.id}>
                  <h3>{t.proof(label)} <span className="lbl">{detail.proofUploaded(formatIst(p.uploaded_at))}</span></h3>
                  {p.purged ? <p className="doc-none">{detail.removed}</p> : <DocFrame icons={tools}><ProofViewer mediaId={p.id} label={label} /></DocFrame>}
                </div>
              );
            })}
          </div>
        </section>
        <section className="pnl" aria-labelledby="wr-h">
          <div className="pnl-h"><h2 id="wr-h">{t.wrote}</h2></div>
          <dl className="dl4">
            <dt>{t.fields.name}</dt><dd>{s.name}</dd><dt>{t.fields.type}</dt><dd>{t.typeLong[s.type] ?? typeLabel(s.type)}</dd>
            <dt>{t.fields.address}</dt><dd>{s.address ?? detail.none}</dd><dt>{t.fields.hours}</dt><dd>{hoursSummary(d.hours)}</dd>
            <dt>{t.fields.team}</dt><dd>{t.team(s.chairs, d.staff.length)}</dd>
            {s.home_based && <><dt>{detail.fields.home}</dt><dd>{detail.yes}</dd></>}
          </dl>
          {d.rejection_history.length > 0 && (
            <><h3>{detail.history}</h3><ul className="plainlist">{d.rejection_history.map((r) => <li key={r.at}>{detail.historyRow(formatIst(r.at), r.reason)}</li>)}</ul></>
          )}
          <h3>{t.services(d.services.length)}</h3>
          <ul className="svc-grid">{d.services.map((v) => <li key={v.name}><span>{v.name}</span><span className="lbl">{t.service(rupees(v.price_paise), v.duration_min)}</span></li>)}</ul>
        </section>
      </ReviewDesk>
    </div>
  );
}
