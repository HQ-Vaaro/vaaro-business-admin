"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { reviewNextFree, reviewSalon, reviewTakeOver } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { useStepUp } from "../auth/StepUpDialog";
import { review as t } from "../strings/review";
import { ReasonDialog } from "./ReasonDialog";
import { requiredLeft } from "./review";
import { errorText, isStale, runWithStepUp } from "./run";

const REQUIRED = t.checks.length; // rule: PR-06 (4 required checks before Approve)
type Icons = Record<"eye" | "clock" | "alert" | "check" | "close" | "minus" | "key" | "arrowR" | "x", ReactNode>;

/** A-024 locked by someone else, A-026 ready, A-028 reject, A-029 approve. The database holds the lock (PR-28) and refuses a
 *  decision while someone else has it; the UI only mirrors that. Left column content is rendered on the server. */
export function ReviewDesk({ salonId, name, lock, waiting, overdue, owner, children, icons }: {
  salonId: string; name: string; lock: { mine: boolean; by: string | null; at: string } | null; waiting: string; overdue: boolean;
  owner: ReactNode; children: ReactNode; icons: Icons;
}) {
  const router = useRouter();
  const { ask, dialog } = useStepUp();
  const [ticks, setTicks] = useState<boolean[]>(Array(REQUIRED + 1).fill(false));
  const [took, setTook] = useState<string | null>(null);
  const [open, setOpen] = useState<"approve" | "reject" | "take" | null>(null);
  const [alert, setAlert] = useState<string | null>(null);
  const lockedBy = lock && !lock.mine ? lock.by ?? "Another reviewer" : null;
  const left = requiredLeft(ticks, REQUIRED);

  async function decide(approve: boolean, reason: string | null, next = false): Promise<string | null> {
    const sb = browserClient();
    try {
      await runWithStepUp(() => reviewSalon(sb, salonId, approve, reason), ask); // rule: PR-06, PR-28 (the database checks the lock)
    } catch (e) {
      if (isStale(e)) { // decided elsewhere, or someone took the lock (PR-28): say so and reload
        setOpen(null); setAlert(errorText(e)); router.refresh(); return null;
      }
      return errorText(e);
    }
    if (next) {
      const id = await reviewNextFree(sb).catch(() => null);
      router.push(id ? `/salons/${id}` : "/queue");
      return null;
    }
    router.replace(`/salons/${salonId}?done=${approve ? "approved" : "rejected"}`);
    router.refresh();
    return null;
  }

  async function takeOver(reason: string | null): Promise<string | null> {
    try {
      await reviewTakeOver(browserClient(), salonId, reason ?? "");
    } catch (e) {
      return errorText(e);
    }
    setTook(lockedBy); setOpen(null); setAlert(null); router.refresh();
    return null;
  }

  return (
    <>
      {alert && <div className="alert" role="alert">{icons.alert}<b>{alert}</b></div>}
      {lockedBy ? (
        <section className="lockbar warn" aria-labelledby="lock-h">
          {icons.eye}
          <div><h2 id="lock-h">{t.lockedTitle(lockedBy, lock!.at)}</h2><p>{t.lockedBody}</p></div>
          <button type="button" className="plain" onClick={() => setOpen("take")}>{t.takeOver}</button>
        </section>
      ) : took && (
        <section className="lockbar" aria-labelledby="lock-h">
          {icons.eye}
          <div><h2 id="lock-h">{t.tookTitle(took)}</h2><p>{t.tookBody(took)}</p></div>
        </section>
      )}
      <div className="review-grid">
        <div className="stack">{children}</div>
        <div className="stack">
          {owner}
          <section className="pnl" aria-labelledby="chk-h">
            <div className="pnl-h row-h"><h2 id="chk-h">{t.checklist}</h2><span className="lbl">{t.required(REQUIRED - left, REQUIRED)}</span></div>
            <ul className="checks">
              {[...t.checks, t.optionalCheck].map((c, i) => (
                <li key={c}><label><input type="checkbox" checked={ticks[i]} onChange={(e) => setTicks((o) => o.map((v, j) => (j === i ? e.target.checked : v)))} />{c}</label></li>
              ))}
            </ul>
            {/* TODO(lead, M4 gap 3): "Note for the other reviewer" needs somewhere to store it. */}
          </section>
        </div>
      </div>
      <div className="dbar" role="region" aria-label="Decision">
        <span className="wait">{icons.clock}<b>{waiting}</b> {t.waiting}{overdue && <span className="chip bad">{icons.alert}Overdue</span>}</span>
        {lockedBy ? (
          <span className="dbar-r"><span className="lbl">{t.lockedBar(lockedBy)}</span>
            <button type="button" onClick={() => setOpen("take")}>{icons.key}{t.takeOverToDecide}</button></span>
        ) : (
          <span className="dbar-r">
            <button type="button" className="danger" onClick={() => setOpen("reject")}>{t.reject}</button>
            {left > 0 && <span className="lbl" id="left-h">{t.left(left)}</span>}
            <button type="button" className="green" disabled={left > 0} aria-describedby={left > 0 ? "left-h" : undefined} onClick={() => setOpen("approve")}>{icons.check}{t.approve}</button>
          </span>
        )}
      </div>
      {open === "take" && lockedBy && (
        <ReasonDialog spec={{ ...t.takeOverSpec(lockedBy), reason: { hint: t.takeOverHint } }} onConfirm={takeOver} onCancel={() => setOpen(null)} />
      )}
      {open === "approve" && <Approve name={name} ticks={ticks} took={took} icons={icons} onDecide={(next) => decide(true, null, next)} onCancel={() => setOpen(null)} />}
      {open === "reject" && <Reject name={name} took={took} icons={icons} onSend={(r) => decide(false, r)} onCancel={() => setOpen(null)} />}
      {dialog}
    </>
  );
}

/** Native dialog: Esc closes, focus is trapped by the browser; the first button gets focus (A-029 draws it ringed). */
function useModal() {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return ref;
}

function Approve({ name, ticks, took, icons, onDecide, onCancel }: { name: string; ticks: boolean[]; took: string | null; icons: Icons; onDecide: (next: boolean) => Promise<string | null>; onCancel: () => void }) {
  const ref = useModal();
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => { back.current?.focus(); }, []); // after showModal, which focuses the first button (the close icon)
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const go = async (next: boolean) => { if (busy) return; setBusy(true); setErr(await onDecide(next)); setBusy(false); };
  return (
    <dialog ref={ref} className="dlg" aria-labelledby="ap-h" aria-describedby="ap-d" onClose={onCancel}>
      <div className="dlg-h"><span className="dlg-i ok">{icons.check}</span><div><h2 id="ap-h">{t.approveTitle(name)}</h2><p id="ap-d">{t.approveBody}</p></div>
        <button type="button" className="icon-btn" aria-label={t.cancel} onClick={() => ref.current?.close()}>{icons.x}</button></div>
      <ul className="dlg-list">
        {t.checks.map((c) => <li key={c}>{icons.check}{c}</li>)}
        <li className="muted">{ticks[REQUIRED] ? icons.check : icons.minus}{t.optionalShort}{!ticks[REQUIRED] && <span>{t.optionalNotDone}</span>}</li>
      </ul>
      <p className="fine">{t.approveAudit}</p>
      {took && <p className="fine">{icons.eye}{t.tookNote(took)}</p>}
      {err && <p role="alert" className="err">{err}</p>}
      <div className="dlg-f">
        <button ref={back} type="button" className="plain" onClick={() => ref.current?.close()}>{t.back}</button>
        <button type="button" className="plain" disabled={busy} onClick={() => go(true)}>{t.approveNext}{icons.arrowR}</button>
        <button type="button" className="green" disabled={busy} onClick={() => go(false)}>{icons.check}{busy ? t.working : t.approve}</button>
      </div>
    </dialog>
  );
}

function Reject({ name, took, icons, onSend, onCancel }: { name: string; took: string | null; icons: Icons; onSend: (reason: string) => Promise<string | null>; onCancel: () => void }) {
  const ref = useModal();
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // TODO(lead, M4 gap 1): reasons go as one English text inside needs_fix until reason codes with per-language wording exist.
  const send = async () => { if (busy || !picked.length) return; setBusy(true); setErr(await onSend(picked.join("; "))); setBusy(false); };
  return (
    <dialog ref={ref} className="dlg wide" aria-labelledby="rj-h" aria-describedby="rj-d" onClose={onCancel}>
      <div className="dlg-h"><span className="dlg-i bad">{icons.close}</span><div><h2 id="rj-h">{t.rejectTitle(name)}</h2><p id="rj-d">{t.rejectBody}</p></div>
        <button type="button" className="icon-btn" aria-label={t.cancel} onClick={() => ref.current?.close()}>{icons.x}</button></div>
      <fieldset className="reasons">
        <legend>{t.reasons}</legend>
        {t.reasonList.map(([r, area]) => (
          <label key={r}><input type="checkbox" checked={picked.includes(r)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, r] : p.filter((x) => x !== r)))} />
            <span>{r}</span><span className="lbl">{area}</span></label>
        ))}
      </fieldset>
      {took && <p className="fine">{icons.eye}{t.tookNote(took)}</p>}
      {err && <p role="alert" className="err">{err}</p>}
      <div className="dlg-f">
        <button type="button" className="plain" onClick={() => ref.current?.close()}>{t.cancel}<kbd>Esc</kbd></button>
        <button type="button" className="danger-solid" disabled={busy || !picked.length} onClick={send}>{icons.arrowR}{busy ? t.working : t.sendReject}</button>
      </div>
    </dialog>
  );
}
