---
"@chai-ui/react": minor
"@chai-ui/vue": minor
"@chai-ui/svelte": minor
---

**Create code.** `Composer` shows "Create code" in its `+` menu by default, with the code icon, in its own section. With `CREATE_CODE_USE_CASE` picked it asks for a description of the code and offers the suggested code models and a Language menu: wire `codeLanguage` and `onCodeLanguageChange` (`v-model:code-language` in Vue), and pass `codeLanguages` to replace the 15 defaults. The menu reads "Language (auto)" until a language is picked, and its first row, Auto, clears the pick.

**Code in `ResultCard`.** A text result with fenced code shows the explanation as text and each code block in its own block: a header with the language name and a Copy button (reported as `onAction("copy-code", result)`), then the code, syntax-colored from the new code tokens once the block has finished streaming. Any text result with code gets this, not only Create code.

**Fixed: downloading a text result.** Download used to fetch a text result's text as if it were a URL. It now saves the text as a file, and a reply with one code block as code in its language.
