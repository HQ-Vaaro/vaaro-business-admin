"use client";
import { useRef, useState } from "react";
import { customerDetail, revealPhone, type CustomerDetail } from "../admin-client";
import { useStepUp } from "../auth/StepUpDialog";
import { browserClient } from "../supabase/browser";
import { search } from "../strings/search";
import { detailReasonError, istTime, messageFor, revealReasonError, stepUpped } from "./logic";

/** One customer. Opening needs a reason + fresh second factor (logged, ADM-02). The revealed number lives in this
 * component's state only: not in the URL, storage or cookies, and it is gone when the page is left (DA-03). */
export function CustomerView({ id, canReveal }: { id: string; canReveal: boolean }) {
  const [c, setC] = useState<CustomerDetail | null>(null);
  const [reason, setReason] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { ask, dialog } = useStepUp();

  async function open(ev: React.FormEvent) {
    ev.preventDefault();
    const bad = detailReasonError(reason);
    if (bad) return setErr(bad);
    setBusy(true);
    setErr(null);
    try {
      setC(await stepUpped(() => customerDetail(browserClient(), id, reason.trim()), ask));
    } catch (e) {
      setErr(messageFor(e));
    } finally {
      setBusy(false);
    }
  }

  if (!c) {
    return (
      <>
        <form onSubmit={open}>
          <h2>{search.detail.reasonTitle}</h2>
          <p>{search.detail.reasonHelp}</p>
          <label htmlFor="open-reason">{search.detail.reasonLabel}</label>
          <textarea id="open-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} rows={3} />
          {err && <p role="alert" className="err">{err}</p>}
          <p><button type="submit" disabled={busy}>{search.detail.open}</button></p>
        </form>
        {dialog}
      </>
    );
  }
  return (
    <>
      <h1>{c.name ?? "Customer"}</h1>
      <Phone id={id} masked={c.phone} canReveal={canReveal} ask={ask} />
      <p>{search.detail.language}: {c.language}</p>
      <h2>{search.detail.consents}</h2>
      {c.consents.length === 0 ? <p>{search.detail.noConsents}</p> : (
        <ul>{c.consents.map((k, i) => <li key={i}>{k.purpose}: {k.granted ? search.detail.granted : search.detail.withdrawn} ({new Date(k.created_at).toLocaleDateString("en-IN")})</li>)}</ul>
      )}
      <h2>{search.detail.bookings}</h2>
      {c.bookings.length === 0 ? <p>{search.detail.noBookings}</p> : (
        <ul>{c.bookings.map((b) => <li key={b.id}>{b.salon_name}: {b.status}, {new Date(b.slot_start).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</li>)}</ul>
      )}
      <h2>{search.detail.requests}</h2>
      {c.dpdp_requests.length === 0 ? <p>{search.detail.noRequests}</p> : (
        <ul>{c.dpdp_requests.map((r) => <li key={r.id}>{r.kind}: {r.status}</li>)}</ul>
      )}
      {dialog}
    </>
  );
}

function Phone({ id, masked, canReveal, ask }: { id: string; masked: string | null; canReveal: boolean; ask: () => Promise<boolean> }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [full, setFull] = useState<{ number: string; at: string } | null>(null);
  const [count, setCount] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function reveal(ev: React.FormEvent) {
    ev.preventDefault();
    const bad = revealReasonError(reason);
    if (bad) return setErr(bad);
    setBusy(true);
    setErr(null);
    try {
      const number = await stepUpped(() => revealPhone(browserClient(), id, reason.trim()), ask);
      setFull({ number, at: istTime(new Date()) });
      setCount((n) => n + 1);
      setReason("");
      dlg.current?.close();
    } catch (e) {
      setErr(messageFor(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <p>{search.detail.phone}: <strong>{full ? full.number : masked}</strong></p>
      {full && <p>{search.reveal.at(full.at)}</p>}
      {canReveal && (
        <>
          {!full && <button type="button" onClick={() => { setErr(null); dlg.current?.showModal(); }}>{search.reveal.button}</button>}
          <p aria-live="polite">{search.reveal.counter(count)}. {search.reveal.limitNote}</p>
          <dialog ref={dlg} aria-labelledby="reveal-title">
            <form onSubmit={reveal}>
              <h2 id="reveal-title">{search.reveal.title}</h2>
              <p>{search.reveal.help}</p>
              <label htmlFor="reveal-reason">{search.reveal.reasonLabel}</label>
              <textarea id="reveal-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} rows={3} />
              {err && <p role="alert" className="err">{err}</p>}
              <p>
                <button type="submit" disabled={busy}>{search.reveal.confirm}</button>{" "}
                <button type="button" className="plain" onClick={() => dlg.current?.close()}>{search.reveal.cancel}</button>
              </p>
            </form>
          </dialog>
        </>
      )}
    </div>
  );
}
