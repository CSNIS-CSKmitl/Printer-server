import { json } from "@sveltejs/kit";
import { createHash } from "node:crypto";
import { loadAnnouncements } from "#lib/server/announcements";
import { jsonErrorResponse, logError } from "#lib/server/error";
import { getAdminClient } from "#lib/server/functions/pocketbase/getAdminClient";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async (event) => {
  try {
    return json(
      {
        items: await loadAnnouncements(event.locals.pb, "printer"),
        configured: true,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (cause) {
    const missing = (cause as { status?: number }).status === 404;
    if (missing) {
      logError("api/announcements.GET.notConfigured", cause, {
        requestId: event.locals.requestId,
        level: "warn",
        status: 404,
      });
      return json(
        { items: [], configured: false },
        { status: 200, headers: { "Cache-Control": "no-store" } },
      );
    }
    return jsonErrorResponse(cause, {
      event,
      status: 503,
      code: "ANNOUNCEMENTS_UNAVAILABLE",
      message: "ไม่สามารถโหลดประกาศได้ในขณะนี้",
      context: "api/announcements.GET",
      headers: { "Cache-Control": "no-store" },
    });
  }
};

const readRateLimit = new Map<string, { count: number; resetAt: number }>();
const READ_LIMIT_WINDOW_MS = 60_000;
const READ_LIMIT_MAX = 30;

function checkReadRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = readRateLimit.get(key);
  if (!entry || now > entry.resetAt) {
    if (readRateLimit.size > 5000) {
      for (const [k, v] of readRateLimit) {
        if (now > v.resetAt) readRateLimit.delete(k);
      }
    }
    readRateLimit.set(key, { count: 1, resetAt: now + READ_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= READ_LIMIT_MAX) return false;
  entry.count += 1;
  return true;
}

export const POST: RequestHandler = async (event) => {
  let ip = "127.0.0.1";
  try {
    ip = event.getClientAddress();
  } catch (addrErr) {
    logError("api/announcements.POST.clientAddress", addrErr, {
      requestId: event.locals.requestId,
      level: "warn",
    });
    ip = "127.0.0.1";
  }

  if (!checkReadRateLimit(event.locals.user?.id || ip)) {
    return json({ ok: false, recorded: false }, { status: 429 });
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = (await event.request.json()) as Record<string, unknown>;
  } catch (err) {
    return jsonErrorResponse(err, {
      event,
      status: 400,
      code: "INVALID_JSON",
      message: "รูปแบบข้อมูล JSON ไม่ถูกต้อง",
      context: "api/announcements.POST",
    });
  }

  const announcement = String(payload.announcement || payload.id || "").trim();
  const revision = String(payload.revision || "default")
    .trim()
    .slice(0, 100);
  if (
    !announcement ||
    announcement === "legacy-flood" ||
    !/^[a-zA-Z0-9_-]{1,32}$/.test(announcement)
  ) {
    return json({ ok: true, recorded: false });
  }

  const user = event.locals.user?.id || undefined;
  const viewer_hash = createHash("sha256")
    .update(
      `${user || ip}:${event.request.headers.get("user-agent") || "unknown"}`,
    )
    .digest("hex")
    .slice(0, 64);

  try {
    const adminPb = await getAdminClient();
    await adminPb.collection("announcement_reads").create({
      announcement,
      revision,
      site: "ytan4m3hbzj53zt", // Printer Server relation in services
      ...(user ? { user } : {}),
      viewer_hash,
    });
    return json({ ok: true, recorded: true });
  } catch (err) {
    // Gracefully ignore if announcement_reads is not created yet or already recorded
    logError("api/announcements.POST.recordRead", err, {
      requestId: event.locals.requestId,
      level: "warn",
      announcement,
    });
    return json({ ok: true, recorded: false });
  }
};
