import { RoomEvent } from "@livekit/rtc-node";
import type {
  DataPacketKind,
  RemoteParticipant,
  Room,
} from "@livekit/rtc-node";
import type { DemoOverrides, SmsPreview } from "@pinbound/agent/state";
import { z } from "zod";

export const PINBOUND_DEMO_TOPIC = "pinbound.demo";
export const PINBOUND_EVENTS_TOPIC = "pinbound.events";

const inboundDemoMessageSchema = z.object({
  type: z.literal("demo_overrides"),
  frostDelay: z.boolean().optional(),
  frostDelayUntil: z.string().max(40).optional(),
  cartPathOnly: z.boolean().optional(),
  afterHours: z.boolean().optional(),
});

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

const textDecoder = new TextDecoder();
const textEncoder = new TextEncoder();

export const publishPinboundEvent = async (
  room: Room,
  event: OutboundPinboundEvent
) => {
  const { localParticipant } = room;

  if (localParticipant === undefined) {
    return;
  }

  const encoded = textEncoder.encode(JSON.stringify(event));
  await localParticipant.publishData(encoded, {
    reliable: true,
    topic: PINBOUND_EVENTS_TOPIC,
  });
};

export const attachDemoDataChannel = (
  room: Room,
  initialOverrides: DemoOverrides = {}
) => {
  let currentOverrides: DemoOverrides = { ...initialOverrides };

  const handleData = (
    payload: Uint8Array,
    _participant?: RemoteParticipant,
    _kind?: DataPacketKind,
    topic?: string
  ) => {
    if (topic !== undefined && topic !== PINBOUND_DEMO_TOPIC) {
      return;
    }

    const decoded = textDecoder.decode(payload);
    let parsedJson: unknown;

    try {
      parsedJson = JSON.parse(decoded);
    } catch {
      return;
    }

    const parsed = inboundDemoMessageSchema.safeParse(parsedJson);

    if (!parsed.success) {
      return;
    }

    const nextOverrides: DemoOverrides = { ...currentOverrides };

    if (parsed.data.frostDelay !== undefined) {
      nextOverrides.frostDelay = parsed.data.frostDelay;
    }

    if (parsed.data.frostDelayUntil !== undefined) {
      nextOverrides.frostDelayUntil = parsed.data.frostDelayUntil;
    }

    if (parsed.data.cartPathOnly !== undefined) {
      nextOverrides.cartPathOnly = parsed.data.cartPathOnly;
    }

    if (parsed.data.afterHours !== undefined) {
      nextOverrides.afterHours = parsed.data.afterHours;
    }

    currentOverrides = nextOverrides;
    void publishPinboundEvent(room, {
      overrides: currentOverrides,
      type: "demo_overrides_ack",
    });
  };

  room.on(RoomEvent.DataReceived, handleData);

  const getOverrides = () => ({ ...currentOverrides });

  const detach = () => {
    room.off(RoomEvent.DataReceived, handleData);
  };

  return {
    detach,
    getOverrides,
  };
};
