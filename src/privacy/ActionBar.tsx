"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { dpdpApproveErasure, dpdpExecuteErasure, dpdpExport, dpdpUpdate, AdminError, type DpdpExport } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { useStepUp } from "../auth/StepUpDialog";
import { runWithStepUp } from "../queue/run";
import { ReasonDialog, type DialogSpec } from "../queue/ReasonDialog";
import { privacy as t, privacyErrors } from "../strings/privacy";
import { ExportResult } from "./ExportResult";
import type { PrivacyAction } from "./format";

const D = t.dialogs;
const SPECS: Record<PrivacyAction, DialogSpec> = {
  start: D.start,
  requestApproval: D.requestApproval,
  approve: { ...D.approve, reason: { hint: D.approve.hint } },
  execute: { ...D.execute, danger: true },
  export: { ...D.export, reason: { hint: D.export.hint } },
  done: D.done,
  reject: { ...D.reject, reason: { hint: D.reject.hint }, danger: true },
};
const DONE: Record<PrivacyAction, string> = {
  start: t.done.started, requestApproval: t.done.approvalRequested, approve: t.done.approved, execute: t.done.executed,
  export: "", done: t.done.closed, reject: t.done.rejected,
};

export function ActionBar({ requestId, actions }: { requestId: string; actions: PrivacyAction[] }) {
  const router = useRouter();
  const { ask, dialog } = useStepUp();
  const [open, setOpen] = useState<PrivacyAction | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [link, setLink] = useState<DpdpExport | null>(null);

  async function confirm(kind: PrivacyAction, reason: string | null): Promise<string | null> {
    const sb = browserClient();
    const act = async () => {
      switch (kind) {
        case "start": return dpdpUpdate(sb, requestId, "in_progress", null);
        case "requestApproval": return dpdpUpdate(sb, requestId, "in_progress", "Erasure approval requested");
        case "approve": return dpdpApproveErasure(sb, requestId, reason ?? ""); // rule: DPDP-05 (super admin, step-up, reason)
        case "execute": return dpdpExecuteErasure(sb, requestId);
        case "export": setLink(await dpdpExport(sb, requestId, reason ?? "")); return; // DPDP-04: shown once, never stored
        case "done": return dpdpUpdate(sb, requestId, "done", null);
        case "reject": return dpdpUpdate(sb, requestId, "rejected", reason);
      }
    };
    try {
      await runWithStepUp(act, ask);
    } catch (e) {
      const code = e instanceof AdminError ? e.code : "unknown";
      if (code === "conflict" || code === "already_reviewed") { setOpen(null); setResult(privacyErrors[code]); router.refresh(); return null; }
      return privacyErrors[code];
    }
    setOpen(null);
    setResult(DONE[kind]);
    // No refresh after an export: the link must stay on screen; the new status shows on the next visit.
    if (kind !== "export") router.refresh();
    return null;
  }

  return (
    <>
      {result && <p role="status">{result}</p>}
      {link && <ExportResult link={link} />}
      <p>
        {actions.map((a) => (
          <button key={a} type="button" className={a === "reject" ? "plain" : undefined} onClick={() => setOpen(a)}>{t.actions[a]}</button>
        ))}
      </p>
      {open && <ReasonDialog spec={SPECS[open]} onConfirm={(r) => confirm(open, r)} onCancel={() => setOpen(null)} />}
      {dialog}
    </>
  );
}
