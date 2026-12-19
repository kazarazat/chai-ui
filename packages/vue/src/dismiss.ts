import { onScopeDispose, watch, type Ref } from "vue";
import { trackOpenMenu } from "@chai-ui/core";

/** While `open`, the inline menus' keyboard, focus and closing behavior (core's `trackOpenMenu`). */
export function useDismiss(root: Ref<HTMLElement | undefined>, open: Ref<boolean>, close: () => void) {
  let stop: (() => void) | undefined;
  const end = () => {
    stop?.();
    stop = undefined;
  };
  // After the render, so the panel is there to take focus.
  watch(
    open,
    (isOpen) => {
      end();
      if (isOpen && root.value) stop = trackOpenMenu(root.value, close);
    },
    { flush: "post" }
  );
  onScopeDispose(end);
}
