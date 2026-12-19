import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCapability } from "../../../../src/auth/session";
import { serverClient } from "../../../../src/supabase/server";
import { AdminError, reviewNextFree, salonDetail } from "../../../../src/admin-client";
import { SUPABASE_URL } from "../../../../src/supabase/config";
import { decisionMode, formatIst, typeLabel } from "../../../../src/queue/format";
import { DecisionBar } from "../../../../src/queue/DecisionBar";
import { decide } from "../../../../src/strings/queue";
import { ReviewPage } from "../../../../src/queue/ReviewPage";
import { ProofViewer } from "../../../../src/queue/ProofViewer";
import { detail as t } from "../../../../src/strings/salon";
import { reviewPage as review } from "../../../../src/strings/review";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN")}`;

export default async function SalonDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string }> }) {
  await requireCapability(["salon_review"]);
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const c = await serverClient();
  const d = await salonDetail(c, id).catch((e) => { if (e instanceof AdminError && e.code === "not_found") notFound(); throw e; });
  const { salon: s, owner } = d;
  if (s.status === "pending" && s.submitted_at) return <ReviewPage c={c} d={d} />; // A-024..A-029
  const done = (await searchParams).done; // after a decision on the review screen (A-029 / A-028)
  // rule: PR-28 the next free application is picked by the database; resolved here so this page ships no extra script (TE-06)
  const next = done === "approved" || done === "rejected" ? await reviewNextFree(c).catch(() => null) : null;
  const cover = d.photos.find((p) => p.kind === "cover");
  return (
    <>
      <p><Link href="/queue">{t.back}</Link></p>
      <h1>{s.name}</h1>
      {(done === "approved" || done === "rejected") && <p role="status" className="alert ok-alert">{done === "approved" ? review.doneApproved(s.name) : review.doneRejected(s.name)}</p>}
      {(done === "approved" || done === "rejected") && <p className="btn-pair">{next && <Link className="btn p" href={`/salons/${next}`}>{review.nextFree}</Link>}<Link className="btn" href="/queue">{t.back}</Link></p>}

      <section aria-labelledby="sum-h" className="panel">
        <h2 id="sum-h">{t.summary}</h2>
        <dl>
          <dt>{t.fields.status}</dt><dd>{s.status}</dd>
          <dt>{t.fields.type}</dt><dd>{typeLabel(s.type)}</dd>
          <dt>{t.fields.area}</dt><dd>{s.area}</dd>
          <dt>{t.fields.address}</dt><dd>{s.address ?? t.none}</dd>
          <dt>{t.fields.home}</dt><dd>{s.home_based ? t.yes : t.no}</dd>
          <dt>{t.fields.chairs}</dt><dd>{s.chairs}</dd>
          <dt>{t.fields.whatsapp}</dt><dd>{s.whatsapp ?? t.none}</dd>
          <dt>{t.fields.submitted}</dt><dd>{formatIst(s.submitted_at) || t.none}</dd>
        </dl>
        {d.rejection_history.length > 0 && (
          <>
            <h3>{t.history}</h3>
            <ul>{d.rejection_history.map((r) => <li key={r.at}>{t.historyRow(formatIst(r.at), r.reason)}</li>)}</ul>
          </>
        )}
      </section>

      <section aria-labelledby="own-h" className="panel">
        <h2 id="own-h">{t.owner}</h2>
        <p>{owner.name ?? t.none}</p>
        {/* rule: DA-03 / DA-19 the full number is shown, logged, only on the approval page; here it stays masked */}
        {d.owner_phone_masked && <p>{t.ownerPhone}: <span>{d.owner_phone_masked}</span></p>}
      </section>

      <section aria-labelledby="ph-h" className="panel">
        <h2 id="ph-h">{t.photos}</h2>
        {cover ? (
          // Public bucket, thumbnail at display size.
          <img src={`${SUPABASE_URL}/storage/v1/object/public/${cover.bucket}/${cover.thumb_path ?? cover.path}`} alt={`${s.name}: shop front`} className="proof-file" />
        ) : <p>{t.noPhoto}</p>}
      </section>

      <section aria-labelledby="pr-h" className="panel">
        <h2 id="pr-h">{t.proofs}</h2>
        <p className="muted">{t.proofHelp}</p>
        {d.proofs.length === 0 && <p>{t.noProofs}</p>}
        <ul className="plainlist">
          {d.proofs.map((p) => {
            const label = t.proofTypes[p.proof_type] ?? p.proof_type;
            return (
              <li key={p.id}>
                <strong>{label}</strong> <span className="muted">{t.proofUploaded(formatIst(p.uploaded_at))}</span>
                {p.purged ? <p>{t.removed}</p> : <ProofViewer mediaId={p.id} label={label} />}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="sv-h" className="panel">
        <h2 id="sv-h">{t.services}</h2>
        <table>
          <caption className="sr-only">{t.services}</caption>
          <thead><tr><th scope="col">{t.svc.name}</th><th scope="col">{t.svc.duration}</th><th scope="col">{t.svc.price}</th></tr></thead>
          <tbody>{d.services.map((v) => <tr key={v.name}><th scope="row">{v.name}</th><td>{v.duration_min}</td><td>{rupees(v.price_paise)}</td></tr>)}</tbody>
        </table>
        <h3>{t.hours}</h3>
        <ul>{d.hours.map((h) => <li key={h.weekday}>{t.days[h.weekday]}: {h.opens.slice(0, 5)} to {h.closes.slice(0, 5)}</li>)}</ul>
      </section>

      <DecisionBar salonId={s.id} mode={decisionMode(s.status)} x={{
        title: decide.title, button: { suspend: decide.suspend, unsuspend: decide.unsuspend },
        done: { suspend: decide.doneSuspended, unsuspend: decide.doneUnsuspended },
        specs: {
          suspend: { title: decide.suspendTitle, body: decide.suspendBody, confirm: decide.suspendConfirm, reason: { hint: decide.internalHint }, danger: true },
          unsuspend: { title: decide.unsuspendTitle, body: decide.unsuspendBody, confirm: decide.unsuspendConfirm, reason: { hint: decide.internalHint } },
        },
      }} />
    </>
  );
}
