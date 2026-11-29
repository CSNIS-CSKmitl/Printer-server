import type { AppPocketBase } from "../../pocketbase";
import { calculateSnapshot } from "./calculateSnapshot";
import type { QuotaRow, UserQuotaRow } from "./types";

export async function listAllQuotas(
  pb: AppPocketBase,
): Promise<Map<string, UserQuotaRow>> {
  const rows = await pb.collection("Quota").getFullList<QuotaRow>({
    expand: "Total_Quota", // ⚡ ดึงข้อมูลตารางแม่มาพร้อมกันทุกคนใน Request เดียว
  });

  const out = new Map<string, UserQuotaRow>();
  for (const r of rows) {
    const userId = Array.isArray(r.user) ? r.user[0] : r.user;
    if (!userId) continue;
    const snap = calculateSnapshot(r);
    out.set(userId, { userId, ...snap });
  }
  return out;
}
