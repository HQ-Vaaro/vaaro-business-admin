import Link from "next/link";
import { requireAdmin } from "../../../src/auth/session";
import { ShortcutSwitch } from "../../../src/shell/ShortcutSwitch";
import { prefs as t } from "../../../src/strings/preferences";
import { shell } from "../../../src/strings/shell";
import { Icon } from "../../../src/ui/icons";


/** Preferences: keyboard shortcuts (approved Admin v2 design). The switch is kept per browser (lead, 18 Dec). */
export default async function Preferences() {
  await requireAdmin();
  return (
    <div className="stack">
      <div className="ph"><div><h1>{t.title}</h1><p className="sub">{t.sub}</p></div></div>
      <section className="pnl" aria-labelledby="sk-h">
        <div className="row-h">
          <div><h2 id="sk-h">{t.switchTitle}</h2><p className="muted" id="sk-d">{t.switchBody}</p></div>
          <ShortcutSwitch label={t.switchTitle} on={t.on} off={t.off} />
        </div>
      </section>
      <div className="tw">
        <table>
          <caption className="lbl">{t.tableTitle}</caption>
          <thead><tr>{t.cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>
            {t.rows.map(([keys, what, where]) => (
              <tr key={what}><td>{keys.map((k) => <kbd key={k}>{k}</kbd>)}</td><td>{what}</td><td className="muted">{where}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className="lockbar" aria-labelledby="nv-h">
        <Icon name="lock" size={16} />
        <div><h2 id="nv-h">{t.neverTitle}</h2><p>{t.neverBody}</p></div>
      </section>
      <section className="pnl" aria-labelledby="ac-h">
        <h2 id="ac-h">{t.account}</h2>
        <p><Link href="/change-password" className="ul">{shell.password.link}</Link></p>
      </section>
    </div>
  );
}
