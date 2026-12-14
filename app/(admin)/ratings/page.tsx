import Link from "next/link";
import { requireCapability } from "../../../src/auth/session";
import { serverClient } from "../../../src/supabase/server";
import { ratingsQueue } from "../../../src/admin-client";
import { isUuid, PAGE_SIZE } from "../../../src/bookings/logic";
import { formatIst } from "../../../src/queue/format";
import { RatingActions } from "../../../src/ratings/RatingActions";
import { ratings as t } from "../../../src/strings/ratings";

// Moderation needs support or super_admin (the database refuses anyone else). Hiding is per rating, never per salon (RAT-06, RAT-07).
export default async function Ratings({ searchParams }: { searchParams: Promise<{ salon?: string; after?: string }> }) {
  await requireCapability(["rating_moderation"]);
  const sp = await searchParams;
  const sb = await serverClient();
  const salon = isUuid(sp.salon) ? sp.salon : null;
  const after = sp.after && !Number.isNaN(Date.parse(sp.after)) ? sp.after : null;
  const rows = await ratingsQueue(sb, salon ? { filter: "salon", salon, after } : { filter: "flagged" });
  const more = salon && rows.length >= PAGE_SIZE ? rows[rows.length - 1]!.rated_at : null;
  return (
    <>
      <h1>{salon ? t.salonTitle(rows[0]?.salon_name ?? "") : t.title}</h1>
      {salon ? (
        <>
          <p><Link href="/ratings">{t.back}</Link></p>
          {rows.length === 0 ? <p role="status">{t.empty}</p> : (
            <ul className="plainlist">
              {rows.map((r) => (
                <li key={r.rating_id} className="panel">
                  <p>
                    <strong>{t.stars(r.stars)}</strong>{" "}
                    <span className={r.hidden ? "badge badge-bad" : "badge"}>{r.hidden ? t.hiddenBadge : t.visibleBadge}</span>{" "}
                    <span className="muted">{t.by} {r.customer_label}, {formatIst(r.rated_at)}</span>
                  </p>
                  <p>{r.comment || <span className="muted">{t.noComment}</span>}</p>
                  {r.reply && <p className="muted">{t.reply}: {r.reply}</p>}
                  <RatingActions ratingId={r.rating_id} hidden={r.hidden} customer={r.customer_label} />
                </li>
              ))}
            </ul>
          )}
          {more && <p><Link className="btn" href={`/ratings?salon=${salon}&after=${encodeURIComponent(more)}`}>{t.next}</Link></p>}
        </>
      ) : (
        <>
          <h2>{t.flaggedTitle}</h2>
          <p className="muted">{t.flaggedHelp}</p>
          {rows.length === 0 ? <p role="status">{t.flaggedEmpty}</p> : (
            <table>
              <caption className="sr-only">{t.flaggedTitle}</caption>
              <thead><tr><th scope="col">{t.flaggedCols.salon}</th><th scope="col">{t.flaggedCols.avg}</th><th scope="col">{t.flaggedCols.count}</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.salon_id}>
                    <th scope="row"><Link href={`/ratings?salon=${r.salon_id}`} aria-label={t.review(r.salon_name)}>{r.salon_name}</Link></th>
                    <td>{t.avg(r.avg_stars)}</td><td>{r.rating_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <form method="get" className="panel">
            <h2>{t.salonForm.submit}</h2>
            <p className="muted">{t.salonForm.help}</p>
            <label htmlFor="r-salon">{t.salonForm.label}</label>
            <input id="r-salon" name="salon" className="plainin" autoComplete="off" />
            <p><button type="submit">{t.salonForm.submit}</button></p>
          </form>
        </>
      )}
    </>
  );
}
