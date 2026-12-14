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
    createRule: '@request.context = "oauth2" && @request.body.user_type:isset = false',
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
  gpu_bookings: {
    createRule: '@request.auth.id != "" && @request.body.user = @request.auth.id',
  },
  items: {
    createRule: `@request.auth.id != "" && (${ADMIN_OR_HEAD} || @request.auth.user_type ?= "000000000000009" || @request.auth.user_type ?= "000000000000000" || @request.auth.user_type ?= "000000000000005")`,
    updateRule: `@request.auth.id != "" && (${ADMIN_OR_HEAD} || @request.auth.user_type ?= "000000000000009" || @request.auth.user_type ?= "000000000000000" || @request.auth.user_type ?= "000000000000005")`,
    deleteRule: `@request.auth.id != "" && (${ADMIN_OR_HEAD} || @request.auth.user_type ?= "000000000000009" || @request.auth.user_type ?= "000000000000000" || @request.auth.user_type ?= "000000000000005")`,
  },
  loan_items: {
    listRule: `@request.auth.id != "" && (request.requester = @request.auth.id || request.teacher = @request.auth.id || request.caretaker = @request.auth.id || ${ADMIN_OR_HEAD} || @request.auth.user_type = "000000000000009" || @request.auth.user_type = "000000000000000")`,
    viewRule: `@request.auth.id != "" && (request.requester = @request.auth.id || request.teacher = @request.auth.id || request.caretaker = @request.auth.id || ${ADMIN_OR_HEAD} || @request.auth.user_type = "000000000000009" || @request.auth.user_type = "000000000000000")`,
    createRule: `@request.auth.id != "" && (request.requester = @request.auth.id || ${ADMIN_OR_HEAD} || @request.auth.user_type = "000000000000009" || @request.auth.user_type = "000000000000000" || @request.auth.user_type.type = "teachers")`,
    updateRule: `@request.auth.id != "" && (${ADMIN_OR_HEAD} || @request.auth.user_type = "000000000000009" || @request.auth.user_type = "000000000000000" || (request.requester = @request.auth.id && request.status = "pending_teacher"))`,
    deleteRule: `@request.auth.id != "" && (${ADMIN_OR_HEAD} || @request.auth.user_type = "000000000000009" || @request.auth.user_type = "000000000000000" || (request.requester = @request.auth.id && request.status = "pending_teacher"))`,
  },
  loan_requests: {
    listRule: `@request.auth.id != "" && (requester = @request.auth.id || teacher = @request.auth.id || caretaker = @request.auth.id || (${ADMIN_OR_HEAD} || @request.auth.user_type ?= "000000000000009" || @request.auth.user_type ?= "000000000000005" || @request.auth.user_type ?= "000000000000000"))`,
    viewRule: `@request.auth.id != "" && (requester = @request.auth.id || teacher = @request.auth.id || caretaker = @request.auth.id || (${ADMIN_OR_HEAD} || @request.auth.user_type ?= "000000000000009" || @request.auth.user_type ?= "000000000000005" || @request.auth.user_type ?= "000000000000000"))`,
    createRule: `@request.auth.id != "" && @request.body.requester = @request.auth.id && (@request.body.status = "pending_teacher" || ((@request.auth.user_type.type ?= "teachers" || @request.auth.user_type.type ?= "staff" || @request.auth.user_type.type ?= "head" || @request.auth.user_type.type ?= "super_admin" || @request.auth.user_type.type ?= "admin" || @request.auth.user_type ?= "000000000000000" || @request.auth.user_type ?= "000000000000002" || @request.auth.user_type ?= "000000000000004" || @request.auth.user_type ?= "000000000000005" || @request.auth.user_type ?= "000000000000009") && @request.body.status = "pending_caretaker" && @request.body.teacher = @request.auth.id) || ((${ADMIN_OR_HEAD} || @request.auth.user_type ?= "000000000000009" || @request.auth.user_type ?= "000000000000005" || @request.auth.user_type ?= "000000000000000") && @request.body.status = "approved" && @request.body.teacher = @request.auth.id && @request.body.caretaker = @request.auth.id))`,
    updateRule: `(requester = @request.auth.id && (status = "pending_teacher" || status = "pending_caretaker") && (@request.body.status:changed = false || @request.body.status = "cancelled") && @request.body.requester:changed = false && @request.body.borrowerName:changed = false && @request.body.email:changed = false && @request.body.items:changed = false && @request.body.caretaker:changed = false && @request.body.teacherComment:changed = false && @request.body.adminComment:changed = false) || (requester = @request.auth.id && status = "approved" && (pickup_status = "" || pickup_status = "none" || pickup_status = "pending_user_select" || pickup_status = "reschedule_requested") && @request.body.pickup_status = "pending_caretaker_confirm" && @request.body.pickup_date != "" && @request.body.pickup_slot != "" && @request.body.status:changed = false && @request.body.requester:changed = false && @request.body.borrowerName:changed = false && @request.body.email:changed = false && @request.body.items:changed = false && @request.body.dueDate:changed = false && @request.body.teacher:changed = false && @request.body.caretaker:changed = false && @request.body.teacherComment:changed = false && @request.body.adminComment:changed = false && @request.body.caretaker_pickup_note:changed = false && @request.body.pickup_confirmed_at:changed = false) || (teacher = @request.auth.id && @request.auth.user_type.type ?= "teachers" && status = "pending_teacher" && ((@request.body.status = "pending_caretaker" && @request.body.teacherComment:changed = false) || (@request.body.status = "rejected" && @request.body.teacherComment != "")) && @request.body.requester:changed = false && @request.body.borrowerName:changed = false && @request.body.email:changed = false && @request.body.items:changed = false && @request.body.dueDate:changed = false && @request.body.note:changed = false && @request.body.teacher:changed = false && @request.body.caretaker:changed = false && @request.body.adminComment:changed = false) || ((${ADMIN_OR_HEAD} || @request.auth.user_type ?= "000000000000009" || @request.auth.user_type ?= "000000000000005" || @request.auth.user_type ?= "000000000000000") && status = "pending_caretaker" && ((@request.body.status = "approved" && @request.body.teacherComment:changed = false) || (@request.body.status = "rejected" && @request.body.teacherComment:changed = false && @request.body.adminComment != "") || @request.body.status = "cancelled" || @request.body.status:changed = false)) || ((${ADMIN_OR_HEAD} || @request.auth.user_type ?= "000000000000009" || @request.auth.user_type ?= "000000000000005" || @request.auth.user_type ?= "000000000000000") && (status = "approved" || status = "returned") && (@request.body.status = "returned" || @request.body.status:changed = false))`,
    deleteRule: `@request.auth.id != "" && (${ADMIN_OR_HEAD} || @request.auth.user_type ?= "000000000000009" || @request.auth.user_type ?= "000000000000005" || @request.auth.user_type ?= "000000000000000")`,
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

try {
  const settings = await pb.settings.getAll();
  if (settings?.rateLimits && !settings.rateLimits.enabled) {
    await pb.settings.update({
      rateLimits: {
        ...settings.rateLimits,
        enabled: true,
      },
    });
    console.log("[ok] enabled PocketBase rateLimits");
  } else {
    console.log("[ok] PocketBase rateLimits already enabled");
  }
} catch (err) {
  console.error("[fail] rateLimits:", err?.message || err);
}
