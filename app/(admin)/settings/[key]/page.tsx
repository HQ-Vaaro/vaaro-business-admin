import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "../../../../src/auth/session";
import { serverClient } from "../../../../src/supabase/server";
import { settingHistory, settingsList } from "../../../../src/admin-client";
import { formatIst } from "../../../../src/queue/format";
import { formatValue, readOnlyReason } from "../../../../src/settings/logic";
import { RollbackButton } from "../../../../src/settings/RollbackButton";
import { historyPage as t } from "../../../../src/strings/settings";
import "../../../../src/settings/settings.css";

const PAGE = 25;

export default async function SettingHistory({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<{ after?: string }> }) {
  await requireAdmin();
  const { key } = await params;
  const after = Number((await searchParams).after);
  const sb = await serverClient();
  // The list is already filtered by role, so a hidden or unknown key is "not found" here too.
  const row = (await settingsList(sb)).find((r) => r.key === key);
  if (!row) notFound();
  const fetched = await settingHistory(sb, key, { after: Number.isInteger(after) && after > 0 ? after : null, limit: PAGE + 1 });
  const rows = fetched.slice(0, PAGE);
  return (
    <div className="settings">
      <p><Link href="/settings">{t.back}</Link></p>
      <h1>{t.title(row.label)}</h1>
      <p>{t.current(formatValue(row, row.value))}{!row.can_edit && <> · {readOnlyReason(row)}</>}</p>
      {rows.length === 0 ? (
        <p role="status">{t.empty}</p>
      ) : (
        <table>
          <caption className="sr-only">{t.caption}</caption>
          <thead>
            <tr>
              <th scope="col">{t.cols.when}</th><th scope="col">{t.cols.who}</th><th scope="col">{t.cols.change}</th>
              <th scope="col">{t.cols.why}</th>{row.can_edit && <th scope="col">{t.cols.action}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((h) => {
              const [o, n] = [formatValue(row, h.old_value), formatValue(row, h.new_value)];
              return (
                <tr key={h.id}>
                  <td><time dateTime={h.changed_at}>{formatIst(h.changed_at)}</time></td>
                  <td>{h.changed_by_name ?? t.unknownWho}</td>
                  <td>{t.change(o, n)}</td>
                  <td>{h.reason}</td>
                  {row.can_edit && <td>{JSON.stringify(h.old_value) !== JSON.stringify(row.value) && <RollbackButton historyId={h.id} oldText={o} />}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {fetched.length > PAGE && <p><Link href={`/settings/${encodeURIComponent(key)}?after=${rows[rows.length - 1]!.id}`} rel="next">{t.older}</Link></p>}
    </div>
  );
}
