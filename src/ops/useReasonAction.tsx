"use client";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AdminError } from "../admin-client";
import { useStepUp } from "../auth/StepUpDialog";
import { errorText, runWithStepUp } from "../queue/run";
import { ReasonDialog, type DialogSpec } from "../queue/ReasonDialog";
import { ops } from "../strings/ops";

type Pending = { spec: DialogSpec; act: (reason: string) => Promise<string | void> };

/** One reason dialog + step-up retry for every write on these screens. `act` may return a message to show on success. */
export function useReasonAction(): { start: (p: Pending) => void; ui: ReactNode } {
  const router = useRouter();
  const { ask, dialog } = useStepUp();
  const [pending, setPending] = useState<Pending | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function confirm(reason: string | null): Promise<string | null> {
    try {
      const msg = await runWithStepUp(() => pending!.act(reason ?? ""), ask);
      setDone(msg || ops.cities.done);
    } catch (e) {
      return e instanceof AdminError && e.code === "conflict" ? ops.conflict : errorText(e);
    }
    setPending(null);
    router.refresh();
    return null;
  }
  return {
    start: (p) => { setDone(null); setPending(p); },
    ui: (
      <>
        {done && <p role="status">{done}</p>}
        {pending && <ReasonDialog spec={pending.spec} onConfirm={confirm} onCancel={() => setPending(null)} />}
        {dialog}
      </>
    ),
  };
}
