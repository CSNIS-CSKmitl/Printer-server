import { getAdminClient } from "../pocketbase/getAdminClient";
import type { AppPocketBase } from "../../pocketbase";
import { calculateSnapshot } from "./calculateSnapshot";
import { getDefaultPackage } from "./getDefaultPackage";
import type { QuotaRow, QuotaSnapshot } from "./types";
import { getQuota } from "./getQuota";
import { hasUnlimitedPrinting } from "../../../roles";
import { withUserQuotaLock } from "./quotaLedger";

export async function deductQuota(
  pb: AppPocketBase,
  userId: string,
  pages: number,
  userRecordOrRoles?: any,
): Promise<QuotaSnapshot | null> {
  const wholePages = Number.isFinite(pages) ? Math.ceil(pages) : 0;
  if (wholePages <= 0) return getQuota(pb, userId);

  return withUserQuotaLock(userId, async () => {
    try {
      const adminPb = await getAdminClient();
      let row: QuotaRow;
      try {
        row = await adminPb
          .collection("Quota")
          .getFirstListItem<QuotaRow>(
            adminPb.filter("user = {:userId}", { userId }),
            {
              expand: "Total_Quota",
            },
          );
      } catch (lookupErr) {
        console.warn(
          `[Quota] Quota lookup failed for ${userId}, creating default row:`,
          lookupErr instanceof Error ? lookupErr.message : lookupErr,
        );
        // หากไม่มีข้อมูลโควต้าในฐานข้อมูล ให้สร้างขึ้นมาใหม่
        const defaultPkg = await getDefaultPackage(pb);
        row = await adminPb.collection("Quota").create<QuotaRow>(
          {
            user: [userId],
            Total_Quota: [defaultPkg.id],
            Add_Quota: 0,
            Use: 0,
          },
          { expand: "Total_Quota" },
        );
      }

      const isUnlimited =
        typeof userRecordOrRoles === "object" && userRecordOrRoles !== null
          ? hasUnlimitedPrinting(userRecordOrRoles)
          : hasUnlimitedPrinting({ user_type: userRecordOrRoles });

      const snap = calculateSnapshot(row);
      if (snap.remaining < wholePages && !isUnlimited) return null; // โควต้าไม่พอ (ยกเว้นผู้ที่ได้สิทธิ์พิมพ์ไม่จำกัด: teacher, staff, super_admin, head)

      // อัปเดตยอดใช้ไป
      const updatedRow = await adminPb.collection("Quota").update<QuotaRow>(
        row.id,
        {
          Use: row.Use + wholePages,
        },
        { expand: "Total_Quota" },
      );

      return calculateSnapshot(updatedRow);
    } catch (err) {
      console.error("[Quota] deductQuota failed:", err);
      return null;
    }
  });
}
