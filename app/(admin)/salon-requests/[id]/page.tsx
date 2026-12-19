import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireCapability } from "../../../../src/auth/session";
import { serverClient } from "../../../../src/supabase/server";
import { AdminError, salonAsk } from "../../../../src/admin-client";
import { askChip, busiest, shortDay } from "../../../../src/asks/format";
import { AskMerge, AskNext, AskNote, AskOptOut, AskStatusForm } from "../../../../src/asks/AskDesk";
import { ask as t, asks as list } from "../../../../src/strings/asks";
import { Icon } from "../../../../src/ui/icons";
import "../../../../src/salons/salons.css";
import "../../../../src/asks/asks.css";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const people = (k: number) => (k === 1 ? "1 person" : `${k} people`);
const weekday = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" });

/** A-130 request, A-131 joined, A-132 merge (PR-32). Counts and dates only: never who asked or a phone number. */
export default async function SalonRequest({ params }: { params: Promise<{ id: string }> }) {
  await requireCapability(["salon_requests"]);
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const a = await salonAsk(await serverClient(), id).catch((e) => { if (e instanceof AdminError && e.code === "not_found") notFound(); throw e; });
  if (a.merged_into) redirect(`/salon-requests/${a.merged_into}`); // a merged request lives on in the kept one
  const chip = askChip(a.status);
  const first = shortDay(a.first_asked), last = shortDay(a.last_asked);
  const dup = a.possible_duplicates[0] ?? null;
  const i = (name: Parameters<typeof Icon>[0]["name"], size = 16) => <Icon name={name} size={size} />;
  const merge = {
    title: `Merge "{from}" into "${a.name}"?`, body: t.merge.body, keep: t.merge.keep, keepRow: `${a.name} · ${a.area}`, mergeIn: t.merge.mergeIn, result: t.merge.result,
    different: t.merge.different, differentHint: t.merge.differentHint, sameArea: t.merge.sameArea, go: t.merge.go, cancel: t.merge.cancel, working: t.merge.working,
    none: t.merge.none, find: t.pickSalon,
  };
  // the database counts each person once when merging, so the sum is an upper bound
  const firstPick = dup ? { id: dup.id, name: dup.name, row: t.merge.mergeRow(dup.name, a.area, dup.count), result: `Up to ${people(a.count + dup.count)} asked` } : null;
  const icons = { merge: i("repeat"), x: i("close"), check: i("check"), search: i("search") };
  const max = Math.max(1, ...a.per_day.map((d) => d.n));
  const day = (d: string) => new Date(`${d}T12:00:00+05:30`).getDate();
  const next = t.nextOf[a.status];

  return (
    <div className="stack ak">
      <div className="ph">
        <div><h1>{a.name}</h1><p className="sub">{t.sub(a.area, a.count, first, last)}</p></div>
        <div className="sd-acts">
          {a.possible_duplicates.length > 0 && <AskMerge keepId={a.id} area={a.area} open={t.mergeOne} plain x={merge} first={firstPick} icons={icons} />}
          {next && <AskNext id={a.id} to={next} label={t.markAs[a.status]!} icon={i("check")} />}
          {a.status === "joined" && a.salon && <Link className="btn p" href={`/salons/${a.salon.id}`}>{i("external")}{a.salon.status === "live" ? t.openLive : t.openSalon}</Link>}
        </div>
      </div>
      <div className="ak-cols">
        <div className="stack">
          {a.status === "opt_out_pending" && (
            <section className="alert" aria-labelledby="op-h">{i("pause")}
              <div><b id="op-h">{t.optTitle}</b><p>{t.optBody(a.owner_closed_at ? weekday.format(new Date(a.owner_closed_at)) : last)}</p>
                <AskOptOut id={a.id} confirm={t.optConfirm} reopen={t.optReopen} /></div></section>
          )}
          {dup && a.status !== "joined" && (
            <section className="su-warn ak-dup" aria-labelledby="dp-h">{i("repeat")}
              <div><b id="dp-h">{t.dupTitle(a.possible_duplicates.length)}</b><p>{t.dupBody(dup.name, a.area, dup.count, a.count + dup.count)}</p></div>
              <AskMerge keepId={a.id} area={a.area} open={t.reviewMerge} x={merge} first={firstPick} icons={icons} />
            </section>
          )}
          {a.status === "joined" && (
            <section className="alert ok-alert" aria-labelledby="jn-h">{i("check")}
              <div><b id="jn-h">{t.joinedTitle(a.name, a.joined_at ? weekday.format(new Date(a.joined_at)) : last)}</b>
                <p>{a.salon?.status === "live" ? t.joinedLive(a.count) : t.joinedWaiting(a.count)}</p></div></section>
          )}
          <section className="pnl" aria-labelledby="pd-h">
            <div className="pnl-h"><h2 id="pd-h">{t.perDay}</h2>{a.per_day.length > 0 && <p>{t.perDayRange(shortDay(`${a.per_day[0]!.day}T12:00:00+05:30`), shortDay(`${a.per_day[a.per_day.length - 1]!.day}T12:00:00+05:30`))}</p>}</div>
            {a.status === "joined" ? <p className="muted">{busiest(a.per_day, a.count)}</p> : (
              // A chart drawn as a table: screen readers read day and number, sighted users see bars (WCAG 1.1.1, 1.4.1)
              <table className="ak-chart">
                <caption className="sr-only">{t.perDay}</caption>
                <thead className="sr-only"><tr><th scope="col">{t.perDayCols.day}</th><th scope="col">{t.perDayCols.n}</th></tr></thead>
                <tbody>{a.per_day.map((d) => (
                  <tr key={d.day}>
                    <th scope="row">{day(d.day)}<span className="sr-only"> {shortDay(`${d.day}T12:00:00+05:30`)}</span></th>
                    <td><span className="ak-n">{d.n}</span><span className="ak-bar" style={{ height: `${Math.round((d.n / max) * 56) + (d.n ? 0 : 2)}px` }} /></td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </section>
          <section className="pnl" aria-labelledby="fn-h">
            <div className="pnl-h"><h2 id="fn-h">{t.notes}</h2></div>
            {a.notes.length === 0 ? <p className="muted">{t.noNotes}</p> : (
              <ul className="ak-notes">{a.notes.map((n) => <li key={n.id}><p>{n.body}</p><span className="fine">{t.noteBy(n.author, shortDay(n.created_at))}</span></li>)}</ul>
            )}
            <AskNote id={a.id} label={t.addNote} hint={t.noteHint} save={t.saveNote} />
          </section>
        </div>
        <div className="stack">
          <section className="pnl" aria-labelledby="rq-h">
            <div className="pnl-h"><h2 id="rq-h">{t.request}</h2></div>
            <dl className="sd-dl">
              <dt>{t.rows.status}</dt><dd><span className={`chip ${chip.tone}`}><Icon name={chip.icon} size={13} />{chip.label}</span></dd>
              <dt>{t.rows.area}</dt><dd>{a.area}</dd>
              <dt>{t.rows.people}</dt><dd><b>{a.count}</b></dd>
              <dt>{t.rows.first}</dt><dd>{first}</dd>
              <dt>{t.rows.last}</dt><dd>{last}</dd>
              <dt>{t.rows.link}</dt><dd className="ak-link">{t.sharePath(a.slug)}</dd>
              {/* rule: PR-32 only Google Maps links are stored; opened in a new tab without the page's referrer */}
              <dt>{t.rows.maps}</dt><dd>{a.maps_url ? <a href={a.maps_url} target="_blank" rel="noopener noreferrer" className="ul">{t.open}<span className="sr-only"> (Google Maps, new tab)</span></a> : t.noMaps}</dd>
            </dl>
          </section>
          <section className="pnl" aria-labelledby="st-h">
            <div className="pnl-h"><h2 id="st-h">{t.status}</h2></div>
            <AskStatusForm id={a.id} status={a.status} linked={!!a.salon} x={{
              legend: t.status, labels: t.statusLabels, saved: t.statusSaved, pick: t.pickSalon, pickHint: t.pickHint, find: t.find, link: t.link("{name}"), noSalon: t.noSalon,
            }} />
          </section>
          <section className="pnl" aria-labelledby="nv-h">
            <div className="pnl-h"><h2 id="nv-h">{t.never}</h2></div>
            <p className="muted">{t.neverBody}</p>
          </section>
        </div>
      </div>
      <p className="fine">{list.footnote}</p>
    </div>
  );
}
