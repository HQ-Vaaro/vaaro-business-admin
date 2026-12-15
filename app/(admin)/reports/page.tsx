import Link from "next/link";
import { requireAdmin } from "../../../src/auth/session";
import { serverClient } from "../../../src/supabase/server";
import { reportByArea, reportFunnel, reportTopServices } from "../../../src/admin-client";
import { DAY_CHOICES, FUNNEL_LABEL, cleanDays, share } from "../../../src/dashboard/stats";
import { safe } from "../../../src/dashboard/summary";
import { NotConnected, PageHead } from "../../../src/ui";

// All four roles may read these (no personal data, demo salons excluded). Open: which reports and exports (founder question 8).
export default async function Reports({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const days = cleanDays((await searchParams).days);
  const c = await serverClient();
  const [funnel, areas, services] = await Promise.all([
    safe(() => reportFunnel(c, { days })), safe(() => reportByArea(c, { days })), safe(() => reportTopServices(c, { days })),
  ]);
  const first = funnel?.find((r) => r.step === 1)?.bookings ?? 0;
  return (
    <div className="stack">
      <PageHead title="Reports" sub={`Last ${days} days · all cities · demo salons left out`}
        actions={<nav aria-label="Period" className="chips">{DAY_CHOICES.map((d) => <Link key={d} href={`/reports?days=${d}`} className={d === days ? "chip ok nd" : "chip mute nd"} aria-current={d === days ? "true" : undefined}>{d} days</Link>)}</nav>} />
      <div className="row">
        <section className="card grow" aria-labelledby="rp1"><h2 id="rp1">Booking funnel</h2>
          {funnel === null ? <NotConnected what="The funnel could not be loaded." /> : (
            <div className="tw"><table><thead><tr><th scope="col">Step</th><th scope="col" className="num">Bookings</th><th scope="col" className="num">Of requested</th></tr></thead>
              <tbody>{funnel.map((r) => <tr key={r.stage}><th scope="row">{FUNNEL_LABEL[r.stage] ?? r.stage}</th><td className="num">{r.bookings}</td><td className="num">{share(r.bookings, first)}</td></tr>)}</tbody></table></div>)}
        </section>
        <section className="card grow" aria-labelledby="rp2"><h2 id="rp2">Bookings by area</h2>
          {areas === null ? <NotConnected what="The area report could not be loaded." /> : areas.length === 0 ? <p className="muted">No bookings in this period.</p> : (
            <div className="tw"><table><thead><tr><th scope="col">Area</th><th scope="col" className="num">Bookings</th><th scope="col" className="num">Done</th><th scope="col" className="num">No-show</th></tr></thead>
              <tbody>{areas.map((r) => <tr key={r.area}><th scope="row">{r.area}</th><td className="num">{r.bookings}</td><td className="num">{r.done}</td><td className="num">{r.no_show}</td></tr>)}</tbody></table></div>)}
        </section>
      </div>
      <div className="row">
        <section className="card grow" aria-labelledby="rp3"><h2 id="rp3">Most booked services</h2>
          {services === null ? <NotConnected what="The service report could not be loaded." /> : services.length === 0 ? <p className="muted">No bookings in this period.</p> : (
            <div className="tw"><table><thead><tr><th scope="col">Service</th><th scope="col" className="num">Bookings</th><th scope="col" className="num">Done</th></tr></thead>
              <tbody>{services.map((r) => <tr key={r.service}><th scope="row">{r.service}</th><td className="num">{r.bookings}</td><td className="num">{r.done}</td></tr>)}</tbody></table></div>)}
        </section>
        <section className="card grow" aria-labelledby="rp4"><h2 id="rp4">Which reports and exports do you want?</h2>
          <p className="note">The reports above are a first set. Exports are not built.</p>
          <ul className="bullets"><li>Weekly summary on WhatsApp or email?</li><li>CSV export of bookings, salons or customers? Customer export needs care (DA-05).</li><li>A per-salon report to share with the owner?</li></ul></section>
      </div>
    </div>
  );
}
