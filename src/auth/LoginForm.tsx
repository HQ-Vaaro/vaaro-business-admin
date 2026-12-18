"use client";
import { useState } from "react";
import { browserClient } from "../supabase/browser";
import { shell } from "../strings/shell";

const t = shell.login;
// Icons inline: this card is the first page anyone loads, so it carries only the three paths it needs (TE-06).
const svg = (d: string) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const MAIL = "M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM3.5 7.5L12 13.5l8.5-6";
const LOCK = "M6 11h12a1 1 0 0 1 1 1v7.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V12a1 1 0 0 1 1-1zM8 11V8a4 4 0 0 1 8 0v3";
const ALERT = "M12 4l9 16H3zM12 10v4.5M12 17.2v.1";
const ARROW = "M4.5 12h15M13 5.5l6.5 6.5-6.5 6.5";

/** Fields of the card (the page renders its title and steps on the server). A-001 email + password (TE-19), A-002 one message for any failure (never says which field). Next step is the authenticator code. */
export function LoginForm({ next, refused }: { next: string; refused: boolean }) {
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (busy) return;
    const f = new FormData(ev.currentTarget);
    setBusy(true);
    setError(false);
    try {
      const { error: e } = await browserClient().auth.signInWithPassword({ email: String(f.get("email") ?? "").trim(), password: String(f.get("password") ?? "") });
      if (!e) return window.location.assign(next === "/" ? "/mfa" : `/mfa?next=${encodeURIComponent(next)}`); // full load so the server sees the new session cookie
    } catch { /* network or timeout: same message */ }
    setError(true);
    setBusy(false);
  }
  const bad = error ? "ctl is-bad" : "ctl";
  return (
    <form className="contents" onSubmit={submit}>
      {refused && <div className="alert" role="alert">{svg(ALERT)}<b>{t.refused}</b></div>}
      {error && (
        <div className="alert" role="alert" id="login-error">{svg(ALERT)}<div><b>{t.wrongTitle}</b><p>{t.wrongBody}</p></div></div>
      )}
      <div className="fld">
        <label htmlFor="email">{t.email}</label>
        <div className={bad}>{svg(MAIL)}<input id="email" name="email" type="email" autoComplete="username" placeholder={t.emailHint} required aria-invalid={error || undefined} aria-describedby={error ? "login-error" : undefined} /></div>
      </div>
      <div className="fld">
        <label htmlFor="password">{t.password}</label>
        <div className={bad}>
          {svg(LOCK)}
          <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" placeholder={t.passwordHint} required aria-invalid={error || undefined} aria-describedby={error ? "login-error" : undefined} />
          <button type="button" className="show" aria-controls="password" onClick={() => setShow((s) => !s)}>{show ? t.hide : t.show}</button>
        </div>
      </div>
      <button type="submit" className="full" disabled={busy}>{busy ? t.working : t.submit}{!busy && svg(ARROW)}</button>
      <hr className="rule" />
      <p className="fine">{t.help}</p>
    </form>
  );
}
