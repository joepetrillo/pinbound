import "server-only";
import { findClubsForUser } from "@pinbound/db/queries/clubs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { requireUser } from "@/features/user/user-queries";
import { SETUP_PATH } from "@/features/user/user-routes";

import { SELECTED_CLUB_COOKIE } from "./club-cookies";

/**
 * Every club the signed-in account runs. Waits for a real visit, because
 * Next.js cancels queries that start while it prepares a page early.
 */
export const getClubs = cache(async () => {
  const user = await requireUser();
  await connection();

  return await findClubsForUser(user.id);
});

/**
 * The selected club, or null before setup. The cookie only picks from the
 * account's own clubs. The first one is used if it matches none of them.
 */
export const getClub = async () => {
  const clubs = await getClubs();
  const cookieStore = await cookies();
  const selectedId = cookieStore.get(SELECTED_CLUB_COOKIE)?.value;

  return clubs.find(({ id }) => id === selectedId) ?? clubs.at(0) ?? null;
};

/**
 * Use this in every dashboard read, and filter by the club's `id`. Actions use
 * `findOwnClub` instead.
 */
export const requireClub = async () => {
  const club = await getClub();

  if (club === null) {
    redirect(SETUP_PATH);
  }

  return club;
};

/**
 * The club with this ID, or null if the account doesn't run it. Every action
 * that changes a club takes the ID its page showed and checks it here. The
 * selected club may have changed in another tab since.
 */
export const findOwnClub = async (clubId: string) => {
  const clubs = await getClubs();

  return clubs.find(({ id }) => id === clubId) ?? null;
};
