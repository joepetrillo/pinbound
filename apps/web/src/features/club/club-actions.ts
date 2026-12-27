"use server";

import { env } from "node:process";

import {
  addCourse as addCourseRecord,
  createClubForUser,
  deleteClub as deleteClubRecord,
  deleteCourse as deleteCourseRecord,
  findClubsForUser,
  hasClub,
  renameClub as renameClubRecord,
  renameCourse as renameCourseRecord,
  updateClubTimezone as updateClubTimezoneRecord,
} from "@pinbound/db/queries/clubs";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { requireLiveSession, requireUser } from "@/features/user/user-queries";
import { DASHBOARD_PATH, SETUP_PATH } from "@/features/user/user-routes";
import { GENERIC_ERROR } from "@/features/user/user-schemas";

import { CLUB_OWNER_COOKIE, SELECTED_CLUB_COOKIE } from "./club-cookies";
import { findOwnClub } from "./club-queries";
import {
  MAX_CLUBS,
  MAX_COURSES,
  addCourseSchema,
  clubIdSchema,
  createDeleteConfirmationSchema,
  createClubSchema,
  deleteClubSchema,
  deleteCourseSchema,
  renameClubSchema,
  renameCourseSchema,
  updateClubTimezoneSchema,
} from "./club-schemas";
import type {
  AddCourseValues,
  CreateClubValues,
  DeleteClubValues,
  DeleteCourseValues,
  RenameClubValues,
  RenameCourseValues,
  UpdateClubTimezoneValues,
} from "./club-schemas";

const SELECTED_CLUB_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

const DASHBOARD_LAYOUT_FOLDER = `/(dashboard)${DASHBOARD_PATH}`;

const CLUB_GONE_ERROR = "This club no longer exists. Refresh the page.";

const COURSE_ERRORS = {
  "club-gone": CLUB_GONE_ERROR,
  "course-gone": "This course no longer exists. Refresh the page.",
  full: `You can have up to ${MAX_COURSES} courses.`,
  "name-taken": "You already have a course with this name.",
  saved: null,
};

const rememberSelectedClub = async (clubId: string) => {
  const cookieStore = await cookies();

  cookieStore.set(SELECTED_CLUB_COOKIE, clubId, {
    httpOnly: true,
    maxAge: SELECTED_CLUB_MAX_AGE_SECONDS,
    path: "/",
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
  });
};

const clearKeptDashboardPages = () => {
  revalidatePath(DASHBOARD_LAYOUT_FOLDER, "layout");
};

/** Opens the dashboard on the new club, or returns the message to show. */
export const createClub = async (values: CreateClubValues) => {
  const user = await requireUser();
  const parsed = createClubSchema.safeParse(values);

  if (!parsed.success) {
    return { error: GENERIC_ERROR };
  }

  const { clubId, courses, name, timezone } = parsed.data;
  const courseNames = courses.map((course) => course.name);

  try {
    await createClubForUser({
      clubId,
      courseNames,
      name,
      timezone,
      maxClubs: MAX_CLUBS,
      userId: user.id,
    });
  } catch (error) {
    const clubs = await findClubsForUser(user.id);
    const isSaved = clubs.some(({ id }) => id === clubId);

    if (!isSaved && clubs.length >= MAX_CLUBS) {
      return { error: `You can have up to ${MAX_CLUBS} clubs.` };
    }

    if (!isSaved) {
      throw error;
    }
  }

  await rememberSelectedClub(clubId);
  clearKeptDashboardPages();

  return redirect(DASHBOARD_PATH);
};

/** Does nothing but refresh the list if the club is gone. */
export const selectClub = async (clubId: string) => {
  await requireUser();
  const parsed = clubIdSchema.safeParse(clubId);
  const club = parsed.success ? await findOwnClub(parsed.data) : null;

  if (club !== null) {
    await rememberSelectedClub(club.id);
  }

  clearKeptDashboardPages();
};

/** Returns the message to show, or null once the club has its new name. */
export const renameClub = async (values: RenameClubValues) => {
  const parsed = renameClubSchema.safeParse(values);

  if (!parsed.success) {
    return { error: GENERIC_ERROR };
  }

  const club = await findOwnClub(parsed.data.clubId);

  if (club === null) {
    return { error: CLUB_GONE_ERROR };
  }

  await renameClubRecord(club.id, parsed.data.name);
  clearKeptDashboardPages();

  return { error: null };
};

/** Returns the message to show, or null once the club has its new time zone. */
export const updateClubTimezone = async (values: UpdateClubTimezoneValues) => {
  const parsed = updateClubTimezoneSchema.safeParse(values);

  if (!parsed.success) {
    return { error: GENERIC_ERROR };
  }

  const club = await findOwnClub(parsed.data.clubId);

  if (club === null) {
    return { error: CLUB_GONE_ERROR };
  }

  await updateClubTimezoneRecord(club.id, parsed.data.timezone);
  clearKeptDashboardPages();

  return { error: null };
};

/** Returns the message to show, or null once the club has the new course. */
export const addCourse = async (values: AddCourseValues) => {
  const parsed = addCourseSchema.safeParse(values);

  if (!parsed.success) {
    return { error: GENERIC_ERROR };
  }

  const club = await findOwnClub(parsed.data.clubId);

  if (club === null) {
    return { error: CLUB_GONE_ERROR };
  }

  const result = await addCourseRecord({
    clubId: club.id,
    maxCourses: MAX_COURSES,
    name: parsed.data.name,
  });

  clearKeptDashboardPages();

  return { error: COURSE_ERRORS[result] };
};

/** Returns the message to show, or null once the course has its new name. */
export const renameCourse = async (values: RenameCourseValues) => {
  const parsed = renameCourseSchema.safeParse(values);

  if (!parsed.success) {
    return { error: GENERIC_ERROR };
  }

  const { clubId, courseId, name } = parsed.data;
  const club = await findOwnClub(clubId);

  if (club === null) {
    return { error: CLUB_GONE_ERROR };
  }

  const result = await renameCourseRecord({ courseId, name, clubId: club.id });
  clearKeptDashboardPages();

  return { error: COURSE_ERRORS[result] };
};

/** Returns the message to show, or null once the course is gone. */
export const deleteCourse = async (values: DeleteCourseValues) => {
  await requireLiveSession();
  const parsed = deleteCourseSchema.safeParse(values);

  if (!parsed.success) {
    return { error: GENERIC_ERROR };
  }

  const club = await findOwnClub(parsed.data.clubId);

  if (club === null) {
    return { error: CLUB_GONE_ERROR };
  }

  const isDeleted = await deleteCourseRecord(club.id, parsed.data.courseId);
  clearKeptDashboardPages();

  return { error: isDeleted ? null : "A club needs at least one course." };
};

/**
 * Opens the next club, or setup after the last one. Returns the message to show
 * if the typed name is wrong or the club is on a call.
 */
export const deleteClub = async (values: DeleteClubValues) => {
  const user = await requireLiveSession();
  const parsed = deleteClubSchema.safeParse(values);

  if (!parsed.success) {
    return { error: GENERIC_ERROR };
  }

  const { clubId, confirmation } = parsed.data;
  const club = await findOwnClub(clubId);

  if (club === null) {
    return { error: CLUB_GONE_ERROR };
  }

  const isConfirmed = createDeleteConfirmationSchema(club.name).safeParse({
    confirmation,
  }).success;

  if (!isConfirmed) {
    return { error: "That doesn’t match the club’s name." };
  }

  if (!(await deleteClubRecord(club.id))) {
    return { error: "This club is on a call. Try again when it ends." };
  }

  clearKeptDashboardPages();

  if (await hasClub(user.id)) {
    return redirect(DASHBOARD_PATH);
  }

  const cookieStore = await cookies();
  cookieStore.delete({ name: CLUB_OWNER_COOKIE, path: DASHBOARD_PATH });

  return redirect(SETUP_PATH);
};
