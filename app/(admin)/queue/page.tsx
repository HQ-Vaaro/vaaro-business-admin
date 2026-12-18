import { Suspense } from "react";
import Link from "next/link";
import { requireCapability } from "../../../src/auth/session";
import { serverClient } from "../../../src/supabase/server";
import { reviewQueue, settingsList } from "../../../src/admin-client";
import { cleanCursor, nextCursor, PAGE_SIZE } from "../../../src/queue/format";
import { NextFree } from "../../../src/queue/NextFree";
import { QueueTable } from "../../../src/queue/QueueTable";
import { Refresher } from "../../../src/queue/Refresher";
import { list as t } from "../../../src/strings/approvals";
import { Icon } from "../../../src/ui/icons";

/** A-018 queue, A-019 loading, A-020 empty, A-021 error (approved Admin v2 design, TE-21). Oldest first, keyset by submitted_at;
 *  Overdue and the lock holder come from the database (ONB-14, PR-28). */
export default async function Queue({ searchParams }: { searchParams: Promise<{ after?: string }> }) {
  const me = await requireCapability(["salon_review"]);
  const after = cleanCursor((await searchParams).after);
  const c = await serverClient();
  // rule: PR-06 approval target in working days (approval_sla_working_days); unknown → the sentence leaves it out
  const sla = Number((await settingsList(c).catch(() => []))?.find((s) => s.key === "approval_sla_working_days")?.value ?? NaN);
  const target = Number.isFinite(sla) ? `${sla} working day${sla === 1 ? "" : "s"}` : null;
  return (
    <div className="stack">
      <div className="ph">
        <div><h1>{t.title}</h1><p className="sub">{t.sub(target)}</p></div>
        <NextFree />
      </div>
      <Suspense key={after ?? ""} fallback={<Loading />}>
        <Rows after={after} target={target} history={me.capabilities.includes("audit_view")} />
      </Suspense>
    </div>
  );
}

async function Rows({ after, target, history }: { after: string | null; target: string | null; history: boolean }) {
  const rows = await reviewQueue(await serverClient(), { after, limit: PAGE_SIZE }).catch(() => null);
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
      <QueueTable rows={rows} target={target}
        icons={{ clock: i("clock"), alert: i("alert", 13), repeat: i("repeat", 13), doc: i("file"), eye: i("eye"), chev: i("chevR", 16), search: i("search", 16), plus: i("plus"), x: i("close", 12) }} />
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
