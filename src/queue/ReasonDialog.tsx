"use client";
import { useEffect, useRef, useState } from "react";
import { decide } from "../strings/queue";

export type DialogSpec = {
  title: string; body: string; confirm: string;
  reason?: { hint: string; chips?: string[] }; // present = a reason is required
  danger?: boolean;
};

/** Confirm dialog, with a required reason when the spec asks for one. `onConfirm` returns an error text, or null when done. Esc cancels (native dialog). */
export function ReasonDialog({ spec, onConfirm, onCancel }: { spec: DialogSpec; onConfirm: (reason: string | null) => Promise<string | null>; onCancel: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { ref.current?.showModal(); }, []);

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (busy) return; // a double click sends one request
    const reason = text.trim();
    if (spec.reason && !reason) return setError(decide.reasonRequired);
    setBusy(true);
    setError(null);
    const err = await onConfirm(spec.reason ? reason : null);
    setBusy(false);
    if (err) setError(err);
  }
  return (
    <dialog ref={ref} aria-labelledby="decision-title" onClose={onCancel} className="wide">
      <form onSubmit={submit} noValidate>
        <h2 id="decision-title">{spec.title}</h2>
        <p>{spec.body}</p>
        {spec.reason && (
          <>
            <label htmlFor="decision-reason">{decide.reasonLabel}</label>
            <textarea id="decision-reason" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} rows={4}
              aria-describedby="decision-hint" aria-invalid={!!error && !text.trim()} required autoFocus />
            <p id="decision-hint" className="muted">{spec.reason.hint}</p>
            {spec.reason.chips && (
              <p>
                {spec.reason.chips.map((c) => (
                  <button key={c} type="button" className="plain chip" onClick={() => setText(c)}>{c}</button>
                ))}
              </p>
            )}
          </>
        )}
        {error && <p role="alert" className="err">{error}</p>}
        <p>
          <button type="submit" disabled={busy} className={spec.danger ? "danger" : undefined}>{busy ? decide.working : spec.confirm}</button>{" "}
          <button type="button" className="plain" onClick={() => ref.current?.close()}>{decide.cancel}</button>
        </p>
      </form>
    </dialog>
  );
}
