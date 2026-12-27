import { DataList, DataListRow } from "@/components/data-list";
import { Skeleton } from "@/components/ui/skeleton";
import { requireClub } from "@/features/club/club-queries";
import { formatTimezoneName } from "@/features/club/club-timezones";

import { DeleteClubDialog } from "./delete-club-dialog";
import { EditTimezoneDialog } from "./edit-timezone-dialog";
import { RenameClubDialog } from "./rename-club-dialog";

export const ClubDetails = async () => {
  const { courses, id, name, timezone } = await requireClub();

  const isCourseRenamed = courses.length === 1 && courses.at(0)?.name === name;

  return (
    <DataList>
      <DataListRow
        action={
          <RenameClubDialog
            clubId={id}
            isCourseRenamed={isCourseRenamed}
            key={id}
            name={name}
          />
        }
        label="Name"
      >
        {name}
      </DataListRow>
      <DataListRow
        action={<EditTimezoneDialog clubId={id} key={id} timezone={timezone} />}
        label="Time zone"
      >
        {formatTimezoneName(timezone)}
      </DataListRow>
    </DataList>
  );
};

export const ClubDetailsSkeleton = () => (
  <DataList>
    {["Name", "Time zone"].map((label) => (
      <DataListRow
        action={<Skeleton aria-hidden className="h-8 w-12.5" />}
        key={label}
        label={label}
      >
        <Skeleton aria-hidden className="my-0.5 h-4 w-32" />
      </DataListRow>
    ))}
  </DataList>
);

export const DeleteClub = async () => {
  const { id, name } = await requireClub();

  return <DeleteClubDialog clubId={id} key={id} name={name} />;
};
