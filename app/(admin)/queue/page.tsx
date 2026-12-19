import { Suspense } from "react";
import Link from "next/link";
import { requireCapability } from "../../../src/auth/session";
import { serverClient } from "../../../src/supabase/server";
import { reviewQueue, savedViews, settingsList } from "../../../src/admin-client";
import { cleanCursor, nextCursor, PAGE_SIZE } from "../../../src/queue/format";
import { filterFromParams, type QueueFilter } from "../../../src/queue/list";
import { NextFree } from "../../../src/queue/NextFree";
import { QueueTable } from "../../../src/queue/QueueTable";
import { Refresher } from "../../../src/queue/Refresher";
import { list as t } from "../../../src/strings/approvals";
import { Icon } from "../../../src/ui/icons";

/** A-018 queue, A-019 loading, A-020 empty, A-021 error (approved Admin v2 design, TE-21). Oldest first, keyset by submitted_at;
 *  Overdue and the lock holder come from the database (ONB-14, PR-28). */
export default async function Queue({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await requireCapability(["salon_review"]);
  const sp = await searchParams;
  const after = cleanCursor(sp.after);
  const c = await serverClient();
  const settings = (await settingsList(c).catch(() => [])) ?? [];
  const num = (key: string) => { const v = Number(settings.find((s) => s.key === key)?.value ?? NaN); return Number.isFinite(v) ? v : null; };
  const sla = num("approval_sla_working_days"); // rule: PR-06 approval target in working days; unknown → the sentence leaves it out
  const target = sla != null ? `${sla} working day${sla === 1 ? "" : "s"}` : null;
  const soon = num("review_due_soon_hours"); // rule: PR-28 Due soon
  const filter = filterFromParams(new URLSearchParams(Object.entries(sp).filter((e): e is [string, string] => typeof e[1] === "string")));
  return (
    <div className="stack">
      <div className="ph">
        <div><h1>{t.title}</h1><p className="sub">{t.sub(target)}</p></div>
        <NextFree />
      </div>
      <Suspense key={after ?? ""} fallback={<Loading />}>
        <Rows after={after} target={target} soon={soon} me={me.id} filter={filter} history={me.capabilities.includes("audit_view")} />
      </Suspense>
    </div>
  );
}

async function Rows({ after, target, soon, me, filter, history }: {
  after: string | null; target: string | null; soon: number | null; me: string; filter: QueueFilter; history: boolean;
}) {
  const c = await serverClient();
  const [rows, views] = await Promise.all([reviewQueue(c, { after, limit: PAGE_SIZE }).catch(() => null), savedViews(c, "queue").catch(() => [])]);
  if (!rows) {
    return (
      <section className="pnl state" role="alert">
        <Icon name="wifiOff" size={22} /><h2>{t.errorTitle}</h2><p>{t.errorBody}</p><Refresher label={t.retry} />
      </section>
    );
  }
  if (rows.length === 0 && !after) {
    return (
      <section className="pnl state">
        <Icon name="inbox" size={22} /><h2>{t.emptyTitle}</h2><p>{t.emptyBody}</p>
        {history && <Link className="btn" href="/audit?action=salon_approved"><Icon name="history" size={16} />{t.history}</Link>}
        {/* TODO(design A-020): "Copy sign-up link" needs the partner sign-up URL as a setting; ask the lead before adding it. */}
      </section>
    );
  }
  const more = nextCursor(rows);
  const i = (name: Parameters<typeof Icon>[0]["name"], size = 14) => <Icon name={name} size={size} />;
  return (
    <>
      <QueueTable rows={rows} me={me} initial={filter} target={target} soon={soon} views={views}
        icons={{ filter: i("filter"), hourglass: i("hourglass", 13), clock: i("clock"), alert: i("alert", 13), repeat: i("repeat", 13), doc: i("file"), eye: i("eye"), chev: i("chevR", 16), search: i("search", 16), plus: i("plus"), x: i("close", 12) }} />
      {more && <p><Link href={`/queue?after=${encodeURIComponent(more)}`} className="btn">{t.more}</Link></p>}
    </>
  );
}

/** A-019: the same columns while the list loads; Review next free still works (it asks the database itself). */
function Loading() {
  return (
    <div className="tw qtable" aria-busy="true">
      <p role="status" className="sr-only">{t.loading}</p>
      <table aria-hidden="true">
        <thead><tr>{Object.values(t.cols).map((c) => <th key={c}>{c}</th>)}<th /></tr></thead>
        <tbody>{[0, 1, 2, 3, 4].map((r) => <tr key={r}>{[0, 1, 2, 3, 4, 5, 6].map((c) => <td key={c}><span className="skel" /></td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
