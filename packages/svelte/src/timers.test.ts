import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTimers } from "./timers.js";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("createTimers", () => {
  it("runs each timeout once, when it's due", () => {
    const timers = createTimers();
    const [soon, later] = [vi.fn(), vi.fn()];
    timers.set(soon, 100);
    timers.set(later, 200);
    vi.advanceTimersByTime(100);
    expect(soon).toHaveBeenCalledTimes(1);
    expect(later).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(soon).toHaveBeenCalledTimes(1);
    expect(later).toHaveBeenCalledTimes(1);
  });

  it("runs none of the waiting ones once cleared", () => {
    const timers = createTimers();
    const [first, second] = [vi.fn(), vi.fn()];
    timers.set(first, 100);
    timers.set(second, 200);
    timers.clear();
    vi.runAllTimers();
    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();
  });
});
