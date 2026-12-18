"use client";
import { useState, type ReactNode } from "react";
import { review as t } from "../strings/review";

/** A document on the review screen with zoom and rotate (A-024). The picture inside is server-rendered or a ProofViewer. */
export function DocFrame({ children, full, icons }: { children: ReactNode; full?: string; icons: Record<"zoomIn" | "zoomOut" | "rotate" | "external", ReactNode> }) {
  const [z, setZ] = useState(1);
  const [r, setR] = useState(0);
  return (
    <div className="doc-frame" style={{ "--z": z, "--r": `${r}deg` } as React.CSSProperties}>
      {children}
      <div className="doc-tools">
        <button type="button" className="tool" aria-label={t.zoomIn} onClick={() => setZ(Math.min(3, z + 0.5))}>{icons.zoomIn}</button>
        <button type="button" className="tool" aria-label={t.zoomOut} onClick={() => setZ(Math.max(1, z - 0.5))}>{icons.zoomOut}</button>
        <button type="button" className="tool" aria-label={t.rotate} onClick={() => setR((r + 90) % 360)}>{icons.rotate}</button>
        {full && <a className="tool" href={full} target="_blank" rel="noreferrer" aria-label={t.openFull}>{icons.external}</a>}
      </div>
    </div>
  );
}
