import type { ReactNode } from "react";

/** Page heading block used by every screen (design: crumb, title, one line of context, actions on the right). */
export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="top">
      <div><p className="crumb">Vaaro admin</p><h1>{title}</h1>{sub && <p className="sub">{sub}</p>}</div>
      {actions && <div className="chips">{actions}</div>}
    </div>
  );
}

/** Honest empty state for data no admin_* function returns yet (never invented numbers). */
export function NotConnected({ what }: { what: string }) {
  return <p className="muted" role="status"><span className="chip mute nd">Not connected yet</span> {what}</p>;
}
