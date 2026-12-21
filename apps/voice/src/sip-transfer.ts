import { env } from "node:process";

import { SipClient } from "livekit-server-sdk";

export interface SipTransferRequest {
  roomName: string;
  participantIdentity: string;
  destinationE164: string;
}

export interface SipTransferResult {
  ok: boolean;
  error?: string;
}

const normalizeLiveKitHttpUrl = (rawUrl: string) => {
  if (rawUrl.startsWith("wss://")) {
    return `https://${rawUrl.slice("wss://".length)}`;
  }

  if (rawUrl.startsWith("ws://")) {
    return `http://${rawUrl.slice("ws://".length)}`;
  }

  return rawUrl;
};

const isNonEmpty = (value: string | undefined): value is string =>
  value !== undefined && value.length > 0;

export const executeLiveKitSipTransfer = async (
  request: SipTransferRequest
) => {
  const livekitUrl = env.LIVEKIT_URL;
  const apiKey = env.LIVEKIT_API_KEY;
  const apiSecret = env.LIVEKIT_API_SECRET;

  if (
    !isNonEmpty(livekitUrl) ||
    !isNonEmpty(apiKey) ||
    !isNonEmpty(apiSecret)
  ) {
    return {
      ok: false,
      error:
        "LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET are required for SIP transfer.",
    } satisfies SipTransferResult;
  }

  const sipClient = new SipClient(
    normalizeLiveKitHttpUrl(livekitUrl),
    apiKey,
    apiSecret
  );

  const transferTarget = request.destinationE164.startsWith("tel:")
    ? request.destinationE164
    : `tel:${request.destinationE164}`;

  try {
    await sipClient.transferSipParticipant(
      request.roomName,
      request.participantIdentity,
      transferTarget,
      {
        playDialtone: true,
        ringingTimeout: 30,
      }
    );

    return { ok: true } satisfies SipTransferResult;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown SIP transfer error";

    return {
      error: message,
      ok: false,
    } satisfies SipTransferResult;
  }
};
