import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  ignorePatterns: [
    ".agents/**/*",
    "apps/web/src/components/ui/**/*",
    "AGENTS.md",
    "packages/db/drizzle/**/*",
  ],
  sortTailwindcss: {
    functions: ["clsx", "cva", "tw", "twMerge", "cn", "twJoin", "tv"],
    stylesheet: "./apps/web/src/app/globals.css",
  },
});
