"use client";
import { useState, type ReactNode } from "react";
import { review as t } from "../strings/review";

/** Masked by default (DA-03 style). TODO(lead, M4 gap 2): an audited owner-phone reveal; until then the number already sent for
 *  reviewers (admin_salon_detail) is shown on request, and the screen does not claim an audit it cannot make. */
export function OwnerPhone({ masked, phone, name, icons }: { masked: string; phone: string; name: string; icons: Record<"phone" | "eye", ReactNode> }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="phone-box">
      {icons.phone}
      <span className="phone-n">{shown ? phone : masked}</span>
      {shown && <a className="btn" href={`tel:${phone.replace(/[^+\d]/g, "")}`} aria-label={t.call(name)}>Call</a>}
      <button type="button" className="plain" aria-pressed={shown} onClick={() => setShown(!shown)}>{icons.eye}{shown ? t.hideNumber : t.showNumber}</button>
    </div>
  );
}
