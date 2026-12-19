"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { salonsExport } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { useStepUp } from "../auth/StepUpDialog";
import { verifiedFactor, verifyCode } from "../auth/totp";
import { errorText, runWithStepUp } from "../queue/run";
import { toCsv } from "./format";

export type ExportText = {
  open: string; title: string; body: string; reason: string; code: string; codeHint: string; wrongCode: string;
  go: string; working: string; cancel: string; done: string; cols: string[];
};

/** DA-19 (Q65): super_admin downloads the salon list as CSV. The database checks the role, the fresh code and the reason,
 *  writes the audit entry and never returns phone numbers; the file is built here and never stored. */
export function ExportList({ x, icons }: { x: ExportText; icons: Record<"download" | "x", ReactNode> }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  return (
    <>
      <button type="button" className="plain" onClick={() => { setDone(null); setOpen(true); }}>{icons.download}{x.open}</button>
      {done && <span role="status" className="fine">{done}</span>}
      {open && <ExportDialog x={x} icons={icons} onDone={(k) => { setOpen(false); setDone(x.done.replace("{n}", String(k))); }} onCancel={() => setOpen(false)} />}
    </>
  );
}

function ExportDialog({ x, icons, onDone, onCancel }: { x: ExportText; icons: Record<"download" | "x", ReactNode>; onDone: (rows: number) => void; onCancel: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const { ask, dialog } = useStepUp();
  const [reason, setReason] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const ready = reason.trim().length > 0 && /^\d{6}$/.test(otp.replace(/\s/g, ""));

  async function go() {
    if (busy || !ready) return;
    setBusy(true); setErr(null);
    const sb = browserClient();
    try {
      const factor = await verifiedFactor(sb); // rule: PR-20 the code typed here is the step-up
      if (!factor || !(await verifyCode(sb, factor, otp.replace(/\s/g, "")))) { setErr(x.wrongCode); setBusy(false); return; }
      const rows = await runWithStepUp(() => salonsExport(sb, reason.trim()), ask);
      const csv = toCsv(x.cols, rows.map((r) => [r.id, r.name, r.type, r.area, r.status, r.owner_name, r.rating, r.rating_count, r.live_on, r.created_on]));
      const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()); // YYYY-MM-DD in IST
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" })); // BOM: Excel reads Gujarati names
      a.download = `vaaro-salons-${day}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
      onDone(rows.length);
    } catch (e) {
      setErr(errorText(e)); setBusy(false);
    }
  }

  return (
    <dialog ref={ref} className="dlg" aria-labelledby="ex-h" aria-describedby="ex-d" onClose={onCancel}>
      <div className="dlg-h"><span className="dlg-i info">{icons.download}</span><div><h2 id="ex-h">{x.title}</h2><p id="ex-d">{x.body}</p></div>
        <button type="button" className="icon-btn" aria-label={x.cancel} onClick={() => ref.current?.close()}>{icons.x}</button></div>
      <div className="su-body">
        <label className="field">{x.reason}
          <textarea rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
        <label className="field">{x.code}
          <input className="su-otp" inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={otp} onChange={(e) => setOtp(e.target.value)}
            aria-describedby="ex-ch" aria-invalid={err === x.wrongCode} />
          <span id="ex-ch" className="fine">{x.codeHint}</span></label>
        {err && <p role="alert" className="err">{err}</p>}
      </div>
      <div className="dlg-f">
        <button type="button" className="plain" onClick={() => ref.current?.close()}>{x.cancel}<kbd>Esc</kbd></button>
        <button type="button" disabled={busy || !ready} onClick={go}>{icons.download}{busy ? x.working : x.go}</button>
      </div>
      {dialog}
    </dialog>
  );
}
