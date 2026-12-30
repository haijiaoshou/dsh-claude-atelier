# Changelog

## 3.0.1 — 2026-12-30

### Fixed

- The collapsed sidebar can be restored without restarting DSH: a fixed top-left reopen button appears when the sidebar is hidden, so a second collapse never traps the user.
- Injected navigation and account controls are re-anchored after DSH remounts the sidebar, so repeated collapse and expand cycles keep their order.

### Changed

- Removed the home plan pill, Try badges and Beta badges.
- The account row follows the signed-in DSH account, with a display-only `· Pro` suffix. The greeting and avatar initial are derived from the current account name; no account profile data is rewritten.
- The native Windows Application and Edit menus are reached from the Chat and `</>` icons in the sidebar topbar.
- Updated the skin to the current compact Claude Desktop shell: fixed 288px sidebar, measured charcoal palette, 656×103px home composer, 768px reading column and CSS-only localized running state.
- Added account-menu language switching and kept the native-styled local one-click upgrade section in Settings.

### Verified

- Build and static verification pass.
- DSH `0.4.0-rc.2` on Windows Desktop: landing layout, repeated sidebar collapse/reopen, native Application and Edit menus, native plugin market and manager entry points, account popover and localized plugin details were exercised live.
- The public release adds generic account handling, removes machine-specific paths and private screenshots, and adds npm and community-market packaging metadata.
