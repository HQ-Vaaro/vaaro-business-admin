import Link from "next/link";
import { requireAdmin } from "../../../src/auth/session";
import { serverClient } from "../../../src/supabase/server";
import { settingsList } from "../../../src/admin-client";
import { formatIst } from "../../../src/queue/format";
import { formatValue, groupRows, readOnlyReason } from "../../../src/settings/logic";
import { SettingEditor } from "../../../src/settings/SettingEditor";
import { settings as t } from "../../../src/strings/settings";
import "../../../src/settings/settings.css";

// Every admin role may look; the database lists only what the role may see (admin_* keys: super admin only) and refuses edits it does not allow.
export default async function SettingsPage() {
  await requireAdmin();
  const groups = groupRows(await settingsList(await serverClient()));
  return (
    <div className="settings">
      <h1>{t.title}</h1>
      <p>{t.intro}</p>
      {groups.length === 0 && <p role="status">{t.empty}</p>}
      {groups.map(([area, rows]) => (
        <section key={area} aria-labelledby={`h-${area.replace(/\W+/g, "-")}`}>
          <h2 id={`h-${area.replace(/\W+/g, "-")}`}>{area}</h2>
          <table>
            <caption className="sr-only">{t.caption(area)}</caption>
            <thead>
              <tr>
                <th scope="col">{t.cols.rule}</th><th scope="col">{t.cols.setting}</th><th scope="col">{t.cols.value}</th>
                <th scope="col">{t.cols.launch}</th><th scope="col">{t.cols.changed}</th><th scope="col">{t.cols.action}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key}>
                  <td>{r.rule_id === "pending" ? t.rulePending : r.rule_id}</td>
                  <th scope="row">{r.label}</th>
                  <td>{formatValue(r, r.value)}</td>
                  <td>{formatValue(r, r.launch_value)}</td>
                  <td>{r.last_changed_at ? t.changedBy(r.last_changed_by, formatIst(r.last_changed_at)) : t.neverChanged}</td>
                  <td>
                    <div className="row-actions">
                      {r.can_edit ? <SettingEditor row={r} /> : <span>{t.readOnly}: {readOnlyReason(r)}</span>}
                      <Link href={`/settings/${encodeURIComponent(r.key)}`} aria-label={t.historyLabel(r.label)}>{t.history}</Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
