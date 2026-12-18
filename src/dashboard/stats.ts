import type { FeePreviewRow } from "../admin-client";

/** Paise → "₹15", "₹1,230.50". The amounts come from the fee settings (FE-02), never typed here. */
export const rupees = (paise: number) => {
  const r = paise / 100;
  return "₹" + r.toLocaleString("en-IN", { minimumFractionDigits: Number.isInteger(r) ? 0 : 2, maximumFractionDigits: 2 });
};

/** Pick one cell of the fee preview (model × source); null when the row is missing. */
export const feeCell = (rows: FeePreviewRow[], model: string, source: string) => rows.find((r) => r.model === model && r.source === source) ?? null;

export const FUNNEL_LABEL: Record<string, string> = { requested: "Requested", confirmed: "Confirmed", arrived: "Arrived", done: "Done" };

export const DAY_CHOICES = [7, 14, 30, 90] as const;
/** ?days= from the URL: only the offered windows (the server accepts 1 to 90). */
export const cleanDays = (v: string | string[] | undefined, fallback = 14): number => {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return (DAY_CHOICES as readonly number[]).includes(n) ? n : fallback;
};
export const share = (n: number, of: number) => (of > 0 ? `${Math.round((n / of) * 100)} %` : "–");
