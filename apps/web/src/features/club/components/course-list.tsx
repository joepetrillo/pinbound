import { Skeleton } from "@/components/ui/skeleton";
import { requireClub } from "@/features/club/club-queries";

export const CourseList = async () => {
  const club = await requireClub();

  return (
    <ul className="flex flex-col gap-2">
      {club.courses.map((course) => (
        <li className="wrap-anywhere" key={course.id}>
          {course.name}
        </li>
      ))}
    </ul>
  );
};

export const CourseListSkeleton = () => <Skeleton className="h-5 w-40" />;
