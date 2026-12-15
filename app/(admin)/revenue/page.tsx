import { requireCapability } from "../../../src/auth/session";
import { NotConnected, PageHead } from "../../../src/ui";

// rule: FE-01, FE-02, FE-04, FE-06, FE-09. Off during the pilot: no real or invented numbers. Finance and super admin only.
export default async function Revenue() {
  await requireCapability(["shadow_fee_analytics"]);
  return (
    <div className="stack">
      <PageHead title="Fees and revenue" sub="Preview only · finance and super admin only" actions={<span className="chip mute">Off during the pilot</span>} />
      <p className="note"><b>Off during the pilot. Preview only.</b> No fees, payments, commissions, statements or offers exist in the pilot (FE-01, FE-02, FE-04, FE-09). Nobody is charged and nothing here is shown to salons or customers.</p>
      <section className="kpis" aria-label="Preview numbers">
        <div className="card"><div className="lbl">Charged today</div><div className="kpi">₹0</div><div className="lbl">pilot, FE-02</div></div>
        <div className="card"><div className="lbl">If a pretend fee applied to app bookings only</div><div className="kpi">–</div><NotConnected what="Needs a booking-count function." /></div>
        <div className="card"><div className="lbl">If a pretend fee applied to every booking</div><div className="kpi">–</div><NotConnected what="Needs a booking-count function." /></div>
      </section>
      <section className="card"><h2>What is not here, on purpose</h2>
        <ul className="bullets"><li>No invoices, statements or payment links (FE-04).</li><li>No salon or customer balances. Vaaro never holds money (FE-06).</li><li>No offers or discounts (FE-09).</li><li>GST on a future fee is still open (FE-05).</li></ul></section>
    </div>
  );
}
