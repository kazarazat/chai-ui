# Engines and the server route

An engine is what a run calls. The browser-side engines never hold an API
key: they call one route on the app's own server, `/api/chai/...`, and
`createChaiHandler` from `@chai-ui/core/server` serves it, adding the key
and streaming the reply through.

## Pick an engine

| Engine | Use it for |
|---|---|
| `createFalEngine({ outputKind?: "image" \| "video", model?, modelByKind?, endpoint? })` | Images and video through Fal.ai's queue API. The default choice for media. Returns no `usage` (Fal bills per generation). |
| `createOpenRouterEngine({ model?, modelByKind?, maxTokens?, pricePerMillionTokens?, endpoint? })` | Text, and reasoning about attached images, video or audio. Streams when `onText` is passed. No video-generation models and a thin audio lineup. |
| `createVercelEngine({ outputKind?: "text" \| "image", model?, modelByKind?, maxTokens?, pricePerMillionTokens?, endpoint? })` | Vercel AI Gateway: one endpoint for many labs' models. Text streams; images take a prompt only. No built-in model, so name one. No video. |
| `createMockEngine({ outputKind?: "image" \| "text", failureRate? })`, `mockEngine` | Placeholder output, no network call. `useComposer`'s default. |

All are exported from `@chai-ui/react`, `@chai-ui/vue` and `@chai-ui/svelte`
(re-exported from `@chai-ui/core`).

```ts
const { run, runs, submit, cancel } = useComposer({
  engine: createFalEngine({ outputKind: "image" }),
  // Optional: one engine per use case kind, e.g. video on its own Fal engine.
  engineByKind: { video: createFalEngine({ outputKind: "video" }) },
});
```

Text requests (no use case picked, or Create code) and Enhance go to the
reasoning engine: wrap the app in `ChaiProvider` (default
`createOpenRouterEngine()`, so it needs `OPENROUTER_API_KEY`), or pass
`textEngine`. Without either, text requests use a mock and Enhance is
hidden. See `ChaiProvider` in [components.md](components.md).

## The server route

Set the key for each provider the app uses in the server's environment:
`FAL_KEY`, `OPENROUTER_API_KEY`, `AI_GATEWAY_API_KEY` (on Vercel,
`VERCEL_OIDC_TOKEN` also works for the gateway). Never with a `VITE_` or
`NEXT_PUBLIC_` prefix. Next.js and Nuxt read `.env` for you; a hand-rolled
Node server can use `node --env-file-if-exists=.env`. Keep `.env` in
`.gitignore`. Ask the builder to add their keys there themselves; never ask
them to paste a key into the chat or into code.

| The app's server | Add this |
|---|---|
| Next.js (App Router) | `export const { GET, POST, PUT } = createChaiHandler();` in `app/api/chai/[...path]/route.ts` |
| Remix / React Router | `export const loader = ({ request }) => chai.handle(request); export const action = loader;` in `app/routes/api.chai.$.ts` |
| Nuxt | `export default defineEventHandler((event) => chai.handle(toWebRequest(event)));` in `server/api/chai/[...path].ts` |
| SvelteKit | `export const fallback = ({ request }) => chai.handle(request);` in `src/routes/api/chai/[...path]/+server.ts`, with the keys passed in (see [frameworks.md](frameworks.md#sveltekit)) |
| Hono | `app.all("/api/chai/*", (c) => chai.handle(c.req.raw))` |
| Bun, Deno | route `/api/chai/*` to `chai.handle` in `Bun.serve` / `Deno.serve` |
| Cloudflare Workers | `createChaiHandler({ falKey: env.FAL_KEY, openRouterKey: env.OPENROUTER_API_KEY, aiGatewayKey: env.AI_GATEWAY_API_KEY }).handle(request)` |
| Express, plain Node | `app.use("/api/chai", toNodeHandler(createChaiHandler()))` |

Here `chai` is `const chai = createChaiHandler();`, and `createChaiHandler`
and `toNodeHandler` come from `@chai-ui/core/server`. The handler reads
the full path (`/api/chai/...`): pass the request through unchanged, and
don't strip the prefix. With plain `http.createServer`, route requests
whose URL starts with `/api/chai/` to `toNodeHandler(chai)`.

### A Vite app with no server

A Vite single-page app has no server of its own. In development, serve
the route from Vite itself:

```ts
// vite.config.ts
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { createChaiHandler, toNodeHandler } from "@chai-ui/core/server";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ""); // reads .env, server side only
  const chai = toNodeHandler(
    createChaiHandler({ falKey: env.FAL_KEY, openRouterKey: env.OPENROUTER_API_KEY, aiGatewayKey: env.AI_GATEWAY_API_KEY }),
  );
  return {
    plugins: [
      react(),
      {
        name: "chai-api",
        configureServer(server) {
          server.middlewares.use((req, res, next) => (req.url?.startsWith("/api/chai/") ? chai(req, res) : next()));
        },
      },
    ],
  };
});
```

This exists only in `vite dev`. A deployed static site has no route, so
tell the builder that production needs a server or a serverless function
serving `/api/chai/*` (any row of the table above), or a host such as
Vercel or Netlify with a function at that path. An app that already has
an API server (Express, Hono) mounts the route there and proxies `/api` to
it in development instead.

```ts
// Next.js: app/api/chai/[...path]/route.ts
import { createChaiHandler } from "@chai-ui/core/server";

export const { GET, POST, PUT } = createChaiHandler();
```

A missing key comes back as a clear error in the ResultCard, e.g.
"FAL_KEY isn't set on the server." Errors keep each engine's own shape.

## Before going live

Without these, anyone who reaches the site can spend the builder's API
credit:

```ts
createChaiHandler({
  authorize: async (request) => Boolean(await getSession(request)), // false → 403
  allowedModels: ["fal-ai/flux/schnell", "anthropic/claude-opus-5.5"], // any other model → 403
});
```

`getSession` stands for the app's own auth check. List every model the app
offers in `allowedModels`, including the reasoning model and any voice
input model.

## Custom engines

One method: a prompt plus any attached media in, one piece of output back.

```ts
interface GenerationEngine {
  generate(args: {
    modelId?: string;
    prompt: string;
    attachments: DroppedMedia[];
    aspectRatio?: string;                  // only for a model that lists it in `aspectRatios`
    character?: string;                    // Create world
    frameRate?: number;                    // Create world
    voice?: string;                        // Create speech
    signal?: AbortSignal;                  // aborted when the person stops the run
    onText?: (textSoFar: string) => void;  // streaming engines call this with the accumulated text
  }): Promise<{ src: string; kind: MediaKind; usage?: Usage; evaluations?: Evaluation[] }>;
}
```

Throw `GenerationError(message, reasons?)` for failures the person should
see. On cancel, stop at the provider if it can, then reject with an
`AbortError`. Keys never belong in an engine: call a server route.

## Without a server route

Desktop apps (Tauri, Electron) have no route for the built-in engines.
Write an engine that forwards every `generate()` field except `signal` and
`onText` to the app's backend (Tauri `invoke`, or `fetch` to a local
daemon, added to the CSP's `connect-src`), then call
`signal?.throwIfAborted()`. Pass it as `useComposer`'s `engine` and as
`ChaiProvider`'s `reasoningEngine`. Voice input takes `{ transcribe }`
instead of `{ model }`. Attachments and voice clips arrive as data URLs.
Stop cancels in the UI, but the backend run keeps going unless the backend
has its own cancel command.

## Checking the suggested models

`checkSuggestedModels()` checks Chai's suggested lists against Fal's and
OpenRouter's catalogs as they are today: `{ ok, checked, problems }`. No
key, no model run, no cost. Run it once while setting up an engine and
tell the builder about any problem.
