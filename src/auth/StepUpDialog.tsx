"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { browserClient } from "../supabase/browser";
import { shell } from "../strings/shell";
import { verifiedFactor, verifyCode } from "./totp";

function StepUpDialog({ onDone }: { onDone: (ok: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);
  // showModal() gives the focus trap and Esc-to-close; onClose reports a cancel.
  useEffect(() => { ref.current?.showModal(); }, []);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const code = String(new FormData(ev.currentTarget).get("code") ?? "").trim();
    try {
      const sb = browserClient();
      const id = await verifiedFactor(sb);
      if (id && (await verifyCode(sb, id, code))) return onDone(true);
      setError(shell.mfa.wrong);
    } catch {
      setError(shell.mfa.failed);
    }
  }
  return (
    <dialog ref={ref} aria-labelledby="stepup-title" onClose={() => onDone(false)}>
      <form onSubmit={submit}>
        <h2 id="stepup-title">{shell.stepUp.title}</h2>
        <p>{shell.stepUp.body}</p>
        <label htmlFor="stepup-code">{shell.mfa.codeLabel}</label>
        <input id="stepup-code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required autoFocus />
        {error && <p role="alert" className="err">{error}</p>}
        <p>
          <button type="submit">{shell.stepUp.submit}</button>{" "}
          <button type="button" className="plain" onClick={() => ref.current?.close()}>{shell.stepUp.cancel}</button>
        </p>
      </form>
    </dialog>
  );
}

/** Later tasks: `const { ask, dialog } = useStepUp();` render `{dialog}`, call `withStepUp(action, ask)`. */
export function useStepUp(): { ask: () => Promise<boolean>; dialog: ReactNode } {
  const [pending, setPending] = useState<((ok: boolean) => void) | null>(null);
  return {
    ask: () => new Promise<boolean>((resolve) => setPending(() => resolve)),
    dialog: pending && <StepUpDialog onDone={(ok) => { pending(ok); setPending(null); }} />,
  };
}
