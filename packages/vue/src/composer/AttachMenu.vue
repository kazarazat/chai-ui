<script setup lang="ts">
/** The "+" / "×" attach control: a positioned popover of the use-case actions, and the hidden file picker behind "Add media". */
import { nextTick, ref, watch, type Component } from "vue";
import { focusMenuTrigger, menuOpensAbove, type ComposerAttachMenuAction, type composerAttachMenuItems, type MenuPlacement } from "@chai-ui/core";
import { useDismiss } from "../dismiss.js";
import type { ComposerMenuItem } from "./types.js";
import { AttachFileIcon, CloseSymbolIcon, CodeIcon, ContentCutIcon, ImageIcon, MusicNoteIcon, PlusIcon, GlobeIcon, VideocamIcon, VolumeUpIcon } from "../icons.js";

const props = defineProps<{
  items: ReturnType<typeof composerAttachMenuItems>;
  /** Your own items, above the built-in ones. */
  extraItems?: ComposerMenuItem[];
  /** Edit mode: one image file at a time. */
  imagesOnly?: boolean;
  disabled?: boolean;
  placement: MenuPlacement;
}>();
const emit = defineEmits<{ select: [action: ComposerAttachMenuAction]; files: [files: FileList | null] }>();

const ICONS: Record<ComposerAttachMenuAction, Component> = {
  "add-media": AttachFileIcon,
  "create-image": ImageIcon,
  "create-video": VideocamIcon,
  "create-world": GlobeIcon,
  "edit-image": ContentCutIcon,
  "create-speech": VolumeUpIcon,
  "create-music": MusicNoteIcon,
  "create-code": CodeIcon,
};
const open = ref(false);
const above = ref(false);
const root = ref<HTMLElement>();
const menu = ref<HTMLElement>();
const input = ref<HTMLInputElement>();
useDismiss(root, open, () => (open.value = false));

// Up or down, before the first paint, so it never flashes on the wrong side.
watch(open, async (isOpen) => {
  if (!isOpen) return;
  await nextTick();
  above.value = menuOpensAbove(props.placement, root.value!.getBoundingClientRect(), menu.value!.offsetHeight, document.documentElement.clientHeight);
});

function pick(action: ComposerAttachMenuAction) {
  open.value = false;
  focusMenuTrigger(root.value);
  if (action === "add-media") input.value?.click();
  emit("select", action);
}

function pickExtra(item: ComposerMenuItem) {
  open.value = false;
  focusMenuTrigger(root.value);
  item.onSelect();
}

function onFileChange(e: Event) {
  const el = e.target as HTMLInputElement;
  emit("files", el.files);
  el.value = "";
}
</script>

<template>
  <div ref="root" class="chai-composer__attach">
    <button
      type="button"
      :class="['chai-composer__attach-toggle', { 'chai-composer__attach-toggle--open': open }]"
      :disabled="disabled"
      :aria-expanded="open"
      aria-haspopup="menu"
      :aria-label="open ? 'Close attach menu' : extraItems?.length ? 'Add' : 'Add media'"
      @click="open = !open"
      @keydown.down.prevent="open = true"
    >
      <CloseSymbolIcon v-if="open" /><PlusIcon v-else />
    </button>
    <ul v-if="open" ref="menu" :class="['chai-composer__attach-menu', { 'chai-composer__attach-menu--above': above }]" role="menu" :aria-label="extraItems?.length ? 'Add' : 'Add media'">
      <li v-for="(item, i) in extraItems ?? []" :key="`extra-${item.id}`" role="none">
        <button type="button" role="menuitem" tabindex="-1" class="chai-composer__attach-menu-item" @click="pickExtra(item)">
          <span class="chai-composer__attach-menu-icon"><component :is="item.icon" v-if="item.icon" /></span>{{ item.label }}
        </button>
        <hr v-if="i === extraItems!.length - 1 && items.length > 0" class="chai-composer__attach-menu-divider" role="separator" />
      </li>
      <li v-for="(item, i) in items" :key="item.action" role="none">
        <button type="button" role="menuitem" tabindex="-1" class="chai-composer__attach-menu-item" @click="pick(item.action)">
          <span class="chai-composer__attach-menu-icon"><component :is="ICONS[item.action]" /></span>{{ item.label }}
        </button>
        <hr v-if="item.divider && i < items.length - 1" class="chai-composer__attach-menu-divider" role="separator" />
      </li>
    </ul>
    <input
      ref="input"
      type="file"
      :accept="imagesOnly ? 'image/*' : 'image/*,video/*,audio/*'"
      :multiple="!imagesOnly"
      hidden
      :disabled="disabled"
      @change="onFileChange"
    />
  </div>
</template>
