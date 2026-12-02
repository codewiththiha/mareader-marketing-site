// The single open donation; its QR is stored so a refresh never calls create again.
export interface ActiveDonation {
  checkoutId: string;
  orderId: string;
  amount: number;
  qr: string;
  expiresAt: number;
}

const KEY = "mareader-donation";

export function loadActive(): ActiveDonation | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ActiveDonation) : null;
  } catch {
    return null;
  }
}

export function saveActive(donation: ActiveDonation): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(donation));
  } catch {
    // private mode: the donation lives for this page only
  }
}

export function clearActive(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nothing stored, nothing to clear
  }
}
