"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { useTheme } from "@wrksz/themes/client";

import { THEME_OPTIONS } from "@/components/theme-options";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export const ThemeToggle = () => {
  const { setTheme, theme } = useTheme();

  const handleValueChange = (values: string[]) => {
    const selected = THEME_OPTIONS.find(({ value }) => values.includes(value));

    if (selected !== undefined) {
      setTheme(selected.value);
    }
  };

  return (
    <ToggleGroup
      aria-label="Theme"
      onValueChange={handleValueChange}
      spacing={0}
      value={theme === undefined ? [] : [theme]}
      variant="outline"
    >
      {THEME_OPTIONS.map(({ icon, label, value }) => (
        <ToggleGroupItem aria-label={label} key={value} value={value}>
          <HugeiconsIcon aria-hidden icon={icon} strokeWidth={2} />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
};
