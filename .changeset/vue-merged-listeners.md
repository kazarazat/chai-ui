---
"@chai-ui/vue": patch
---

Vue: two handlers for one event no longer break the control. A parent that wrote `v-model:attachments` together with `@update:attachments` (or `v-model:open` with `@update:open` on `SidePanel`), or a wrapper that forwarded `$attrs` and added its own listener such as `@enhance`, made Vue pass the listeners as an array. The component then threw "is not a function", and neither handler ran. Every listener Chai reads as a prop (the `update:*` events, `enhance`, `abort`, `clear-use-case`, `attach-menu-select`, `answer`, `event`) now runs each handler given, without a prop-type warning.
