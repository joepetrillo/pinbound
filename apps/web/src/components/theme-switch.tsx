"use client";

import { Menu } from "@base-ui/react/menu";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import {
  ComputerIcon,
  Moon02Icon,
  Sun03Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ThemeSelection } from "@wrksz/themes/client";
import { useSyncExternalStore } from "react";

import {
  getServerThemeState,
  getThemeState,
  subscribeToTheme,
} from "@/lib/theme-store";

const THEME_OPTIONS = [
  { icon: ComputerIcon, label: "System", value: "system" },
  { icon: Sun03Icon, label: "Light", value: "light" },
  { icon: Moon02Icon, label: "Dark", value: "dark" },
] as const;

const TRACK_CLASS_NAME = "flex w-fit rounded-full bg-muted p-0.5";

const OPTION_CLASS_NAME =
  "flex h-7 w-9 cursor-default items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 data-checked:bg-background data-checked:text-foreground data-checked:shadow-sm dark:data-checked:bg-input";

const useThemeProps = () => {
  const { setTheme, theme } = useSyncExternalStore(
    subscribeToTheme,
    getThemeState,
    getServerThemeState
  );

  return {
    onValueChange: (value: ThemeSelection | null) => {
      if (value !== null) {
        setTheme?.(value);
      }
    },
    value: theme,
  };
};

export const ThemeSwitch = () => {
  const themeProps = useThemeProps();

  return (
    <RadioGroup aria-label="Theme" className={TRACK_CLASS_NAME} {...themeProps}>
      {THEME_OPTIONS.map(({ icon, label, value }) => (
        <Radio.Root
          aria-label={label}
          className={OPTION_CLASS_NAME}
          key={value}
          value={value}
        >
          <HugeiconsIcon
            aria-hidden
            className="size-4"
            icon={icon}
            strokeWidth={2}
          />
        </Radio.Root>
      ))}
    </RadioGroup>
  );
};

/** The same switch built from menu items, so arrow keys reach it in a menu. */
export const ThemeSwitchMenuGroup = () => {
  const themeProps = useThemeProps();

  return (
    <Menu.RadioGroup
      aria-label="Theme"
      className={TRACK_CLASS_NAME}
      {...themeProps}
    >
      {THEME_OPTIONS.map(({ icon, label, value }) => (
        <Menu.RadioItem
          aria-label={label}
          className={OPTION_CLASS_NAME}
          key={value}
          value={value}
        >
          <HugeiconsIcon
            aria-hidden
            className="size-4"
            icon={icon}
            strokeWidth={2}
          />
        </Menu.RadioItem>
      ))}
    </Menu.RadioGroup>
  );
};
