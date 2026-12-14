import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCapability } from "../../../../src/auth/session";
import { serverClient } from "../../../../src/supabase/server";
import { AdminError, bookingTimeline } from "../../../../src/admin-client";
import { isUuid, rupees } from "../../../../src/bookings/logic";
import { bookings as t } from "../../../../src/strings/bookings";

// One booking and its events in order. Reading it writes a booking_opened audit row on the server (ADM-03).
export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  await requireCapability(["booking_timeline"]);
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const data = await bookingTimeline(await serverClient(), id).catch((e) => {
    if (e instanceof AdminError && e.code === "not_found") notFound();
    throw e;
  });
  const b = data.booking;
  return (
    <>
      <p><Link href="/bookings">{t.back}</Link></p>
      <h1>{t.detail.title} {b.id.slice(0, 8)}</h1>
      <p className="muted">{t.opened}</p>
      <section className="panel" aria-labelledby="b-sum">
        <h2 id="b-sum">{t.detail.title}</h2>
        <dl>
          <dt>{t.detail.salon}</dt><dd>{b.salon_name}</dd>
          <dt>{t.detail.service}</dt><dd>{b.service ?? "-"}</dd>
          <dt>{t.detail.slot}</dt><dd>{b.slot_ist} {t.ist}</dd>
          <dt>{t.detail.price}</dt><dd>{rupees(b.price_paise)}</dd>
          <dt>{t.detail.status}</dt><dd><span className="badge">{t.statuses[b.status] ?? b.status}</span></dd>
          <dt>{t.detail.source}</dt><dd>{t.sources[b.source] ?? b.source}{b.entry ? ` (${b.entry})` : ""}</dd>
          <dt>{t.detail.customer}</dt><dd>{b.customer ?? <span className="muted">{t.hiddenName}</span>}</dd>
          <dt>{t.detail.phone}</dt><dd>{b.phone ?? "-"}</dd>
        </dl>
        <p className="muted">{t.detail.revealHelp} <Link href="/customers">{t.detail.customers}</Link></p>
      </section>
      <section className="panel" aria-labelledby="b-tl">
        <h2 id="b-tl">{t.timeline}</h2>
        {data.events.length === 0 ? <p>{t.noEvents}</p> : (
          <ol className="timeline">
            {data.events.map((e, i) => (
              <li key={i}>
                <strong>{t.event(e.from_status, e.to_status)}</strong>{" "}
                <span className="badge">{t.by} {t.actors[e.actor] ?? e.actor}</span>
                <div className="muted">{e.at_ist} {t.ist}{e.channel ? `, ${t.via} ${e.channel}` : ""}</div>
                {e.reason && <div>{t.reason}: {e.reason}</div>}
                {e.suggested_ist && <div>{t.suggested}: {e.suggested_ist} {t.ist}</div>}
              </li>
            ))}
          </ol>
        )}
      </section>
      <section className="panel" aria-labelledby="b-msg">
        <h2 id="b-msg">{t.messages}</h2>
        <p className="muted">{t.messagesHelp}</p>
        {data.messages.length === 0 ? <p>{t.noMessages}</p> : (
          <table>
            <thead><tr><th scope="col">{t.msgCols.template}</th><th scope="col">{t.msgCols.status}</th><th scope="col">{t.msgCols.at}</th></tr></thead>
            <tbody>{data.messages.map((m, i) => <tr key={i}><td>{m.template}</td><td>{m.status}</td><td>{m.at_ist}</td></tr>)}</tbody>
          </table>
        )}
      </section>
    </>
  );
}
