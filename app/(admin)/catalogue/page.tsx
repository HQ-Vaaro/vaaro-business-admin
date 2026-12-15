import Link from "next/link";
import { requireAdmin } from "../../../src/auth/session";
import { serverClient } from "../../../src/supabase/server";
import { citiesList } from "../../../src/admin-client";
import { COMMON_SERVICES } from "../../../src/catalogue";
import { PageHead } from "../../../src/ui";

// Read-only view. Adding services or renaming without a release is founder question 12, so no edit control exists yet.
export default async function Catalogue() {
  await requireAdmin();
  const rows = await citiesList(await serverClient()).catch(() => []);
  const cities = rows.filter((r) => r.kind === "city");
  return (
    <div className="stack">
      <PageHead title="Services catalogue" sub="Names in three languages (BR-06)" />
      <p className="note"><b>Where this comes from.</b> The eight common services are fixed in the partner app. Prices and times are suggestions each salon owner edits. Gujarati and Hindi names are drafts for a native speaker to check.</p>
      <section className="card" aria-labelledby="k1"><h2 id="k1">Common services, suggested at salon sign-up</h2>
        <div className="tw"><table><thead><tr><th scope="col">English</th><th scope="col">ગુજરાતી</th><th scope="col">हिन्दी</th><th scope="col" className="num">Suggested price</th><th scope="col" className="num">Minutes</th><th scope="col">Key</th></tr></thead>
          <tbody>{COMMON_SERVICES.map((s) => (
            <tr key={s.id}><th scope="row">{s.en}</th><td className="guj-cell" lang="gu">{s.gu}</td><td className="guj-cell" lang="hi">{s.hi}</td><td className="num">₹{s.rupees.toLocaleString("en-IN")}</td><td className="num">{s.mins}</td><td className="lbl">{s.id}</td></tr>
          ))}</tbody></table></div>
      </section>
      <section className="card" aria-labelledby="k2"><h2 id="k2">Cities</h2>
        <div className="tw"><table><thead><tr><th scope="col">City</th><th scope="col">Status</th><th scope="col" className="num">Live salons</th></tr></thead>
          <tbody>{cities.map((c) => <tr key={c.id}><th scope="row">{c.name}</th><td><span className={c.active ? "chip ok" : "chip mute"}>{c.active ? "Live" : "Inactive"}</span></td><td className="num">{c.salons}</td></tr>)}</tbody></table></div>
        <p className="lbl"><Link href="/cities" className="ul">Manage cities and areas</Link></p>
      </section>
    </div>
  );
}
