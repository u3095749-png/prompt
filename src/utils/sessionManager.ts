import type { GuestSession } from "../types/studio.ts";

const GUEST_SESSION_KEY = "promptify_guest_session_v1";
const GUEST_LICENSE_KEY = "promptify_license_v1";

export function getOrCreateGuestSessionId(): string {
  try {
    let id = localStorage.getItem(GUEST_SESSION_KEY);
    if (!id) {
      id = "guest_" + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
      localStorage.setItem(GUEST_SESSION_KEY, id);
    }
    return id;
  } catch {
    return "guest_fallback_" + Date.now().toString(36);
  }
}

export function getSavedLicenseKey(): string | null {
  try {
    return localStorage.getItem(GUEST_LICENSE_KEY);
  } catch {
    return null;
  }
}

export function saveLicenseKey(key: string): void {
  try {
    localStorage.setItem(GUEST_LICENSE_KEY, key);
  } catch {
    // Ignore storage failure
  }
}

export async function fetchSessionStatus(): Promise<GuestSession> {
  const sessionId = getOrCreateGuestSessionId();
  const savedKey = getSavedLicenseKey();

  const res = await fetch("/api/session/status", {
    headers: {
      "x-guest-session-id": sessionId,
    },
  });

  if (!res.ok) {
    throw new Error("Could not fetch session status");
  }

  const session = (await res.json()) as GuestSession;

  // Auto-restore if device holds a saved license but session was cleared server-side
  if (savedKey && session.tier === "free") {
    try {
      const redeemRes = await fetch("/api/session/redeem", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-guest-session-id": sessionId,
        },
        body: JSON.stringify({ licenseKey: savedKey }),
      });
      if (redeemRes.ok) {
        const redeemed = await redeemRes.json();
        return redeemed.session as GuestSession;
      }
    } catch {
      // Ignore background restore error
    }
  }

  return session;
}

export async function redeemLicenseKey(licenseKey: string): Promise<{ success: boolean; message: string; session: GuestSession }> {
  const sessionId = getOrCreateGuestSessionId();
  const res = await fetch("/api/session/redeem", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-guest-session-id": sessionId,
    },
    body: JSON.stringify({ licenseKey }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Redemption failed");
  }

  saveLicenseKey(licenseKey.trim().toUpperCase());
  return data;
}

export async function instantCheckout(plan: "pro" | "ultra", billingCycle = "monthly"): Promise<{
  success: boolean;
  licenseKey: string;
  plan: string;
  message: string;
  session: GuestSession;
}> {
  const sessionId = getOrCreateGuestSessionId();
  const res = await fetch("/api/session/checkout", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-guest-session-id": sessionId,
    },
    body: JSON.stringify({ plan, billingCycle }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Checkout verification failed");
  }

  if (data.licenseKey) {
    saveLicenseKey(data.licenseKey);
  }

  return data;
}
