/**
 * Real parent templates, which the shared contracts can't express: Vue merges
 * two handlers for one event into an array (`v-model:x` plus `@update:x`, or
 * `$attrs` plus a listener). Every handler must run, with no prop warning.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-vue";
import MergedListeners from "./fixtures/MergedListeners.vue";

let warnings: string[] = [];
beforeEach(() => {
  warnings = [];
  vi.spyOn(console, "warn").mockImplementation((...args: unknown[]) => void warnings.push(args.map(String).join(" ")));
});
afterEach(() => vi.restoreAllMocks());

describe("merged listeners", () => {
  it("v-model:attachments with @update:attachments runs both", async () => {
    const log: string[] = [];
    const screen = render(MergedListeners, { props: { variant: "attachments", log } });
    await screen.getByRole("button", { name: "Remove attachment" }).click();
    await expect.element(screen.getByTestId("state")).toHaveTextContent("0|true|false");
    expect(log).toEqual(["attachments:0"]);
    expect(warnings.filter((w) => w.includes("Invalid prop"))).toEqual([]);
  });

  it("v-model:auto-select-model with @update:auto-select-model runs both from the menu's switch", async () => {
    const log: string[] = [];
    const screen = render(MergedListeners, { props: { variant: "autoSelect", log } });
    await screen.getByRole("button", { name: "Select model" }).click();
    await screen.getByRole("switch", { name: "Auto-select model" }).click();
    await expect.element(screen.getByTestId("state")).toHaveTextContent("1|true|true");
    expect(log).toContain("autoSelect:true");
    expect(warnings.filter((w) => w.includes("Invalid prop"))).toEqual([]);
  });

  it("SidePanel v-model:open with @update:open runs both", async () => {
    const log: string[] = [];
    const screen = render(MergedListeners, { props: { variant: "open", log } });
    await screen.getByRole("button", { name: "Close" }).click();
    await expect.element(screen.getByTestId("state")).toHaveTextContent("1|false|false");
    expect(log).toEqual(["open:false"]);
    expect(warnings.filter((w) => w.includes("Invalid prop"))).toEqual([]);
  });

  it("a wrapper forwarding $attrs and adding @enhance runs both, and the button shows", async () => {
    const log: string[] = [];
    const screen = render(MergedListeners, { props: { variant: "wrapper", log } });
    await screen.getByRole("button", { name: "Optimize prompt" }).click();
    expect(log.sort()).toEqual(["parent:a mug", "wrapper:a mug"]);
    expect(warnings.filter((w) => w.includes("Invalid prop"))).toEqual([]);
  });
});
