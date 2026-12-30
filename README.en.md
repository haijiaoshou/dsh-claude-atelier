# Claude Desktop Atelier 3

**An unofficial Claude Desktop-style skin for DeepSeek Harness.**

Atelier 3 rebuilds the DSH surface around Claude Desktop's compact shell: **a 288px sidebar, charcoal sidebar and canvas, a 656×103px home composer, a serif greeting and a terracotta sparkle**, while keeping DSH's real controls.

![Dark home screen: charcoal sidebar, New pill, five navigation rows, flat canvas, greeting and 656px composer. The session list and account details are redacted in this public image.](docs/screenshots/landing-dark.png)

Version `3.0.1` · verified on **DSH `0.4.0-rc.2` Windows Desktop** · Light / Dark · 中文 / English

> **Unofficial.** Not affiliated with, endorsed by or authorised by Anthropic. “Claude” and “Anthropic” are trademarks of their respective owners. **Sonnet 5.6**, **Pro**, **Medium**, **Project** and **Manual** are display-only copy: models, reasoning effort, providers, requests, accounts, billing and sessions remain handled by DSH and its original backend.

## Features

- **Two themes:** dark mode uses a `#1f1f1f` sidebar, `#181818` canvas, `#404040` selected pill and `#303030` composer; light mode keeps the warm-paper palette with a white composer. Both follow DSH's own light / dark / system preference.
- **Sidebar and home:** fixed 288px sidebar, single-row New pill, Search / Projects / Your library / Explore / Plugins rows, Recents area, a reopen control after collapse, and a flat 656×103px home composer.
- **Native menus:** the Chat icon in the sidebar topbar opens DSH's native Application menu; the `</>` icon opens the native Edit menu.
- **Account and language:** the account name, greeting and avatar initial follow the currently signed-in DSH account. A `· Pro` suffix is display-only and never rewrites the real profile. The native account popover gains a `中文 | EN` switch that uses DSH's locale preference.
- **Real controls underneath:** New, Search, Projects, Your library, Explore and Plugins call DSH's own new-session, search, workspace, session-view, plugin-market and plugin-manager controls. Automation tasks and Context Insights remain available through the More menu.
- **Local one-click upgrade:** the native-styled Updates & maintenance section in Settings shows the installed and locally available versions and can back up, copy and hot-reload an extracted local release. It never downloads from the internet and accepts no browser-supplied path or URL.

## Install

In DSH Desktop, open **Plugins → Add plugin**, search for `dsh-claude-atelier`, install it and enable it.

Or use the CLI:

```sh
dsh plugin add dsh-claude-atelier
```

Requires DeepSeek Harness `>=0.3.0-rc.5 <0.5.0`; the current full verification is on Windows Desktop `0.4.0-rc.2`. Desktop profiles are managed by DSH Desktop, so prefer the in-app plugin manager there. If a newly published version is skipped because of the package manager's release-age wait, name the exact version:

```sh
dsh plugin add dsh-claude-atelier@3.0.1
```

You can also extract a release and choose its package directory through DSH's local plugin entry, or run `安装皮肤.cmd` for the local compatibility installer. See the [installation and upgrade guide](docs/安装与一键升级说明书.md).

## Privacy and safety boundaries

- No telemetry, analytics, remote scripts, remote fonts or remote images. The three OFL fonts are embedded as data URLs in the shipped client.
- The Client has exactly one `fetch`: a same-origin call to this plugin's own `POST /claude-atelier/upgrade`. The Host has no HTTP client, subprocess or arbitrary command execution.
- The upgrade route requires a DSH owner principal and a dedicated request header. Its body may only request `status` or `upgrade`; it cannot carry a path, command or URL. It scans only the documented local folders and writes only to the plugin directory and `~/.dsh/skins-backup`.
- The skin does not read or rewrite real profile data, model routing, tool settings, credentials, sessions or billing. Display aliases stay in the presentation layer.
- Public screenshots redact the session list, account area and the name in the greeting. The repository and npm package contain no author account name, machine-specific path or private session content.

## Development and verification

No runtime npm dependencies; Node 18+ builds the client. PowerShell 7 is optional for the local installer and compatibility gate.

```sh
node scripts/build.mjs
node scripts/verify.mjs
```

`src/client.template.js` holds the client logic and DOM decoration, `src/theme.css` and `src/tokens.json` provide 160 theme-token pairs, and `client.js` is the self-contained build with embedded fonts. `scripts/verify.mjs` checks the build, permission boundaries, privacy regressions, palette and syntax.

## Licence and notices

Original code, CSS, sparkle artwork and documentation are MIT-licensed; the embedded Inter, Noto Serif and JetBrains Mono fonts remain under the SIL Open Font License 1.1. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [LICENSE](LICENSE). No Anthropic font, logo, artwork or source is copied, and this project is not an official Anthropic or DeepSeek product.
