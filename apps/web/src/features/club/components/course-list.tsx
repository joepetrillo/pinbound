import { Skeleton } from "@/components/ui/skeleton";
import { requireClub } from "@/features/club/club-queries";
import { MAX_COURSES, isSameName } from "@/features/club/club-schemas";

import { AddCourseDialog, RenameCourseDialog } from "./course-name-dialog";
import { RemoveCourseDialog } from "./remove-course-dialog";

export const CourseList = async () => {
  const { courses, id: clubId, name: clubName } = await requireClub();
  const hasSeveral = courses.length > 1;

  return (
    <div className="flex flex-col items-start gap-6">
      <ul className="flex w-full flex-col gap-5">
        {courses.map(({ id, name }) => (
          <li className="flex flex-col gap-1" key={id}>
            <div className="flex items-center gap-4">
              <span className="min-w-0 flex-1 font-medium wrap-anywhere">
                {name}
              </span>
              <div className="flex shrink-0 gap-2">
                <RenameCourseDialog clubId={clubId} courseId={id} name={name} />
                {hasSeveral && (
                  <RemoveCourseDialog
                    clubId={clubId}
                    courseId={id}
                    name={name}
                  />
                )}
              </div>
            </div>
            {hasSeveral && isSameName(name, clubName) && (
              <p className="text-muted-foreground">
                Same name as the club. Give it its own, so callers can tell your
                courses apart.
              </p>
            )}
          </li>
        ))}
      </ul>
      {courses.length < MAX_COURSES ? (
        <AddCourseDialog clubId={clubId} key={clubId} />
      ) : (
        <p className="text-muted-foreground">
          You can have up to {MAX_COURSES} courses.
        </p>
      )}
    </div>
  );
};

export const CourseListSkeleton = () => (
  <div aria-hidden className="flex flex-col items-start gap-6">
    <div className="flex h-8 w-full items-center justify-between">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-8 w-12.5" />
    </div>
    <Skeleton className="h-9 w-27" />
  </div>
);
