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

const ADMIN_OR_HEAD =
  '@request.auth.user_type.type ?= "admin" || @request.auth.user_type.type ?= "super_admin" || @request.auth.user_type.type ?= "head"';

const updates = {
  print_jobs: {
    listRule:
      '@request.auth.id != "" && (user = @request.auth.id || @request.auth.user_type.type ?= "super_admin" || @request.auth.user_type.type ?= "head")',
    viewRule:
      '@request.auth.id != "" && (user = @request.auth.id || @request.auth.user_type.type ?= "super_admin" || @request.auth.user_type.type ?= "head")',
    createRule: null,
    updateRule:
      '(@request.auth.user_type.type ?= "super_admin" || @request.auth.user_type.type ?= "head")',
    deleteRule:
      '(@request.auth.user_type.type ?= "super_admin" || @request.auth.user_type.type ?= "head")',
  },
  users: {
    listRule: `@request.auth.id != "" && (id = @request.auth.id || @request.auth.collectionName = "_superusers" || ${ADMIN_OR_HEAD})`,
    viewRule: `@request.auth.id != "" && (id = @request.auth.id || @request.auth.collectionName = "_superusers" || ${ADMIN_OR_HEAD})`,
  },
  announcement_reads: {
    listRule: `@request.auth.id != "" && (user = @request.auth.id || ${ADMIN_OR_HEAD})`,
    viewRule: `@request.auth.id != "" && (user = @request.auth.id || ${ADMIN_OR_HEAD})`,
  },
  Total_Quota: {
    listRule: '@request.auth.id != ""',
    viewRule: '@request.auth.id != ""',
  },
  user_type: {
    listRule: '@request.auth.id != ""',
    viewRule: '@request.auth.id != ""',
  },
  templates: {
    listRule: '@request.auth.id != ""',
    viewRule: '@request.auth.id != ""',
  },
  gpu_models: {
    listRule: '@request.auth.id != ""',
    viewRule: '@request.auth.id != ""',
    createRule: '@request.auth.user_type.type ?= "admin" || @request.auth.user_type.type ?= "head"',
    updateRule: '@request.auth.user_type.type ?= "admin" || @request.auth.user_type.type ?= "head"',
  },
  gpu_usage_logs: {
    listRule: `@request.auth.id != "" && (${ADMIN_OR_HEAD})`,
    viewRule: `@request.auth.id != "" && (${ADMIN_OR_HEAD})`,
    createRule: null,
  },
};

for (const [name, rules] of Object.entries(updates)) {
  try {
    const col = await pb.collections.getOne(name);
    await pb.collections.update(col.id, rules);
    console.log(`[ok] updated ${name}`);
  } catch (err) {
    console.error(`[fail] ${name}:`, err?.message || err);
  }
}
