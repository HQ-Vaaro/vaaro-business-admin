import { requireCapability } from "../../../src/auth/session";
import { serverClient } from "../../../src/supabase/server";
import { feePreview } from "../../../src/admin-client";
import { feeCell, rupees } from "../../../src/dashboard/stats";
import { safe } from "../../../src/dashboard/summary";
import { NotConnected, PageHead } from "../../../src/ui";

const DAYS = 30;
const SOURCES: [string, string][] = [["marketplace", "Marketplace"], ["own_channel", "Own link"], ["walk_in", "Walk-in"], ["phone", "Phone"], ["all", "All bookings"]];

// rule: FE-01, FE-02, FE-04, FE-06, FE-09. Off during the pilot: a shadow fee worked out from completed bookings and the fee setting. Nothing is charged.
export default async function Revenue() {
  await requireCapability(["shadow_fee_analytics"]); // finance and super admin; the database refuses ops and support (42501)
  const rows = await safe(async () => feePreview(await serverClient(), { days: DAYS }));
  const mk = rows && feeCell(rows, "marketplace_only", "all");
  const ev = rows && feeCell(rows, "every_online", "all");
  return (
    <div className="stack">
      <PageHead title="Fees and revenue" sub={`Preview only · last ${DAYS} days · finance and super admin only`} actions={<span className="chip mute">Off during the pilot</span>} />
      <p className="note"><b>Off during the pilot. Preview only.</b> No fees, payments, commissions, statements or offers exist in the pilot (FE-01, FE-02, FE-04, FE-09). Nobody is charged and nothing here is shown to salons or customers. The amounts use the fee setting, to learn which model might work.</p>
      {rows === null ? <NotConnected what="The preview could not be loaded. Reload the page." /> : (<>
        <section className="kpis" aria-label="Preview numbers">
          <div className="card"><div className="lbl">Charged today</div><div className="kpi">₹0</div><div className="lbl">pilot, FE-02</div></div>
          <div className="card"><div className="lbl">If the fee applied to app bookings only</div><div className="kpi">{rupees(mk?.amount_paise ?? 0)}</div><div className="lbl">{mk?.bookings ?? 0} bookings (marketplace and own link)</div></div>
          <div className="card"><div className="lbl">If it applied to every online booking</div><div className="kpi">{rupees(ev?.amount_paise ?? 0)}</div><div className="lbl">{ev?.bookings ?? 0} bookings</div></div>
        </section>
        <section className="card" aria-labelledby="f1"><h2 id="f1">By where the booking came from</h2>
          <div className="tw"><table><thead><tr><th scope="col">Source</th><th scope="col" className="num">Bookings</th><th scope="col" className="num">Fee on app only</th><th scope="col" className="num">Fee on every online booking</th></tr></thead>
            <tbody>{SOURCES.map(([k, label]) => { const a = feeCell(rows, "marketplace_only", k), b = feeCell(rows, "every_online", k); return (
              <tr key={k}><th scope="row">{label}</th><td className="num">{b?.bookings ?? a?.bookings ?? 0}</td><td className="num">{rupees(a?.amount_paise ?? 0)}</td><td className="num">{rupees(b?.amount_paise ?? 0)}</td></tr>); })}</tbody></table></div>
        </section></>)}
      <section className="card"><h2>What is not here, on purpose</h2>
        <ul className="bullets"><li>No invoices, statements or payment links (FE-04).</li><li>No salon or customer balances. Vaaro never holds money (FE-06).</li><li>No offers or discounts (FE-09).</li><li>GST on a future fee is still open (FE-05).</li></ul></section>
    </div>
  );
}
