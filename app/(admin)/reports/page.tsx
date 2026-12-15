import { requireAdmin } from "../../../src/auth/session";
import { NotConnected, PageHead } from "../../../src/ui";

// Design: funnel, bookings by area, top services, ratings. No admin_* function returns these aggregates yet (gap listed in the PR),
// so each block is an honest empty state, never invented numbers. Open: which reports and exports (founder question 8).
const blocks = [
  { id: "funnel", title: "Salon sign-up funnel", cols: ["Step", "Salons", "Of signed up"], note: "Signed up, sent for approval, approved, first booking." },
  { id: "area", title: "Bookings by area", cols: ["Area", "Bookings", "No-show"], note: "Last 14 days." },
  { id: "svc", title: "Most booked services", cols: ["Service", "Bookings"], note: "Last 14 days." },
];

export default async function Reports() {
  await requireAdmin(); // every admin role may open the page; the data itself is refused by the database per role
  return (
    <div className="stack">
      <PageHead title="Reports" sub="Rajkot · last 14 days" />
      <p className="note">Which reports and exports do you want? The layout below is a first guess and nothing is calculated yet. CSV export of customers needs care (DA-05).</p>
      <div className="row">
        {blocks.map((b) => (
          <section className="card grow" key={b.id} aria-labelledby={b.id}>
            <h2 id={b.id}>{b.title}</h2>
            <div className="tw"><table><thead><tr>{b.cols.map((c, i) => <th key={c} scope="col" className={i ? "num" : undefined}>{c}</th>)}</tr></thead>
              <tbody><tr><td colSpan={b.cols.length} className="muted">{b.note}</td></tr></tbody></table></div>
            <NotConnected what="Needs a reporting function in the database." />
          </section>
        ))}
      </div>
    </div>
  );
}
