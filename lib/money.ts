/**
 * Money helpers. The API speaks integer kobo (1 NGN = 100 kobo) everywhere; we convert only at
 * the edges and never multiply floats (implement.md §4.5).
 */

const full = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const whole = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

const compact = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  notation: "compact",
  maximumFractionDigits: 1,
});

/** ₦1,250.50 — tables, confirm dialogs, anything someone may act on. */
export function formatNaira(kobo: number | null | undefined): string {
  return full.format((kobo ?? 0) / 100);
}

/** ₦1,251 — cards where kobo would be noise. */
export function formatNairaWhole(kobo: number | null | undefined): string {
  return whole.format(Math.round((kobo ?? 0) / 100));
}

/** ₦1.2M — stat cards and charts. */
export function formatNairaCompact(kobo: number | null | undefined): string {
  return compact.format((kobo ?? 0) / 100);
}

/** Kobo → naira as a number, for animated counters only (display, never maths). */
export function koboToNaira(kobo: number | null | undefined): number {
  return (kobo ?? 0) / 100;
}

/**
 * Parse what a person typed ("1,250.5", "₦ 2000") into integer kobo with string maths only.
 * Returns null for anything that is not a non-negative amount with at most 2 decimals.
 */
export function toKobo(input: string): number | null {
  const cleaned = input.replace(/[₦,\s]/g, "");
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const [int, frac = ""] = cleaned.split(".");
  const kobo = BigInt(int) * BigInt(100) + BigInt((frac + "00").slice(0, 2));
  if (kobo > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(kobo);
}

/** Integer kobo → the plain string a person would type ("1250.5" → "1250.50"). */
export function koboToInput(kobo: number): string {
  const naira = Math.floor(kobo / 100);
  const rest = kobo % 100;
  return rest ? `${naira}.${String(rest).padStart(2, "0")}` : String(naira);
}
