"use client";

import { Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useTheme } from "@wrksz/themes/client";

import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

export const ThemeMenuItem = () => {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const handleClick = () => {
    setTheme(isDark ? "light" : "dark");
  };

  return (
    <DropdownMenuItem onClick={handleClick}>
      <HugeiconsIcon
        aria-hidden
        icon={isDark ? Sun03Icon : Moon02Icon}
        strokeWidth={2}
      />
      {isDark ? "Light mode" : "Dark mode"}
    </DropdownMenuItem>
  );
};
