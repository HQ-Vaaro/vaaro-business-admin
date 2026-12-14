"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { setRatingHidden } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { useStepUp } from "../auth/StepUpDialog";
import { errorText, isStale, runWithStepUp } from "../queue/run";
import { ReasonDialog, type DialogSpec } from "../queue/ReasonDialog";
import { ratings as t } from "../strings/ratings";

/** Hide or unhide one rating: reason dialog, step-up on demand, then the page reloads (RAT-08). */
export function RatingActions({ ratingId, hidden, customer }: { ratingId: string; hidden: boolean; customer: string }) {
  const router = useRouter();
  const { ask, dialog } = useStepUp();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const spec: DialogSpec = hidden
    ? { title: t.unhideTitle, body: t.unhideBody, confirm: t.unhideConfirm, reason: { hint: t.hint } }
    : { title: t.hideTitle, body: t.hideBody, confirm: t.hideConfirm, reason: { hint: t.hint }, danger: true };

  async function confirm(reason: string | null): Promise<string | null> {
    try {
      await runWithStepUp(() => setRatingHidden(browserClient(), ratingId, !hidden, reason ?? ""), ask);
    } catch (e) {
      if (isStale(e)) { setOpen(false); router.refresh(); return null; } // someone else changed it first
      return errorText(e);
    }
    setOpen(false);
    setDone(hidden ? t.doneUnhidden : t.doneHidden);
    router.refresh();
    return null;
  }
  return (
    <>
      <button type="button" className="plain" onClick={() => setOpen(true)} aria-label={hidden ? t.unhideFor(customer) : t.hideFor(customer)}>
        {hidden ? t.unhide : t.hide}
      </button>
      {done && <span role="status" className="muted"> {done}</span>}
      {open && <ReasonDialog spec={spec} onConfirm={confirm} onCancel={() => setOpen(false)} />}
      {dialog}
    </>
  );
}
