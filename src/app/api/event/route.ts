import { NextRequest, NextResponse } from "next/server";
import { ADMIN_PIN_COOKIE, verifyAdminPinToken } from "@/lib/adminPin";
import { EVENT_DOC_COLLECTION, EVENT_DOC_ID } from "@/lib/config";
import type { PaduraEventDoc } from "@/types/event";

type FirestoreRestValue =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { stringValue: string }
  | { arrayValue: { values: FirestoreRestValue[] } }
  | { mapValue: { fields: Record<string, FirestoreRestValue> } };

function toFirestoreValue(val: unknown): FirestoreRestValue | undefined {
  if (val === undefined) return undefined;
  if (val === null) return { nullValue: null };
  if (typeof val === "boolean") return { booleanValue: val };
  if (typeof val === "number") {
    if (Number.isInteger(val)) return { integerValue: String(val) };
    return { doubleValue: val };
  }
  if (typeof val === "string") return { stringValue: val };
  if (Array.isArray(val)) {
    const values = val
      .map((item) => toFirestoreValue(item))
      .filter((item): item is FirestoreRestValue => item !== undefined);
    return { arrayValue: { values } };
  }
  if (typeof val === "object") {
    const fields: Record<string, FirestoreRestValue> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      const converted = toFirestoreValue(v);
      if (converted !== undefined) {
        fields[k] = converted;
      }
    }
    return { mapValue: { fields } };
  }
  return undefined;
}

async function signInServerWriter(): Promise<string> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  const email = process.env.FIREBASE_WRITER_EMAIL?.trim();
  const password = process.env.FIREBASE_WRITER_PASSWORD?.trim();

  if (!apiKey || !email || !password) {
    throw new Error("Server Firebase writer credentials are not configured.");
  }

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(
      apiKey
    )}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );

  const data = (await res.json()) as {
    idToken?: string;
    error?: { message?: string };
  };
  if (!res.ok || !data.idToken) {
    throw new Error(
      data.error?.message || "Failed to authenticate server Firestore writer."
    );
  }
  return data.idToken;
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get(ADMIN_PIN_COOKIE)?.value;
  if (!verifyAdminPinToken(token)) {
    return NextResponse.json(
      { error: "Backstage PIN session expired or locked. Please unlock again." },
      { status: 401 }
    );
  }

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  if (!projectId) {
    return NextResponse.json(
      { error: "Firebase project ID is not configured." },
      { status: 500 }
    );
  }

  let body: PaduraEventDoc;
  try {
    body = (await req.json()) as PaduraEventDoc;
  } catch {
    return NextResponse.json(
      { error: "Invalid schedule payload." },
      { status: 400 }
    );
  }

  const encoded = toFirestoreValue(body);
  if (!encoded || !("mapValue" in encoded)) {
    return NextResponse.json(
      { error: "Invalid schedule document structure." },
      { status: 400 }
    );
  }

  try {
    const idToken = await signInServerWriter();
    const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/databases/(default)/documents/${EVENT_DOC_COLLECTION}/${EVENT_DOC_ID}`;

    const firestoreRes = await fetch(docUrl, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ fields: encoded.mapValue.fields }),
    });

    if (!firestoreRes.ok) {
      const errJson = (await firestoreRes.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      return NextResponse.json(
        {
          error:
            errJson.error?.message ||
            `Firestore write failed (${firestoreRes.status}).`,
        },
        { status: firestoreRes.status }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to save schedule.",
      },
      { status: 500 }
    );
  }
}
