import type { ReactNode } from "react";
import Link from "next/link";
import { requireAdmin } from "../../src/auth/session";
import { minutesLeft } from "../../src/auth/gate";
import { visibleNav } from "../../src/nav";
import { shell } from "../../src/strings/shell";
import { Nav } from "../../src/auth/Nav";
import { SideMenu } from "../../src/auth/SideMenu";
import { SignOut } from "../../src/auth/SignOut";

const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const me = await requireAdmin();
  const mins = minutesLeft(me.fresh_mfa_until, Date.now());
  const name = me.name ?? "Admin";
  // Environment chip: only NEXT_PUBLIC values are read here (SEC-12).
  const env = process.env.NEXT_PUBLIC_APP_ENV;
  return (
    <div className="shell">
      <aside className="side">
        <Link href="/" className="brand" aria-label={`${shell.brand}, dashboard`}>{shell.brand}</Link>
        <SideMenu>
        <Nav items={visibleNav(me.capabilities).map(({ href, label, group, icon }) => ({ href, label, group, icon, badge: href === "/revenue" ? "Off" : undefined }))} />
        <div className="side-foot">
          <div className="who"><span className="av round" aria-hidden="true">{initials(name)}</span><div><div className="strong">{name}</div><div className="lbl">{shell.roles[me.role] ?? me.role}</div></div></div>
          <div className="chips">
            {env && <span className="chip warn nd">{env}</span>}
            <span className={mins === null ? "chip mute nd" : "chip ok nd"}>{mins === null ? shell.bar.mfaStale : shell.bar.mfaFresh(mins)}</span>
          </div>
          <Link href="/change-password" className="lbl ul">{shell.password.link}</Link>
          <SignOut />
        </div>
        </SideMenu>
      </aside>
      <div className="col">
        <header className="bar">
          <p className="lbl">All times IST</p>
          <div className="bar-r"><span className="chip mute nd">Rajkot</span></div>
        </header>
        <main id="main">{children}</main>
      </div>
    </div>
  );
}
