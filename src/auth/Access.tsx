import type { ReactNode } from "react";
import { shell } from "../strings/shell";
import { Mark } from "../ui/icons";

/** Access screens A-001..A-009 (lib-admin-shell.js `centered`): ink brand panel with the Vaaro ticket, the card on cream. */
export function AccessLayout({ children }: { children: ReactNode }) {
  return (
    <div className="access">
      <aside className="access-brand">
        <div className="access-logo"><Mark size={32} /><span>vaaro</span><span className="access-tag">Admin</span></div>
        <div className="access-mid">
          <p className="access-line">{shell.access.tagline}</p>
          {/* Brand art: the turn ticket customers hold. Decorative, not data. */}
          <div className="ticket" aria-hidden="true">
            <span className="ticket-k">Walk-in queue</span>
            <span className="ticket-n">2 ahead</span>
            <span className="ticket-k">Wait about 25 min</span>
            <i className="ticket-tear" />
            <span className="ticket-live"><i />Live from the salon</span>
          </div>
        </div>
        <span className="access-side">{shell.access.side}</span>
      </aside>
      <main className="access-main" id="main">
        {children}
        <span className="access-foot">{shell.access.foot}</span>
      </main>
    </div>
  );
}

