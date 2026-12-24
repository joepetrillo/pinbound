import "server-only";
import { findClubForUser } from "@pinbound/db/queries/clubs";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { requireUser } from "@/features/user/user-queries";
import { SETUP_PATH } from "@/features/user/user-routes";

/**
 * The signed-in account's club, or null before setup. Waits for a real visit,
 * because Next.js cancels queries that start while it prepares a page early.
 */
export const getClub = cache(async () => {
  const user = await requireUser();
  await connection();

  return await findClubForUser(user.id);
});

/**
 * Use this in every dashboard read and action, and filter by the club's `id`.
 * Never take a club ID from the browser. That's what keeps clubs apart.
 */
export const requireClub = async () => {
  const club = await getClub();

  if (club === null) {
    redirect(SETUP_PATH);
  }

  return club;
};
