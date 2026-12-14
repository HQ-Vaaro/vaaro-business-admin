import Link from "next/link";
import { requireCapability } from "../../../src/auth/session";
import { serverClient } from "../../../src/supabase/server";
import { auditLog, auditVerify, AdminError, type AuditRow } from "../../../src/admin-client";
import { actionWords, formatIst, istWeekStart, pageHref, PAGE_SIZE, parseParams, targetHref, toAuditFilter } from "../../../src/audit/query";
import { audit as t } from "../../../src/strings/audit";
import { shell } from "../../../src/strings/shell";
import "../../../src/audit/audit.css";

const failure = (e: unknown) => t.errors[e instanceof AdminError ? e.code : "default"] ?? t.errors.default;

export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireCapability(["audit_view"]); // super admin only; the database refuses anyone else too
  const { filters, cursors, warnings } = parseParams(await searchParams);
  const sb = await serverClient();
  const [log, chain] = await Promise.allSettled([auditLog(sb, toAuditFilter(filters, cursors)), auditVerify(sb)]);

  const fetched: AuditRow[] = log.status === "fulfilled" ? log.value : [];
  const rows = fetched.slice(0, PAGE_SIZE);
  const hasNext = fetched.length > PAGE_SIZE;
  const quick = pageHref({ actor: "", action: "phone_revealed", target: "", from: istWeekStart(Date.now()), to: "" }, []);
  const actions = Object.keys(t.actions);
  if (filters.action && !actions.includes(filters.action)) actions.push(filters.action);

  return (
    <div className="audit">
      <h1>{t.title}</h1>
      <p>{t.intro}</p>

      {chain.status === "fulfilled" ? (
        chain.value.ok ? (
          <p className="banner" role="status">{t.chain.ok(formatIst(Date.now()))}</p>
        ) : (
          <p className="banner bad" role="alert">{t.chain.broken(chain.value.broken_at ?? 0)}</p>
        )
      ) : (
        <p className="banner err" role="alert">{t.chain.unavailable}</p>
      )}

      {warnings.map((w) => <p key={w} className="err" role="alert">{t.filters[w]}</p>)}

      <form method="get" action="/audit">
        <fieldset>
          <legend>{t.filters.legend}</legend>
          <div>
            <label htmlFor="f-actor">{t.filters.actor}</label>
            <input id="f-actor" name="actor" defaultValue={filters.actor} aria-describedby="f-actor-help" autoComplete="off" />
            <small id="f-actor-help">{t.filters.actorHelp}</small>
          </div>
          <div>
            <label htmlFor="f-action">{t.filters.action}</label>
            <select id="f-action" name="action" defaultValue={filters.action}>
              <option value="">{t.filters.anyAction}</option>
              {actions.map((a) => <option key={a} value={a}>{actionWords(a)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="f-target">{t.filters.target}</label>
            <select id="f-target" name="target" defaultValue={filters.target}>
              <option value="">{t.filters.anyTarget}</option>
              {Object.entries(t.targets).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="f-from">{t.filters.from}</label>
            <input id="f-from" name="from" type="date" defaultValue={filters.from} />
          </div>
          <div>
            <label htmlFor="f-to">{t.filters.to}</label>
            <input id="f-to" name="to" type="date" defaultValue={filters.to} />
          </div>
        </fieldset>
        <div className="row-actions">
          <button type="submit">{t.filters.apply}</button>
          <Link href="/audit">{t.filters.clear}</Link>
          <span>{t.filters.quick}:</span>
          <Link href={quick}>{t.filters.reveals}</Link>
        </div>
      </form>

      {log.status === "rejected" ? (
        <p className="err" role="alert">{failure(log.reason)} <Link href={pageHref(filters, cursors)}>{t.retry}</Link></p>
      ) : rows.length === 0 ? (
        <p>{t.empty}</p>
      ) : (
        <table>
          <caption>{t.table.caption}</caption>
          <thead>
            <tr>
              <th scope="col">{t.table.time}</th><th scope="col">{t.table.actor}</th><th scope="col">{t.table.action}</th>
              <th scope="col">{t.table.target}</th><th scope="col">{t.table.reason}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const href = targetHref(r.target_table, r.target_id, r.action);
              const label = [t.targets[r.target_table ?? ""] ?? r.target_table, r.target_id].filter(Boolean).join(" ");
              return (
                <tr key={r.id}>
                  <td><time dateTime={r.created_at}>{formatIst(r.created_at)}</time></td>
                  <td>
                    {r.actor_id ? <Link href={pageHref({ ...filters, actor: r.actor_id }, [])}>{r.actor_name ?? t.noActor}</Link> : t.noActor}
                    {r.actor_role ? <><br />{shell.roles[r.actor_role] ?? r.actor_role}</> : null}
                  </td>
                  <td>{actionWords(r.action)}</td>
                  <td>{href ? <Link href={href}>{label}</Link> : label || t.noTarget}</td>
                  <td>{r.reason ?? t.noReason}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <nav className="pager" aria-label={t.paging}>
        {cursors.length ? <Link href={pageHref(filters, cursors.slice(0, -1))} rel="prev">{t.previous}</Link> : <span />}
        {hasNext ? <Link href={pageHref(filters, [...cursors, rows[rows.length - 1]!.id])} rel="next">{t.next}</Link> : <span />}
      </nav>
    </div>
  );
}
