"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminError, setSetting } from "../admin-client";
import { useStepUp } from "../auth/StepUpDialog";
import { errorText } from "./run";
import { runWithStepUp } from "../queue/run";
import { browserClient } from "../supabase/browser";
import { dialog as d, reload, settings as t } from "../strings/settings";
import { formatValue, validateInput, type Row } from "./logic";

/** Edit button plus dialog for one row: validated input, reason, step-up. The row's updated_at goes with the call so a stale page is refused. */
export function SettingEditor({ row }: { row: Row }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [raw, setRaw] = useState(String(row.value));
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const { ask, dialog } = useStepUp();
  useEffect(() => { if (open) ref.current?.showModal(); }, [open]);

  const close = () => { setOpen(false); setError(null); setStale(false); };
  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (busy) return;
    const v = validateInput(row, raw);
    if ("error" in v) return setError(v.error);
    const why = reason.trim();
    if (!why) return setError(d.reasonRequired);
    setBusy(true);
    setError(null);
    try {
      const out = await runWithStepUp(() => setSetting(browserClient(), row.key, v.value, why, row.updated_at), ask);
      if (!out.ok) setError(errorText(new AdminError("not_allowed"))); // refused by role: recorded in the audit log
      else { ref.current?.close(); setSaved(true); router.refresh(); }
    } catch (e) {
      setStale(e instanceof AdminError && e.code === "conflict");
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" aria-label={t.editLabel(row.label)} onClick={() => { setSaved(false); setReason(""); setRaw(String(row.value)); setOpen(true); }}>{t.edit}</button>
      {saved && <span role="status"> {t.saved}</span>}
      {open && (
        <dialog ref={ref} aria-labelledby="set-title" onClose={close} className="wide">
          <form onSubmit={submit} noValidate>
            <h2 id="set-title">{d.title(row.label)}</h2>
            <p>{d.current(formatValue(row, row.value))}</p>
            <label htmlFor="set-value">{d.valueLabel}</label>
            {row.kind === "bool" || row.allowed ? (
              <select id="set-value" value={raw} onChange={(e) => setRaw(e.target.value)} autoFocus>
                {row.kind === "bool"
                  ? [["true", t.yes], ["false", t.no]].map(([v, l]) => <option key={v} value={v}>{l}</option>)
                  : row.allowed!.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            ) : (
              <input id="set-value" type="text" inputMode={row.kind === "text" ? "text" : "decimal"} value={raw} onChange={(e) => setRaw(e.target.value)}
                aria-describedby="set-hint" aria-invalid={!!error} autoFocus autoComplete="off" />
            )}
            {(row.kind === "int" || row.kind === "numeric") && <p id="set-hint" className="muted">{d.rangeHint(row.min_value, row.max_value, row.unit)}</p>}
            {row.restart_note && <p className="muted">{d.restart(row.restart_note)}</p>}
            <label htmlFor="set-reason">{d.reasonLabel}</label>
            <textarea id="set-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} rows={3} aria-describedby="set-reason-hint" required />
            <p id="set-reason-hint" className="muted">{d.reasonHint}</p>
            {error && <p role="alert" className="err">{error} {stale && <button type="button" className="plain" onClick={() => { ref.current?.close(); router.refresh(); }}>{reload}</button>}</p>}
            <p>
              <button type="submit" disabled={busy}>{busy ? d.working : d.save}</button>{" "}
              <button type="button" className="plain" onClick={() => ref.current?.close()}>{d.cancel}</button>
            </p>
          </form>
        </dialog>
      )}
      {dialog}
    </>
  );
}
