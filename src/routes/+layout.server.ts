import type { LayoutServerLoad } from "./$types";
import { serverEnv } from "$lib/server/env";

export const trailingSlash = "ignore";

/**
 * Forward the resolved session user and discordLink to every page via `page.data`
 * so shared chrome (navbar, etc.) can render without each page doing
 * its own lookup.
 */
export const load: LayoutServerLoad = async ({ locals }) => {
  if (!locals.user) {
    return {
      user: null,
      discordLink: serverEnv.discordLink,
    };
  }
  const { token: _token, ...safeUser } = locals.user;
  return {
    user: safeUser,
    discordLink: serverEnv.discordLink,
  };
};
