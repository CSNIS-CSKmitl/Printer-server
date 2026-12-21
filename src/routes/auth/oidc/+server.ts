// Server endpoint that accepts the PocketBase auth record returned by
// the client-side `authWithOAuth2` flow and writes the same `pb_auth`
// cookie that password login would set. After that, the user is
// redirected home — the user record was auto-created by PB on first
// OAuth login (or matched against an existing one).
//
// New OAuth users arrive with an empty `user_type` relation (PB has
// no way to know which type to assign on first login). We default-
// assign the `DEFAULT_USER_TYPE_ID` row so the navbar / role checks
// work on the very next request.

import { json, redirect } from "@sveltejs/kit";
import {
  isAdminOrSuperadmin,
  syncMissingStaffNames,
} from "#lib/server/iam-staff-sync";
import type { RequestHandler } from "./$types";
import crypto from "node:crypto";
import PocketBase from "pocketbase";
import { env } from "node:process";
import { AUTH_COOKIE } from "#lib/constants";
import { jsonErrorResponse, logError } from "#lib/server/error";

// ID of the `user_type` row that should be linked to new OAuth users
// when their record has no type yet. Must already exist in PB.
const DEFAULT_USER_TYPE_ID = "000000000000001";
const DEFAULT_OIDC_USERINFO_URL =
  "https://api.science.kmitl.ac.th/iam/oidc2/userinfo";

const ROLE_MAP: Record<string, string> = {
  student: "000000000000001",
  students: "000000000000001",
  teacher: "000000000000002",
  teachers: "000000000000002",
  guest: "000000000000003",
  guests: "000000000000003",
  staff: "000000000000004",
  reporter: "000000000000010",
  csnis_member: "000000000000011",
};

interface RecordModel {
  id: string;
  collectionId?: string;
  collectionName?: string;
  email?: string;
  username?: string;
  user_type?: string | string[] | null;
  [key: string]: unknown;
}

interface OAuthCompletePayload {
  token: string;
  record?: RecordModel;
  meta?: {
    accessToken?: string;
    rawUser?: {
      role?: string;
      [key: string]: unknown;
    };
    [key: string]: unknown;
  };
}

async function fetchOidcUserInfo(
  meta: OAuthCompletePayload["meta"],
  requestId?: string,
): Promise<Record<string, any> | null> {
  if (meta?.accessToken) {
    try {
      const userInfoUrl =
        env.OIDC_USERINFO_URL ||
        env.GOOGLE_USERINFO_URL ||
        DEFAULT_OIDC_USERINFO_URL;
      const res = await fetch(userInfoUrl, {
        headers: {
          Authorization: `Bearer ${meta.accessToken}`,
        },
      });
      if (res.ok) {
        return (await res.json()) as Record<string, any>;
      }
      const errText = await res.text().catch(() => "");
      console.error(
        `[auth/oidc] OIDC provider returned status ${res.status} when fetching user info. Body:`,
        errText,
      );
    } catch (fetchErr) {
      logError("auth/oidc.userinfo.fetch", fetchErr, { requestId });
    }
  }
  return null;
}

async function createAdminPb(): Promise<PocketBase> {
  const email = env.PB_ADMIN_EMAIL || "";
  const password = env.PB_ADMIN_PASSWORD || "";
  if (!email || !password) {
    throw new Error("PB_ADMIN_EMAIL/PB_ADMIN_PASSWORD not configured");
  }
  const pbAdmin = new PocketBase(env.POCKETBASE_URL);
  pbAdmin.autoCancellation(false);
  try {
    await pbAdmin
      .collection("_superusers")
      .authWithPassword(email, password);
  } catch {
    await pbAdmin.admins.authWithPassword(email, password);
  }
  return pbAdmin;
}

export const POST: RequestHandler = async (event) => {
  const { request, cookies, url } = event;
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if ((origin && origin !== url.origin) || fetchSite === "cross-site") {
    return jsonErrorResponse({
      event,
      status: 403,
      code: "FORBIDDEN_ORIGIN",
      message: "Cross-origin request forbidden",
      context: "auth/oidc.POST.origin",
      log: true,
    });
  }

  let payload: OAuthCompletePayload;
  try {
    payload = (await request.json()) as OAuthCompletePayload;
  } catch (parseErr) {
    return jsonErrorResponse(parseErr, {
      event,
      status: 400,
      code: "INVALID_JSON",
      message: "Invalid JSON payload",
      context: "auth/oidc.POST.parse",
    });
  }

  if (!payload?.token || (!payload?.record?.id && !payload?.meta?.accessToken)) {
    return jsonErrorResponse({
      event,
      status: 400,
      code: "INVALID_PAYLOAD",
      message: "Invalid payload",
      context: "auth/oidc.POST.validate",
      log: true,
    });
  }

  const pbVerify = new PocketBase(env.POCKETBASE_URL);
  pbVerify.autoCancellation(false);
  pbVerify.authStore.save(payload.token, null);
  let record: RecordModel | null = null;
  let sessionToken = payload.token;
  try {
    const verified = await pbVerify
      .collection("users")
      .authRefresh({ expand: "user_type" });
    record = verified?.record || null;
    sessionToken = verified?.token || payload.token;
  } catch {
    record = null;
  }

  const verifiedIdentity = payload.meta?.accessToken
    ? await fetchOidcUserInfo(payload.meta, event.locals.requestId)
    : null;
  if (verifiedIdentity && verifiedIdentity.email_verified === false) {
    return jsonErrorResponse({
      event,
      status: 401,
      code: "OIDC_UNVERIFIED_EMAIL",
      message: "OIDC email is not verified",
      context: "auth/oidc.POST.unverified",
      log: true,
    });
  }
  const verifiedEmail = String(verifiedIdentity?.email || "").trim().toLowerCase();

  if (!record?.id && env.PB_ADMIN_EMAIL && env.PB_ADMIN_PASSWORD && payload.meta?.accessToken) {
    try {
      if (verifiedEmail) {
        const pbAdmin = await createAdminPb();
        record = await pbAdmin
          .collection("users")
          .getFirstListItem(pbAdmin.filter("email = {:email}", { email: verifiedEmail }), {
            expand: "user_type",
          })
          .catch(() => null);
        if (!record) {
          const rawRole = String(
            verifiedIdentity?.profile?.role ?? verifiedIdentity?.role ?? "",
          )
            .trim()
            .toLowerCase();
          const userTypeId = ROLE_MAP[rawRole] || DEFAULT_USER_TYPE_ID;
          const randomPassword = crypto.randomBytes(24).toString("hex");
          record = (await pbAdmin.collection("users").create(
            {
              email: verifiedEmail,
              emailVisibility: true,
              verified: true,
              name: String(verifiedIdentity?.name || verifiedEmail.split("@")[0]),
              password: randomPassword,
              passwordConfirm: randomPassword,
              user_type: [userTypeId],
            },
            { expand: "user_type" },
          )) as RecordModel;
        }
      }
    } catch (createErr) {
      logError("auth/oidc.createMissingUser", createErr, {
        requestId: event.locals.requestId,
      });
    }
  }

  const recordEmail = String(record?.email || "").trim().toLowerCase();
  if (
    !record?.id ||
    (payload.record?.id && record.id !== payload.record.id) ||
    (verifiedEmail && recordEmail && verifiedEmail !== recordEmail)
  ) {
    return jsonErrorResponse({
      event,
      status: 401,
      code: "INVALID_SESSION_TOKEN",
      message: "Invalid session token",
      context: "auth/oidc.POST.mismatch",
      log: true,
    });
  }

  // Auto-assign the default user_type on first-time OAuth login.
  const hasNoRole =
    !record.user_type ||
    (Array.isArray(record.user_type) && record.user_type.length === 0);
  if (hasNoRole && env.PB_ADMIN_EMAIL && env.PB_ADMIN_PASSWORD) {
    try {
      const pbAdmin = await createAdminPb();
      const rawUser = verifiedIdentity;
      const rawRole = String(
        rawUser?.profile?.role ?? rawUser?.role ?? (record as any).iam_role ?? "",
      )
        .trim()
        .toLowerCase();
      const userTypeId = ROLE_MAP[rawRole] || DEFAULT_USER_TYPE_ID;
      const patch: Record<string, any> = { user_type: [userTypeId] };
      if (!record.name && rawUser?.name) patch.name = String(rawUser.name);
      if ((record as any).verified === false) patch.verified = true;

      record = (await pbAdmin
        .collection("users")
        .update(record.id, patch, { expand: "user_type" })) as RecordModel;
    } catch (e) {
      logError("auth/oidc.assignUserType", e, {
        requestId: event.locals.requestId,
        userId: record.id,
      });
    }
  }

  cookies.set(AUTH_COOKIE, JSON.stringify({ token: sessionToken, record }), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: !import.meta.env.DEV,
    maxAge: 60 * 60 * 24 * 7,
  });
  if (isAdminOrSuperadmin(record, identity)) {
    void syncMissingStaffNames(createAdminPb);
  }

  return json({ ok: true });
};

export const GET: RequestHandler = async () => {
  // Direct visits to this URL are pointless — bounce home.
  throw redirect(303, "/");
};
