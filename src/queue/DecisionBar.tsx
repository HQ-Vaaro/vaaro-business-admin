"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { suspend, unsuspend } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { useStepUp } from "../auth/StepUpDialog";
import { errorText, isStale, runWithStepUp } from "./run";
import { ReasonDialog, type DialogSpec } from "./ReasonDialog";

// Approve and reject live on the review screen (ReviewDesk, A-024..A-029); this bar serves salons that are already decided.
// TODO(M5, A-033..A-040): replace with the approved suspend dialog (suspend preview, step-up A-037).
type Kind = "suspend" | "unsuspend";
/** Dialog and result text, built on the server (barSpecs) so it is not in the browser bundle (TE-06). */
export type BarText = { title: string; button: Record<Kind, string>; specs: Record<Kind, DialogSpec>; done: Record<Kind, string> };

/** `mode` is decisionMode(status), worked out on the server so this bundle does not carry the formatting module (TE-06). */
export function DecisionBar({ salonId, mode, x }: { salonId: string; mode: string; x: BarText }) {
  const router = useRouter();
  const { ask, dialog } = useStepUp();
  const [open, setOpen] = useState<Kind | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [stale, setStale] = useState<string | null>(null);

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
    setResult(x.done[kind]);
    router.refresh();
    return null;
  }

  if (mode !== "suspend" && mode !== "unsuspend") return null;
  return (
    <section aria-labelledby="decision-h" className="panel">
      <h2 id="decision-h">{x.title}</h2>
      {result && <p role="status">{result}</p>}
      {stale && <p role="alert" className="err">{stale}</p>}
      {mode === "suspend" && <p><button type="button" className="plain" onClick={() => setOpen("suspend")}>{x.button.suspend}</button></p>}
      {mode === "unsuspend" && <p><button type="button" onClick={() => setOpen("unsuspend")}>{x.button.unsuspend}</button></p>}
      {open && <ReasonDialog spec={x.specs[open]} onConfirm={(r) => confirm(open, r)} onCancel={() => setOpen(null)} />}
      {dialog}
    </section>
  );
}
