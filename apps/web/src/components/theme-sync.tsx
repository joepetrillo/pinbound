"use client";

import { useTheme } from "@wrksz/themes/client";
import { useLayoutEffect } from "react";

import { publishTheme } from "@/lib/theme-store";

const PAGE_BACKGROUND_COLORS = { dark: "#0a0a0a", light: "#ffffff" };

/**
 * Matches the phone browser's bar to the theme, and shares the theme with the
 * theme switches, which sit outside the provider.
 *
 * Nothing else goes inside the provider, because its context changes right
 * after the page loads. On a slow connection, React would then throw away any
 * part of the page that isn't interactive yet and build it again.
 */
export const ThemeSync = () => {
  const { resolvedTheme = "light", setTheme, theme = null } = useTheme();

  useLayoutEffect(() => {
    publishTheme({ setTheme, theme });
  }, [setTheme, theme]);

  return (
    <meta content={PAGE_BACKGROUND_COLORS[resolvedTheme]} name="theme-color" />
  );
};
