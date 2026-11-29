import type { Cookies } from "@sveltejs/kit";
import { createMicrobaseClient, type UsersRecord } from "../../pocketbase";
import { AUTH_COOKIE, type SessionUser } from "../../session";

export async function getSessionUser(
  cookies: Cookies,
): Promise<SessionUser | null> {
  const raw = cookies.get(AUTH_COOKIE);
  if (!raw) return null;

  let parsed: { token?: string; record?: UsersRecord | null };
  try {
    parsed = JSON.parse(raw);
  } catch {
    cookies.delete(AUTH_COOKIE, { path: "/" });
    return null;
  }
  if (!parsed.token) return null;

  const mb = createMicrobaseClient();
  mb.authStore.save(parsed.token, parsed.record ?? null);

  try {
    if (!mb.authStore.isValid) return null;
    const refreshed = await mb.collection("users").authRefresh<UsersRecord>();
    const u = refreshed.record;
    if (!u?.id) {
      cookies.delete(AUTH_COOKIE, { path: "/" });
      return null;
    }
    return {
      id: u.id,
      email: u.email,
      name: u.name,
      username: u.username,
      role: u.role,
      token: mb.authStore.token,
    };
  } catch {
    cookies.delete(AUTH_COOKIE, { path: "/" });
    return null;
  }
}
