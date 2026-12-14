"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { reviewQueue, reviewSalon, suspend, unsuspend } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { useStepUp } from "../auth/StepUpDialog";
import { decide } from "../strings/queue";
import { decisionMode, nextWaiting } from "./format";
import { errorText, isStale, runWithStepUp } from "./run";
import { ReasonDialog, type DialogSpec } from "./ReasonDialog";

type Kind = "approve" | "reject" | "suspend" | "unsuspend";
const SPECS: Record<Kind, DialogSpec> = {
  approve: { title: decide.approveTitle, body: decide.approveBody, confirm: decide.approveConfirm },
  reject: { title: decide.rejectTitle, body: decide.rejectBody, confirm: decide.rejectConfirm, reason: { hint: decide.rejectHint, chips: decide.chips }, danger: true },
  suspend: { title: decide.suspendTitle, body: decide.suspendBody, confirm: decide.suspendConfirm, reason: { hint: decide.internalHint }, danger: true },
  unsuspend: { title: decide.unsuspendTitle, body: decide.unsuspendBody, confirm: decide.unsuspendConfirm, reason: { hint: decide.internalHint } },
};
const DONE: Record<Kind, string> = { approve: decide.doneApproved, reject: decide.doneRejected, suspend: decide.doneSuspended, unsuspend: decide.doneUnsuspended };

export function DecisionBar({ salonId, status }: { salonId: string; status: string }) {
  const router = useRouter();
  const { ask, dialog } = useStepUp();
  const [open, setOpen] = useState<Kind | null>(null);
  const [result, setResult] = useState<{ text: string; next: string | null | undefined } | null>(null);
  const [stale, setStale] = useState<string | null>(null);
  const mode = decisionMode(status);

  async function confirm(kind: Kind, reason: string | null): Promise<string | null> {
    const sb = browserClient();
    const act = () =>
      kind === "approve" || kind === "reject" ? reviewSalon(sb, salonId, kind === "approve", reason)
      : kind === "suspend" ? suspend(sb, salonId, reason ?? "")
      : unsuspend(sb, salonId, reason ?? "");
    try {
      await runWithStepUp(act, ask); // rule: PR-06, ONB-10, ONB-11 (the server holds the rule; a second action is refused there)
    } catch (e) {
      if (isStale(e)) { // someone else decided first: say so, close, reload the page
        setStale(errorText(e)); setOpen(null); router.refresh();
        return null;
      }
      return errorText(e);
    }
    setOpen(null);
    setStale(null);
    // Next waiting salon for approve/reject; a failed look-up just hides the link (the decision already succeeded).
    const next = kind === "approve" || kind === "reject"
      ? nextWaiting(await reviewQueue(sb, { limit: 2 }).catch(() => []), salonId)
      : undefined;
    setResult({ text: DONE[kind], next });
    router.refresh();
    return null;
  }

  return (
    <section aria-labelledby="decision-h" className="panel">
      <h2 id="decision-h">{decide.title}</h2>
      {result && (
        <p role="status">
          {result.text}{" "}
          {result.next && <Link href={`/salons/${result.next}`}>{decide.nextWaiting}</Link>}
          {result.next === null && <>{decide.nothingWaiting} <Link href="/queue">{decide.backToQueue}</Link></>}
        </p>
      )}
      {stale && <p role="alert" className="err">{stale}</p>}
      {mode === "review" && !result && (
        <p>
          <button type="button" onClick={() => setOpen("approve")}>{decide.approve}</button>{" "}
          <button type="button" className="plain" onClick={() => setOpen("reject")}>{decide.reject}</button>
        </p>
      )}
      {mode === "suspend" && <p><button type="button" className="plain" onClick={() => setOpen("suspend")}>{decide.suspend}</button></p>}
      {mode === "unsuspend" && <p><button type="button" onClick={() => setOpen("unsuspend")}>{decide.unsuspend}</button></p>}
      {open && <ReasonDialog spec={SPECS[open]} onConfirm={(r) => confirm(open, r)} onCancel={() => setOpen(null)} />}
      {dialog}
    </section>
  );
}
