ALTER TABLE "club_members" DROP CONSTRAINT "club_members_pkey";--> statement-breakpoint
ALTER TABLE "club_members" ADD PRIMARY KEY ("user_id","club_id");