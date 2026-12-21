import { z } from "zod";

import { demoOverridesSchema } from "./types.ts";
import type { DemoOverrides, SmsPreview } from "./types.ts";

export const PINBOUND_DEMO_TOPIC = "pinbound.demo";
export const PINBOUND_EVENTS_TOPIC = "pinbound.events";

/** Sent by the browser to change demo conditions during a call. */
export const inboundDemoMessageSchema = demoOverridesSchema.extend({
  type: z.literal("demo_overrides"),
});

/** Sent by the voice worker so the browser can show what is happening. */
export type OutboundPinboundEvent =
  | {
      type: "call_started";
      callId: string;
      courseName: string;
    }
  | {
      type: "demo_overrides_ack";
      overrides: DemoOverrides;
    }
  | {
      type: "sms_preview";
      preview: SmsPreview;
    }
  | {
      type: "transfer_status";
      status: "initiated" | "succeeded" | "failed";
      destination?: string;
    };
