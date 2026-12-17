/** Short-lived in-tab receipt so confirm can call /api/book/event with the archive proof. */
const STORAGE_KEY = "caldiy.stagingConsentReceipt";

function memory(): { receipt?: string } {
  const g = globalThis as typeof globalThis & { __caldiyStagingConsent?: { receipt?: string } };
  if (!g.__caldiyStagingConsent) g.__caldiyStagingConsent = {};
  return g.__caldiyStagingConsent;
}

export function setStagingConsentReceipt(value: string) {
  if (!/^[a-zA-Z0-9_.-]{40,170}$/.test(value)) throw new Error("Invalid staging receipt");
  memory().receipt = value;
  try {
    sessionStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Private mode / blocked storage — memory fallback only.
  }
}

export function takeStagingConsentReceipt() {
  const fromMemory = memory().receipt;
  memory().receipt = undefined;
  let fromStorage: string | undefined;
  try {
    fromStorage = sessionStorage.getItem(STORAGE_KEY) || undefined;
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    fromStorage = undefined;
  }
  const value = fromMemory || fromStorage;
  if (value && !/^[a-zA-Z0-9_.-]{40,170}$/.test(value)) return undefined;
  return value;
}

export function peekStagingConsentReceipt() {
  try {
    return memory().receipt || sessionStorage.getItem(STORAGE_KEY) || undefined;
  } catch {
    return memory().receipt;
  }
}
