import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCapability } from "../../../../src/auth/session";
import { serverClient } from "../../../../src/supabase/server";
import { dpdpQueue, type DpdpRow } from "../../../../src/admin-client";
import { actionsFor, cleanId, slaLabel } from "../../../../src/privacy/format";
import { ActionBar } from "../../../../src/privacy/ActionBar";
import { privacy as t } from "../../../../src/strings/privacy";

// shortcut: the server has no single-request read, so the row is found by paging the queue (open, then done, then rejected).
// Fine at pilot volume; upgrade to an admin_dpdp_detail function when the queue passes a few hundred rows.
async function find(id: string): Promise<DpdpRow | undefined> {
  const sb = await serverClient();
  for (const status of [null, "done", "rejected"]) {
    let after: string | null = null;
    for (let page = 0; page < 8; page++) {
      const rows: DpdpRow[] = await dpdpQueue(sb, { status, after, limit: 50 });
      const hit = rows.find((r) => r.id === id);
      if (hit) return hit;
      if (rows.length < 50) break;
      after = rows[rows.length - 1]!.id;
    }
  }
}

export default async function PrivacyDetail({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireCapability(["privacy_requests"]);
  const id = cleanId((await params).id);
  const r = id ? await find(id) : undefined;
  if (!r) notFound();
  const actions = actionsFor(r, me.role);
  const f = t.detail.fields;
  return (
    <>
      <p><Link href="/privacy">{t.back}</Link></p>
      <h1>{t.kinds[r.kind] ?? r.kind}: {r.requester}</h1>
      <section aria-labelledby="req-h" className="panel">
        <h2 id="req-h">{t.detail.summary}</h2>
        <dl>
          <dt>{f.requester}</dt><dd>{r.requester}</dd>
          <dt>{f.phone}</dt><dd>{r.requester_phone}</dd>
          <dt>{f.kind}</dt><dd>{t.kinds[r.kind] ?? r.kind}</dd>
          <dt>{f.status}</dt><dd>{t.statuses[r.status] ?? r.status}{r.erased && <> <span className="badge">{t.erased}</span></>}</dd>
          <dt>{f.received}</dt><dd>{r.created_at_ist}</dd>
          <dt>{f.due}</dt><dd>{slaLabel(r)}{r.ack_overdue && <> <span className="badge badge-bad">{t.sla.ackOverdue}</span></>}</dd>
          {r.kind === "erasure" && <><dt>{f.approval}</dt><dd>{r.erasure_approved ? t.detail.approved : t.detail.notApproved}</dd></>}
          <dt>{f.details}</dt><dd>{r.details || t.detail.noDetails}</dd>
        </dl>
      </section>
      <section aria-labelledby="act-h" className="panel">
        <h2 id="act-h">{t.detail.actions}</h2>
        {r.erased && actions.length > 0 && <p>{t.detail.erasedNote}</p>}
        {r.kind === "erasure" && !r.erased && !r.erasure_approved && r.status !== "done" && r.status !== "rejected" && me.role !== "super_admin" && (
          <p>{t.detail.waitingApproval}</p>
        )}
        {actions.length === 0 ? <p>{t.detail.noActions}</p> : <ActionBar requestId={r.id} actions={actions} />}
      </section>
    </>
  );
}
