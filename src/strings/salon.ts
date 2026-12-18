// Salon page text rendered on the server (kept out of the browser bundle, TE-06). English only.
import { proofView } from "./queue";

export const detail = {
  ...proofView,
  back: "Back to queue",
  summary: "Application",
  fields: { type: "Type", area: "Area", address: "Address", chairs: "Chairs", whatsapp: "Salon WhatsApp", submitted: "Submitted", status: "Status", home: "Home-based" },
  yes: "Yes",
  no: "No",
  none: "Not given",
  owner: "Owner",
  ownerPhone: "Phone",
  call: "Call",
  callLabel: (name: string) => `Call ${name}`,
  services: "Services",
  svc: { name: "Service", duration: "Minutes", price: "Price" },
  hours: "Opening hours",
  days: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  history: "Earlier rejections",
  historyRow: (at: string, reason: string | null) => `${at}: ${reason ?? "No reason recorded"}`,
  photos: "Shop-front photo",
  noPhoto: "No shop-front photo uploaded.",
  proofs: "Shop proof",
  noProofs: "No proof uploaded.",
  proofHelp: "Showing a proof issues a 5-minute link and is written to the audit log. \"Viewed\" means a link was issued.",
  proofTypes: { gumasta: "Gumasta", gst: "GST", udyam: "Udyam", utility_bill: "Utility bill" } as Record<string, string>,
  proofUploaded: (at: string) => `uploaded ${at}`,
};
