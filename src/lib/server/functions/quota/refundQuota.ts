import type { AppPocketBase } from "../../pocketbase";
import { getAdminClient } from "../pocketbase/getAdminClient";
import { calculateSnapshot } from "./calculateSnapshot";
import type { QuotaRow, QuotaSnapshot } from "./types";
import { getQuota } from "./getQuota";
import { withUserQuotaLock } from "./quotaLedger";

export async function refundQuota(
  pb: AppPocketBase,
  userId: string,
  pages: number,
): Promise<QuotaSnapshot> {
  const wholePages = Number.isFinite(pages) ? Math.floor(pages) : 0;
  if (wholePages <= 0) return getQuota(pb, userId);
  return withUserQuotaLock(userId, async () => {
    try {
      const adminPb = await getAdminClient();
      const row = await adminPb
        .collection("Quota")
        .getFirstListItem<QuotaRow>(
          adminPb.filter("user = {:userId}", { userId }),
          {
            expand: "Total_Quota",
          },
        );
      const updatedRow = await adminPb.collection("Quota").update<QuotaRow>(
        row.id,
        {
          Use: Math.max(0, row.Use - wholePages),
        },
        { expand: "Total_Quota" },
      );
      return calculateSnapshot(updatedRow);
    } catch (err) {
      console.error(`[Quota] refundQuota failed for ${userId}:`, err);
      return getQuota(pb, userId);
    }
  });
}
