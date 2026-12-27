import type { ThemeSelection } from "@wrksz/themes/client";

interface ThemeState {
  setTheme: ((theme: ThemeSelection) => void) | null;
  theme: ThemeSelection | null;
}

const INITIAL_STATE: ThemeState = {
  setTheme: null,
  theme: null,
};

const listeners = new Set<() => void>();
let state = INITIAL_STATE;

export const publishTheme = (nextState: ThemeState) => {
  state = nextState;

  for (const listener of listeners) {
    listener();
  }
};

export const subscribeToTheme = (listener: () => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

export const getThemeState = () => state;

export const getServerThemeState = () => INITIAL_STATE;
