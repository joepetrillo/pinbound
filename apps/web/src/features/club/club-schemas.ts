import { z } from "zod";

const MAX_NAME_LENGTH = 80;

export const MAX_COURSES = 10;

/** Per account. Keeps a script from filling the database. */
export const MAX_CLUBS = 20;

const nameSchema = z
  .string()
  .trim()
  .max(MAX_NAME_LENGTH, `Use at most ${MAX_NAME_LENGTH} characters.`);

const isKnownTimezone = (timezone: string) => {
  try {
    return Boolean(new Intl.DateTimeFormat("en-US", { timeZone: timezone }));
  } catch {
    return false;
  }
};

export const clubNameSchema = z.object({
  name: nameSchema.min(1, "Enter your club’s name."),
});

export const clubIdSchema = z.uuid();

const courseCount = z.enum(["one", "several"], "Choose one to continue.");

/** Starts as null, because neither answer is chosen for the club. */
export const courseCountSchema = z.object({
  courseCount: courseCount.nullable().pipe(courseCount),
});

export const courseNamesSchema = z.object({
  courses: z
    .array(z.object({ name: nameSchema.min(1, "Enter this course’s name.") }))
    .min(1)
    .max(MAX_COURSES)
    .superRefine((courses, context) => {
      const seenNames = new Set<string>();

      for (const [index, { name }] of courses.entries()) {
        const key = name.toLowerCase();

        if (key.length > 0 && seenNames.has(key)) {
          context.addIssue({
            code: "custom",
            message: "You already added this course.",
            path: [index, "name"],
          });
        }

        seenNames.add(key);
      }
    }),
});

export const createClubSchema = z.object({
  ...clubNameSchema.shape,
  clubId: clubIdSchema,
  ...courseNamesSchema.shape,
  timezone: z.string().refine(isKnownTimezone),
});

export const renameClubSchema = z.object({
  ...clubNameSchema.shape,
  clubId: clubIdSchema,
});

export const clubTimezoneSchema = z.object({
  timezone: z.string().refine(isKnownTimezone, "Choose a time zone."),
});

export const updateClubTimezoneSchema = z.object({
  ...clubTimezoneSchema.shape,
  clubId: clubIdSchema,
});

const CURLY_APOSTROPHES = /[‘’]/gu;
const CURLY_QUOTES = /[“”]/gu;
const DASHES = /[–—]/gu;
const SPACES = /\s+/gu;

const simplifyPunctuation = (name: string) =>
  name
    .normalize("NFC")
    .replaceAll(CURLY_APOSTROPHES, "'")
    .replaceAll(CURLY_QUOTES, '"')
    .replaceAll(DASHES, "-")
    .replaceAll(SPACES, " ")
    .trim();

/**
 * The club's name has to be typed as shown, capitals included. Curly and
 * straight quotes count as the same, because phones and computers type
 * different ones, and so do long and short dashes.
 */
export const createDeleteConfirmationSchema = (name: string) =>
  z.object({
    confirmation: z
      .string()
      .refine(
        (typed) => simplifyPunctuation(typed) === simplifyPunctuation(name),
        "Type the name exactly as shown, including capitals."
      ),
  });

export const deleteClubSchema = z.object({
  clubId: clubIdSchema,
  confirmation: z.string(),
});

export type ClubNameValues = z.infer<typeof clubNameSchema>;

export type CourseCount = z.infer<typeof courseCount>;

export type CourseNamesValues = z.infer<typeof courseNamesSchema>;

export type CreateClubValues = z.infer<typeof createClubSchema>;

export type RenameClubValues = z.infer<typeof renameClubSchema>;

export type ClubTimezoneValues = z.infer<typeof clubTimezoneSchema>;

export type UpdateClubTimezoneValues = z.infer<typeof updateClubTimezoneSchema>;

export type DeleteConfirmationValues = z.infer<
  ReturnType<typeof createDeleteConfirmationSchema>
>;

export type DeleteClubValues = z.infer<typeof deleteClubSchema>;
