"use server";

import { createClubForUser, findClubForUser } from "@pinbound/db/queries/clubs";
import { redirect } from "next/navigation";

import { requireUser } from "@/features/user/user-queries";
import { DASHBOARD_PATH } from "@/features/user/user-routes";
import { GENERIC_ERROR } from "@/features/user/user-schemas";

import { createClubSchema } from "./club-schemas";
import type { CreateClubValues } from "./club-schemas";

/** Opens the dashboard once the club exists, or returns the message to show. */
export const createClub = async (values: CreateClubValues) => {
  const user = await requireUser();
  const parsed = createClubSchema.safeParse(values);

  if (!parsed.success) {
    return { error: GENERIC_ERROR };
  }

  const { courses, name, timezone } = parsed.data;
  const courseNames = courses.map((course) => course.name);

  try {
    await createClubForUser({
      courseNames,
      name,
      timezone,
      userId: user.id,
    });
  } catch (error) {
    const existingClub = await findClubForUser(user.id);

    if (existingClub === null) {
      throw error;
    }
  }

  return redirect(DASHBOARD_PATH);
};
