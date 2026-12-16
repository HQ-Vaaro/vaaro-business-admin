import type { ReactNode } from "react";
import Link from "next/link";
import { requireAdmin } from "../../src/auth/session";
import { visibleNav } from "../../src/nav";
import { shell } from "../../src/strings/shell";
import { Nav } from "../../src/auth/Nav";
import { SideMenu } from "../../src/auth/SideMenu";
import { SignOut } from "../../src/auth/SignOut";
import { CommandMenu } from "../../src/shell/CommandMenu";
import { Crumb } from "../../src/shell/Crumb";
import { OfflineGate } from "../../src/shell/OfflineGate";
import { Icon, Mark } from "../../src/ui/icons";

const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
const istTime = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).toUpperCase();

/** Shell of the approved Admin v2 design (TE-21, lib-admin-shell.js sidebar + topbar): 232 px sidebar, 52 px top bar with the dashed tear line and side notches. */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const me = await requireAdmin();
  const name = me.name ?? "Admin";
  const nav = visibleNav(me.capabilities).map(({ href, label, group, icon }) => ({ href, label, group, icon: <Icon name={icon} size={17} /> }));
  // rule: PR-20 step-up window; the database decides fresh_mfa_until from admin_stepup_minutes, the bar only shows it
  const fresh = me.fresh_mfa_until && Date.parse(me.fresh_mfa_until) > Date.now() ? istTime(me.fresh_mfa_until) : null;
  const env = process.env.NEXT_PUBLIC_APP_ENV; // only NEXT_PUBLIC values are read here (SEC-12)
  return (
    <div className="shell">
      <aside className="side">
        <Link href="/" className="brand" title="Dashboard">
          <Mark size={26} /><span className="brand-word">vaaro</span><span className="brand-tag">Admin</span>
        </Link>
        <SideMenu>
          <div className="side-scroll"><Nav items={nav} /></div>
          <div className="side-foot">
            <span className="av" aria-hidden="true">{initials(name)}</span>
            <div className="who"><span className="strong">{name}</span><Link href="/change-password" className="ul">{shell.password.link}</Link></div>
            <SignOut><Icon name="logout" size={16} /></SignOut>
          </div>
        </SideMenu>
      </aside>
      <div className="col">
        <header className="bar">
          <Crumb items={nav} />
          <CommandMenu items={nav} />
          <div className="bar-r">
            {env && <span className="tchip wait">{env}</span>}
            {fresh && <span className="tchip go" role="status"><Icon name="shield" size={14} sw={2} /><span className="su-long">Step-up valid </span>until {fresh}</span>}
            {/* rule: FE-10 rewards layer is off in the pilot. shortcut: no rewards_enabled settings row yet (BACKEND-NEEDS N-13); read it once it exists. */}
            <span className="tchip line">Pilot mode</span>
            <span className="tchip">{shell.roles[me.role] ?? me.role}</span>
            {/* Bell count source is not decided (BACKEND-NEEDS N-12): it opens what needs you on the dashboard. */}
            <Link href="/#needs-you" className="bell" aria-label="Notifications: what needs you"><Icon name="bell" size={17} /></Link>
          </div>
        </header>
        <main id="main"><OfflineGate>{children}</OfflineGate></main>
      </div>
    </div>
  );
}
