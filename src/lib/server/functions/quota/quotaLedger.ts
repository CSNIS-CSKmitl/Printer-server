/**
 * In-process per-user quota mutex & charged-pages ledger.
 * - `withUserQuotaLock` serializes quota debits/refunds per userId to prevent
 *   TOCTOU race conditions (H3).
 * - `recordChargedJob` / `consumeRefundAllowance` ensures refunds only ever
 *   return up to the exact pages actually charged by the server (H1/H2).
 */

const userLocks = new Map<string, Promise<unknown>>();
const chargedJobs = new Map<string, number>();
const SERVER_START_MS = Date.now();

export async function withUserQuotaLock<T>(
  userId: string,
  fn: () => Promise<T>,
): Promise<T> {
  const prev = userLocks.get(userId) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const tail = prev.then(() => current, () => current);
  userLocks.set(userId, tail);

  try {
    await prev;
    return await fn();
  } finally {
    release();
    if (userLocks.get(userId) === tail) {
      userLocks.delete(userId);
    }
  }
}

export function recordChargedJob(jobId: string, chargedPages: number): void {
  const safePages = Number.isFinite(chargedPages)
    ? Math.max(0, Math.ceil(chargedPages))
    : 0;
  chargedJobs.set(jobId, safePages);
}

/**
 * Computes the safe, maximum allowable refund for a job.
 * - If the job was recorded by this server process, caps refund to the exact
 *   remaining charged allowance and deducts from it (preventing double-refunds
 *   and PATCH-pages abuse).
 * - If the job is NOT in the in-memory ledger and was created AFTER this server
 *   started, it was forged directly via PocketBase REST API -> returns 0.
 * - If the job predates this server start (legitimate job across a restart),
 *   allows up to `requestedPages` (sanitized).
 */
export function consumeRefundAllowance(
  jobId: string,
  requestedPages: number,
  jobCreatedIso?: string,
): number {
  const cleanRequested = Number.isFinite(requestedPages)
    ? Math.max(0, Math.floor(requestedPages))
    : 0;
  if (cleanRequested <= 0) return 0;

  if (chargedJobs.has(jobId)) {
    const allowed = chargedJobs.get(jobId) ?? 0;
    const toRefund = Math.min(cleanRequested, allowed);
    const remaining = allowed - toRefund;
    if (remaining <= 0) {
      chargedJobs.delete(jobId);
    } else {
      chargedJobs.set(jobId, remaining);
    }
    return toRefund;
  }

  if (jobCreatedIso) {
    const createdMs = Date.parse(jobCreatedIso);
    if (Number.isFinite(createdMs) && createdMs >= SERVER_START_MS) {
      // Forged directly in PocketBase without going through server print flow
      return 0;
    }
  }

  return cleanRequested;
}
