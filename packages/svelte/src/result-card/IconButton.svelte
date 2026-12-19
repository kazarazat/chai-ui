<script lang="ts">
  /** The card's small icon buttons, with the hover circle: in a dark group along the top, in the light pill, or the round button on the right. */
  import type { Snippet } from "svelte";

  let {
    variant,
    label,
    active,
    menuOpen,
    disabled = false,
    onclick,
    children,
  }: {
    variant: "top" | "pill" | "round";
    label: string;
    active?: boolean;
    /** Set on a button that opens a menu: whether it's open. */
    menuOpen?: boolean;
    disabled?: boolean;
    onclick: () => void;
    children: Snippet;
  } = $props();
  const CLASS = { top: "chai-card-top-btn", pill: "chai-card-pill-btn", round: "chai-card-round" } as const;
</script>

<button
  type="button"
  class={[CLASS[variant], { "chai-card-pill-btn--active": active || menuOpen }]}
  aria-label={label}
  aria-pressed={active}
  aria-haspopup={menuOpen === undefined ? undefined : "menu"}
  aria-expanded={menuOpen}
  title={label}
  {disabled}
  {onclick}
  onkeydown={(e) => {
    if (menuOpen !== false || e.key !== "ArrowDown") return;
    e.preventDefault();
    onclick();
  }}
>
  {@render children()}
</button>
