// donor — the name and message this browser remembers for the next donation
import { cleanDonor, type Donor } from "./amount";

const KEY = "mareader-donor";

export function loadDonor(): Donor {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { name: "", message: "" };
    const parsed = JSON.parse(raw) as Partial<Donor>;
    return cleanDonor({ name: parsed.name ?? "", message: parsed.message ?? "" });
  } catch {
    return { name: "", message: "" };
  }
}

export function saveDonor(donor: Donor): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(cleanDonor(donor)));
  } catch {
    // storage full or blocked: the fields still work, they just are not remembered
  }
}
