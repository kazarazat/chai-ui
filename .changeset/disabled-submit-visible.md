---
"@chai-ui/react": patch
"@chai-ui/vue": patch
"@chai-ui/svelte": patch
---

The Composer's submit button now looks disabled while it can't send (no prompt yet, or no model picked): the arrow is dimmed to MD3's disabled level (38%), with no hover or press highlight and a not-allowed cursor. Before, the arrow showed at full strength and highlighted on hover, so it read as enabled and broken. Light and dark theme, all three bindings.
