"use client";
import { lazy, Suspense, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { revealOwnerPhone, unsuspend, type SuspendCode } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { useStepUp } from "../auth/StepUpDialog";
import { errorText, runWithStepUp } from "../queue/run";
import { ReasonDialog, type DialogSpec } from "../queue/ReasonDialog";

// The suspend dialog loads on first click: it is not needed to show the page (TE-06 first-load budget).
const SuspendDialog = lazy(() => import("./SuspendDialog"));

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
export type Icons = Record<"ban" | "undo" | "x" | "check" | "hourglass" | "wa", ReactNode>;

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
      {open && mode === "suspend" && <Suspense fallback={null}><SuspendDialog salonId={salonId} x={x} icons={icons} ask={ask} onDone={() => { setOpen(false); router.refresh(); }} onCancel={() => setOpen(false)} /></Suspense>}
      {open && mode === "unsuspend" && <ReasonDialog spec={x.reinstateSpec} onConfirm={reinstate} onCancel={() => setOpen(false)} />}
      {dialog}
    </>
  );
}

type PhoneText = { show: string; hide: string; showLabel: string; hideLabel: string; working: string };

/** DA-19 (Q64) on a live salon: "Show" (masked until asked) or "Message owner" (wa.me). The number comes from the database,
 *  which checks the role and a fresh code (PR-20) and logs each view or message with its purpose. */
export function OwnerContact({ salonId, masked, x, label, icon }: { salonId: string; masked?: string; x?: PhoneText; label?: string; icon?: ReactNode }) {
  const { ask, dialog } = useStepUp();
  const [phone, setPhone] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function go() {
    if (x && (shown || phone)) { setShown(!shown); return; }
    setBusy(true); setErr(null);
    const w = x ? null : window.open("about:blank", "_blank"); // opened inside the click so it is not blocked
    try {
      const n = await runWithStepUp(() => revealOwnerPhone(browserClient(), salonId, x ? "show" : "message"), ask);
      if (x) { setPhone(n); setShown(true); } else if (w) { w.opener = null; w.location.href = `https://wa.me/${n.replace(/\D/g, "")}`; }
    } catch (e) { w?.close(); setErr(errorText(e)); }
    setBusy(false);
  }
  return (
    <>
      {x ? <><span className="sd-phone">{shown && phone ? phone : masked}</span>{" "}
        <button type="button" className="linkish" aria-label={shown ? x.hideLabel : x.showLabel} aria-pressed={shown} disabled={busy} onClick={go}>
          {busy ? x.working : shown ? x.hide : x.show}</button></>
        : <button type="button" className="plain" disabled={busy} onClick={go}>{icon}{label}</button>}
      {err && <span role="alert" className="err"> {err}</span>}
      {dialog}
    </>
  );
}
