import { z } from "zod";

const MAX_NAME_LENGTH = 80;

export const MAX_COURSES = 10;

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

export const createClubSchema = z.object({
  courses: z
    .array(z.object({ name: nameSchema.min(1, "Enter the course’s name.") }))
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
  name: nameSchema.min(1, "Enter your club’s name."),
  timezone: z.string().refine(isKnownTimezone),
});

export type CreateClubValues = z.infer<typeof createClubSchema>;
