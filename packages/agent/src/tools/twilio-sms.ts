import { Buffer } from "node:buffer";
import { env } from "node:process";

import { z } from "zod";

export interface SendTwilioSmsInput {
  to: string;
  body: string;
  from?: string;
}

export interface SendTwilioSmsResult {
  ok: boolean;
  sid?: string;
  error?: string;
}

const twilioMessageResponseSchema = z.object({
  sid: z.string().optional(),
});

const isNonEmpty = (value: string | undefined): value is string =>
  value !== undefined && value.length > 0;

export const sendTwilioSms = async (input: SendTwilioSmsInput) => {
  const accountSid = env.TWILIO_ACCOUNT_SID;
  const authToken = env.TWILIO_AUTH_TOKEN;
  const fromNumber = input.from ?? env.TWILIO_PHONE_NUMBER;

  if (
    !isNonEmpty(accountSid) ||
    !isNonEmpty(authToken) ||
    !isNonEmpty(fromNumber)
  ) {
    return {
      ok: false,
      error:
        "Twilio credentials (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER) are not configured.",
    } satisfies SendTwilioSmsResult;
  }

  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

  const authHeader = Buffer.from(`${accountSid}:${authToken}`).toString(
    "base64"
  );

  const payload = new URLSearchParams({
    Body: input.body,
    From: fromNumber,
    To: input.to,
  });

  try {
    const response = await fetch(endpoint, {
      body: payload.toString(),
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      method: "POST",
    });

    if (!response.ok) {
      const errorText = await response.text();

      return {
        error: `Twilio SMS failed (${response.status}): ${errorText.slice(0, 200)}`,
        ok: false,
      } satisfies SendTwilioSmsResult;
    }

    const parsed = twilioMessageResponseSchema.safeParse(await response.json());

    return {
      ok: true,
      sid: parsed.success ? parsed.data.sid : undefined,
    } satisfies SendTwilioSmsResult;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown Twilio SMS error";

    return {
      error: message,
      ok: false,
    } satisfies SendTwilioSmsResult;
  }
};
