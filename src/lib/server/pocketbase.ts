/**
 * Microbase client factory.
 *
 * Each call returns a *fresh* `Microbase` instance — the SDK keeps an
 * in-memory auth store per instance, and we never want to leak a user's
 * token across requests.
 */
import Microbase from "@techasit5415/microbase-sdk";
import { getMicrobaseUrl } from "$lib/pb/server";

// ─── Microbase schema typing ─────────────────────────────────────────────────
export interface UserTypeRecord {
  id: string;
  type?: string;
}

export interface UsersRecord {
  id: string;
  email: string;
  username?: string;
  name?: string;
  avatar?: string;
  iam_role?: string | null;
  user_type?: string | string[] | null;
  role?: "admin" | "user" | "superadmin";
  verified?: boolean;
  created?: string;
  updated?: string;
  created_at?: string;
  updated_at?: string;
  // Quota fields live in dedicated `Quota` / `Total_Quota` collections,
  // NOT on the user record — see `$lib/server/functions/quota/`.
  expand?: {
    user_type?: UserTypeRecord | UserTypeRecord[];
  };
}

export interface PrintJobsRecord {
  id: string;
  user: string; // relation id → users
  filename: string;
  status: "pending" | "processing" | "completed" | "failed";
  pages: number;
  copies: number;
  printer_name: string;
  cups_job_id: number | null;
  error_message: string | null;
  created_by?: string;
  updated_by?: string;
  created: string;
  updated: string;
  created_at?: string;
  updated_at?: string;
  expand?: {
    user?: UsersRecord;
    created_by?: UsersRecord;
    updated_by?: UsersRecord;
  };
}

export type AppMicrobase = Microbase;
export type AppPocketBase = Microbase;

export function createMicrobaseClient(): AppMicrobase {
  const client = new Microbase(getMicrobaseUrl());
  client.autoCancellation(false);
  return client;
}

export const createPocketBaseClient = createMicrobaseClient;
