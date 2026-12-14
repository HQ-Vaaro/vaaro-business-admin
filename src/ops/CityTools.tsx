"use client";
import { useState } from "react";
import { addCity, assignAreaCity, setCityActive, syncAreas, type CityRow } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { ops } from "../strings/ops";
import { useReasonAction } from "./useReasonAction";

const c = ops.cities;
const hint = { hint: c.reasonHint };

/** Cities and areas with their write controls (ops and super admin; the database refuses anyone else). `canEdit` only hides the controls. */
export function CityTools({ rows, canEdit }: { rows: CityRow[]; canEdit: boolean }) {
  const { start, ui } = useReasonAction();
  const cities = rows.filter((r) => r.kind === "city");
  const areas = rows.filter((r) => r.kind === "area");
  const [pick, setPick] = useState<Record<string, string>>({});
  const cityName = (id: string | null) => cities.find((x) => x.id === id)?.name;

  function add(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    const name = String(f.get("name") ?? "").trim(), state = String(f.get("state") ?? "").trim();
    if (!name || !state) return;
    start({ spec: { title: c.addDialog.title, body: `${name}, ${state}`, confirm: c.addDialog.confirm, reason: { hint: c.addDialog.hint } }, act: async (r) => { await addCity(browserClient(), name, state, r); } });
  }
  return (
    <>
      {ui}
      <h2>{c.citiesH}</h2>
      <table>
        <caption className="sr-only">{c.citiesH}</caption>
        <thead><tr><th scope="col">{c.cols.city}</th><th scope="col">{c.cols.state}</th><th scope="col">{c.cols.status}</th>{canEdit && <th scope="col">{c.cols.action}</th>}</tr></thead>
        <tbody>
          {cities.map((r) => (
            <tr key={r.id}>
              <th scope="row">{r.name}</th><td>{r.state}</td>
              <td>{r.active ? c.active : <span className="badge badge-bad">{c.inactive}</span>}</td>
              {canEdit && (
                <td>
                  <button type="button" className="plain" onClick={() => start({ spec: { ...c.toggleDialog(r.name, !r.active), reason: hint, danger: r.active }, act: async (why) => { await setCityActive(browserClient(), r.id, !r.active, why); } })}>
                    {r.active ? c.deactivate : c.activate}<span className="sr-only"> {r.name}</span>
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {canEdit && (
        <section aria-labelledby="city-add-h" className="panel">
          <h3 id="city-add-h">{c.add.title}</h3>
          <form onSubmit={add}>
            <label htmlFor="city-name">{c.add.name}</label><input id="city-name" name="name" className="plainin" maxLength={80} required />
            <label htmlFor="city-state">{c.add.state}</label><input id="city-state" name="state" className="plainin" maxLength={80} required defaultValue="Gujarat" />
            <p><button type="submit">{c.add.submit}</button></p>
          </form>
        </section>
      )}
      <h2>{c.areasH}</h2>
      {canEdit && (
        <p><button type="button" className="plain" onClick={() => start({ spec: { ...c.syncDialog, reason: hint }, act: async (r) => c.synced(await syncAreas(browserClient(), r)) })}>{c.sync}</button></p>
      )}
      {areas.length === 0 ? <p role="status">{c.empty}</p> : (
        <table>
          <caption className="sr-only">{c.areasH}</caption>
          <thead><tr><th scope="col">{c.cols.area}</th><th scope="col">{c.cols.salons}</th><th scope="col">{c.cols.assigned}</th>{canEdit && <th scope="col">{c.cols.action}</th>}</tr></thead>
          <tbody>
            {areas.map((a) => {
              const chosen = pick[a.id] ?? a.city_id ?? "";
              return (
                <tr key={a.id}>
                  <th scope="row">{a.name}</th><td>{a.salons}</td>
                  <td>{cityName(a.city_id) ?? c.unassigned}</td>
                  {canEdit && (
                    <td>
                      <select aria-label={c.assignLabel(a.name)} value={chosen} onChange={(e) => setPick({ ...pick, [a.id]: e.target.value })}>
                        <option value="" disabled>{c.unassigned}</option>
                        {cities.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                      </select>{" "}
                      <button type="button" className="plain" disabled={!chosen || chosen === a.city_id}
                        onClick={() => start({ spec: { ...c.assignDialog(a.name, cityName(chosen) ?? ""), reason: hint }, act: async (r) => { await assignAreaCity(browserClient(), a.id, chosen, r); } })}>
                        {c.assign}<span className="sr-only"> {a.name}</span>
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}
