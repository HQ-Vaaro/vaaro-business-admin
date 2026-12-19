import type { ReactNode } from "react";
import Link from "next/link";
import { requireAdmin } from "../../src/auth/session";
import { bell, savedViews } from "../../src/admin-client";
import { serverClient } from "../../src/supabase/server";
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
  // rule: PR-29 the bell and the nav badges count only what waits on this admin's role; a failed read shows no count, never a guess
  const counts = await bell(await serverClient()).catch(() => null);
  const BADGE: Record<string, string> = { salon_review: "/queue", flagged_ratings: "/ratings", templates: "/templates", salon_requests: "/salon-requests" }; // salon_requests = New + Opt-out to confirm (migration 127)
  const badge = (href: string) => { const n = counts?.items.find((i) => BADGE[i.kind] === href)?.count; return n ? String(n) : undefined; };
  const views = me.capabilities.includes("salon_review") ? await savedViews(await serverClient(), "queue").catch(() => []) : [];
  const sub = (href: string) => href === "/queue" && views.length ? views.map((v) => ({ href: `/queue?${new URLSearchParams(v.filters)}`, label: v.name })) : undefined;
  const nav = visibleNav(me.capabilities).map(({ href, label, group, icon }) => ({ href, label, group, icon: <Icon name={icon} size={17} />, badge: badge(href), sub: sub(href) }));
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
            <div className="who"><span className="strong">{name}</span><Link href="/preferences" className="ul">{shell.preferences}</Link></div>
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
            {fresh && <span className="tchip go"><Icon name="shield" size={14} sw={2} /><span className="su-long">Step-up valid </span>until {fresh}</span>}
            {!me.rewards_enabled && <span className="tchip line">Pilot mode</span>}{/* rule: FE-10 rewards layer off */}
            <span className="tchip">{shell.roles[me.role] ?? me.role}</span>
            {/* Bell count source is not decided (BACKEND-NEEDS N-12): it opens what needs you on the dashboard. */}
            <Link href="/#needs-you" className="bell" aria-label={counts?.total ? `Notifications: ${counts.total} waiting on you` : "Notifications: what needs you"}>
              <Icon name="bell" size={17} />{counts?.total ? <span className="bell-n" aria-hidden="true">{counts.total > 99 ? "99+" : counts.total}</span> : null}
            </Link>
          </div>
        </header>
        <main id="main"><OfflineGate>{children}</OfflineGate></main>
      </div>
    </div>
  );
}
