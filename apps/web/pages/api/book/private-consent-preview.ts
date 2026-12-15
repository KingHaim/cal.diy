import type { NextApiRequest, NextApiResponse } from "next";

type Result = { error: string } | { sent: true } | { verified: true } | { reservation: string };
const TEST_DB = /^postgresql:\/\/booking_fixture:[^@]+@127\.0\.0\.1:5547\/booking_fixture$/;
const LOCAL_URL = "http://localhost:3000";

export const config = { api: { bodyParser: { sizeLimit: "16kb" } } };

function object(input: unknown): input is Record<string, unknown> {
  return !!input && typeof input === "object" && !Array.isArray(input);
}

export default async function handler(req: NextApiRequest, res: NextApiResponse<Result>) {
  res.setHeader("Cache-Control", "no-store");
  // No clinical dependence and no route outside the local, synthetic preview.
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.CONSENT_PRIVATE_BROWSER_SMOKE !== "1" ||
    !TEST_DB.test(process.env.DATABASE_URL || "") ||
    process.env.NEXT_PUBLIC_WEBAPP_URL !== LOCAL_URL ||
    req.headers.host !== "localhost:3000"
  ) return res.status(404).json({ error: "Not available" });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (req.headers.origin !== LOCAL_URL || req.headers["content-type"] !== "application/json") {
    return res.status(403).json({ error: "Not allowed" });
  }
  const route: unknown = req.body;
  if (!object(route) || !object(route.payload)) return res.status(400).json({ error: "Invalid request" });
  const action = route.action;
  if (action !== "request-code" && action !== "verify-code" && action !== "archive-and-confirm") {
    return res.status(400).json({ error: "Invalid request" });
  }
  const bridgePort = process.env.CONSENT_PREVIEW_BRIDGE_PORT || "";
  const bridgeSecret = process.env.CONSENT_PREVIEW_BRIDGE_SECRET || "";
  if (!/^[1-9][0-9]{0,4}$/.test(bridgePort) || Number(bridgePort) > 65535 ||
      !/^[A-Za-z0-9_-]{43}$/.test(bridgeSecret)) {
    return res.status(503).json({ error: "Consent preview unavailable" });
  }
  try {
    const result = await fetch(`http://127.0.0.1:${bridgePort}/${action}`, {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      headers: { Authorization: "Bearer " + bridgeSecret, "Content-Type": "application/json" },
      body: JSON.stringify(route.payload),
      signal: AbortSignal.timeout(6000),
    });
    if (!result.ok) return res.status(409).json({ error: "Consent step not completed" });
    const data: unknown = await result.json();
    if (object(data)) {
      if (action === "request-code" && data.sent === true) return res.status(200).json({ sent: true });
      if (action === "verify-code" && data.verified === true) return res.status(200).json({ verified: true });
      if (action === "archive-and-confirm" && typeof data.reservation === "string" &&
          /^[a-f0-9]{32}$/.test(data.reservation)) {
        return res.status(200).json({ reservation: data.reservation });
      }
    }
  } catch {
    // Don't report endpoint, verification code, document, or authorization information.
  }
  return res.status(503).json({ error: "Consent preview unavailable" });
}
