import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { registryItemSchema, registrySchema } from "shadcn/schema";
import * as chai from "@chai-ui/react";

const registry = JSON.parse(readFileSync(new URL("./registry.json", import.meta.url), "utf8"));
const items: { name: string; type: string; files: { path: string; target?: string }[]; registryDependencies?: string[] }[] =
  registry.items;
const source = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const BASE = "https://chai-ui.com/r/";

describe("the shadcn registry", () => {
  it("matches shadcn's registry and item schemas", () => {
    expect(registrySchema.safeParse(registry).success).toBe(true);
    for (const item of items) expect(registryItemSchema.safeParse(item).error, item.name).toBeUndefined();
  });

  it("lists every source file once, each landing in components/chai", () => {
    const listed = items.flatMap((item) => item.files.map((f) => f.path)).sort();
    const onDisk = readdirSync(new URL("./registry/chai", import.meta.url)).map((f) => `registry/chai/${f}`).sort();
    expect(listed).toEqual(onDisk);
    for (const file of items.flatMap((item) => item.files)) {
      expect(file.target).toBe(`@components/chai/${file.path.split("/").pop()}`);
    }
  });

  it("depends only on its own items, by their chai-ui.com URL", () => {
    const names = new Set(items.map((item) => item.name));
    for (const dep of items.flatMap((item) => item.registryDependencies ?? [])) {
      expect(dep.startsWith(BASE)).toBe(true);
      expect(names.has(dep.slice(BASE.length, -".json".length)), dep).toBe(true);
    }
  });

  it("wraps a real @chai-ui/react export in each client component", () => {
    for (const file of items.flatMap((item) => item.files).filter((f) => f.path.endsWith(".tsx"))) {
      const text = source(file.path);
      expect(text.startsWith('"use client";'), file.path).toBe(true);
      const wrapped = text.match(/import \{ (\w+) as \w+/)?.[1];
      if (wrapped) expect(chai[wrapped as keyof typeof chai], `${file.path}: ${wrapped}`).toBeTypeOf("function");
    }
  });

  it("loads Chai's styles with the shadcn adapter, without Roboto", () => {
    const theme = source("registry/chai/chai-theme.ts");
    expect(theme).toContain('import "@chai-ui/tokens/css";');
    expect(theme).toContain('import "@chai-ui/react/style-without-fonts.css";');
    expect(theme).toContain('import "@chai-ui/react/themes/shadcn.css";');
  });
});
