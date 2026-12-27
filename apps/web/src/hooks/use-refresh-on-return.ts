import { useEffect } from "react";

import { refreshPage } from "@/features/user/user-actions";

const MIN_REFRESH_GAP_MS = 5000;

/**
 * Loads the page's data again when someone comes back to this tab, in case they
 * signed out or changed something in another one. Typed text, open dialogs and
 * scroll position stay as they were. Signed-out tabs reload, which opens sign-in
 * and clears the old pages from memory.
 *
 * If it fails, the page stays as it is until the next return. With
 * `router.refresh()`, a laptop waking up without a connection would show the
 * browser's error page and lose typed text.
 */
export const useRefreshOnReturn = () => {
  useEffect(() => {
    let lastRefreshAt = Number.NEGATIVE_INFINITY;

    const refresh = async () => {
      try {
        const { isSignedIn } = await refreshPage();

        if (!isSignedIn) {
          window.location.reload();
        }
      } catch {
        lastRefreshAt = Number.NEGATIVE_INFINITY;
      }
    };

    const refreshIfVisible = () => {
      const now = performance.now();
      const isTooSoon = now - lastRefreshAt < MIN_REFRESH_GAP_MS;

      if (document.visibilityState === "hidden" || isTooSoon) {
        return;
      }

      lastRefreshAt = now;
      void refresh();
    };

    document.addEventListener("visibilitychange", refreshIfVisible);

    return () => {
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, []);
};
