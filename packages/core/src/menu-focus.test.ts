// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { focusMenuTrigger, trackOpenMenu } from "./menu-focus.js";

let stop: (() => void) | undefined;
afterEach(() => {
  stop?.();
  stop = undefined;
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

function open(panel: string) {
  document.body.innerHTML = `<div id="root"><button aria-expanded="true">Open</button>${panel}</div><button id="outside">Outside</button>`;
  const root = document.getElementById("root")!;
  const close = vi.fn();
  stop = trackOpenMenu(root, close);
  return { root, close };
}
const menu = (...items: string[]) => `<ul role="menu">${items.map((i) => `<li><button role="menuitem">${i}</button></li>`).join("")}</ul>`;
const focused = () => document.activeElement?.textContent;
const key = (k: string, init: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init });
  document.activeElement!.dispatchEvent(e);
  return e;
};

describe("trackOpenMenu with a menu", () => {
  it("focuses the first item, and the arrow keys, Home and End move and wrap", () => {
    open(menu("Apple", "Banana", "Cherry"));
    expect(focused()).toBe("Apple");
    const steps: [string, string][] = [["ArrowDown", "Banana"], ["End", "Cherry"], ["ArrowDown", "Apple"], ["ArrowUp", "Cherry"], ["Home", "Apple"]];
    for (const [k, to] of steps) {
      expect(key(k).defaultPrevented).toBe(true);
      expect(focused()).toBe(to);
    }
  });

  it("jumps to an item by typing, cycles on a repeated letter, and starts over after a pause", async () => {
    open(menu("Create image", "Create video", "Edit image"));
    key("c");
    expect(focused()).toBe("Create video");
    key("c");
    expect(focused()).toBe("Create image");
    await new Promise((r) => setTimeout(r, 550));
    key("e");
    expect(focused()).toBe("Edit image");
    key("d");
    expect(focused()).toBe("Edit image");
    key("z");
    expect(focused()).toBe("Edit image");
  });

  it("leaves other keys and shortcuts alone", () => {
    open(menu("Apple", "Banana"));
    for (const e of [key("Enter"), key(" "), key("b", { ctrlKey: true }), key("b", { metaKey: true })]) expect(e.defaultPrevented).toBe(false);
    expect(focused()).toBe("Apple");
  });

  it("Tab closes it from the trigger, without stopping the Tab", () => {
    const { close } = open(menu("Apple"));
    expect(key("Tab").defaultPrevented).toBe(false);
    expect(close).toHaveBeenCalledTimes(1);
    expect(focused()).toBe("Open");
  });

  it("Escape closes it and returns focus; a press or focus outside just closes it", () => {
    const { close } = open(menu("Apple"));
    key("Escape");
    expect(focused()).toBe("Open");
    expect(close).toHaveBeenCalledTimes(1);
    const outside = document.getElementById("outside")!;
    outside.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(close).toHaveBeenCalledTimes(2);
    outside.focus();
    expect(close).toHaveBeenCalledTimes(3);
    expect(focused()).toBe("Outside");
  });

  it("stops listening once cleaned up", () => {
    const { close } = open(menu("Apple", "Banana"));
    stop!();
    key("ArrowDown");
    key("Escape");
    expect(focused()).toBe("Apple");
    expect(close).not.toHaveBeenCalled();
  });
});

describe("trackOpenMenu with a popover", () => {
  const FIELD = `<md-outlined-text-field tabindex="0">Search</md-outlined-text-field>`;
  const OPTIONS = `<button aria-pressed="false">Apple</button><button aria-pressed="true">Banana</button>`;

  it("focuses the search field, but not on a touch screen", () => {
    open(`<div role="group">${FIELD}${OPTIONS}</div>`);
    expect(focused()).toBe("Search");
    stop!();
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    open(`<div role="group">${FIELD}${OPTIONS}</div>`);
    expect(document.activeElement).toBe(document.body);
  });

  it("focuses the picked option in a plain list, else the first, else nothing", () => {
    open(`<div role="group">${OPTIONS}</div>`);
    expect(focused()).toBe("Banana");
    stop!();
    open(`<div role="group"><button aria-pressed="false">Apple</button></div>`);
    expect(focused()).toBe("Apple");
    stop!();
    open(`<div role="group"></div>`);
    expect(document.activeElement).toBe(document.body);
  });

  it("waits for a Material element's first render, and skips it if the menu closed meanwhile", async () => {
    const withUpdate = (closeFirst: boolean) => {
      document.body.innerHTML = `<div id="root"><button aria-expanded="true">Open</button><div role="group"><md-switch tabindex="0">Auto</md-switch></div></div>`;
      Object.assign(document.querySelector("md-switch")!, { updateComplete: Promise.resolve(true) });
      stop = trackOpenMenu(document.getElementById("root")!, () => {});
      if (closeFirst) stop();
      return new Promise((r) => setTimeout(r, 60));
    };
    await withUpdate(false);
    expect(focused()).toBe("Auto");
    stop!();
    await withUpdate(true);
    expect(document.activeElement).toBe(document.body);
  });
});

it("focusMenuTrigger does nothing without a root", () => {
  expect(() => focusMenuTrigger(null)).not.toThrow();
});
