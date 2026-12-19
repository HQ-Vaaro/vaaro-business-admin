"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { suspend, unsuspend, type SuspendCode } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { useStepUp } from "../auth/StepUpDialog";
import { verifiedFactor, verifyCode } from "../auth/totp";
import { errorText, runWithStepUp } from "../queue/run";
import { ReasonDialog, type DialogSpec } from "../queue/ReasonDialog";
import { suspendReady } from "./format";

/** All text is built on the server (SalonPage) so this bundle carries no strings module (TE-06). */
export type SuspendDialogText = {
  open: string; title: string; body: string; reason: string; reasons: [SuspendCode, string][];
  note: string; notePlaceholder: string; noteHint: string;
  who: string | null; rows: { lang: string; count: string; ready: boolean }[]; ready: string; waiting: string; sent: string; notSent: string;
  warnings: { title: string; body: string }[]; previewFailed: string;
  code: string; codePlaceholder: string; codeHint: string; wrongCode: string;
  cancel: string; notReady: string; confirm: string; working: string;
  reinstate: string; reinstateSpec: DialogSpec;
};
type Icons = Record<"ban" | "undo" | "x" | "check" | "hourglass" | "wa", ReactNode>;

/** Header action of a decided salon: Suspend (A-038 / A-039) or Reinstate (A-040). The database checks the role and a fresh code (PR-20). */
export function SalonActions({ salonId, mode, x, icons }: { salonId: string; mode: "suspend" | "unsuspend"; x: SuspendDialogText; icons: Icons }) {
  const router = useRouter();
  const { ask, dialog } = useStepUp();
  const [open, setOpen] = useState(false);

  async function reinstate(reason: string | null): Promise<string | null> {
    try { await runWithStepUp(() => unsuspend(browserClient(), salonId, reason ?? ""), ask); } catch (e) { return errorText(e); }
    setOpen(false);
    router.refresh();
    return null;
  }

  return (
    <>
      {mode === "suspend"
        ? <button type="button" className="danger" onClick={() => setOpen(true)}>{icons.ban}{x.open}</button>
        : <button type="button" onClick={() => setOpen(true)}>{icons.undo}{x.reinstate}</button>}
      {open && mode === "suspend" && <SuspendDialog salonId={salonId} x={x} icons={icons} ask={ask} onDone={() => { setOpen(false); router.refresh(); }} onCancel={() => setOpen(false)} />}
      {open && mode === "unsuspend" && <ReasonDialog spec={x.reinstateSpec} onConfirm={reinstate} onCancel={() => setOpen(false)} />}
      {dialog}
    </>
  );
}

function SuspendDialog({ salonId, x, icons, ask, onDone, onCancel }: {
  salonId: string; x: SuspendDialogText; icons: Icons; ask: () => Promise<boolean>; onDone: () => void; onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []); // native modal: focus trap and Esc
  const [code, setCode] = useState<SuspendCode | null>(null);
  const [note, setNote] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const ready = suspendReady({ code, note, otp });

  async function go() {
    if (busy || !ready || !code) return;
    setBusy(true); setErr(null);
    const sb = browserClient();
    try {
      // rule: PR-20 the code typed here is the step-up; the database still checks it is fresh, and asks again if not
      const factor = await verifiedFactor(sb);
      if (!factor || !(await verifyCode(sb, factor, otp.replace(/\s/g, "")))) { setErr(x.wrongCode); setBusy(false); return; }
      await runWithStepUp(() => suspend(sb, salonId, note.trim(), code), ask);
    } catch (e) {
      setErr(errorText(e)); setBusy(false); return;
    }
    onDone();
  }

  return (
    <dialog ref={ref} className="dlg wide" aria-labelledby="su-h" aria-describedby="su-d" onClose={onCancel}>
      <div className="dlg-h"><span className="dlg-i bad">{icons.ban}</span><div><h2 id="su-h">{x.title}</h2><p id="su-d">{x.body}</p></div>
        <button type="button" className="icon-btn" aria-label={x.cancel} onClick={() => ref.current?.close()}>{icons.x}</button></div>
      <div className="su-body">
        <fieldset className="su-reasons">
          <legend>{x.reason}</legend>
          {x.reasons.map(([k, label]) => (
            <label key={k}><input type="radio" name="su-code" value={k} checked={code === k} onChange={() => setCode(k)} />{label}</label>
          ))}
        </fieldset>
        <label className="field">{x.note}
          <textarea rows={2} maxLength={500} value={note} placeholder={x.notePlaceholder} onChange={(e) => setNote(e.target.value)} aria-describedby="su-nh" />
          <span id="su-nh" className="fine">{x.noteHint}</span></label>
        {x.who === null ? <p className="fine">{x.previewFailed}</p> : (
          <table className="su-who">
            <caption>{x.who}</caption>
            <tbody>{x.rows.map((r) => (
              <tr key={r.lang}><th scope="row">{r.lang}</th><td>{r.count}</td>
                <td>{r.ready ? <span className="chip ok">{icons.check}{x.ready}</span> : <span className="chip warn">{icons.hourglass}{x.waiting}</span>}</td>
                <td>{r.ready ? x.sent : x.notSent}</td></tr>
            ))}</tbody>
          </table>
        )}
        {x.warnings.map((w) => (
          <div key={w.title} className="su-warn" role="note">{icons.wa}<div><b>{w.title}</b><p>{w.body}</p></div></div>
        ))}
        <label className="field">{x.code}
          <input className="su-otp" inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={otp} placeholder={x.codePlaceholder}
            onChange={(e) => setOtp(e.target.value)} aria-describedby="su-ch" aria-invalid={err === x.wrongCode} />
          <span id="su-ch" className="fine">{x.codeHint}</span></label>
        {err && <p role="alert" className="err">{err}</p>}
      </div>
      <div className="dlg-f">
        <button type="button" className="plain" onClick={() => ref.current?.close()}>{x.cancel}<kbd>Esc</kbd></button>
        {!ready && <span className="fine su-hint">{x.notReady}</span>}
        <button type="button" className="danger-solid" disabled={busy || !ready} onClick={go}>{icons.ban}{busy ? x.working : x.confirm}</button>
      </div>
    </dialog>
  );
}
