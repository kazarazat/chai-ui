# Theming

Chai's look comes only from its tokens (`@chai-ui/tokens`, CSS variables
prefixed `--chai-`). Theme through them; don't override the components'
own CSS.

## The app's own font

`style.css` loads Roboto. An app with its own font imports
`@chai-ui/react/style-without-fonts.css` (or the Vue or Svelte package's)
in its place, the same styles without Roboto, and sets
`--chai-type-family-material` to its font:

```css
:root { --chai-type-family-material: "Inter", system-ui, sans-serif; }
```

## Focus rings

On by default: every Chai control shows a keyboard-focus ring, as WCAG 2.2
AA (2.4.7) requires. `data-chai-focus-ring="hidden"` on any ancestor turns
them off for the Chai components inside it. Keep the default in
production apps: hiding them breaks WCAG compliance. Only hide them on
showcase or preview surfaces.

## Tokens

`@chai-ui/tokens` is the only source of color: no component has a
hard-coded color, and the Material components' `--md-sys-color-*` roles
point at Chai tokens. CSS variables, all prefixed `--chai-`:

- `color-semantic-accent*`, `text-on-accent`, `warning*`, `danger*`:
  brand green (`#009747`) and states. Use `accent-text` for green text.
- `color-semantic-control-*`: the grays the components are built from;
  `color-semantic-menu-item-hover` for menu rows and
  `color-semantic-dropzone-{surface, border}` for the Media Analyzer's drop zone.
- `color-semantic-{overlay, on-overlay, overlay-light, scrim, media-backdrop, on-media-fade}`.
- `color-semantic-region-1` … `region-6`: the edit card's region colors.
- `space-0` … `space-8`, `radius-{sm,md,lg,full}`, and one radius per
  component: `radius-{bar,card,inset,tile,logo,bubble,bubble-tail}` (every
  corner is a token; only `0` and `50%` are literal), `type-*`, `motion-*`,
  `shadow-menu`, `gradient-{ai, media-fade}`.
- Component variables `--chai-composer-*` and `--chai-media-analyzer-*`.

## Brand color

Override the eight accent roles on `:root` after the tokens
(`accent`, `accent-hover`, `accent-soft`, `accent-subtle`, `accent-text`,
`text-on-accent`, `dropzone-surface`, `dropzone-border`, each
`--chai-color-semantic-…`) and every component follows. Overriding the
`--chai-color-root-*` palette does nothing: the semantic roles hold their
own values. Repeat the eight under `[data-chai-theme="dark"]` for the dark
theme, and keep each text and fill pair at WCAG 2.2 AA contrast.

## Dark theme

Opt-in with `data-chai-theme="dark"` on `<html>` or any
ancestor; every component inside switches, and the Material components
follow. Chai doesn't follow `prefers-color-scheme` on its own: the app sets
or removes the attribute. To change one color in the dark theme only,
override its role under `[data-chai-theme="dark"]`. The overlay, media and
region roles are the same in both themes.

## shadcn/ui

In an app built with shadcn/ui (or shadcn-vue, shadcn-svelte), import
`@chai-ui/react/themes/shadcn.css` (or the Vue or Svelte package's) after
`style-without-fonts.css`:

```ts
import "@chai-ui/tokens/css";
import "@chai-ui/react/style-without-fonts.css";
import "@chai-ui/react/themes/shadcn.css";
```

It fills the semantic roles and every radius from the app's shadcn variables (`--primary`, `--card`, `--popover`,
`--accent` as the hover fill, `--input`, `--border`, `--destructive`,
`--radius`), and the app's `.dark` class switches it; don't add
`data-chai-theme` there. Corners are each Chai size over 10px times
`--radius`, so shadcn's default gives Chai's own. Warning, the media,
region and code colors, and motion stay Chai's. Material's switch,
checkbox and text field take the colors but keep their shapes. A live
demo with real shadcn/ui components is at https://chai-ui.com/docs/develop#shadcn.

In a React app with shadcn/ui, the shadcn CLI can do that setup:
`npx shadcn add https://chai-ui.com/r/composer.json` installs
`@chai-ui/react` and `@chai-ui/tokens` and adds a "use client" wrapper
to the app's components/chai folder that imports the three stylesheets.
Items: composer, result-card, media-analyzer, edit-card, side-panel,
interactive-response, chai-provider, chai-theme, and image-generation
(a working page with Composer, useComposer and ResultCard). Each is
https://chai-ui.com/r/<item>.json. Import from the wrapper
(`@/components/chai/composer`); the components' logic stays in
`@chai-ui/react` and updates with npm.

## Rules

Don't use `--chai-color-root-*` or `--md-sys-color-*` directly. The full
list is in `@chai-ui/tokens/css` and in §4 of the package's `DESIGN.md` (`node_modules/@chai-ui/react/DESIGN.md`). Don't reference any
other variable name.
