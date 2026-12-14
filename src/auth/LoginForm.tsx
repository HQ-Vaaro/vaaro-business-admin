"use client";
import { useState } from "react";
import { browserClient } from "../supabase/browser";
import { shell } from "../strings/shell";

/** Email + password (TE-19). Next step is /mfa (enrol or verify the authenticator code). One message for any failure. */
export function LoginForm() {
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (busy) return;
    const f = new FormData(ev.currentTarget);
    setBusy(true);
    setError(false);
    try {
      const { error: e } = await browserClient().auth.signInWithPassword({ email: String(f.get("email") ?? "").trim(), password: String(f.get("password") ?? "") });
      if (!e) return window.location.assign("/mfa"); // full load so the server sees the new session cookie
    } catch { /* network or timeout: same message */ }
    setError(true);
    setBusy(false);
  }
  return (
    <form onSubmit={submit}>
      <label htmlFor="email">{shell.login.email}</label>
      <input id="email" name="email" type="email" autoComplete="username" required />
      <label htmlFor="password">{shell.login.password}</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required aria-describedby={error ? "login-error" : undefined} />
      {error && <p id="login-error" role="alert" className="err">{shell.login.wrong}</p>}
      <p><button type="submit" disabled={busy}>{busy ? shell.login.working : shell.login.submit}</button></p>
    </form>
  );
}
