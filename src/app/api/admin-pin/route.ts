import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_PIN_COOKIE,
  createAdminPinToken,
  getConfiguredBackstagePath,
  isUsingDefaultPin,
  verifyAdminPinToken,
  verifyPinConstantTime,
} from "@/lib/adminPin";

const MAX_ATTEMPTS = 5;
const COOLDOWN_MS = 60 * 1000;

const failedAttemptsByIp = new Map<
  string,
  { count: number; lockedUntil: number }
>();

function getClientKey(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "local";
}

export async function GET(req: NextRequest) {
  const token = req.cookies.get(ADMIN_PIN_COOKIE)?.value;
  const unlocked = verifyAdminPinToken(token);

  return NextResponse.json({
    unlocked,
    backstagePath: unlocked ? getConfiguredBackstagePath() : null,
    usingDefaultPin: isUsingDefaultPin(),
  });
}

export async function POST(req: NextRequest) {
  const clientKey = getClientKey(req);
  const now = Date.now();
  const record = failedAttemptsByIp.get(clientKey);

  if (record && record.lockedUntil > now) {
    const retryAfterSec = Math.ceil((record.lockedUntil - now) / 1000);
    return NextResponse.json(
      {
        unlocked: false,
        error: `Too many incorrect attempts. Try again in ${retryAfterSec}s.`,
      },
      { status: 429 }
    );
  }

  let body: { pin?: unknown };
  try {
    body = (await req.json()) as { pin?: unknown };
  } catch {
    return NextResponse.json(
      { unlocked: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const candidatePin = typeof body.pin === "string" ? body.pin : "";
  if (!candidatePin.trim()) {
    return NextResponse.json(
      { unlocked: false, error: "Please enter the backstage PIN." },
      { status: 400 }
    );
  }

  if (!verifyPinConstantTime(candidatePin)) {
    const nextCount = (record?.lockedUntil && record.lockedUntil <= now ? 0 : record?.count ?? 0) + 1;
    const lockedUntil = nextCount >= MAX_ATTEMPTS ? now + COOLDOWN_MS : 0;
    failedAttemptsByIp.set(clientKey, {
      count: nextCount,
      lockedUntil,
    });

    const remaining = Math.max(0, MAX_ATTEMPTS - nextCount);
    return NextResponse.json(
      {
        unlocked: false,
        error:
          lockedUntil > 0
            ? "Too many incorrect attempts. Locked for 60 seconds."
            : `Incorrect PIN. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`,
      },
      { status: 401 }
    );
  }

  // Success: clear rate limit and set HttpOnly signed cookie
  failedAttemptsByIp.delete(clientKey);
  const token = createAdminPinToken();

  const res = NextResponse.json({
    unlocked: true,
    backstagePath: getConfiguredBackstagePath(),
    usingDefaultPin: isUsingDefaultPin(),
  });

  res.cookies.set(ADMIN_PIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ unlocked: false });
  res.cookies.set(ADMIN_PIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
