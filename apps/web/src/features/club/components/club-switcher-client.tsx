"use client";

import { Add01Icon, UnfoldMoreIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { startTransition, useOptimistic, useState, useTransition } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton } from "@/components/ui/sidebar";
import { Spinner } from "@/components/ui/spinner";
import { selectClub } from "@/features/club/club-actions";
import { CREATE_CLUB_PATH } from "@/features/user/user-routes";

interface ClubSwitcherClientProps {
  clubs: { id: string; name: string }[];
  selectedId: string;
}

export const ClubSwitcherClient = ({
  clubs,
  selectedId,
}: ClubSwitcherClientProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSwitching, startSwitch] = useTransition();
  const [shownId, setShownId] = useOptimistic(selectedId);
  const shownClub = clubs.find(({ id }) => id === shownId);

  const handleSwitch = (clubId: string) => {
    if (clubId === shownId) {
      return;
    }

    startSwitch(async () => {
      setShownId(clubId);
      await selectClub(clubId);
    });
  };

  const closeWithPage = () => {
    startTransition(() => {
      setIsOpen(false);
    });
  };

  return (
    <DropdownMenu onOpenChange={setIsOpen} open={isOpen}>
      <DropdownMenuTrigger
        render={
          <SidebarMenuButton aria-busy={isSwitching} disabled={isSwitching} />
        }
      >
        <span className="sr-only">Club: </span>
        <span className="min-w-0 flex-1 truncate font-medium">
          {shownClub?.name}
        </span>
        {isSwitching ? (
          <Spinner />
        ) : (
          <HugeiconsIcon aria-hidden icon={UnfoldMoreIcon} strokeWidth={2} />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuGroup>
          <DropdownMenuLabel>Clubs</DropdownMenuLabel>
          <DropdownMenuRadioGroup onValueChange={handleSwitch} value={shownId}>
            {clubs.map(({ id, name }) => (
              <DropdownMenuRadioItem closeOnClick key={id} value={id}>
                <span className="min-w-0 wrap-anywhere">{name}</span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          closeOnClick={false}
          render={<Link href={CREATE_CLUB_PATH} onClick={closeWithPage} />}
        >
          <HugeiconsIcon aria-hidden icon={Add01Icon} strokeWidth={2} />
          Create club
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
