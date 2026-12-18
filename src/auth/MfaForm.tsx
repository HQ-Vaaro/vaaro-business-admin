"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { browserClient } from "../supabase/browser";
import { shell } from "../strings/shell";
import { checkCode, verifiedFactor } from "./totp";
import { codeDigits } from "./signin";
import { AccessIcon, CardHead, Steps } from "./AccessParts";

type Setup = { factorId: string; qr: string | null; secret: string | null };
const t = shell.mfa;
const time = (d: Date) => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).toUpperCase();
const spaced = (d: string) => (d.length > 3 ? `${d.slice(0, 3)} ${d.slice(3)}` : d);

async function backToSignIn() {
  await browserClient().auth.signOut();
  window.location.assign("/login");
}

/** A-003 enter the code, A-004 wrong code, A-008 locked out; first sign-in enrols the authenticator. rule: AUTH-09, PR-30 */
export function MfaForm({ next, lockedUntil }: { next: string; lockedUntil?: string | null }) {
  const router = useRouter();
  const [setup, setSetup] = useState<Setup | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(lockedUntil !== undefined);
  const [until, setUntil] = useState(lockedUntil ?? null);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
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
        setError(t.failed);
      }
    })();
  }, []);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (!setup || busy || code.length !== 6) return;
    setBusy(true);
    setError(null);
    try {
      const r = await checkCode(browserClient(), setup.factorId, code);
      if (r.result === "ok") {
        router.replace(next);
        router.refresh();
        return;
      }
      if (r.result === "locked") {
        setUntil(r.until);
        return setLocked(true);
      }
      setError(t.wrong); // stays on this step; the code stays in the field (A-004)
    } catch {
      setError(t.failed);
    }
    setBusy(false);
  }

  if (locked) {
    return (
      <section className="acard wide">
        <CardHead icon="lock" tone="red" title={t.lockedTitle} sub={t.lockedSub} />
        {until && <p className="fine">{t.lockedUntil(time(new Date(until)))}</p>}
        <div className="card-head">
          <h2 style={{ fontSize: 13, margin: 0 }}>{t.lockedWhat}</h2>
          <ol className="todo-steps">{t.lockedSteps.map((s, i) => <li key={s}><b>{i + 1}</b>{s}</li>)}</ol>
        </div>
        {/* TODO(BACKEND-NEEDS N-01): "Use a recovery code" (admin-recovery Edge Function) once the contract is synced and its entry screen is designed. */}
        <div className="btn-row"><button type="button" className="plain" onClick={backToSignIn}>{t.backToSignIn}</button></div>
      </section>
    );
  }
  if (!setup) {
    return (
      <section className="acard">
        {error ? <div className="alert" role="alert"><AccessIcon name="alert" size={16} /><b>{error}</b></div> : <p role="status" className="muted">{t.loading}</p>}
      </section>
    );
  }
  const bad = !!error;
  return (
    <form className="acard" onSubmit={submit}>
      <CardHead title={setup.qr ? t.enrolTitle : t.verifyTitle} sub={setup.qr ? t.enrolHelp : t.verifySub} />
      <Steps at={2} />
      {setup.qr && (
        <div className="row" style={{ alignItems: "center" }}>
          {/* data: URI from Supabase, shown once; a plain img avoids the image optimiser */}
          <img src={setup.qr} alt={t.qrAlt} width={160} height={160} />
          <p className="fine" style={{ fontSize: 13, flex: 1, minWidth: 160 }}>{t.secretLabel} <code style={{ overflowWrap: "anywhere" }}>{setup.secret}</code></p>
        </div>
      )}
      <div className="fld">
        <label htmlFor="code">{t.codeLabel}</label>
        <input
          id="code" name="code" className={bad ? "code ctl-bad" : "code"} inputMode="numeric" autoComplete="one-time-code" placeholder={t.codeHint}
          value={spaced(code)} onChange={(e) => { setCode(codeDigits(e.target.value)); if (error) setError(null); }}
          maxLength={7} required aria-invalid={bad || undefined} aria-describedby="code-help" autoFocus
        />
        {bad
          ? <p id="code-help" role="alert" className="help is-bad"><AccessIcon name="alert" size={14} />{error}</p>
          : <p id="code-help" className="help">{t.codeHelp}</p>}
      </div>
      <button type="submit" className="full" disabled={busy || code.length !== 6}>{t.submit}</button>
      {/* TODO(BACKEND-NEEDS N-01): "Use a recovery code" on the left, once the contract is synced and its entry screen is designed. */}
      <div className="links"><span /><button type="button" className="linkbtn" onClick={backToSignIn}>{t.back}</button></div>
    </form>
  );
}
