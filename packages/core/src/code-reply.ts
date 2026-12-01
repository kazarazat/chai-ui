/**
 * Code in a text result: a model's reply split into its explanation and
 * its fenced code blocks, each block's language name and file extension,
 * what Download saves, and syntax highlighting. Shared by ResultCard in
 * every framework binding.
 */

/** One part of a reply: the model's explanation, or one fenced code block. */
export type ReplySegment =
  | { type: "prose"; text: string }
  | {
      type: "code";
      /** The fence's language tag as the model wrote it (```py), lowercased, or null without one. */
      language: string | null;
      /** The block header's name: "Python" for ```py, the tag itself when unknown, "Code" with none. */
      label: string;
      code: string;
      /** False while the closing fence hasn't arrived yet (a streaming reply). */
      complete: boolean;
    };

interface LanguageInfo {
  label: string;
  extension: string;
  /** highlight.js's name for it, or undefined when Chai doesn't highlight it. */
  grammar?: string;
}

const LANGUAGES: Record<string, LanguageInfo> = {
  typescript: { label: "TypeScript", extension: "ts", grammar: "typescript" },
  tsx: { label: "TSX", extension: "tsx", grammar: "typescript" },
  javascript: { label: "JavaScript", extension: "js", grammar: "javascript" },
  jsx: { label: "JSX", extension: "jsx", grammar: "javascript" },
  python: { label: "Python", extension: "py", grammar: "python" },
  html: { label: "HTML", extension: "html", grammar: "xml" },
  xml: { label: "XML", extension: "xml", grammar: "xml" },
  svg: { label: "SVG", extension: "svg", grammar: "xml" },
  vue: { label: "Vue", extension: "vue", grammar: "xml" },
  svelte: { label: "Svelte", extension: "svelte", grammar: "xml" },
  css: { label: "CSS", extension: "css", grammar: "css" },
  scss: { label: "SCSS", extension: "scss", grammar: "scss" },
  sql: { label: "SQL", extension: "sql", grammar: "sql" },
  java: { label: "Java", extension: "java", grammar: "java" },
  kotlin: { label: "Kotlin", extension: "kt", grammar: "kotlin" },
  swift: { label: "Swift", extension: "swift", grammar: "swift" },
  csharp: { label: "C#", extension: "cs", grammar: "csharp" },
  cpp: { label: "C++", extension: "cpp", grammar: "cpp" },
  c: { label: "C", extension: "c", grammar: "c" },
  go: { label: "Go", extension: "go", grammar: "go" },
  rust: { label: "Rust", extension: "rs", grammar: "rust" },
  php: { label: "PHP", extension: "php", grammar: "php" },
  ruby: { label: "Ruby", extension: "rb", grammar: "ruby" },
  bash: { label: "Bash", extension: "sh", grammar: "bash" },
  json: { label: "JSON", extension: "json", grammar: "json" },
  yaml: { label: "YAML", extension: "yaml", grammar: "yaml" },
  markdown: { label: "Markdown", extension: "md", grammar: "markdown" },
};

/** Other tags models write for the same languages. */
const ALIASES: Record<string, string> = {
  ts: "typescript",
  js: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  py: "python",
  python3: "python",
  htm: "html",
  "html-css": "html",
  postgresql: "sql",
  mysql: "sql",
  kt: "kotlin",
  cs: "csharp",
  "c#": "csharp",
  "c++": "cpp",
  cc: "cpp",
  golang: "go",
  rs: "rust",
  rb: "ruby",
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  console: "bash",
  yml: "yaml",
  md: "markdown",
};

function languageInfo(tag: string | null): LanguageInfo | undefined {
  if (!tag) return undefined;
  return LANGUAGES[ALIASES[tag] ?? tag];
}

/** The name a code block's header shows for a fence tag: "Python" for `py`, the tag as written when Chai doesn't know it, "Code" with none. */
export function codeLanguageLabel(tag: string | null): string {
  if (!tag) return "Code";
  return languageInfo(tag)?.label ?? tag;
}

/** The file extension for a fence tag, "txt" when unknown. */
export function codeFileExtension(tag: string | null): string {
  return languageInfo(tag)?.extension ?? "txt";
}

// A fence opens a line with 3+ backticks (or tildes) and an optional tag.
const FENCE = /^ {0,3}(`{3,}|~{3,})[ \t]*([^\s`]*)[^\n`]*$/;

/**
 * Splits a reply into prose and fenced code blocks, in order. Blank prose
 * between blocks is dropped. An unclosed fence (a reply still streaming)
 * runs to the end as an incomplete block.
 */
export function parseReply(text: string): ReplySegment[] {
  const segments: ReplySegment[] = [];
  const lines = text.split("\n");
  let prose: string[] = [];
  const flushProse = () => {
    const joined = prose.join("\n").replace(/^\n+|\s+$/g, "");
    if (joined) segments.push({ type: "prose", text: joined });
    prose = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const open = FENCE.exec(lines[i]!);
    if (!open) {
      prose.push(lines[i]!);
      continue;
    }
    flushProse();
    const marker = open[1]!;
    const language = open[2] ? open[2].toLowerCase() : null;
    const code: string[] = [];
    let complete = false;
    for (i++; i < lines.length; i++) {
      const line = lines[i]!;
      const trimmed = line.trim();
      if (trimmed.startsWith(marker[0]!.repeat(marker.length)) && /^(`+|~+)$/.test(trimmed)) {
        complete = true;
        break;
      }
      code.push(line);
    }
    segments.push({ type: "code", language, label: codeLanguageLabel(language), code: code.join("\n"), complete });
  }
  flushProse();
  return segments;
}

/** Whether a reply has any fenced code block. */
export function hasCode(text: string): boolean {
  return parseReply(text).some((s) => s.type === "code");
}

/**
 * What Download saves for a text result: a reply with exactly one code
 * block saves that code as a file in its language (`code-<id>.py`); one
 * with several blocks saves the whole reply as Markdown; plain text saves
 * as `.txt`.
 */
export function textDownload(id: string, text: string): { filename: string; content: string; type: string } {
  const blocks = parseReply(text).filter((s) => s.type === "code");
  if (blocks.length === 1) {
    const block = blocks[0]!;
    return { filename: `code-${id}.${codeFileExtension(block.language)}`, content: `${block.code}\n`, type: "text/plain" };
  }
  if (blocks.length > 1) return { filename: `text-${id}.md`, content: text, type: "text/markdown" };
  return { filename: `text-${id}.txt`, content: text, type: "text/plain" };
}

/** Saves text as a file, with no network request. */
export function downloadText({ filename, content, type }: { filename: string; content: string; type: string }): void {
  const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

type HighlightJs = typeof import("highlight.js/lib/core").default;

// Each grammar loads the first time a block in that language appears, so
// an app that never shows code never downloads the highlighter.
const GRAMMARS: Record<string, () => Promise<{ default: unknown }>> = {
  typescript: () => import("highlight.js/lib/languages/typescript"),
  javascript: () => import("highlight.js/lib/languages/javascript"),
  python: () => import("highlight.js/lib/languages/python"),
  xml: () => import("highlight.js/lib/languages/xml"),
  css: () => import("highlight.js/lib/languages/css"),
  scss: () => import("highlight.js/lib/languages/scss"),
  sql: () => import("highlight.js/lib/languages/sql"),
  java: () => import("highlight.js/lib/languages/java"),
  kotlin: () => import("highlight.js/lib/languages/kotlin"),
  swift: () => import("highlight.js/lib/languages/swift"),
  csharp: () => import("highlight.js/lib/languages/csharp"),
  cpp: () => import("highlight.js/lib/languages/cpp"),
  c: () => import("highlight.js/lib/languages/c"),
  go: () => import("highlight.js/lib/languages/go"),
  rust: () => import("highlight.js/lib/languages/rust"),
  php: () => import("highlight.js/lib/languages/php"),
  ruby: () => import("highlight.js/lib/languages/ruby"),
  bash: () => import("highlight.js/lib/languages/bash"),
  json: () => import("highlight.js/lib/languages/json"),
  yaml: () => import("highlight.js/lib/languages/yaml"),
  markdown: () => import("highlight.js/lib/languages/markdown"),
};

let hljsPromise: Promise<HighlightJs> | null = null;
const loading = new Map<string, Promise<void>>();

async function grammarReady(grammar: string): Promise<HighlightJs> {
  hljsPromise ??= import("highlight.js/lib/core").then((m) => m.default);
  const hljs = await hljsPromise;
  if (!loading.has(grammar)) {
    loading.set(
      grammar,
      GRAMMARS[grammar]!().then((m) => hljs.registerLanguage(grammar, m.default as Parameters<HighlightJs["registerLanguage"]>[1]))
    );
  }
  await loading.get(grammar);
  return hljs;
}

/**
 * The code as HTML with syntax spans (`hljs-keyword`, `hljs-string`, …),
 * which Chai's stylesheet colors from the `--chai-color-semantic-code-*`
 * tokens. highlight.js escapes the code, so the HTML is safe to insert.
 * Null when the language is unknown or its grammar fails to load: show
 * the code as plain text.
 */
export async function highlightCode(code: string, tag: string | null): Promise<string | null> {
  const grammar = languageInfo(tag)?.grammar;
  if (!grammar) return null;
  try {
    const hljs = await grammarReady(grammar);
    return hljs.highlight(code, { language: grammar, ignoreIllegals: true }).value;
  } catch {
    return null;
  }
}
