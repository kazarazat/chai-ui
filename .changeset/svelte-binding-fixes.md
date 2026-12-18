---
"@chai-ui/svelte": patch
---

Svelte fixes found by testing the components inside real Svelte parents:

- The prompt and the world's Character field now show the parent's value when the parent keeps less than was typed (a length limit, say). Before, the field kept showing the extra text.
- `SidePanel` takes `class` and `style`, like the other components, and puts them on the open panel.
- `EditCard` hands its regions to `onChange` as plain objects, so they can be cloned, stored in IndexedDB or sent to a worker.
- An image that finishes loading after its card is gone no longer triggers a Svelte warning.
- Timers and an animation frame are cleared when a component is destroyed.
