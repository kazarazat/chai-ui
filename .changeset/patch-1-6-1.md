---
"@chai-ui/core": patch
"@chai-ui/react": patch
"@chai-ui/vue": patch
"@chai-ui/svelte": patch
---

Analytics: Create code is named `text:code` in `chai_composer_submitted` (`use_cases`), `chai_composer_use_case_removed` and `chai_composer_model_picked` (`use_case`), so it can be counted apart from a plain text prompt (`text`). A model pick now reports the same use case id as a submit, so an Edit image pick is `image:edit` and a Create music pick `audio:music`, where both used to report only the kind.

ResultCard: a short text reply fills the card's width instead of sitting narrow and centered, which showed in cards wider than the 375px default.
