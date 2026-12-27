import { DataList, DataListRow } from "@/components/data-list";
import { Skeleton } from "@/components/ui/skeleton";
import { requireClub } from "@/features/club/club-queries";

import { DeleteClubDialog } from "./delete-club-dialog";
import { RenameClubDialog } from "./rename-club-dialog";

const formatTimezoneName = (timezone: string) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    timeZoneName: "longGeneric",
  })
    .formatToParts()
    .find(({ type }) => type === "timeZoneName")?.value ?? timezone;

export const ClubDetails = async () => {
  const { courses, id, name, timezone } = await requireClub();

  return (
    <DataList>
      <DataListRow
        action={<RenameClubDialog clubId={id} key={id} name={name} />}
        label="Name"
      >
        {name}
      </DataListRow>
      <DataListRow label="Courses">{courses.length}</DataListRow>
      <DataListRow label="Time zone">
        {formatTimezoneName(timezone)}
      </DataListRow>
    </DataList>
  );
};

export const ClubDetailsSkeleton = () => (
  <DataList>
    {["Name", "Courses", "Time zone"].map((label) => (
      <DataListRow key={label} label={label}>
        <Skeleton aria-hidden className="h-4 w-32" />
      </DataListRow>
    ))}
  </DataList>
);

export const DeleteClub = async () => {
  const { id, name } = await requireClub();

  return <DeleteClubDialog clubId={id} key={id} name={name} />;
};
