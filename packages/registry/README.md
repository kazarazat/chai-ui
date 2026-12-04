# Chai UI's shadcn/ui registry

The source of the registry at `https://chai-ui.com/r/`. Not published to
npm: `@chai-ui/react`'s build runs `shadcn build` here and ships the JSON
in its own `dist/r`, and the docs site serves it from there.

```sh
npx shadcn add https://chai-ui.com/r/composer.json
```

Each item installs into the app's components/chai folder. The wrappers are
thin on purpose: a `"use client"` line, the stylesheet imports
(`chai-theme.ts`) and a place for the app's defaults. The components and
their logic stay in `@chai-ui/react`, so they update with npm.

To add an item, put its file in `registry/chai/`, list it in
`registry.json`, and run `pnpm test` (the schema, file list and exports
are checked) and `pnpm typecheck`.
