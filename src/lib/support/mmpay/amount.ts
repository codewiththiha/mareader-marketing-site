// Pure amount rules for the MMPay donation form.
export const MIN_AMOUNT = 1000;
export const PRESETS = [1000, 2500, 5000, 10000];
export const TIMER_SECONDS = 15 * 60;
export const MAX_DIGITS = 9;

export interface SanitizeResult {
  value: string;
  decimal: boolean;
}

export type AmountCheck = { ok: true; amount: number } | { ok: false; reason: string };

// Keeps digits only; text after a decimal point is dropped and flagged so the form can warn.
export function sanitize(raw: string): SanitizeResult {
  const decimal = raw.includes(".");
  const whole = decimal ? raw.slice(0, raw.indexOf(".")) : raw;
  const digits = whole
    .replace(/\D/g, "")
    .slice(0, MAX_DIGITS)
    .replace(/^0+(?=\d)/, "");
  return { value: digits, decimal };
}

// Returns the amount as a number, or the reason it cannot be used.
export function checkAmount(value: string): AmountCheck {
  if (value === "") return { ok: false, reason: "empty" };
  const amount = Number(value);
  if (!Number.isSafeInteger(amount)) return { ok: false, reason: "invalid" };
  if (amount < MIN_AMOUNT) return { ok: false, reason: "minimum" };
  return { ok: true, amount };
}

// Formats whole kyat with grouping and the MMK code, never a currency sign.
export function formatMMK(amount: number): string {
  return `${Math.trunc(amount).toLocaleString("en-US")} MMK`;
}
