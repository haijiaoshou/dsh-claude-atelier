![Dark Atelier 3 home screen with a charcoal sidebar, New pill, five navigation rows, flat canvas, serif greeting and 656px composer; private sessions and account details are redacted](screenshots/landing-dark.png)

# Claude Desktop Atelier 3

**An unofficial Claude Desktop-style appearance layer for DeepSeek Harness.** It rebuilds the compact Claude Desktop shell in DSH: a 288px sidebar, charcoal surfaces, a flat home canvas, a measured 656×103px composer, and quieter conversation typography.

`DSH 0.4.0-rc.2` · `v3.0.1` · `Light / Dark` · `中文 / English`

## What it changes

- **Sidebar:** New pill, Search / Projects / Your library / Explore / Plugins rows, Recents, View all and an apps control. A fixed reopen button appears after the sidebar collapses so it can be restored without restarting DSH.
- **Home:** flat canvas without a plan pill, a serif greeting with a terracotta sparkle, and the compact composer with Project, Sonnet 5.6 Medium and Manual display labels underneath.
- **Conversation:** a centered reading column, right-aligned neutral user bubbles, quiet tool and thinking rows, and a CSS-only localized running state.
- **Native menus:** the Chat icon opens DSH's real Application menu and the `</>` icon opens its real Edit menu.
- **Account and language:** the visible account name, greeting and avatar initial follow the signed-in DSH account. The account popover gains a `中文 | EN` control and DSH persists the locale preference.
- **One-click upgrade settings:** the Settings page includes an **Updates & maintenance** section with **One-click upgrade** for a local extracted release. It backs up the plugin, copies the newer files with `client.js` last for hot reload, and attempts to restore on failure. It never downloads from the internet.

## Where the controls go

New opens a new session; Search uses native session search; Projects opens the workspace picker; Your library opens the session view options; Explore opens the plugin market; Plugins opens the plugin manager. The More menu still exposes Automation tasks and Context Insights. **Sonnet 5.6**, **Pro**, **Medium**, **Project** and **Manual** are display-only labels: model IDs, routing, requests, workspace and permission options, and account data stay native to DSH.

## Boundaries

- **Unofficial project:** not affiliated with, endorsed by or authorised by Anthropic. “Claude” and “Anthropic” are trademarks of their respective owners.
- **Appearance only:** no replacement of providers, context, tools, billing, credentials, user messages or session records. The `Pro` suffix is not a real plan change.
- **No hidden network activity:** there are no analytics, remote fonts, remote images or external scripts. The only Client `fetch` is the same-origin local upgrade endpoint; the Host never sends requests or runs subprocesses.
- **Layout depends on DSH internals:** pixel anchors are calibrated against DSH `0.4.0-rc.2` and recorded in `compat/dsh.json`. A future DSH release may need recalibration.
- **Privacy:** public screenshots mask private session rows and account details. The skin reads the current account label only to display it and does not rewrite profile data.
