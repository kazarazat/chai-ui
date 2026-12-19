---
"@chai-ui/core": patch
"@chai-ui/react": patch
"@chai-ui/vue": patch
"@chai-ui/svelte": patch
---

Menus keep keyboard focus. Pressing Escape in a menu, or picking from it, dropped focus to the page; it now returns to the button that opened the menu. This covers the Composer's attach menu, `ResultCard`'s More menu and `SearchMenu` (every Model and option menu).

- The attach and More menus take the keys their `menu` role promises: focus moves to the first item on open, arrow keys, Home, End and typing a letter move it, and Tab closes the menu.
- `SearchMenu` moves focus to its first control on open: the auto-select switch, the search field, or the picked option. On a touch screen it leaves the search field alone, so the keyboard doesn't cover the options. Clearing the search keeps focus in the field.
- A menu closes when focus leaves it.
- `ResultCard`'s More button is announced as a menu button, not a toggle.
