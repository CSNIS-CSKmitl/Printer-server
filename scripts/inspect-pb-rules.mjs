import PocketBase from "pocketbase";

const PB_URL = process.env.POCKETBASE_URL || process.env.PUBLIC_POCKETBASE_URL;
const PB_ADMIN_EMAIL = process.env.PB_ADMIN_EMAIL;
const PB_ADMIN_PASSWORD = process.env.PB_ADMIN_PASSWORD;

if (!PB_URL || !PB_ADMIN_EMAIL || !PB_ADMIN_PASSWORD) {
  console.error("Missing POCKETBASE_URL, PB_ADMIN_EMAIL, or PB_ADMIN_PASSWORD");
  process.exit(1);
}

const pb = new PocketBase(PB_URL);
pb.autoCancellation(false);

try {
  await pb.collection("_superusers").authWithPassword(PB_ADMIN_EMAIL, PB_ADMIN_PASSWORD);
} catch {
  await pb.admins.authWithPassword(PB_ADMIN_EMAIL, PB_ADMIN_PASSWORD);
}

const collections = await pb.collections.getFullList({ sort: "name" });

for (const c of collections) {
  if (c.name.startsWith("_")) continue;
  console.log(`\n=== ${c.name} (${c.type}) ===`);
  console.log("  listRule  :", JSON.stringify(c.listRule));
  console.log("  viewRule  :", JSON.stringify(c.viewRule));
  console.log("  createRule:", JSON.stringify(c.createRule));
  console.log("  updateRule:", JSON.stringify(c.updateRule));
  console.log("  deleteRule:", JSON.stringify(c.deleteRule));
}
