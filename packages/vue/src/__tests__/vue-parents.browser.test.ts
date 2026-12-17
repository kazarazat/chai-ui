/**
 * Vue-only cases the shared contracts can't express: real parent templates
 * holding refs.
 */
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-vue";
import { page, userEvent } from "@vitest/browser/context";
import LimitedComposer from "./fixtures/LimitedComposer.vue";

describe("controlled prompt fields", () => {
  it("the prompt shows the parent's value when the parent keeps less than was typed", async () => {
    const screen = render(LimitedComposer, { props: { limit: 5 } });
    const field = page.getByRole("textbox");
    await userEvent.click(field);
    await userEvent.keyboard("abcdefgh");
    await expect.element(screen.getByTestId("parent")).toHaveTextContent("abcde|");
    await expect.element(field).toHaveValue("abcde");
  });

  it("a world's character field does the same", async () => {
    const screen = render(LimitedComposer, { props: { limit: 3, world: true } });
    const field = page.getByRole("textbox", { name: /Character/ });
    await userEvent.click(field);
    await userEvent.keyboard("knight");
    await expect.element(screen.getByTestId("parent")).toHaveTextContent("|kni");
    await expect.element(field).toHaveValue("kni");
  });
});
