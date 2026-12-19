"use client";
import { useEffect, useRef, useState } from "react";
import { proofLink } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { useStepUp } from "../auth/StepUpDialog";
import { proofView as detail } from "../strings/queue";
import { errorText, runWithStepUp } from "./run";

type Shown = { src: string; pdf: boolean };

/** One proof behind a "Show proof" button. The signed link is fetched straight away into a blob and dropped: only the local
 *  blob URL stays in state, and it is revoked on hide or leave (ONB-09, ADM-14). Nothing is logged client-side. */
export function ProofViewer({ mediaId, label }: { mediaId: string; label: string }) {
  const { ask, dialog } = useStepUp();
  const [shown, setShown] = useState<Shown | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const urlRef = useRef<string | null>(null);

  const drop = () => { if (urlRef.current) URL.revokeObjectURL(urlRef.current); urlRef.current = null; setShown(null); };
  useEffect(() => () => { if (urlRef.current) URL.revokeObjectURL(urlRef.current); }, []);

  async function show() {
    setBusy(true);
    setError(null);
    try {
      const { url } = await runWithStepUp(() => proofLink(browserClient(), mediaId), ask); // issuing the link writes the audit row
      const res = await fetch(url, { cache: "no-store", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(15_000) });
      if (!res.ok) throw new Error("fetch");
      const blob = await res.blob();
      urlRef.current = URL.createObjectURL(blob);
      setShown({ src: urlRef.current, pdf: blob.type === "application/pdf" });
    } catch (e) {
      setError(e instanceof Error && e.message === "fetch" ? errorText(null) : errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="proof">
      {shown ? (
        <>
          <button type="button" className="plain" onClick={drop} aria-label={detail.hideProofFor(label)}>{detail.hideProof}</button>
          <p className="muted">{detail.linkValid}</p>
          {shown.pdf ? (
            <object data={shown.src} type="application/pdf" aria-label={detail.proofAlt(label)} className="proof-file">{detail.proofFallback}</object>
          ) : (
            <img src={shown.src} alt={detail.proofAlt(label)} className="proof-file" />
          )}
        </>
      ) : (
        <button type="button" onClick={show} disabled={busy} aria-label={detail.showProofFor(label)}>{busy ? "…" : detail.showProof}</button>
      )}
      {error && <p role="alert" className="err">{error}</p>}
      {dialog}
    </div>
  );
}
