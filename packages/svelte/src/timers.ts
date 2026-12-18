/**
 * A component's timeouts, so none fires after it's gone. Clear them from an
 * effect's cleanup (`$effect(() => () => timers.clear())`), not `onDestroy`,
 * which also runs on the server.
 */
export function createTimers() {
  const ids = new Set<ReturnType<typeof setTimeout>>();
  return {
    set(fn: () => void, ms: number) {
      const id = setTimeout(() => {
        ids.delete(id);
        fn();
      }, ms);
      ids.add(id);
    },
    clear() {
      for (const id of ids) clearTimeout(id);
      ids.clear();
    },
  };
}
