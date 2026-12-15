/** Short-lived in-tab receipt so confirm can call /api/book/event with the archive proof. */
let receipt: string | undefined;

export function setStagingConsentReceipt(value: string) {
  if (!/^[a-zA-Z0-9_.-]{40,170}$/.test(value)) throw new Error("Invalid staging receipt");
  receipt = value;
}

export function takeStagingConsentReceipt() {
  const value = receipt;
  receipt = undefined;
  return value;
}

export function peekStagingConsentReceipt() {
  return receipt;
}
