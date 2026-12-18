import { describe, expect, it, vi } from "vitest";
import { handler } from "./listener.js";

describe("handler", () => {
  it("is undefined with no listener, so a control that needs one stays hidden", () => {
    expect(handler(undefined)).toBeUndefined();
    expect(handler([])).toBeUndefined();
  });

  it("returns a single listener as given", () => {
    const fn = vi.fn();
    expect(handler(fn)).toBe(fn);
  });

  it("runs every listener in order, each with all the arguments", () => {
    const calls: unknown[][] = [];
    handler<(a: string, b: number) => void>([(...a) => calls.push(["first", ...a]), (...a) => calls.push(["second", ...a])])!("x", 1);
    expect(calls).toEqual([["first", "x", 1], ["second", "x", 1]]);
  });
});
