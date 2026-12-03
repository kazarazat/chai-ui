// Run from a binding's folder at build (`node ../shared/build-css.mjs`).
// Writes the binding's two stylesheets and copies DESIGN.md:
//   dist/style.css                Roboto (src/fonts.css), then src/style.css
//   dist/style-without-fonts.css  src/style.css alone, for apps with their own font
//   dist/themes/shadcn.css        src/themes/shadcn.css, checked against tokens.json
//   DESIGN.md                     the usage rules, which npm ships
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const shared = dirname(fileURLToPath(import.meta.url));
const read = (file) => readFileSync(join(shared, file), "utf8");

// Semantic roles the shadcn adapter leaves to Chai, since shadcn has no
// equivalent. Every other role must be mapped there.
const SHADCN_KEEPS = new Set([
  "warning", "warning-subtle",
  "overlay", "on-overlay", "overlay-light", "scrim", "media-backdrop", "on-media-fade",
  "region-1", "region-2", "region-3", "region-4", "region-5", "region-6",
  "code-keyword", "code-string", "code-number", "code-function", "code-type", "code-attribute", "code-comment",
]);

/** Fails the build when the adapter misses a semantic role or its Material list drifts from tokens.json. */
export function checkShadcnTheme(css, tokens) {
  const roles = Object.keys(tokens.color.semantic).filter((k) => !k.startsWith("$"));
  const declared = (prefix) => new Set([...css.matchAll(new RegExp(`(${prefix}[\\w-]+):`, "g"))].map((m) => m[1].slice(prefix.length)));
  const mapped = declared("--chai-color-semantic-");
  const problems = [];
  for (const role of roles) {
    if (mapped.has(role) && SHADCN_KEEPS.has(role)) problems.push(`${role} is mapped but also listed as kept`);
    if (!mapped.has(role) && !SHADCN_KEEPS.has(role)) problems.push(`${role} is neither mapped nor listed as kept`);
  }
  for (const role of mapped) if (!roles.includes(role)) problems.push(`${role} isn't a semantic role`);
  const material = Object.keys(tokens.color.material).filter((k) => !k.startsWith("$"));
  const redeclared = declared("--md-sys-color-");
  for (const role of material) if (!redeclared.has(role)) problems.push(`--md-sys-color-${role} isn't declared again under .dark`);
  for (const role of redeclared) if (!material.includes(role)) problems.push(`--md-sys-color-${role} isn't in color.material`);
  if (problems.length) throw new Error(`src/themes/shadcn.css:\n  ${problems.join("\n  ")}\n(See SHADCN_KEEPS in build-css.mjs.)`);
}

export function buildCss(outDir = "dist") {
  const styles = read("src/style.css");
  const shadcn = read("src/themes/shadcn.css");
  checkShadcnTheme(shadcn, JSON.parse(read("../tokens/src/tokens.json")));
  mkdirSync(join(outDir, "themes"), { recursive: true });
  writeFileSync(join(outDir, "style.css"), `${read("src/fonts.css")}\n${styles}`);
  writeFileSync(join(outDir, "style-without-fonts.css"), styles);
  writeFileSync(join(outDir, "themes", "shadcn.css"), shadcn);
  copyFileSync(join(shared, "DESIGN.md"), "DESIGN.md");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) buildCss();
