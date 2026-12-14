"use client";
import { useRouter } from "next/navigation";
import { useStepUp } from "../auth/StepUpDialog";
import { admins } from "../strings/admins";

/** The account list needs a fresh authenticator code; ask for one, then reload the list. */
export function StepUpGate() {
  const router = useRouter();
  const { ask, dialog } = useStepUp();
  return (
    <>
      <p role="status">{admins.stepUpNeeded}</p>
      <button type="button" onClick={async () => { if (await ask()) router.refresh(); }}>{admins.stepUpButton}</button>
      {dialog}
    </>
  );
}
