import { env } from "node:process";

import { createNeonAuth } from "@neon/auth/next/server";

const requireEnv = (name: "NEON_AUTH_BASE_URL" | "NEON_AUTH_COOKIE_SECRET") => {
  const value = env[name];

  if (value === undefined || value.length === 0) {
    throw new Error(`${name} environment variable is not set`);
  }

  return value;
};

export const auth = createNeonAuth({
  baseUrl: requireEnv("NEON_AUTH_BASE_URL"),
  cookies: { secret: requireEnv("NEON_AUTH_COOKIE_SECRET") },
});
