"use client";
import { useState } from "react";
import {
  ADMIN_ROLES, createAdminUser, deactivateAdmin, reactivateAdmin, resetAdminPassword, revokeInvite, setAdminRole,
  type AdminAccountRow, type AdminRole,
} from "../admin-client";
import { browserClient } from "../supabase/browser";
import { useReasonAction } from "../ops/useReasonAction";
import { admins } from "../strings/admins";
import { SecretDialog } from "./SecretDialog";

const hint = { hint: admins.reasonHint };
const day = (iso: string) => iso.slice(0, 10);

/** Account list and controls (super admin; the database refuses anyone else). A temporary password is component state only. rule: TE-19 */
export function AdminsTool({ rows, selfId }: { rows: AdminAccountRow[]; selfId: string }) {
  const { start, ui } = useReasonAction();
  const [secret, setSecret] = useState<{ title: string; password: string } | null>(null);
  const [pick, setPick] = useState<Record<string, AdminRole>>({});

  function create(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    const email = String(f.get("email") ?? "").trim().toLowerCase(), role = String(f.get("role")) as AdminRole;
    if (!email) return;
    start({
      spec: { ...admins.createDialog(email, admins.roles[role] ?? role), reason: hint },
      act: async (reason) => {
        const r = await createAdminUser(browserClient(), { email, role, reason });
        setSecret({ title: admins.secret.createdTitle(r.email), password: r.temporary_password });
      },
    });
  }
  return (
    <>
      {ui}
      {secret && <SecretDialog title={secret.title} password={secret.password} onClose={() => setSecret(null)} />}
      <table>
        <caption className="sr-only">{admins.title}</caption>
        <thead>
          <tr>
            {(["email", "name", "role", "status", "created", "action"] as const).map((k) => <th key={k} scope="col">{admins.cols[k]}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={6}>{admins.empty}</td></tr>}
          {rows.map((r) => {
            const key = r.id ?? `invite:${r.email}`, self = r.id === selfId, who = r.email;
            const chosen = pick[key] ?? (r.role as AdminRole);
            return (
              <tr key={key}>
                <th scope="row">{r.email}{self && <> <span className="muted">{admins.you}</span></>}</th>
                <td>{r.full_name ?? ""}</td>
                <td>{admins.roles[r.role] ?? r.role}</td>
                <td>{r.status === "disabled" ? <span className="badge badge-bad">{admins.statuses.disabled}</span> : admins.statuses[r.status] ?? r.status}</td>
                <td>{day(r.created_at)}</td>
                <td>
                  {r.status === "invited" && (
                    <button type="button" className="plain" onClick={() => start({ spec: { ...admins.revokeDialog(who), reason: hint, danger: true }, act: async (why) => { await revokeInvite(browserClient(), r.email, why); } })}>
                      {admins.revoke}<span className="sr-only"> {who}</span>
                    </button>
                  )}
                  {r.id && !self && r.status === "disabled" && (
                    <button type="button" className="plain" onClick={() => start({ spec: { ...admins.reactivateDialog(who), reason: hint }, act: async (why) => { await reactivateAdmin(browserClient(), r.id!, why); } })}>
                      {admins.reactivate}<span className="sr-only"> {who}</span>
                    </button>
                  )}
                  {r.id && !self && r.status === "active" && (
                    <>
                      <select aria-label={admins.roleLabel(who)} value={chosen} onChange={(e) => setPick({ ...pick, [key]: e.target.value as AdminRole })}>
                        {ADMIN_ROLES.map((x) => <option key={x} value={x}>{admins.roles[x]}</option>)}
                      </select>{" "}
                      <button type="button" className="plain" disabled={chosen === r.role}
                        onClick={() => start({ spec: { ...admins.roleDialog(who, admins.roles[chosen] ?? chosen), reason: hint }, act: async (why) => { await setAdminRole(browserClient(), r.id!, chosen, why); } })}>
                        {admins.changeRole}<span className="sr-only"> {who}</span>
                      </button>{" "}
                      <button type="button" className="plain" onClick={() => start({
                        spec: { ...admins.resetDialog(who), reason: hint },
                        act: async (why) => {
                          const x = await resetAdminPassword(browserClient(), r.id!, why);
                          setSecret({ title: admins.secret.resetTitle(who), password: x.temporary_password });
                        },
                      })}>{admins.reset}<span className="sr-only"> {who}</span></button>{" "}
                      <button type="button" className="plain" onClick={() => start({ spec: { ...admins.deactivateDialog(who), reason: hint, danger: true }, act: async (why) => { await deactivateAdmin(browserClient(), r.id!, why); } })}>
                        {admins.deactivate}<span className="sr-only"> {who}</span>
                      </button>
                    </>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <section aria-labelledby="admin-create-h" className="panel">
        <h2 id="admin-create-h">{admins.create.title}</h2>
        <form onSubmit={create}>
          <label htmlFor="admin-email">{admins.create.email}</label>
          <input id="admin-email" name="email" type="email" className="plainin" maxLength={254} required autoComplete="off" />
          <label htmlFor="admin-role">{admins.create.role}</label>
          <select id="admin-role" name="role" defaultValue="ops">
            {ADMIN_ROLES.map((x) => <option key={x} value={x}>{admins.roles[x]}</option>)}
          </select>
          <p><button type="submit">{admins.create.submit}</button></p>
        </form>
      </section>
    </>
  );
}
