"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { suspend, unsuspend } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { useStepUp } from "../auth/StepUpDialog";
import { decide } from "../strings/queue";
import { decisionMode } from "./format";
import { errorText, isStale, runWithStepUp } from "./run";
import { ReasonDialog, type DialogSpec } from "./ReasonDialog";

// Approve and reject live on the review screen (ReviewDesk, A-024..A-029); this bar serves salons that are already decided.
// TODO(M5, A-033..A-040): replace with the approved suspend dialog (suspend preview, step-up A-037).
type Kind = "suspend" | "unsuspend";
const SPECS: Record<Kind, DialogSpec> = {
  suspend: { title: decide.suspendTitle, body: decide.suspendBody, confirm: decide.suspendConfirm, reason: { hint: decide.internalHint }, danger: true },
  unsuspend: { title: decide.unsuspendTitle, body: decide.unsuspendBody, confirm: decide.unsuspendConfirm, reason: { hint: decide.internalHint } },
};
const DONE: Record<Kind, string> = { suspend: decide.doneSuspended, unsuspend: decide.doneUnsuspended };

export function DecisionBar({ salonId, status }: { salonId: string; status: string }) {
  const router = useRouter();
  const { ask, dialog } = useStepUp();
  const [open, setOpen] = useState<Kind | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [stale, setStale] = useState<string | null>(null);
  const mode = decisionMode(status);

  async function confirm(kind: Kind, reason: string | null): Promise<string | null> {
    const sb = browserClient();
    try {
      await runWithStepUp(() => (kind === "suspend" ? suspend(sb, salonId, reason ?? "") : unsuspend(sb, salonId, reason ?? "")), ask);
    } catch (e) {
      if (isStale(e)) { setStale(errorText(e)); setOpen(null); router.refresh(); return null; }
      return errorText(e);
    }
    setOpen(null);
    setStale(null);
    setResult(DONE[kind]);
    router.refresh();
    return null;
  }

  if (mode !== "suspend" && mode !== "unsuspend") return null;
  return (
    <section aria-labelledby="decision-h" className="panel">
      <h2 id="decision-h">{decide.title}</h2>
      {result && <p role="status">{result}</p>}
      {stale && <p role="alert" className="err">{stale}</p>}
      {mode === "suspend" && <p><button type="button" className="plain" onClick={() => setOpen("suspend")}>{decide.suspend}</button></p>}
      {mode === "unsuspend" && <p><button type="button" onClick={() => setOpen("unsuspend")}>{decide.unsuspend}</button></p>}
      {open && <ReasonDialog spec={SPECS[open]} onConfirm={(r) => confirm(open, r)} onCancel={() => setOpen(null)} />}
      {dialog}
    </section>
  );
}
