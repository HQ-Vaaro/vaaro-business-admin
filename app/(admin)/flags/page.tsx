import { requireAdmin } from "../../../src/auth/session";
import { flagManifest } from "../../../src/flags/manifest";
import { ops } from "../../../src/strings/ops";

const f = ops.flags;

// Read-only view of tech/feature-flags.json (TE-11, ADM-07): no toggle, no table.
export default async function Flags() {
  await requireAdmin();
  const flags = flagManifest.flags;
  return (
    <>
      <h1>{f.title}</h1>
      <p className="muted">{f.help}</p>
      {flags.length === 0 ? (
        <p role="status">{f.empty}</p>
      ) : (
        <table>
          <caption className="sr-only">{f.title}</caption>
          <thead>
            <tr>{Object.values(f.cols).map((h) => <th key={h} scope="col">{h}</th>)}</tr>
          </thead>
          <tbody>
            {flags.map((x) => (
              <tr key={x.key}>
                <th scope="row">{x.key}</th><td>{x.description}</td><td>{x.owner}</td><td>{x.reviewRef}</td>
                <td>{x.introduced}</td><td>{x.removeBy}</td><td>{x.default ? f.on : f.off}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
