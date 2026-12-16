"use client";
import { useState } from "react";
import { againstPlan, chartScale } from "./week";

export type WeekPoint = { week: string; active: number | null; plan: number | null; last?: boolean };

// Geometry of the approved chart (A-011): 640 x 290 viewBox, baseline at y 244, plot from x 30, one 61 px slot per week, 34 px bars.
const W = 640, BASE = 244, TOP = 14, X0 = 30, SLOT = 61, BAR = 34;
const ICON = { chart: "M4 20V9M10 20V4M16 20v-7M22 20H2", list: "M9 6h11M9 12h11M9 18h11M4.5 6h.1M4.5 12h.1M4.5 18h.1" };
const svg = (d: string) => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d={d} /></svg>;

/** A-011 chart and A-012 the same numbers as a table (WCAG 1.1.1, 1.4.1). Weeks after the last full week carry only the planned pace. */
export function WeeklyChart({ weeks }: { weeks: WeekPoint[] }) {
  const [table, setTable] = useState(false);
  const { max, ticks } = chartScale(weeks.flatMap((w) => [w.active ?? 0, w.plan ?? 0]));
  const y = (v: number) => BASE - ((BASE - TOP) * v) / max;
  const x = (i: number) => X0 + 30.5 + i * SLOT;
  const plan = weeks.map((w, i) => (w.plan == null ? null : [x(i), y(w.plan)] as const)).filter((p) => p !== null);
  const said = weeks.filter((w) => w.active != null).map((w) => `${w.week} ${w.active}`).join(", ");
  const saidPlan = weeks.filter((w) => w.plan != null).map((w) => `${w.week} ${w.plan}`).join(", ");
  return (
    <>
      <div className="legend-row">
        <span><i className="sw dark" />Active</span><span><i className="sw go" />Last full week</span><span><i className="sw dash" />Planned pace</span>
        <span role="group" aria-label="Show as" className="seg">
          <button type="button" aria-pressed={!table} onClick={() => setTable(false)}>{svg(ICON.chart)}Chart</button>
          <button type="button" aria-pressed={table} onClick={() => setTable(true)}>{svg(ICON.list)}View as table</button>
        </span>
      </div>
      {table ? (
        <div className="tw">
          <table aria-label="Weekly active salons and planned pace">
            <thead><tr><th scope="col" style={{ width: "30%" }}>Week starting</th><th scope="col" className="num">Active salons</th><th scope="col" className="num">Planned pace</th><th scope="col" className="num">Against plan</th></tr></thead>
            <tbody>{weeks.map((w) => (
              <tr key={w.week}><td>{w.week}</td><td className="num">{w.active ?? "–"}</td><td className="num">{w.plan ?? "–"}</td><td className="num">{w.active == null ? "–" : againstPlan(w.active, w.plan)}</td></tr>
            ))}</tbody>
          </table>
        </div>
      ) : (
        <svg width="100%" viewBox={`0 0 ${W} 290`} role="img" aria-label={`Weekly active salons by week starting: ${said}. Planned pace: ${saidPlan}. A table version is one click away.`}>
          {ticks.map((t) => (
            <g key={t}><line x1={X0} x2={W} y1={y(t)} y2={y(t)} stroke="#E2E0DA" /><text x="22" y={y(t) + 4} textAnchor="end" fontSize="12" fill="#5C5C5C">{t}</text></g>
          ))}
          {weeks.map((w, i) => (
            <g key={w.week}>
              {w.active != null && w.active > 0 && <rect x={x(i) - BAR / 2} y={y(w.active)} width={BAR} height={BASE - y(w.active)} rx="4" fill={w.last ? "#16794A" : "#111111"} />}
              <text x={x(i)} y="266" textAnchor="middle" fontSize="12" fill="#5C5C5C">{w.week}</text>
            </g>
          ))}
          {plan.length > 1 && <polyline points={plan.map((p) => p.join(",")).join(" ")} fill="none" stroke="#8A5000" strokeWidth="2" strokeDasharray="5 4" />}
          {plan.map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="3.5" fill="#fff" stroke="#8A5000" strokeWidth="2" />)}
        </svg>
      )}
    </>
  );
}
