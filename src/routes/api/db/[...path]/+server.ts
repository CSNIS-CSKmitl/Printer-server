import { error, type RequestHandler } from "@sveltejs/kit";
import { getMicrobaseUrl } from "$lib/pb/server";
import { AUTH_COOKIE } from "$lib/constants";

export const trailingSlash = "ignore";

export const fallback: RequestHandler = async ({ request, fetch, cookies }) => {
  const dbUrl = getMicrobaseUrl();
  const url = new URL(request.url);

  // Match the subpath after /api/db
  let subPath = url.pathname.replace(/^\/api\/db/, "") || "/";
  // Admin dashboard strictly requires trailing slash for /_/
  if (subPath === "/_") {
    subPath = "/_/";
  }

  const targetUrl = `${dbUrl.replace(/\/+$/, "")}${subPath}${url.search}`;

  // Clone the headers from the incoming request, omitting connection/encoding/host
  const headers = new Headers();
  for (const [key, value] of request.headers.entries()) {
    if (
      ![
        "host",
        "accept-encoding",
        "content-length",
        "connection",
        "transfer-encoding",
      ].includes(key.toLowerCase())
    ) {
      headers.set(key, value);
    }
  }

  // Browser EventSource cannot set Authorization headers and cannot read the
  // HttpOnly `pb_auth` cookie; forward the session JWT to Microbase's SSE
  // endpoint so row-level realtime rules authorize the logged-in user.
  if (
    subPath === "/api/realtime" &&
    !headers.has("authorization") &&
    !url.searchParams.has("token")
  ) {
    const rawCookie = cookies.get(AUTH_COOKIE);
    if (rawCookie) {
      try {
        const parsed = JSON.parse(rawCookie) as { token?: string };
        if (parsed?.token) {
          headers.set("Authorization", `Bearer ${parsed.token}`);
        }
      } catch {
        // ignore corrupt cookie
      }
    }
  }

  try {
    const body = request.body ? request.body : undefined;

    let upstream = await fetch(targetUrl, {
      method: request.method,
      headers,
      body,
      redirect: "manual",
      // @ts-ignore
      duplex: body ? "half" : undefined,
    });

    // If Microbase tries to redirect /_ to /_/, follow it internally to prevent redirect loops
    if ([301, 302, 307, 308].includes(upstream.status)) {
      const loc = upstream.headers.get("location");
      if (loc === "/_/" || loc === "/_" || loc?.endsWith("/_/")) {
        upstream = await fetch(`${dbUrl.replace(/\/+$/, "")}/_/${url.search}`, {
          method: "GET",
          headers,
        });
      }
    }

    const responseHeaders = new Headers(upstream.headers);
    for (const key of [
      "content-encoding",
      "content-length",
      "connection",
      "transfer-encoding",
    ]) {
      responseHeaders.delete(key);
    }

    // Rewrite Location header if Microbase issues a redirect anywhere else
    const location = responseHeaders.get("location");
    if (location) {
      const cleanDb = dbUrl.replace(/\/+$/, "");
      if (location.startsWith(cleanDb)) {
        responseHeaders.set("location", location.replace(cleanDb, "/api/db"));
      } else if (location.startsWith("/") && !location.startsWith("/api/db")) {
        responseHeaders.set("location", `/api/db${location}`);
      }
    }

    const isHtml =
      responseHeaders.get("content-type")?.includes("text/html") ?? false;
    const responseBody = isHtml ? await upstream.arrayBuffer() : upstream.body;

    // Return the response back to the client
    return new Response(responseBody, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (err) {
    console.error("[DB Proxy Error]:", err);
    throw error(502, "Bad Gateway");
  }
};
