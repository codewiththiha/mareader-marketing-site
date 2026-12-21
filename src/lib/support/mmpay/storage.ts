// Browser copies of the open payment and of an unfinished checkout request.
import type { OrderStatus } from "./api";
import type { Donor } from "./amount";

export interface Donation {
  checkoutId: string;
  orderId: string;
  amount: number;
  qr: string;
  cancelToken: string;
  expiresAt: number;
  status: OrderStatus;
  transactionRefId: string | null;
  settledAt: number | null;
  donor?: Donor;
  donorRecorded?: boolean;
}

export interface Intent {
  checkoutId: string;
  amount: number;
  donor?: Donor;
}

export const DONATION_KEY = "mareader-donation";
export const INTENT_KEY = "mareader-checkout-intent";

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // private mode keeps the payment for this page only
  }
}

function drop(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // nothing stored, nothing to clear
  }
}

export const loadDonation = () => read<Donation>(DONATION_KEY);
export const saveDonation = (donation: Donation) => write(DONATION_KEY, donation);
export const clearDonation = () => drop(DONATION_KEY);
export const loadIntent = () => read<Intent>(INTENT_KEY);
export const saveIntent = (intent: Intent) => write(INTENT_KEY, intent);
export const clearIntent = () => drop(INTENT_KEY);
