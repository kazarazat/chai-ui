import { untrack } from "svelte";
import { trackOpenMenu } from "@chai-ui/core";

/** While `open()`, the inline menus' keyboard, focus and closing behavior (core's `trackOpenMenu`). */
export function useDismiss(root: () => HTMLElement | undefined, open: () => boolean, close: () => void) {
  $effect(() => {
    const el = root();
    if (open() && el) return untrack(() => trackOpenMenu(el, close));
  });
}
