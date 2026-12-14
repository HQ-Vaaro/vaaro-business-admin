import Link from "next/link";
import { requireCapability } from "../../../src/auth/session";
import { serverClient } from "../../../src/supabase/server";
import { reviewQueue } from "../../../src/admin-client";
import { cleanCursor, nextCursor, PAGE_SIZE, typeLabel, waitingLabel } from "../../../src/queue/format";
import { Refresher } from "../../../src/queue/Refresher";
import { queue } from "../../../src/strings/queue";

// Server-rendered, oldest first, keyset by submitted_at (ONB-01, ONB-14: Overdue comes from the database, never computed here).
export default async function Queue({ searchParams }: { searchParams: Promise<{ after?: string }> }) {
  await requireCapability(["salon_review"]);
  const after = cleanCursor((await searchParams).after);
  const rows = await reviewQueue(await serverClient(), { after, limit: PAGE_SIZE });
  const more = nextCursor(rows);
  return (
    <>
      <h1>{queue.title}</h1>
      <p><Refresher /> <span className="muted">{queue.refreshHelp}</span></p>
      {rows.length === 0 ? (
        <p role="status">{queue.empty}</p>
      ) : (
        <table>
          <caption className="sr-only">{queue.title}</caption>
          <thead>
            <tr>
              <th scope="col">{queue.cols.salon}</th><th scope="col">{queue.cols.type}</th><th scope="col">{queue.cols.area}</th>
              <th scope="col">{queue.cols.owner}</th><th scope="col">{queue.cols.waiting}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.salon_id}>
                <th scope="row"><Link href={`/salons/${r.salon_id}`}>{r.name}</Link></th>
                <td>{typeLabel(r.type)}</td>
                <td>{r.area}{r.home_based && <> <span className="badge">{queue.homeBased}</span></>}</td>
                <td>{r.owner_name}</td>
                <td>
                  {waitingLabel(r.waiting_hours)}
                  {r.overdue && <> <span className="badge badge-bad">{queue.overdue}</span></>}
                  {r.resubmission && <> <span className="badge">{queue.resubmitted}</span></>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {more && <p><Link href={`/queue?after=${encodeURIComponent(more)}`} className="btn">{queue.next}</Link></p>}
    </>
  );
}
