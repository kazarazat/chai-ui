---
"@chai-ui/react": patch
"@chai-ui/vue": patch
"@chai-ui/svelte": patch
---

DESIGN.md opens with an Invariants table: the setup rules that fail silently (CSS order, the server route, the mock engine fallback, submit waiting for a model, Enter not submitting, provider placement in Vue and Svelte, `"use client"` in Next.js, the opt-in dark theme), each with what goes wrong. It also states the supported framework versions, points to the agent skill and to `tokenDescriptions`, and corrects rule 6: with no `engine`, `useComposer` uses `mockEngine`, not Fal.ai.
