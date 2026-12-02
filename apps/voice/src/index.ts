import { AGENT_PACKAGE_NAME } from "@pinbound/agent/health";

export const VOICE_WORKER_INFO = {
  service: "@pinbound/voice",
  agentPackage: AGENT_PACKAGE_NAME,
} as const;
