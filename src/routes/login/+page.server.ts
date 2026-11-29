// Login server action — authenticates against the regular `users`
// collection using email (or username resolved to email) + password.
// The `_superusers` collection is reserved for Microbase administration
// only and is NOT a login path.

import { fail, redirect } from "@sveltejs/kit";
import type { Actions, PageServerLoad } from "./$types";
import { getAdminClient } from "$lib/server/functions/pocketbase/getAdminClient";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  access_denied:
    "บัญชีนี้ไม่ได้รับอนุญาตให้เข้าใช้งานระบบ (ตรวจสอบสิทธิ์ภาควิชาวิทยาการคอมพิวเตอร์)",
  oidc_failed: "ไม่สามารถเข้าสู่ระบบด้วย KMITL IAM ได้ กรุณาลองใหม่อีกครั้ง",
};

export const load: PageServerLoad = async ({ locals, url }) => {
  if (locals.user) throw redirect(303, "/");
  const rawError = url.searchParams.get("error")?.trim() ?? "";
  const oauthError = rawError
    ? (OAUTH_ERROR_MESSAGES[rawError] ??
      "ไม่สามารถเข้าสู่ระบบด้วย KMITL IAM ได้ กรุณาลองใหม่อีกครั้ง")
    : null;
  return { oauthError };
};

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const data = await request.formData();
    const identity = String(
      data.get("identity") ?? data.get("username") ?? "",
    ).trim();
    const password = String(data.get("password") ?? "");

    if (!identity || !password) {
      return fail(400, {
        username: identity,
        error: "Username/email and password are required.",
      });
    }

    // Microbase `/api/auth/login` authenticates by email. If the user entered a
    // username without `@`, resolve it to their email via the admin client.
    let loginEmail = identity;
    if (!identity.includes("@")) {
      try {
        const adminMb = await getAdminClient();
        if (adminMb.authStore.isValid) {
          const matched = await adminMb
            .collection("users")
            .getFirstListItem(
              adminMb.filter("username = {:u}", { u: identity }),
            );
          if (typeof matched?.email === "string" && matched.email) {
            loginEmail = matched.email;
          }
        }
      } catch {
        // Fall through to authWithPassword which will return the generic 401 error
      }
    }

    try {
      await locals.pb.collection("users").authWithPassword(loginEmail, password);
    } catch {
      return fail(401, {
        username: identity,
        error: "Invalid username, email, or password.",
      });
    }

    throw redirect(303, "/");
  },
};
