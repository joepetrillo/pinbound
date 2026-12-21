import { tool } from "@langchain/core/tools";
import { CALLBACK_CATEGORIES } from "@pinbound/shared/types";
import { z } from "zod";

export const sendBookingLinkSmsSchema = z.object({
  confirmedByCaller: z
    .boolean()
    .describe(
      "Must be true ONLY after the caller explicitly agrees to receive a text message with the online booking link."
    ),
  phoneNumber: z
    .string()
    .optional()
    .describe(
      "Caller's 10-digit or E.164 mobile number. Omit only if Caller ID is already on file and the caller confirmed sending to that number."
    ),
});

export const transferToProShopSchema = z.object({
  reason: z
    .string()
    .describe(
      "Short summary of why the caller wants to speak with a pro shop staff member."
    ),
});

export const takeCallbackMessageSchema = z.object({
  callerName: z.string().describe("Full name or first name of the caller."),
  callerPhone: z
    .string()
    .optional()
    .describe(
      "Best 10-digit or E.164 phone number to return the call. Omit only if Caller ID is already confirmed."
    ),
  category: z
    .enum(CALLBACK_CATEGORIES)
    .describe(
      "Best matching category: tee_time, outing, lost_and_found, lessons, or general."
    ),
  notes: z
    .string()
    .describe(
      "Clear, concise summary of what the caller needs help with so pro shop staff can follow up."
    ),
});

const stubExecution = () =>
  "Tool execution is handled deterministically by the policyGuard and executeTool graph nodes.";

export const sendBookingLinkSmsTool = tool(stubExecution, {
  description:
    "Text the golf course's official online tee-time booking link to the caller's mobile phone. ONLY call after the caller explicitly confirms they want a text.",
  name: "send_booking_link_sms",
  schema: sendBookingLinkSmsSchema,
});

export const transferToProShopTool = tool(stubExecution, {
  description:
    "Transfer the caller live to the pro shop desk when the shop is open, on a phone call, and a transfer line is configured.",
  name: "transfer_to_pro_shop",
  schema: transferToProShopSchema,
});

export const takeCallbackMessageTool = tool(stubExecution, {
  description:
    "Record a structured callback ticket for the pro shop staff (for outings, lessons, lost and found, unanswered questions, or after-hours requests).",
  name: "take_callback_message",
  schema: takeCallbackMessageSchema,
});

export const LIVE_CALL_TOOLS = [
  sendBookingLinkSmsTool,
  transferToProShopTool,
  takeCallbackMessageTool,
];
