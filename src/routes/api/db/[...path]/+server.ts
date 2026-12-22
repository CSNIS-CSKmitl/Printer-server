import type { RequestHandler } from "@sveltejs/kit";
import { env } from "node:process";
import { jsonErrorResponse } from "#lib/server/error";

export const trailingSlash = "ignore";

function normalizeSubPath(rawPathname: string): string | null {
  let decoded = rawPathname.replace(/^\/api\/db/, "") || "/";
  for (let i = 0; i < 3; i++) {
    try {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    } catch {
      return null;
    }
  }
  try {
    return new URL(decoded, "http://pb.local").pathname.replace(/\/{2,}/g, "/");
  } catch {
    return null;
  }
}

const ALLOWED_PROXY_PATHS = [
  /^\/api\/collections\/users\/(auth-methods|auth-with-oauth2|auth-with-password|auth-refresh)$/,
  /^\/api\/oauth2-redirect$/,
  /^\/api\/realtime$/,
];

export const fallback: RequestHandler = async ({ request, fetch, locals }) => {
  const pocketbaseUrl = env.POCKETBASE_URL || "http://192.168.15.14:8080";
  const url = new URL(request.url);
  const subPath = normalizeSubPath(url.pathname);

  if (
    !subPath ||
    !ALLOWED_PROXY_PATHS.some((re) => re.test(subPath.toLowerCase()))
  ) {
    return new Response(null, { status: 404 });
  }

  const targetUrl = `${pocketbaseUrl.replace(/\/+$/, "")}${subPath}${url.search}`;

  const headers = new Headers();
  for (const [key, value] of request.headers.entries()) {
    if (
      ![
        "host",
        "cookie",
        "accept-encoding",
        "content-length",
        "connection",
        "transfer-encoding",
      ].includes(key.toLowerCase())
    ) {
      headers.set(key, value);
    }
  }

  try {
    const body = request.body || undefined;
    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers,
      body,
      redirect: "manual",
      // @ts-ignore Node fetch requires this when forwarding a request stream.
      duplex: body ? "half" : undefined,
    });

    const responseHeaders = new Headers(upstream.headers);
    for (const key of [
      "content-encoding",
      "content-length",
      "connection",
      "transfer-encoding",
    ]) {
      responseHeaders.delete(key);
    }

    const location = responseHeaders.get("location");
    if (location) {
      const cleanPb = pocketbaseUrl.replace(/\/+$/, "");
      if (location.startsWith(cleanPb)) {
        responseHeaders.set("location", location.replace(cleanPb, "/api/db"));
      } else if (location.startsWith("/") && !location.startsWith("/api/db")) {
        responseHeaders.set("location", `/api/db${location}`);
      }
    }

    const isHtml =
      responseHeaders.get("content-type")?.includes("text/html") || false;
    return new Response(isHtml ? await upstream.arrayBuffer() : upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (err) {
    return jsonErrorResponse({
      status: 502,
      code: "POCKETBASE_PROXY_ERROR",
      message: "ไม่สามารถเชื่อมต่อฐานข้อมูลได้ในขณะนี้",
      requestId: locals.requestId,
      context: "api/db.fallback",
      cause: err,
    });
  }
};
