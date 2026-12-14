"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { browserClient } from "../supabase/browser";
import { shell } from "../strings/shell";
import { verifiedFactor, verifyCode } from "./totp";

type Setup = { factorId: string; qr: string | null; secret: string | null };

/** Enrol (first time) or verify (every sign-in) the TOTP second factor. rule: AUTH-09 */
export function MfaForm() {
  const router = useRouter();
  const [setup, setSetup] = useState<Setup | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return; // React strict mode runs effects twice; enrol only once
    started.current = true;
    (async () => {
      const sb = browserClient();
      try {
        const existing = await verifiedFactor(sb);
        if (existing) return setSetup({ factorId: existing, qr: null, secret: null });
        // drop abandoned, never-verified attempts so enrolling again cannot clash
        const { data } = await sb.auth.mfa.listFactors();
        for (const f of data?.all ?? []) if (f.factor_type === "totp" && f.status === "unverified") await sb.auth.mfa.unenroll({ factorId: f.id });
        const e = await sb.auth.mfa.enroll({ factorType: "totp", issuer: shell.brand });
        if (e.error) throw e.error;
        setSetup({ factorId: e.data.id, qr: e.data.totp.qr_code, secret: e.data.totp.secret });
      } catch {
        setError(shell.mfa.failed);
      }
    })();
  }, []);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (!setup || busy) return;
    const code = String(new FormData(ev.currentTarget).get("code") ?? "").trim();
    setBusy(true);
    setError(null);
    try {
      if (await verifyCode(browserClient(), setup.factorId, code)) {
        router.replace("/");
        router.refresh();
        return;
      }
      setError(shell.mfa.wrong); // stays on this step
    } catch {
      setError(shell.mfa.failed);
    }
    setBusy(false);
  }

  if (!setup) return error ? <p role="alert" className="err">{error}</p> : <p role="status">{shell.mfa.loading}</p>;
  return (
    <form onSubmit={submit}>
      <h1>{setup.qr ? shell.mfa.enrolTitle : shell.mfa.verifyTitle}</h1>
      {setup.qr && (
        <>
          <p>{shell.mfa.enrolHelp}</p>
          {/* data: URI from Supabase, shown once; a plain img avoids the image optimiser */}
          <img src={setup.qr} alt={shell.mfa.qrAlt} width={180} height={180} />
          <p>{shell.mfa.secretLabel} <code>{setup.secret}</code></p>
        </>
      )}
      <label htmlFor="code">{shell.mfa.codeLabel}</label>
      <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required aria-describedby={error ? "mfa-error" : undefined} />
      {error && <p id="mfa-error" role="alert" className="err">{error}</p>}
      <p><button type="submit" disabled={busy}>{shell.mfa.submit}</button></p>
    </form>
  );
}
