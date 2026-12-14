import Link from "next/link";
import { requireCapability } from "../../../src/auth/session";
import { serverClient } from "../../../src/supabase/server";
import { dpdpQueue } from "../../../src/admin-client";
import { cleanFilter, cleanId, filterToStatus, PAGE_SIZE, slaLabel, STATUS_FILTERS } from "../../../src/privacy/format";
import { privacy as t } from "../../../src/strings/privacy";

// Server-rendered, oldest first (so the soonest due is on top). Due state and the 48-hour flag come from the database (DPDP-09).
export default async function Privacy({ searchParams }: { searchParams: Promise<{ after?: string; status?: string }> }) {
  await requireCapability(["privacy_requests"]);
  const sp = await searchParams;
  const filter = cleanFilter(sp.status);
  const rows = await dpdpQueue(await serverClient(), { status: filterToStatus(filter), after: cleanId(sp.after), limit: PAGE_SIZE });
  const more = rows.length >= PAGE_SIZE ? rows[rows.length - 1]!.id : null;
  return (
    <>
      <h1>{t.title}</h1>
      <nav aria-label={t.filters.label}>
        {STATUS_FILTERS.map((f) => (
          <Link key={f} href={`/privacy?status=${f}`} className="btn" aria-current={f === filter ? "page" : undefined}>{t.filters[f]}</Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <p role="status">{t.empty}</p>
      ) : (
        <table>
          <caption className="sr-only">{t.title}</caption>
          <thead>
            <tr>
              <th scope="col">{t.cols.requester}</th><th scope="col">{t.cols.kind}</th><th scope="col">{t.cols.status}</th>
              <th scope="col">{t.cols.received}</th><th scope="col">{t.cols.due}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <th scope="row"><Link href={`/privacy/${r.id}`}>{r.requester}</Link></th>
                <td>{t.kinds[r.kind] ?? r.kind}</td>
                <td>{t.statuses[r.status] ?? r.status}{r.erased && <> <span className="badge">{t.erased}</span></>}</td>
                <td>{r.created_at_ist}</td>
                <td>
                  <span className={`badge${r.due_state === "overdue" ? " badge-bad" : ""}`}>{slaLabel(r)}</span>
                  {r.due_state === "due_soon" && <> <span className="badge badge-bad">{t.sla.dueSoon}</span></>}
                  {r.ack_overdue && <> <span className="badge badge-bad">{t.sla.ackOverdue}</span></>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {more && <p><Link href={`/privacy?status=${filter}&after=${more}`} className="btn">{t.next}</Link></p>}
    </>
  );
}
