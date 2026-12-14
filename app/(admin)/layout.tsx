import type { ReactNode } from "react";
import Link from "next/link";
import { requireAdmin } from "../../src/auth/session";
import { minutesLeft } from "../../src/auth/gate";
import { visibleNav } from "../../src/nav";
import { shell } from "../../src/strings/shell";
import { Nav } from "../../src/auth/Nav";
import { SignOut } from "../../src/auth/SignOut";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const me = await requireAdmin();
  const mins = minutesLeft(me.fresh_mfa_until, Date.now());
  return (
    <div className="shell">
      <header className="bar">
        <strong>{shell.brand}</strong>
        <p>
          {me.name ?? "Admin"} · {shell.roles[me.role] ?? me.role} · {mins === null ? shell.bar.mfaStale : shell.bar.mfaFresh(mins)}
        </p>
        <Link href="/change-password">{shell.password.link}</Link>
        <SignOut />
      </header>
      <aside className="side">
        <Nav items={visibleNav(me.capabilities).map(({ href, label }) => ({ href, label }))} />
      </aside>
      <main>{children}</main>
    </div>
  );
}
