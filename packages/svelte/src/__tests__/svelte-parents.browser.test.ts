/**
 * Svelte-only cases the shared contracts can't express: real parents holding
 * $state, and what happens after a component is gone.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "@vitest/browser/context";
import type { EditRegion } from "@chai-ui/core";
import ResultCard from "../ResultCard.svelte";
import SidePanel from "../SidePanel.svelte";
import LimitedComposer from "./fixtures/LimitedComposer.svelte";
import StatefulEditCard from "./fixtures/StatefulEditCard.svelte";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("controlled prompt fields", () => {
  it("the prompt shows the parent's value when the parent keeps less than was typed", async () => {
    const screen = render(LimitedComposer, { limit: 5 });
    const field = page.getByRole("textbox");
    await userEvent.click(field);
    await userEvent.keyboard("abcdefgh");
    await expect.element(screen.getByTestId("parent")).toHaveTextContent("abcde|");
    await expect.element(field).toHaveValue("abcde");
  });

  it("a world's character field does the same", async () => {
    const screen = render(LimitedComposer, { limit: 3, world: true });
    const field = page.getByRole("textbox", { name: /Character/ });
    await userEvent.click(field);
    await userEvent.keyboard("knight");
    await expect.element(screen.getByTestId("parent")).toHaveTextContent("|kni");
    await expect.element(field).toHaveValue("kni");
  });
});

describe("SidePanel", () => {
  it("puts class and style on the open panel, as React's className and style", async () => {
    render(SidePanel, { title: "Assistant", defaultOpen: true, class: "my-panel", style: "width: 480px" });
    const panel = document.querySelector<HTMLElement>("aside.chai-side-panel")!;
    expect(panel.classList.contains("my-panel")).toBe(true);
    expect(panel.style.width).toBe("480px");
  });
});

describe("EditCard", () => {
  it("emits plain regions, which the parent can clone or store", async () => {
    const emitted: EditRegion[][] = [];
    render(StatefulEditCard, { onEmit: (next: EditRegion[]) => emitted.push(next) });
    await userEvent.click(page.getByRole("button", { name: "New region" }));
    await userEvent.keyboard("make it red");
    await userEvent.click(page.getByRole("button", { name: "Add region to prompt" }));
    const regions = emitted.at(-1)!;
    expect(regions).toHaveLength(1);
    expect(structuredClone(regions)).toEqual(regions);
  });
});

describe("after unmount", () => {
  const image = (id: string) => ({ id, runId: "r", modelId: "m", status: "done" as const, output: { src: "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==", kind: "image" as const } });

  it("an image that finishes loading after the card is gone causes no Svelte warning", async () => {
    const warn = vi.spyOn(console, "warn");
    const props = { results: [image("i1")], prompt: "p", onAction: () => {} };
    const screen = render(ResultCard, props);
    screen.rerender({ ...props, results: [image("i1")] });
    const img = document.querySelector("img.chai-result-card__image")!;
    screen.unmount();
    img.dispatchEvent(new Event("load"));
    expect(warn.mock.calls.flat().join(" ")).not.toMatch(/derived_inert/);
  });

  it("clears its own timers", async () => {
    // Only the card's 1.5s "Copied" reset: Material's ripple keeps timers of its own.
    const set = vi.spyOn(globalThis, "setTimeout");
    const clear = vi.spyOn(globalThis, "clearTimeout");
    const text = { id: "t", runId: "r", modelId: "m", status: "done" as const, output: { src: "Hello", kind: "text" as const } };
    const screen = render(ResultCard, { results: [text], prompt: "p", onAction: () => {} });
    document.querySelector<HTMLButtonElement>('[aria-label="Copy prompt"]')!.click();
    const ours = set.mock.calls.flatMap((call, i) => (call[1] === 1500 ? [set.mock.results[i]!.value] : []));
    expect(ours).toHaveLength(1);
    screen.unmount();
    expect(clear.mock.calls.map((call) => call[0])).toContain(ours[0]);
  });
});
