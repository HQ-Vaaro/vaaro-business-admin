"use client";
import { useState, type ReactNode } from "react";
import { revealOwnerPhone } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { useStepUp } from "../auth/StepUpDialog";
import { review as t } from "../strings/review";
import { errorText, runWithStepUp } from "./run";

/** DA-03 / DA-19: masked until asked; each reveal goes through the database, which checks the role and a fresh code (PR-20)
 *  and writes the view to the audit log. The number is held only in this component's state. */
export function OwnerPhone({ salonId, masked, name, audit, icons }: {
  salonId: string; masked: string; name: string; audit: string; icons: Record<"phone" | "eye", ReactNode>;
}) {
  const { ask, dialog } = useStepUp();
  const [phone, setPhone] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function toggle() {
    if (shown) { setShown(false); return; }
    if (phone) { setShown(true); return; }
    setBusy(true); setErr(null);
    try {
      setPhone(await runWithStepUp(() => revealOwnerPhone(browserClient(), salonId), ask)); // rule: DA-19 (each view logged)
      setShown(true);
    } catch (e) {
      setErr(errorText(e));
    }
    setBusy(false);
  }

  return (
    <>
      <div className="phone-box">
        {icons.phone}
        <span className="phone-n">{shown && phone ? phone : masked}</span>
        {shown && phone && <a className="btn" href={`tel:${phone.replace(/[^+\d]/g, "")}`} aria-label={t.call(name)}>Call</a>}
        <button type="button" className="plain" aria-pressed={shown} disabled={busy} onClick={toggle}>{icons.eye}{busy ? t.working : shown ? t.hideNumber : t.showNumber}</button>
      </div>
      <p className="fine">{audit}</p>
      {err && <p role="alert" className="err">{err}</p>}
      {dialog}
    </>
  );
}
