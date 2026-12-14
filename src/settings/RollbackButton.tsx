"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AdminError, rollbackSetting } from "../admin-client";
import { ReasonDialog } from "../queue/ReasonDialog";
import { runWithStepUp } from "../queue/run";
import { useStepUp } from "../auth/StepUpDialog";
import { browserClient } from "../supabase/browser";
import { dialog as d, historyPage as h } from "../strings/settings";
import { errorText } from "./run";

/** Writes the old value of one history row back as a new version (reason + step-up). */
export function RollbackButton({ historyId, oldText }: { historyId: number; oldText: string }) {
  const router = useRouter();
  const { ask, dialog } = useStepUp();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);

  async function confirm(reason: string | null): Promise<string | null> {
    try {
      const out = await runWithStepUp(() => rollbackSetting(browserClient(), historyId, reason ?? ""), ask);
      if (!out.ok) return errorText(new AdminError("not_allowed"));
    } catch (e) {
      return errorText(e);
    }
    setOpen(false);
    setDone(true);
    router.refresh();
    return null;
  }
  return (
    <>
      <button type="button" className="plain" aria-label={h.rollbackLabel(oldText)} onClick={() => { setDone(false); setOpen(true); }}>{h.rollback}</button>
      {done && <span role="status"> {h.rollbackDone}</span>}
      {open && (
        <ReasonDialog spec={{ title: h.rollbackTitle(oldText), body: h.rollbackBody, confirm: h.rollback, reason: { hint: d.reasonHint } }}
          onConfirm={confirm} onCancel={() => setOpen(false)} />
      )}
      {dialog}
    </>
  );
}
