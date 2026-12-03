---
"@chai-ui/tokens": minor
"@chai-ui/react": minor
"@chai-ui/vue": minor
"@chai-ui/svelte": minor
---

Every corner now comes from a token, so a theme can change it. New radius roles: `--chai-radius-bar` (the Composer and Media Analyzer, 22px), `--chai-radius-card` (the ResultCard and EditCard, 29px), `--chai-radius-inset` (14px), `--chai-radius-tile` (12px), `--chai-radius-logo` (8px), `--chai-radius-bubble` (18px) and `--chai-radius-bubble-tail` (4px). The values are the ones the components already used, so nothing looks different.

`@chai-ui/tokens` also exports `tokenDescriptions`: what each token is for, where `tokens.json` says.
