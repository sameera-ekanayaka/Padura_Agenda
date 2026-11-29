import crypto from "node:crypto";

export const ADMIN_PIN_COOKIE = "padura_admin_pin";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

export function getConfiguredPin(): string {
  return process.env.ADMIN_PIN?.trim() || "2026";
}

export function isUsingDefaultPin(): boolean {
  return !process.env.ADMIN_PIN?.trim();
}

function getSigningSecret(): string {
  return (
    process.env.ADMIN_PIN_SECRET?.trim() ||
    `${getConfiguredPin()}::padura-2026-kln-backstage-hmac`
  );
}

function sha256(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

export function verifyPinConstantTime(candidate: string): boolean {
  const expectedHash = sha256(getConfiguredPin());
  const candidateHash = sha256(candidate.trim());
  return crypto.timingSafeEqual(expectedHash, candidateHash);
}

function signPayload(payload: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload, "utf8")
    .digest("hex");
}

export function createAdminPinToken(): string {
  const expiresAt = String(Date.now() + SESSION_TTL_MS);
  const sig = signPayload(expiresAt);
  return `${expiresAt}.${sig}`;
}

export function verifyAdminPinToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [expiresAtStr, providedSig] = parts;
  const expiresAt = Number.parseInt(expiresAtStr, 10);
  if (Number.isNaN(expiresAt) || Date.now() > expiresAt) {
    return false;
  }

  const expectedSig = signPayload(expiresAtStr);
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

export function getConfiguredBackstagePath(): string | null {
  const configured =
    process.env.ADMIN_ROUTE_KEY?.trim() ||
    (process.env.NODE_ENV !== "production" ? "dev-backstage-2026" : "");

  return configured ? `/backstage/${configured}` : null;
}

/**
 * Constant-time verification for the secret backstage URL path segment (`/backstage/[secret]`).
 * Fails closed in production if `ADMIN_ROUTE_KEY` is not configured.
 */
export function verifyAdminRouteKey(candidate: string): boolean {
  const configured =
    process.env.ADMIN_ROUTE_KEY?.trim() ||
    (process.env.NODE_ENV !== "production" ? "dev-backstage-2026" : "");

  if (!configured || !candidate.trim()) {
    return false;
  }

  const expectedHash = sha256(configured);
  const candidateHash = sha256(candidate.trim());
  return crypto.timingSafeEqual(expectedHash, candidateHash);
}
