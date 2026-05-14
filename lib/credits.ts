// lib/credits.ts
// Simple localStorage-based credit system.
// In production: replace with a database (Planetscale, Supabase, etc.)
// keyed by session/user ID from NextAuth.

export const FREE_CREDITS = 3;
export const CREDIT_KEY = "pdfstudio_credits";
export const USED_KEY = "pdfstudio_used";

export function getCredits(): number {
  if (typeof window === "undefined") return 0;
  const stored = localStorage.getItem(CREDIT_KEY);
  if (stored === null) {
    localStorage.setItem(CREDIT_KEY, String(FREE_CREDITS));
    return FREE_CREDITS;
  }
  return parseInt(stored, 10) || 0;
}

export function getTotalUsed(): number {
  if (typeof window === "undefined") return 0;
  return parseInt(localStorage.getItem(USED_KEY) || "0", 10);
}

export function consumeCredit(): boolean {
  const credits = getCredits();
  if (credits <= 0) return false;
  localStorage.setItem(CREDIT_KEY, String(credits - 1));
  localStorage.setItem(USED_KEY, String(getTotalUsed() + 1));
  return true;
}

export function addCredits(amount: number): void {
  if (typeof window === "undefined") return;
  const current = getCredits();
  localStorage.setItem(CREDIT_KEY, String(current + amount));
}
