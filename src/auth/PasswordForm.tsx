"use client";
import { useState } from "react";
import Link from "next/link";
import { browserClient } from "../supabase/browser";
import { passwordChanged } from "../admin-client";
import { shell } from "../strings/shell";
import { checkNewPassword } from "./password";

/** New password twice → Auth updateUser → admin_password_changed() clears the first-login flag (TE-19). */
export function PasswordForm({ forced }: { forced: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (busy) return;
    const f = new FormData(ev.currentTarget);
    const next = String(f.get("next") ?? ""), again = String(f.get("again") ?? "");
    const bad = checkNewPassword(next, again);
    if (bad) return setError(bad);
    setBusy(true);
    setError(null);
    const sb = browserClient();
    try {
      const { error: e } = await sb.auth.updateUser({ password: next });
      if (e) throw new Error("auth");
      try {
        await passwordChanged(sb);
      } catch {
        setError(shell.password.notRecorded);
        return setBusy(false);
      }
      window.location.assign("/"); // full load: the layout re-reads the cleared flag
      return;
    } catch (x) {
      setError(x instanceof Error && x.message === "auth" ? shell.password.refused : shell.password.failed);
    }
    setBusy(false);
  }
  return (
    <form onSubmit={submit} noValidate>
      <h1>{shell.password.title}</h1>
      {forced && <p role="status">{shell.password.forced}</p>}
      <p id="pw-help">{shell.password.help}</p>
      <label htmlFor="next">{shell.password.next}</label>
      <input id="next" name="next" type="password" autoComplete="new-password" required aria-describedby="pw-help" />
      <label htmlFor="again">{shell.password.again}</label>
      <input id="again" name="again" type="password" autoComplete="new-password" required />
      {error && <p role="alert" className="err">{error}</p>}
      <p><button type="submit" disabled={busy}>{busy ? shell.password.working : shell.password.submit}</button></p>
      {!forced && <p><Link href="/">{shell.password.back}</Link></p>}
    </form>
  );
}
