<script lang="ts">
  /** The "+" / "×" attach control: a positioned popover of the use-case actions, and the hidden file picker behind "Add media". */
  import { tick } from "svelte";
  import { focusMenuTrigger, menuOpensAbove, type ComposerAttachMenuAction, type composerAttachMenuItems, type MenuPlacement } from "@chai-ui/core";
  import { useDismiss } from "../dismiss.svelte.js";
  import type { ComposerMenuItem } from "./types.js";
  import Icon from "../Icon.svelte";
  import {
    AttachFileIcon,
    CloseSymbolIcon,
    CodeIcon,
    ContentCutIcon,
    GlobeIcon,
    ImageIcon,
    MusicNoteIcon,
    PlusIcon,
    VideocamIcon,
    VolumeUpIcon,
    type IconData,
  } from "../icons.js";

  let {
    items,
    extraItems = [],
    imagesOnly = false,
    disabled = false,
    placement,
    onSelect,
    onFiles,
  }: {
    items: ReturnType<typeof composerAttachMenuItems>;
    /** Your own items, above the built-in ones. */
    extraItems?: ComposerMenuItem[];
    /** Edit mode: one image file at a time. */
    imagesOnly?: boolean;
    disabled?: boolean;
    placement: MenuPlacement;
    onSelect: (action: ComposerAttachMenuAction) => void;
    onFiles: (files: FileList | null) => void;
  } = $props();

  const ICONS: Record<ComposerAttachMenuAction, IconData> = {
    "add-media": AttachFileIcon,
    "create-image": ImageIcon,
    "create-video": VideocamIcon,
    "create-world": GlobeIcon,
    "edit-image": ContentCutIcon,
    "create-speech": VolumeUpIcon,
    "create-music": MusicNoteIcon,
    "create-code": CodeIcon,
  };
  let open = $state(false);
  let above = $state(false);
  let root = $state<HTMLElement>();
  let menu = $state<HTMLElement>();
  let input = $state<HTMLInputElement>();
  useDismiss(
    () => root,
    () => open,
    () => (open = false)
  );

  // Up or down, before the first paint, so it never flashes on the wrong side.
  async function toggle() {
    open = !open;
    if (!open) return;
    await tick();
    above = menuOpensAbove(placement, root!.getBoundingClientRect(), menu!.offsetHeight, document.documentElement.clientHeight);
  }

  function pick(action: ComposerAttachMenuAction) {
    open = false;
    focusMenuTrigger(root);
    if (action === "add-media") input?.click();
    onSelect(action);
  }

  function pickExtra(item: ComposerMenuItem) {
    open = false;
    focusMenuTrigger(root);
    item.onSelect();
  }

  function onchange(e: Event) {
    const el = e.target as HTMLInputElement;
    onFiles(el.files);
    el.value = "";
  }
</script>

<div bind:this={root} class="chai-composer__attach">
  <button
    type="button"
    class={["chai-composer__attach-toggle", { "chai-composer__attach-toggle--open": open }]}
    {disabled}
    aria-expanded={open}
    aria-haspopup="menu"
    aria-label={open ? "Close attach menu" : extraItems.length > 0 ? "Add" : "Add media"}
    onclick={toggle}
    onkeydown={(e) => {
      if (e.key !== "ArrowDown" || open) return;
      e.preventDefault();
      void toggle();
    }}
  >
    <Icon icon={open ? CloseSymbolIcon : PlusIcon} />
  </button>
  {#if open}
    <ul bind:this={menu} class={["chai-composer__attach-menu", { "chai-composer__attach-menu--above": above }]} role="menu" aria-label={extraItems.length > 0 ? "Add" : "Add media"}>
      {#each extraItems as item, i (item.id)}
        <li role="none">
          <button type="button" role="menuitem" tabindex="-1" class="chai-composer__attach-menu-item" onclick={() => pickExtra(item)}>
            <span class="chai-composer__attach-menu-icon">{@render item.icon?.()}</span>{item.label}
          </button>
          {#if i === extraItems.length - 1 && items.length > 0}<hr class="chai-composer__attach-menu-divider" />{/if}
        </li>
      {/each}
      {#each items as item, i (item.action)}
        <li role="none">
          <button type="button" role="menuitem" tabindex="-1" class="chai-composer__attach-menu-item" onclick={() => pick(item.action)}>
            <span class="chai-composer__attach-menu-icon"><Icon icon={ICONS[item.action]} /></span>{item.label}
          </button>
          {#if item.divider && i < items.length - 1}<hr class="chai-composer__attach-menu-divider" />{/if}
        </li>
      {/each}
    </ul>
  {/if}
  <input
    bind:this={input}
    type="file"
    accept={imagesOnly ? "image/*" : "image/*,video/*,audio/*"}
    multiple={!imagesOnly}
    hidden
    {disabled}
    {onchange}
  />
</div>
