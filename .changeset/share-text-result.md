---
"@chai-ui/core": patch
"@chai-ui/react": patch
"@chai-ui/vue": patch
"@chai-ui/svelte": patch
---

**Fixed: sharing a text result.** Share used to treat a text result's text as a link. It now shares the text itself through the share sheet, or where there's none, copies the text and says "Text copied" (an image, video or audio result still says "Link copied"). `shareMedia` takes the result's kind as an optional second argument.
