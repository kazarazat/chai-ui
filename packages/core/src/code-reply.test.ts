// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { codeFileExtension, codeLanguageLabel, downloadText, hasCode, highlightCode, parseReply, textDownload } from "./code-reply.js";

const REPLY = [
  "Here is a simple factorial in Python:",
  "",
  "```python",
  "def factorial(n):",
  "    return 1 if n < 2 else n * factorial(n - 1)",
  "```",
  "",
  "Call it with any whole number.",
].join("\n");

describe("parseReply", () => {
  it("splits prose and fenced code, in order", () => {
    expect(parseReply(REPLY)).toEqual([
      { type: "prose", text: "Here is a simple factorial in Python:" },
      {
        type: "code",
        language: "python",
        label: "Python",
        code: "def factorial(n):\n    return 1 if n < 2 else n * factorial(n - 1)",
        complete: true,
      },
      { type: "prose", text: "Call it with any whole number." },
    ]);
  });

  it("leaves plain text as one prose segment, and a reply with no prose as code only", () => {
    expect(parseReply("Just an answer.\nTwo lines.")).toEqual([{ type: "prose", text: "Just an answer.\nTwo lines." }]);
    expect(parseReply("```\nls\n```")).toEqual([{ type: "code", language: null, label: "Code", code: "ls", complete: true }]);
  });

  it("runs an unclosed fence to the end while a reply streams", () => {
    const segments = parseReply("Sure:\n```ts\nconst a = 1;");
    expect(segments[1]).toEqual({ type: "code", language: "ts", label: "TypeScript", code: "const a = 1;", complete: false });
  });

  it("keeps a shorter or different fence inside a block as code", () => {
    const segments = parseReply("````md\n```js\nx\n```\n````");
    expect(segments).toEqual([{ type: "code", language: "md", label: "Markdown", code: "```js\nx\n```", complete: true }]);
    expect(parseReply("~~~\na\n```\nb\n~~~")[0]).toMatchObject({ code: "a\n```\nb", complete: true });
  });

  it("tells whether a reply has code", () => {
    expect(hasCode(REPLY)).toBe(true);
    expect(hasCode("No code here")).toBe(false);
  });
});

describe("code language names and extensions", () => {
  it("names common tags and aliases, keeps unknown tags as written, and says Code with none", () => {
    expect(codeLanguageLabel("py")).toBe("Python");
    expect(codeLanguageLabel("c#")).toBe("C#");
    expect(codeLanguageLabel("html-css")).toBe("HTML");
    expect(codeLanguageLabel("elixir")).toBe("elixir");
    expect(codeLanguageLabel(null)).toBe("Code");
  });

  it("picks the file extension, txt when unknown", () => {
    expect(codeFileExtension("rust")).toBe("rs");
    expect(codeFileExtension("sh")).toBe("sh");
    expect(codeFileExtension("elixir")).toBe("txt");
    expect(codeFileExtension(null)).toBe("txt");
  });
});

describe("textDownload", () => {
  it("saves one code block as a file in its language", () => {
    expect(textDownload("r1", REPLY)).toEqual({
      filename: "code-r1.py",
      content: "def factorial(n):\n    return 1 if n < 2 else n * factorial(n - 1)\n",
      type: "text/plain",
    });
  });

  it("saves several blocks as the whole reply in Markdown, and plain text as .txt", () => {
    const two = `${REPLY}\n\n\`\`\`bash\npython3 main.py\n\`\`\``;
    expect(textDownload("r2", two)).toEqual({ filename: "text-r2.md", content: two, type: "text/markdown" });
    expect(textDownload("r3", "Hello")).toEqual({ filename: "text-r3.txt", content: "Hello", type: "text/plain" });
  });
});

describe("downloadText", () => {
  afterEach(() => vi.restoreAllMocks());

  it("saves through a blob link, with no network request", () => {
    const createObjectURL = vi.fn(() => "blob:x");
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    downloadText({ filename: "code-1.py", content: "print(1)\n", type: "text/plain" });
    expect(click).toHaveBeenCalledTimes(1);
    expect((createObjectURL.mock.calls[0] as unknown as [Blob])[0].type).toBe("text/plain;charset=utf-8");
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:x");
    expect(document.querySelector("a[download]")).toBeNull();
  });
});

describe("highlightCode", () => {
  it("returns escaped HTML with syntax spans for a known language", async () => {
    const html = await highlightCode('def f():\n    return "<b>"', "py");
    expect(html).toContain('<span class="hljs-keyword">def</span>');
    expect(html).toContain("&lt;b&gt;");
    expect(html).not.toContain("<b>");
  });

  it("returns null for an unknown language or none", async () => {
    expect(await highlightCode("x", "elixir")).toBeNull();
    expect(await highlightCode("x", null)).toBeNull();
  });
});
