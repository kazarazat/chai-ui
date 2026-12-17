/**
 * A listener declared as a prop (`onEnhance`, `"onUpdate:attachments"`), so a
 * component can check whether one was given and show its control only then.
 *
 * Vue passes an array when a parent gives two handlers for one event:
 * `v-model:attachments` plus `@update:attachments`, or a wrapper forwarding
 * `$attrs` and adding its own listener. Both must run.
 */
export type Listener<F extends (...args: never[]) => void> = F | F[];

/** The listener as one function that runs every handler given, or undefined when none was. */
export function handler<F extends (...args: never[]) => void>(listener: Listener<F> | undefined): F | undefined {
  if (!Array.isArray(listener)) return listener;
  if (listener.length === 0) return undefined;
  return ((...args: Parameters<F>) => {
    for (const fn of listener) fn(...args);
  }) as F;
}
