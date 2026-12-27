import { useLayoutEffect, useState } from "react";

/**
 * Open state for a dialog on a dashboard page. Next.js hides a page instead of
 * removing it, so this closes the dialog when people leave. Put the `key` on
 * the dialog, or it plays its closing animation when they come back.
 */
export const usePageDialog = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [key, setKey] = useState(0);

  useLayoutEffect(
    () => () => {
      setIsOpen(false);
      setKey((current) => current + 1);
    },
    []
  );

  return { isOpen, key, setIsOpen };
};
