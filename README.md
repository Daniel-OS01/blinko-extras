# Blinko Extras

An independent Blinko plugin derived from [RTL Language Support](https://github.com/Daniel-OS01/blinko-rtl-support-plugin/tree/fb27e24). It leaves note direction, text alignment and paste behavior to Blinko. It works without the original plugin.

## Features

| Settings | Controls |
| --- | --- |
| Typography | Compact timestamps, timestamp size, note line height, desktop and mobile toolbar icon sizes, toolbar labels |
| Layout | Compact mode, card corners and shadow, list padding, vertical spacing, mobile overflow and note padding |
| Navigation | Single tap, open directly in edit mode, Back, outside click, AI authentication error notices |
| Accessibility | Reduced motion, focus rings, contrast, larger touch targets and target size |
| Note actions | Copy Markdown, download Markdown, suggest tags and rerun AI processing with an editable prompt and optional preview |

Use Blinko's save and close controls when editing. The plugin requests one dismissal for a recognized note backdrop and skips editable, dirty, busy or stacked surfaces. Blinko still controls its native behavior. DOM selectors depend on the host version.

## Build and install

Use Bun. Run these commands from the project root.

~~~sh
bun install --frozen-lockfile
bun run typecheck
bun test
bun run build:prod
bun scripts/smoke.mjs
~~~

For a local installation, package **index.js** and **style.css** from **release/** together with **plugin.json** and **README.md** from the project root at the top level of a ZIP. Import the ZIP in a Blinko installation that supports local plugins. Enable Blinko Extras and open its settings. No GitHub release is required for a local build.

## Existing RTL users

Use the updated RTL build with the shared menu registry, or disable older RTL versions before enabling Extras. The original 3.2.8 release predates coordination. With compatible builds, Extras owns the shared actions and UI until disabled. RTL keeps language detection, directional styles, paste handling, direction presets and its manual switch. Test both orders with `bun scripts/smoke.mjs /path/to/rtl/release/index.js`.

On first use Extras reads legacy layout, mobile, prompt and menu preferences into `blinko-extras-uiux-settings` and `blinko-extras-ai-post-settings`. Original preferences remain available to RTL. Extras does not copy API tokens or remote destinations. Blinko session authentication is used for built-in actions. Optional REST credentials are stored in browser local storage. Use only a trusted instance. AI actions send note content to the configured Blinko AI service. Review previews before applying changes.

The repository is a source-only split with its own history. It omits the original release automation, generated artifacts, unrelated fixtures and direction-specific implementation.
