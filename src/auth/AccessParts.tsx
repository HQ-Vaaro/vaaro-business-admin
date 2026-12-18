import { shell } from "../strings/shell";

// Small parts of the access card, safe to use from client components: inline paths only, no icon map in the bundle (TE-06).
const svg = (d: string, size = 18, sw = 2) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const PATHS = {
  lock: "M6 11h12a1 1 0 0 1 1 1v7.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V12a1 1 0 0 1 1-1zM8 11V8a4 4 0 0 1 8 0v3",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5.5l3.5 2",
  check: "M4.5 12.5l5 5L19.5 7",
  alert: "M12 4l9 16H3zM12 10v4.5M12 17.2v.1",
  arrow: "M4.5 12h15M13 5.5l6.5 6.5-6.5 6.5",
};
export const AccessIcon = ({ name, size, sw }: { name: keyof typeof PATHS; size?: number; sw?: number }) => svg(PATHS[name], size, sw);

/** Two-step indicator: step 1 shows a green tick once the password step passed. */
export function Steps({ at }: { at: 1 | 2 }) {
  return (
    <ol className="steps" aria-label="Sign-in steps">
      <li className={at === 1 ? "on" : "done"} aria-current={at === 1 ? "step" : undefined}>
        <span className="steps-n">{at === 1 ? "1" : svg(PATHS.check, 12, 3)}</span>{shell.access.step1}{at === 2 && <span className="sr-only"> (done)</span>}
      </li>
      <li aria-hidden="true" className="steps-line" />
      <li className={at === 2 ? "on" : ""} aria-current={at === 2 ? "step" : undefined}><span className="steps-n">2</span>{shell.access.step2}</li>
    </ol>
  );
}

/** Card head: optional tinted icon, the one title (h1), a quiet line. */
export function CardHead({ title, sub, icon, tone }: { title: string; sub?: string; icon?: "lock" | "clock"; tone?: "red" | "grey" }) {
  return (
    <>
      {icon && <span className={`card-ic ${tone ?? "grey"}`}>{svg(PATHS[icon])}</span>}
      <div className="card-head"><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
    </>
  );
}
