# Analytics


Every component (`Composer`, `ResultCard`, `SidePanel`, `MediaAnalyzer`, `EditCard`) takes `onEvent?: (event: ChaiEvent) => void`
(`@event` in Vue). Each event is flat, `{ name, properties }` with string,
number or boolean values, so one function serves every component and any
tool:

```tsx
const track = (e: ChaiEvent) => posthog.capture(e.name, e.properties);
<Composer onEvent={track} … />
<ResultCard onEvent={track} … />
```

No Chai package imports an analytics library. Events are front end only:
what the person did and was shown. No prompt text, file names, URLs or
outputs are sent, only lengths, counts and Chai's own ids. Model call
success, latency, tokens and cost belong to the builder's back end.

- `chai_composer_submitted`: `use_cases`, `model_count`, `auto_select`,
  `aspect_ratio?`, `attachment_count`, `prompt_length`, `retry`
- `chai_composer_stopped`, `chai_composer_voice_started`: no properties
- `chai_composer_use_case_picked`: `action`; `chai_composer_use_case_removed`: `use_case`
- `chai_composer_media_attached`: `count`, `unsupported_count`
- `chai_composer_model_picked`: `use_case`, `model_id`
- `chai_composer_auto_select_toggled`: `on`
- `chai_composer_option_picked`: `option` (`aspect_ratio`, `voice`, `genre`, `frame_rate`, `code_language`; `auto` when Language is set back to Auto), `value`
- `chai_composer_enhance_clicked`: `field`, `prompt_length`; `chai_composer_enhance_reverted`: `field`
- `chai_result_shown` (once per result): `status` (`done` or `error`), `output_kind?`, `result_count`
- `chai_result_action`: `action`; `chai_result_paged`: `index`, `count`; `chai_result_info_opened`
- `chai_side_panel_opened`; `chai_side_panel_closed`, `chai_side_panel_new_chat`: `turn_count`
- `chai_side_panel_tip_used`: `index` (the tip's position, never its text); `chai_side_panel_page_context_toggled`: `on`
- `chai_interactive_shown`: `element_type`; `chai_interactive_answered`: `element_type`, plus `decision` (action), `picked_count`, `other`, `multiple`, `display` (choice), `field_count`, `filled_count` (form) or `file_count` (media, 0 = skipped). Never what was typed, chosen or uploaded
- A side panel's simple answers report `chai_result_action` (`like`, `dislike`, `retry`, `copy`); its Composer and ResultCards report their own
- `chai_media_analyzer_media_attached`: `count`, `unsupported_count`; `chai_media_analyzer_media_removed`: `remaining`
- `chai_media_analyzer_model_picked`: `media_kind?`, `model_id`; `chai_media_analyzer_auto_select_toggled`: `on`; `chai_media_analyzer_prompt_length_picked`: `length`
- `chai_media_analyzer_submitted`: `media_kind?`, `attachment_count`, `auto_select`, `prompt_length?`, `retry`; `chai_media_analyzer_stopped`
- `chai_media_analyzer_finished` (when an analysis ends, not after Stop): `status` (`done` or `error`)
- `chai_edit_region_added`, `chai_edit_region_removed`: `region_count`; `chai_edit_region_confirmed`: `region_count`, `instruction_length`
- `chai_edit_zoomed`: `zoom`; `chai_edit_version_paged`: `index`, `count`; `chai_edit_action`: `action` (`download` or `share`). Moving and resizing a region aren't reported

The `ChaiEvent` type and the builders `composerEvents`,
`resultCardEvents`, `sidePanelEvents`, `mediaAnalyzerEvents` and `editCardEvents` are exported from `@chai-ui/core` and re-exported by
`@chai-ui/react` and `@chai-ui/vue`. Setup: https://chai-ui.com/docs/analytics
