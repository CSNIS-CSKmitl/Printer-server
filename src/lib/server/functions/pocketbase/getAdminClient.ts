import Microbase from "@techasit5415/microbase-sdk";
import {
  createAdminClient,
  getMicrobaseUrl,
  getOptionalAdminCredentials,
} from "$lib/pb/server";

export async function getAdminClient(): Promise<Microbase> {
  if (!getOptionalAdminCredentials()) {
    console.warn(
      "[Microbase] MICROBASE_ADMIN_EMAIL / MICROBASE_ADMIN_PASSWORD (or PB_ADMIN_*) is not set. Admin operations might fail.",
    );
    const client = new Microbase(getMicrobaseUrl());
    client.autoCancellation(false);
    return client;
  }

  try {
    return await createAdminClient();
  } catch (authErr) {
    console.error(
      "[Microbase] Failed to authenticate as Microbase superuser:",
      authErr,
    );
    const client = new Microbase(getMicrobaseUrl());
    client.autoCancellation(false);
    return client;
  }
}
