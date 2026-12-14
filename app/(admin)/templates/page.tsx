import { requireAdmin } from "../../../src/auth/session";
import { serverClient } from "../../../src/supabase/server";
import { templatesList } from "../../../src/admin-client";
import { blockedTotal, matrix } from "../../../src/ops/logic";
import { TemplateStatusForm } from "../../../src/ops/TemplateStatusForm";
import { ops } from "../../../src/strings/ops";

const t = ops.templates;
const LANGS = ["gu", "en", "hi"];

// Any admin role may read (the database allows it); only a super admin gets the update form (ADM-06).
export default async function Templates() {
  const me = await requireAdmin();
  const rows = await templatesList(await serverClient());
  const total = blockedTotal(rows);
  return (
    <>
      <h1>{t.title}</h1>
      <p className="muted">{t.help}</p>
      {total > 0 && <p role="status" className="err banner-bad"><strong>{t.blocked(total)}</strong></p>}
      <table>
        <caption className="sr-only">{t.title}</caption>
        <thead>
          <tr>
            <th scope="col">{t.keyCol}</th>
            {LANGS.map((l) => <th key={l} scope="col">{t.langs[l]}</th>)}
            <th scope="col">{t.blockedLabel}</th>
          </tr>
        </thead>
        <tbody>
          {matrix(rows).map((m) => (
            <tr key={m.key}>
              <th scope="row">{m.key}</th>
              {LANGS.map((l) => {
                const s = m.status[l]?.meta_status ?? "draft";
                return <td key={l}>{s === "approved" ? t.statuses[s] : <span className={`badge ${s === "rejected" || s === "paused" ? "badge-bad" : ""}`}>{t.statuses[s]}</span>}</td>;
              })}
              <td>{m.blocked > 0 ? <span className="err">{t.blocked(m.blocked)}</span> : "0"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {me.role === "super_admin" ? <TemplateStatusForm keys={matrix(rows).map((m) => m.key)} /> : <p className="muted">{t.readOnly}</p>}
    </>
  );
}
