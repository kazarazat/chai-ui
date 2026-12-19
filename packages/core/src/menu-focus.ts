/**
 * Keyboard and focus behavior for the inline menus, shared by every binding.
 * It follows the WAI-ARIA patterns: a `role="menu"` list is a menu button's
 * menu (arrow keys, Home, End, type to jump), and any other panel is a
 * popover whose controls are reached with Tab. Either way focus moves in on
 * open, and goes back to the trigger on Escape or a pick.
 *
 * `root` holds both the trigger (the element with `aria-expanded`) and the
 * open panel.
 */

/** Typing pauses longer than this start a new search. */
const TYPE_AHEAD_MS = 500;

/** Back to the menu's trigger. Call it before acting on a pick, so an app that moves focus itself still can. */
export function focusMenuTrigger(root: HTMLElement | null | undefined): void {
  root?.querySelector<HTMLElement>("[aria-expanded]")?.focus();
}

/** Call once the panel is in the DOM. `close` runs on Escape, a press outside, or focus leaving. Returns the cleanup for when it closes. */
export function trackOpenMenu(root: HTMLElement, close: () => void): () => void {
  const menu = root.querySelector<HTMLElement>('[role="menu"]');
  let tracking = true;
  let typed = "";
  let typedAt = 0;

  const items = () => [...(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [])];

  function onMenuKeydown(e: KeyboardEvent) {
    const all = items();
    const at = all.indexOf(e.target as HTMLElement);
    if (at < 0) return;
    if (e.key === "Tab") {
      // Not prevented: from the trigger, Tab carries on to the next control.
      focusMenuTrigger(root);
      close();
      return;
    }
    let next: HTMLElement | undefined;
    if (e.key === "ArrowDown") next = all[(at + 1) % all.length];
    else if (e.key === "ArrowUp") next = all[(at - 1 + all.length) % all.length];
    else if (e.key === "Home") next = all[0];
    else if (e.key === "End") next = all[all.length - 1];
    else if (e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey) {
      typed = (e.timeStamp - typedAt > TYPE_AHEAD_MS ? "" : typed) + e.key.toLowerCase();
      typedAt = e.timeStamp;
      // One letter, or the same one again, goes to the next match; a longer search can stay put.
      const repeated = [...typed].every((c) => c === typed[0]);
      const search = repeated ? typed[0]! : typed;
      const from = repeated ? at + 1 : at;
      next = [...all.slice(from), ...all.slice(0, from)].find((el) => el.textContent?.trim().toLowerCase().startsWith(search));
    } else return;
    e.preventDefault();
    next?.focus();
  }

  function onPointerDown(e: PointerEvent) {
    if (!root.contains(e.target as Node)) close();
  }
  function onFocusIn(e: FocusEvent) {
    if (!root.contains(e.target as Node)) close();
  }
  // On the document, so it runs after a surrounding panel's own Escape
  // handler, which leaves the key to a menu that's still open.
  function onKeydown(e: KeyboardEvent) {
    if (e.key !== "Escape") return;
    focusMenuTrigger(root);
    close();
  }

  menu?.addEventListener("keydown", onMenuKeydown);
  document.addEventListener("pointerdown", onPointerDown);
  document.addEventListener("focusin", onFocusIn);
  document.addEventListener("keydown", onKeydown);

  const first = menu ? items()[0] : firstControl(root);
  // Material's elements can't take focus until their first render. Their
  // `focus()` also ignores `preventScroll`, so wait a frame more, until the
  // panel is in its final place: a scroll before that would misplace it.
  if (first && "updateComplete" in first) {
    void Promise.resolve(first.updateComplete).then(() => requestAnimationFrame(() => tracking && first.focus({ preventScroll: true })));
  } else first?.focus({ preventScroll: true });

  return () => {
    tracking = false;
    menu?.removeEventListener("keydown", onMenuKeydown);
    document.removeEventListener("pointerdown", onPointerDown);
    document.removeEventListener("focusin", onFocusIn);
    document.removeEventListener("keydown", onKeydown);
  };
}

/** A popover's first control, or in a plain option list the picked one. */
function firstControl(root: HTMLElement): HTMLElement | undefined {
  const panel = root.querySelector('[role="group"]');
  const first = panel?.querySelector<HTMLElement>("md-switch, md-outlined-text-field, button:not([disabled])");
  if (!first) return undefined;
  // On a touch screen, focusing the search field would open the keyboard over the options.
  if (first.localName === "md-outlined-text-field" && window.matchMedia?.("(pointer: coarse)").matches) return undefined;
  if (first.localName !== "button") return first;
  return panel!.querySelector<HTMLElement>('button[aria-pressed="true"]:not([disabled])') ?? first;
}
