import { requireCapability } from "../../../src/auth/session";
import { serverClient } from "../../../src/supabase/server";
import { AdminError, listAdmins, type AdminAccountRow } from "../../../src/admin-client";
import { StepUpGate } from "../../../src/admins/StepUpGate";
import { AdminsTool } from "../../../src/admins/AdminsTool";
import { admins } from "../../../src/strings/admins";

// Super admin only (admin_manage). The database refuses every other role and a stale second factor regardless. rule: TE-19
export default async function Admins() {
  const me = await requireCapability(["admin_manage"]);
  let rows: AdminAccountRow[] | null = null;
  try {
    rows = await listAdmins(await serverClient());
  } catch (e) {
    if (!(e instanceof AdminError && e.code === "needs_stepup")) throw e; // stale second factor: ask for a code instead of failing
  }
  return (
    <>
      <h1>{admins.title}</h1>
      <p className="muted">{admins.help}</p>
      {rows ? <AdminsTool rows={rows} selfId={me.id} /> : <StepUpGate />}
    </>
  );
}
