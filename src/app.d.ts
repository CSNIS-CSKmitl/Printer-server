// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type Microbase from "@techasit5415/microbase-sdk";
import type { UserRole } from "$lib/types/role";

declare global {
  namespace App {
    // interface Error {}
    interface Locals {
      pb: Microbase;
      user: {
        id: string;
        email: string;
        name?: string;
        username?: string;
        role: UserRole;
        roles?: string[];
        isAdmin?: boolean;
        isUnlimited?: boolean;
        user_type_id: string | null;
        /** Microbase auth token — kept on the locals payload so server actions
         * can rehydrate a fresh client without re-validating the cookie. */
        token: string;
        /** User quota information fetched/created during hook resolution */
        quota: {
          id: string | null;
          total: number;
          used: number;
        };
      } | null;
    }
    interface PageData {
      user?: App.Locals["user"];
      discordLink?: string;
    }
    // interface PageState {}
    // interface Platform {}
  }
}

export {};
