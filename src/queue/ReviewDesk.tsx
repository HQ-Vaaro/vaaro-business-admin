"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { reviewNextFree, reviewNote, reviewSalon, reviewTakeOver } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { useStepUp } from "../auth/StepUpDialog";
import { review as t } from "../strings/review";
import { ReasonDialog } from "./ReasonDialog";
import { requiredLeft } from "./review";
import { errorText, isStale, runWithStepUp } from "./run";

const REQUIRED = t.checks.length; // rule: PR-06 (4 required checks before Approve)
/** Reject dialog and note panel text, built on the server (ReviewPage) so it is not in the browser bundle (TE-06). */
export type RejectText = {
  title: string; body: string; legend: string; previewLabel: string; previewTabs: string; previewEmpty: string; line: string;
  staffNote: string; staffNoteHelp: string; langs: [string, string][]; frames: Record<string, string>;
  reasons: { code: string; label: string; area: string; words: Record<string, string> }[];
};
/** Lock, take-over and approve text for this salon and lock holder, built on the server (TE-06). */
export type DeskText = {
  lockedTitle: string; lockedBody: string; lockedBar: string; tookTitle: string; tookBody: string; tookNote: string;
  takeOver: { title: string; body: string; confirm: string; hint: string }; approveTitle: string; approveBody: string; approveAudit: string;
};
export type NoteText = { title: string; placeholder: string; save: string; saved: string; byLine: string | null; text: string };
type Icons = Record<"eye" | "clock" | "alert" | "check" | "close" | "minus" | "key" | "arrowR" | "x", ReactNode>;

/** A-024 locked by someone else, A-026 ready, A-028 reject, A-029 approve. The database holds the lock (PR-28) and refuses a
 *  decision while someone else has it; the UI only mirrors that. Left column content is rendered on the server. */
export function ReviewDesk({ salonId, lock, x, note, reject, waiting, overdue, owner, children, icons }: {
  salonId: string; lock: { mine: boolean; by: string | null; at: string } | null; x: DeskText;
  note: NoteText; reject: RejectText; waiting: string; overdue: boolean; owner: ReactNode; children: ReactNode; icons: Icons;
}) {
  const router = useRouter();
  const { ask, dialog } = useStepUp();
  const [ticks, setTicks] = useState<boolean[]>(Array(REQUIRED + 1).fill(false));
  // the take-over text names the previous holder, so it is kept from before the refresh (after it, the lock is mine)
  const [took, setTook] = useState<Pick<DeskText, "tookTitle" | "tookBody" | "tookNote"> | null>(null);
  const [open, setOpen] = useState<"approve" | "reject" | "take" | null>(null);
  const [alert, setAlert] = useState<string | null>(null);
  const lockedBy = lock && !lock.mine ? lock.by ?? "Another reviewer" : null;
  const left = requiredLeft(ticks, REQUIRED);

  async function decide(approve: boolean, staffNote: string | null, next = false, codes: string[] = []): Promise<string | null> {
    const sb = browserClient();
    try {
      await runWithStepUp(() => reviewSalon(sb, salonId, approve, staffNote, codes), ask); // rule: PR-06, PR-28 (the database checks the lock)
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
    setTook({ tookTitle: x.tookTitle, tookBody: x.tookBody, tookNote: x.tookNote }); setOpen(null); setAlert(null); router.refresh();
    return null;
  }

  return (
    <>
      {alert && <div className="alert" role="alert">{icons.alert}<b>{alert}</b></div>}
      {lockedBy ? (
        <section className="lockbar warn" aria-labelledby="lock-h">
          {icons.eye}
          <div><h2 id="lock-h">{x.lockedTitle}</h2><p>{x.lockedBody}</p></div>
          <button type="button" className="plain" onClick={() => setOpen("take")}>{t.takeOver}</button>
        </section>
      ) : took && (
        <section className="lockbar" aria-labelledby="lock-h">
          {icons.eye}
          <div><h2 id="lock-h">{took.tookTitle}</h2><p>{took.tookBody}</p></div>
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
          </section>
          <ReviewNote salonId={salonId} x={note} />
        </div>
      </div>
      <div className="dbar" role="region" aria-label="Decision">
        <span className="wait">{icons.clock}<b>{waiting}</b> {t.waiting}{overdue && <span className="chip bad">{icons.alert}Overdue</span>}</span>
        {lockedBy ? (
          <span className="dbar-r"><span className="lbl">{x.lockedBar}</span>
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
        <ReasonDialog spec={{ title: x.takeOver.title, body: x.takeOver.body, confirm: x.takeOver.confirm, reason: { hint: x.takeOver.hint } }} onConfirm={takeOver} onCancel={() => setOpen(null)} />
      )}
      {open === "approve" && <Approve x={x} ticks={ticks} tookNote={took?.tookNote ?? null} icons={icons} onDecide={(next) => decide(true, null, next)} onCancel={() => setOpen(null)} />}
      {open === "reject" && <Reject tookNote={took?.tookNote ?? null} x={reject} icons={icons}
        onSend={(codes, staffNote) => decide(false, staffNote, false, codes)} onCancel={() => setOpen(null)} />}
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

function Approve({ x, ticks, tookNote, icons, onDecide, onCancel }: { x: DeskText; ticks: boolean[]; tookNote: string | null; icons: Icons; onDecide: (next: boolean) => Promise<string | null>; onCancel: () => void }) {
  const ref = useModal();
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => { back.current?.focus(); }, []); // after showModal, which focuses the first button (the close icon)
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const go = async (next: boolean) => { if (busy) return; setBusy(true); setErr(await onDecide(next)); setBusy(false); };
  return (
    <dialog ref={ref} className="dlg" aria-labelledby="ap-h" aria-describedby="ap-d" onClose={onCancel}>
      <div className="dlg-h"><span className="dlg-i ok">{icons.check}</span><div><h2 id="ap-h">{x.approveTitle}</h2><p id="ap-d">{x.approveBody}</p></div>
        <button type="button" className="icon-btn" aria-label={t.cancel} onClick={() => ref.current?.close()}>{icons.x}</button></div>
      <ul className="dlg-list">
        {t.checks.map((c) => <li key={c}>{icons.check}{c}</li>)}
        <li className="muted">{ticks[REQUIRED] ? icons.check : icons.minus}{t.optionalShort}{!ticks[REQUIRED] && <span>{t.optionalNotDone}</span>}</li>
      </ul>
      <p className="fine">{x.approveAudit}</p>
      {tookNote && <p className="fine">{icons.eye}{tookNote}</p>}
      {err && <p role="alert" className="err">{err}</p>}
      <div className="dlg-f">
        <button ref={back} type="button" className="plain" onClick={() => ref.current?.close()}>{t.back}</button>
        <button type="button" className="plain" disabled={busy} onClick={() => go(true)}>{t.approveNext}{icons.arrowR}</button>
        <button type="button" className="green" disabled={busy} onClick={() => go(false)}>{icons.check}{busy ? t.working : t.approve}</button>
      </div>
    </dialog>
  );
}

function Reject({ tookNote, x, icons, onSend, onCancel }: {
  tookNote: string | null; x: RejectText; icons: Icons; onSend: (codes: string[], staffNote: string | null) => Promise<string | null>; onCancel: () => void;
}) {
  const ref = useModal();
  const [picked, setPicked] = useState<string[]>([]);
  const [lang, setLang] = useState("gu");
  const [staffNote, setStaffNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const send = async () => { if (busy || !picked.length) return; setBusy(true); setErr(await onSend(picked, staffNote.trim() || null)); setBusy(false); };
  // rule: PR-06 the owner reads the reasons inside the approved needs_fix wording, in their language; the database does the same when sending
  const words = x.reasons.filter((r) => picked.includes(r.code)).map((r) => r.words[lang]).join("; ");
  return (
    <dialog ref={ref} className="dlg wide" aria-labelledby="rj-h" aria-describedby="rj-d" onClose={onCancel}>
      <div className="dlg-h"><span className="dlg-i bad">{icons.close}</span><div><h2 id="rj-h">{x.title}</h2><p id="rj-d">{x.body}</p></div>
        <button type="button" className="icon-btn" aria-label={t.cancel} onClick={() => ref.current?.close()}>{icons.x}</button></div>
      <fieldset className="reasons">
        <legend>{x.legend}</legend>
        {x.reasons.map((r) => (
          <label key={r.code}><input type="checkbox" checked={picked.includes(r.code)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, r.code] : p.filter((c) => c !== r.code)))} />
            <span>{r.label}</span><span className="lbl">{r.area}</span></label>
        ))}
      </fieldset>
      <section className="wa-prev" aria-labelledby="pv-h">
        <h3 id="pv-h" className="sr-only">{x.previewLabel}</h3>
        <div className="seg" role="radiogroup" aria-label={x.previewTabs}>
          {x.langs.map(([k, v]) => <label key={k}><input type="radio" name="pv-lang" value={k} checked={lang === k} onChange={() => setLang(k)} />{v}</label>)}
        </div>
        <div className="wa-bubble" lang={lang} aria-live="polite">
          <b>Vaaro</b>
          <p>{words ? (x.frames[lang] ?? "{reason}").replace("{reason}", words) : <span className="muted">{x.previewEmpty}</span>}</p>
        </div>
        <p className="fine">{x.line}</p>
      </section>
      <label className="field">{x.staffNote}
        <textarea rows={2} maxLength={500} value={staffNote} onChange={(e) => setStaffNote(e.target.value)} aria-describedby="rj-n" />
        <span id="rj-n" className="fine">{x.staffNoteHelp}</span></label>
      {tookNote && <p className="fine">{icons.eye}{tookNote}</p>}
      {err && <p role="alert" className="err">{err}</p>}
      <div className="dlg-f">
        <button type="button" className="plain" onClick={() => ref.current?.close()}>{t.cancel}<kbd>Esc</kbd></button>
        <button type="button" className="danger-solid" disabled={busy || !picked.length} onClick={send}>{icons.arrowR}{busy ? t.working : t.sendReject}</button>
      </div>
    </dialog>
  );
}

/** "Note for the other reviewer" (A-024 / A-026): one shared, staff-only note per application, stored with author and time. */
function ReviewNote({ salonId, x }: { salonId: string; x: NoteText }) {
  const [text, setText] = useState(x.text);
  const [saved, setSaved] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true); setErr(null); setSaved(null);
    try { await reviewNote(browserClient(), salonId, text); setSaved(x.saved); } catch (e) { setErr(errorText(e)); }
    setBusy(false);
  }
  return (
    <section className="pnl" aria-labelledby="note-h">
      <div className="pnl-h"><h2 id="note-h">{x.title}</h2></div>
      {x.byLine && <p className="fine">{x.byLine}</p>}
      <textarea aria-labelledby="note-h" rows={3} maxLength={500} placeholder={x.placeholder} value={text} onChange={(e) => { setText(e.target.value); setSaved(null); }} />
      <div className="row-h">
        <span role="status" className="fine">{saved}</span>
        <button type="button" className="plain" disabled={busy || text.trim() === x.text} onClick={save}>{busy ? t.working : x.save}</button>
      </div>
      {err && <p role="alert" className="err">{err}</p>}
    </section>
  );
}

