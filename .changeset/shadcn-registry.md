---
"@chai-ui/react": minor
---

A shadcn/ui registry, served at chai-ui.com/r: `npx shadcn add https://chai-ui.com/r/composer.json` adds `@chai-ui/react`, `@chai-ui/tokens` and a thin client wrapper in `components/chai/` that loads Chai's styles with the shadcn adapter. Items: `composer`, `result-card`, `media-analyzer`, `edit-card`, `side-panel`, `interactive-response`, `chai-provider`, `chai-theme`, and `image-generation`, a working page with the prompt bar and the result. The wrappers keep a place for your app's defaults; the components and their logic stay in `@chai-ui/react`, so updates come with npm. The registry's JSON ships in `@chai-ui/react` at `dist/r`.
