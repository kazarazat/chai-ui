import { useEffect, useRef, type RefObject } from "react";
import { trackOpenMenu } from "@chai-ui/core";

/** While `open`, the inline menus' keyboard, focus and closing behavior (core's `trackOpenMenu`). */
export function useDismiss(root: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  // Read when needed: a new `close` each render mustn't restart the tracking, which would move focus again.
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  });
  useEffect(() => {
    if (open && root.current) return trackOpenMenu(root.current, () => latest.current());
  }, [open, root]);
}
