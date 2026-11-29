// Microbase handles the OAuth2/OIDC flow and redirects back with ?code=...
// (or a client POSTs { token, record }). This endpoint exchanges the code
// or verifies the token, ensures a default `user_type` on first login, and
// persists the session as an HttpOnly `pb_auth` cookie.

import { json, redirect } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import Microbase, { type RecordModel } from "@techasit5415/microbase-sdk";
import {
  createAdminClient,
  getMicrobaseUrl,
  getOptionalAdminCredentials,
} from "$lib/pb/server";
import { AUTH_COOKIE } from "$lib/constants";

const DEFAULT_STUDENT_TYPE_ID = "000000000000001";

const ROLE_TYPE_IDS: Record<string, string> = {
  student: "000000000000001",
  students: "000000000000001",
  teacher: "000000000000002",
  teachers: "000000000000002",
  guest: "000000000000003",
  guests: "000000000000003",
  staff: "000000000000004",
  head: "000000000000005",
};

function resolveDefaultUserTypeId(record: RecordModel | null): string {
  const iamRole = String(record?.iam_role ?? "")
    .trim()
    .toLowerCase();
  return ROLE_TYPE_IDS[iamRole] ?? DEFAULT_STUDENT_TYPE_ID;
}

/**
 * Fetches the full user record from Microbase (since `/api/auth/oauth/exchange`
 * and `/api/auth/refresh` return only core auth fields without custom columns
 * like `user_type` or `iam_role`) and assigns a default `user_type` JSONB array
 * ONLY when the user currently has no roles assigned.
 */
async function ensureDefaultRole(record: RecordModel): Promise<RecordModel> {
  if (!record?.id || !getOptionalAdminCredentials()) {
    return record;
  }

  try {
    const service = await createAdminClient();
    const current = await service.collection("users").getOne(record.id);
    const hasNoRole =
      !current?.user_type ||
      (Array.isArray(current.user_type) && current.user_type.length === 0);

    if (hasNoRole) {
      const userTypeId = resolveDefaultUserTypeId(current);
      console.log(
        `[auth/oidc] Assigning default user_type: ["${userTypeId}"] to user ID: "${record.id}"`,
      );
      return await service
        .collection("users")
        .update(record.id, { user_type: [userTypeId] });
    }

    return current;
  } catch (cause) {
    console.error(
      "[auth/oidc] Failed to check/assign default user_type:",
      cause instanceof Error ? cause.message : cause,
    );
    return record;
  }
}

export const POST: RequestHandler = async ({ request, cookies, url }) => {
  const payload = await request.json().catch(() => null);
  const token = payload?.token;
  const claimedId = payload?.record?.id;
  if (typeof token !== "string" || typeof claimedId !== "string") {
    return json(
      { ok: false, error: "Missing Microbase credentials." },
      { status: 400 },
    );
  }

  try {
    const mb = new Microbase(getMicrobaseUrl());
    mb.autoCancellation(false);
    mb.authStore.save(token, null);
    const refreshed = await mb.collection("users").authRefresh();
    let record = refreshed.record;
    if (!record?.id || record.id !== claimedId) {
      return json(
        { ok: false, error: "Microbase account does not match." },
        { status: 401 },
      );
    }

    record = await ensureDefaultRole(record);

    cookies.set(
      AUTH_COOKIE,
      JSON.stringify({ token: refreshed.token || token, record }),
      {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: url.protocol === "https:",
        maxAge: 60 * 60 * 24 * 7,
      },
    );
    return json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    console.error(
      "[auth/oidc] Microbase sign-in failed:",
      cause instanceof Error ? cause.message : cause,
    );
    return json(
      { ok: false, error: "Could not complete Microbase sign-in." },
      { status: 503 },
    );
  }
};

export const GET: RequestHandler = async ({ url, cookies }) => {
  const oauthError = url.searchParams.get("error");
  if (oauthError) {
    throw redirect(303, `/login?error=${encodeURIComponent(oauthError)}`);
  }

  const code = url.searchParams.get("code");
  if (!code) {
    throw redirect(303, "/");
  }

  try {
    const mb = new Microbase(getMicrobaseUrl());
    mb.autoCancellation(false);
    const auth = await mb.exchangeOAuth2Code(code);
    if (!auth.token || !auth.record?.id) {
      throw redirect(303, "/login?error=oidc_failed");
    }
    const record = await ensureDefaultRole(auth.record);
    cookies.set(AUTH_COOKIE, JSON.stringify({ token: auth.token, record }), {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: url.protocol === "https:",
      maxAge: 60 * 60 * 24 * 7,
    });
  } catch (cause) {
    if (
      typeof cause === "object" &&
      cause !== null &&
      "status" in cause &&
      "location" in cause
    ) {
      throw cause;
    }
    console.error(
      "[auth/oidc] OAuth code exchange failed:",
      cause instanceof Error ? cause.message : cause,
    );
    throw redirect(303, "/login?error=oidc_failed");
  }

  throw redirect(303, "/");
};
