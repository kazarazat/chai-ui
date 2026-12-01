---
"@chai-ui/core": minor
"@chai-ui/tokens": minor
---

**Create code.** A new use case, `CREATE_CODE_USE_CASE`, for asking a model to write code. It returns text, so it runs on the text engine (the reasoning engine by default). The attach menu lists `"create-code"` by default, in its own group between visual media and audio. `SUGGESTED_CODE_MODELS` gives it five code models on OpenRouter, each taking images too, for its Model menu and auto-select, and `checkSuggestedModels` checks them. `composerView` adds a Language menu (`codeLanguageOptions`, `codeLanguageTriggerLabel`, `nextCodeLanguage`) from `DEFAULT_CODE_LANGUAGES` or your own `codeLanguages`. It reads "Language (auto)" until a language is picked. On Auto the prompt gets `AUTO_CODE_LANGUAGE_INSTRUCTION`: use the language the request names, or the one that suits the task best. A picked language is written in instead (`promptWithCodeLanguage`). The submit payload's `codeLanguage` is the picked language's name, or `null` for Auto. A code request's `mode` is `"text-to-code"`, and Enhance keeps any language the person named without adding one. Analytics: `optionPicked` takes `"code_language"`.

**Code in text results.** `parseReply` splits a reply into its explanation and fenced code blocks, with each block's language name (`codeLanguageLabel`). `highlightCode` colors a block with highlight.js, loaded only when code first appears, one language at a time. `textDownload` and `downloadText` save a text result as a file: one code block as code in its language (`code-<id>.py`), several as the whole reply in Markdown, plain text as `.txt`.

**Tokens.** New `color.semantic.code-*` roles (keyword, string, number, function, type, attribute, comment) for syntax colors, each meeting WCAG AA in the light and dark themes, plus the root tints `blue-80`, `violet-80` and `cyan-80` they use in the dark theme. The mono font falls back to the system's monospace fonts when IBM Plex Mono isn't loaded.
