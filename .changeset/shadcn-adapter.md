---
"@chai-ui/react": minor
"@chai-ui/vue": minor
"@chai-ui/svelte": minor
---

New `themes/shadcn.css` in each binding, for apps built with shadcn/ui, shadcn-vue or shadcn-svelte. Import it after `style-without-fonts.css` and the components take on the app's colors, corners and light/dark mode from its shadcn variables (`--primary`, `--border`, `--input`, `--radius` and the rest). The app's `.dark` class switches it, and it wins over `data-chai-theme`. At shadcn's default `--radius` the corners are Chai's own. Warning colors, the colors over images and video, code colors and motion stay Chai's. Without the import nothing changes.
