import type { CallbackCategory } from "@pinbound/shared/types";
import { eq } from "drizzle-orm";

import { getDb } from "../client.ts";
import { callbackTickets } from "../schema.ts";

interface CallbackTicketDetails {
  callerName: string;
  callerPhone: string;
  category: CallbackCategory;
  notes: string;
}

export const createCallbackTicket = async (
  input: CallbackTicketDetails & { courseId: string; callId: string | null }
) => {
  const inserted = await getDb()
    .insert(callbackTickets)
    .values({ ...input, status: "open" })
    .returning({ id: callbackTickets.id });

  return inserted.at(0)?.id ?? null;
};

/** Updates the caller's details and keeps any earlier notes on the ticket. */
export const addToCallbackTicket = async (
  ticketId: string,
  details: CallbackTicketDetails
) => {
  const db = getDb();

  const existingRows = await db
    .select({ notes: callbackTickets.notes })
    .from(callbackTickets)
    .where(eq(callbackTickets.id, ticketId))
    .limit(1);

  const previousNotes = existingRows.at(0)?.notes ?? "";

  const mergedNotes =
    previousNotes.length > 0 && !details.notes.includes(previousNotes)
      ? `${previousNotes}\nFollow-up: ${details.notes}`
      : details.notes;

  await db
    .update(callbackTickets)
    .set({ ...details, notes: mergedNotes })
    .where(eq(callbackTickets.id, ticketId));
};
