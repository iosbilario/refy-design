# Changelog

[Português](docs/pt-BR/CHANGELOG.md) · [Español](docs/es/CHANGELOG.md)

All notable changes to refy are recorded here. The format follows [Keep a Changelog 1.1](https://keepachangelog.com/en/1.1.0/) and refy follows [Semantic Versioning](https://semver.org/). Each version groups its changes into Added, Changed, Deprecated, Removed, Fixed and Security.

## [Unreleased]

## [1.14.1] - 2026-12-18

Mobile: `@refy-design/mobile` does not follow and stays at 1.5.0; web only: the Glama link in the README.

### Changed

- The README in English, Portuguese and Spanish has a "Try it on Glama" section with the link to refy on Glama, where you can see the MCP server's tools and test it online with the MCP Inspector before installing.

## [1.14.0] - 2026-12-17

Mobile: `@refy-design/mobile` does not follow and stays at 1.5.0; web only: the `bento-01` template, `aria-current` on `Button` with `href` and the `Calendar` grid for screen readers.

### Added

- refy.design Docs gain four pages and a Guides group: When to use refy (what it is for, when another library fits better, and a comparison with shadcn/ui, MUI and the basic A2UI catalog), How it works (one request from the theme file to the checked screen), task guides for a sign-in screen, a brand theme, Next.js and Expo, and Built with refy, which lists only refy.design and explains how to add yours to ADOPTERS.md.
- Every page of refy.design has a Markdown version at the same address ending in `.md` (the home is `/index.md`), announced in the page head, and llms.txt groups the pages by intent: getting started, task guides, connecting your AI, reference, components and templates.
- refy.design and the READMEs link to refy in the official stores: the Claude connector directory and the ChatGPT plugin list (also used by Codex). The links sit on For AI, on the Plugin page, in the MCP guide under "Claude, ChatGPT and Gemini on the web" and in the MCP doc.
- The A2UI playground on refy.design (For AI, A2UI playground): three recorded scenarios drawn with the `@refy-design/a2ui` catalog step by step, with the messages and the data model beside the screen; an editor that redraws the screen from A2UI JSON and shows the validator error; and an instruction, built from the catalog, to paste into any AI and paste its answer back.
- Template `bento-01` (Bento data home, Dashboards): the home page of a data site on a 12-column grid, with a floating pill menu, a hero over a photo, a big number with its period, three indicators with sparklines and a wide analysis tile; one column on a phone. In the Vidro theme the tiles and the menu use the glass material. Its numbers are example data and the screen says so. Thanks to @iosbilario for the suggestion (#18).

### Changed

- The MCP server describes its eight tools and its instructions in English, each with what it does, what it returns, when to use it, which sibling tool to use instead and what it changes; every parameter has a description. Tool names, inputs and results stay the same.
- refy.design: Quick start opens with a prompt to paste into Claude Code, Codex, Cursor or another coding agent, for Web and Mobile, Web only or Mobile only; the four manual steps stay below it.
- refy.design: the home hero shows the install command with a copy button, and Docs and For AI share one sidebar, with MCP, Plugin, CLI, A2UI and the A2UI playground in the For AI group.
- The product is called refy everywhere: the For AI page, the MCP guide, the npm package description and the Storybook no longer say "Refy Design".
- refy.design: the home is shorter and shows the product. A whole live screen (Dashboard, Chat or Store) switches between the five themes; Claude, ChatGPT, MCP, plugin and A2UI each get one line and a link; six live templates; and a closing by kind of project (Vite, Next.js, Expo, HTML without a bundler). The hero keeps the title and puts the agent prompt beside the npm command. The stacked theme slides, the reel of cards and the closing manifesto are gone.
- refy.design: the header keeps only what leads somewhere. Menu on the left; on the right the search field, GitHub as an icon, one primary button (Playground) and the color mode as a small icon at the edge. Install and the language choice moved out: the home hero has Get started and the npm command, and the language comes from the browser and the address, with the switch in the footer and the mobile menu.

### Fixed

- refy.design: the home's first load is back under its JavaScript budget (232 kB gzip, limit 256 kB; it was 571 kB). The home no longer imports the template registry, and each live screen starts once the page is idle.
- `Calendar` reads as a grid to screen readers: each week is a row, the grid is named after the month, and a compact month label story joins the docs.
- `Button` with `href` passes `aria-current` to the link, so a menu built with it can mark the current page.

## [1.13.0] - 2026-12-10

Mobile: `@refy-design/mobile` follows at 1.5.0 with the same glass material; real glass needs the optional `@shopify/react-native-skia`.

### Added

- Glass material and the Vidro theme. A theme can declare `"material": "glass"`; `src/themes/vidro.json` does. `Button` (except ghost and field), `Card`, `Segmented`, `Switch`, `Checkbox`, `Slider`, `Input`, `Modal`, `Menu`, `Popover`, `Toast` and `Accordion` (plus the other floating surfaces) then draw liquid glass that bends the page behind them, swell under a press, carry the `Segmented` selection as a travelling lens and turn the `Switch` knob into a lens you can drag; the glass of the button that opens a `Menu` or a `Popover` grows into the panel and shrinks back into it. The engine is Liquid Glass UI (MIT, Bilal Abdullah Gürşen), loaded only when a glass theme mounts a component. Without WebGL2 the theme's CSS stays. `Segmented` reads `--segmented-background`, `--segmented-gap` and `--segmented-padding`. In React Native (`@refy-design/mobile`) the same theme draws frosted glass in those components; with `@shopify/react-native-skia` installed (optional) and the screen wrapped in `GlassBackdrop` from `@refy-design/mobile/glass`, the glass bends, frosts and tints a picture of the screen behind it with the web lens shader and the same springs; `Select` opens its list in a glass sheet.
- In the glass material, `Select`, `Multiselect`, `Combobox`, `PhoneInput`, `Textarea` and the filter `Chip` draw the same glass as `Input`; a selected chip tints its glass with its own fill. A `Menu` or `Popover` opened from a control that is not glass (a ghost button, the `ColorField` swatch) opens as a glass panel instead of growing from nothing.

### Fixed

- Cobalto, Terracota and Fluido no longer show refy's green in code blocks: the accent and the tag colour follow each theme's brand. On refy.design the Playground panel wears the chosen theme too.
- With a pill field radius (Vidro), an open `Multiselect` or `Combobox` list, `Textarea` and the two-line title of a `KanbanCard` are no longer cut into an oval: their corners stop at the card radius. In Vidro the field shadow is shorter, so stacked fields no longer shade the label below; an invalid field keeps its red ring on the glass; the danger button is red words on a grey glass button; floating panels cover more of the page behind; the top menu marks the current page; and the focus ring of an `Item` row stays inside its corners.
- In Vidro a `Modal` covers the page behind it, and the fields inside it no longer show that page; floating menus have an outline, so they no longer blend into white cards; and a glass field or button at full width no longer makes the page scroll sideways on a phone. The label of a medium `ScoreGauge` fits inside its ring in every theme.

## [1.12.0] - 2026-12-03

Mobile: `@refy-design/mobile` follows at 1.4.0 with the same `VoiceRecorder` variant.

### Added

- `VoiceRecorder` gains `variant="compact"`. While recording it becomes a single row up to 56 px tall that takes the place of a chat composer: discard, a strip with a blinking dot, the time and a 16-bar wave that follows `level`, and send. Pause shows only when `onPause` is passed. Same props and callbacks; idle, error and fallback stay the same. Mobile follows with the same variant.

## [1.11.0] - 2026-11-22

Mobile: `@refy-design/mobile` follows at 1.3.0 with the same twelve families as the web.

### Added

- `Rating`. Star rating that reads fractions (4.5) with the number of reviews, or becomes a radio group to pick a score with arrows, `Home` and `End`. `showLabel` puts the label above the stars.
- `Quote`. Quotation with author and source, as a passage in the text (`block`) or a testimonial with photo or initials (`pull`).
- `KeyValueList`. Label and value pairs in rows or in a grid of columns, with a short note under each value and an optional `title` that names the list.
- `ComparisonTable`. Options side by side, one criterion per row, with yes and no marks read aloud, the recommended option highlighted and the criterion column fixed while the table scrolls.
- `Agenda`. Card with events grouped by day, with time range, place and color; `title` heads the card, `from` and `to` show the empty days as "Nothing scheduled", a date with no time is all day in any time zone, and `timezone` pins the times to a place.
- `EntityCard`. Card for a product, place, person or listing: photo, category, badge, title, rating, price, details and up to three actions, vertical or horizontal. Without a photo it becomes a compact card.
- `ImageGallery`. Grid of photos with captions, or `featured`: three columns of square photos, the first one two by two and captions on the photos. Each photo opens in a viewer with previous, next, counter and arrow keys.
- `Video`. Video file, YouTube or Vimeo behind a cover with a play button. Nothing from the platform loads before the click; YouTube uses the cookie-free domain and Vimeo do-not-track.
- `AudioPlayer`. Audio player with play, timeline, elapsed and total time and 15-second jumps; the file downloads only on play.
- `LinkCard`. Preview of a web address with site icon, domain, title, description and thumbnail. It never fetches the page, and without `favicon` it shows the first letter of the domain.
- `Citation`. Source marker [1] inside a sentence; pointing, focusing or tapping shows the title, the excerpt and the link.
- `FollowUp`. Suggested next questions after an answer; a tap hands the message to the app to send as the person's next message.

## [1.10.0] - 2026-11-19

Mobile: `@refy-design/mobile` follows at 1.2.0: BrandLogo gains `symbol` and `height`, and PlanCard gains `ctaPosition`, as on the web. Web only: `ColorField`, and `loop` and `autoplay` in Coverflow.

### Added

- `ColorField`. Color field: a swatch that opens a picker with hue, saturation and lightness, next to the editable hexadecimal value. `presets` offers the theme colors in one click, the value is always `#rrggbb` and the form receives only an accepted color. The Playground theme editor uses it for color tokens.
- Coverflow `loop` and `autoplay`. `loop` makes it circular: next on the last item goes back to the first. `autoplay` advances on its own every 5 s, or `{ interval }` from 2 s up, and offers a pause button. Autoplay pauses on hover, on focus inside, while pressed and with the tab hidden, and never runs with reduced motion.
- Template `route-01`, a day of visits: five visits of the day on the map of Belo Horizonte neighborhoods. Picking a stop on the map or in the list highlights it in both, and each visit done changes the neighborhood color.
- Template `inbox-01`, a support inbox: conversation list, open conversation and reply in one place. Replying, resolving and reopening work; on a phone, the list and the conversation become two screens.
- "No bundler" docs page (`/docs/sem-bundler`, en `/en/docs/no-bundler`, es `/es/docs/sin-bundler`): a standalone HTML page that loads refy and React from jsDelivr, the same HTML that `scripts/check-cdn.mjs` opens after each release. The page now also loads `fonts.css` and `global.css`, and the check fails when no theme font loads.
- `refy-pagina-solta` shortcut in the `refy` and `refy-local` plugins: a standalone HTML page with refy from the CDN and the refy theme instead of hand-written colors and fonts, checked with `refy_validate` on the same tree written in JSX.

### Fixed

- BrandLogo with `markOnly` and `height`: the square of the monogram is `height` tall; it was 1.75 times taller.

## [1.9.5] - 2026-11-18

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; no new family or property.

### Added

- Docs page for `@refy-design/a2ui` at refy.design/docs/a2ui, in English, Portuguese and Spanish: install on the web and in React Native, the 12 pieces, validation on the server with `@refy-design/a2ui/definition`, and `onError` and `openUrl` in React Native. The Docs menu, the For AI pages, llms.txt and the sitemap link to it.
- refy.design/version.json declares the versions of `@refy-design/web`, `@refy-design/mobile` and `@refy-design/a2ui` that the site documents.

### Changed

- The MCP page tells you to search for Refy Design in Claude's connector directory, besides the manual setup with the address.
- The site says the license is Apache 2.0 from 1.9.4 and that versions up to 1.9.3 were released under MIT, in the FAQ and on the contributing page.
- The release workflow publishes `@refy-design/mobile` to npm through Trusted Publishing, with provenance, like `@refy-design/web` and `@refy-design/a2ui` ([RELEASES.md](RELEASES.md), step 3).
- A version is done only when npm, the documentation in English, Portuguese and Spanish, and refy.design show the same version ([RELEASES.md](RELEASES.md), step 5).

## [1.9.4] - 2026-11-18

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; no new family or property.

### Added

- Project documents in English, Portuguese and Spanish: governance, maintainers, security, code of conduct, support, trademarks, releases, roadmap and adopters. The README, CONTRIBUTING and this CHANGELOG also come in the three languages.
- Issue forms for bugs, feature requests and documentation. Security reports go through the private advisory of the repository.

### Changed

- The license changes from MIT to Apache 2.0 in `@refy-design/web` and `@refy-design/a2ui` 0.2.1. The [NOTICE](NOTICE) ships with the packages: whoever redistributes keeps the license and the NOTICE, and the refy name is not covered by the license. Versions up to 1.9.3 stay under MIT.
- The CHANGELOG is written in English in the Keep a Changelog format, with dates in ISO format and links to compare each version.
- The site footer says "Maintained by Vinícius Coimbra and contributors", and the contributors link opens the list on GitHub. The maintainers page names the lead maintainer.

## [1.9.3] - 2026-11-18

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; no new family or property.

### Added

- `@refy-design/a2ui` 0.2.0 with React Native: `@refy-design/a2ui/native` draws the same agent JSON with the same 12 pieces on `@refy-design/mobile`, using the theme of the app's `RefyProvider`. The `openUrl` function opens through `Linking`, and surface errors (refused function, link the system cannot open, invalid expression) reach the `onError` of `A2uiNativeSurface`.

### Changed

- In `@refy-design/a2ui`, `@a2ui/react`, `react-dom`, `@refy-design/web`, `@refy-design/mobile` and `react-native` become optional peers: each app installs only its platform's. On the web, install `@a2ui/react@0.15.0` alongside.

## [1.9.2] - 2026-11-18

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; no new family or property.

### Changed

- The site downloads only what each page uses: GSAP stays in the home page scroll scenes and arrives after the first paint, documentation text arrives per page and per family, and the source tokens JSON left the first load. The home page in Portuguese downloads 233 KB of gzipped JavaScript instead of 287 KB, and a component page 330 KB instead of 462 KB. The look and the published packages do not change.

## [1.9.1] - 2026-11-15

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; no new family or property.

### Fixed

- 1.9.0 was not published to npm; everything in it is in 1.9.1.

## [1.9.0] - 2026-11-15

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; no new family or property.

### Added

- New package `@refy-design/a2ui` 0.1.0: refy components as an [A2UI](https://a2ui.org) 1.0 catalog, with id `https://refy.design/a2ui/v1` and 12 components (Text, Image, Row, Column, List, Card, Divider, Button, TextField, CheckBox, ChoicePicker, Slider). An agent sends the messages; the React app draws them with refy's components and theme. Web only in this version: there is no React Native bridge yet.
- `@refy-design/a2ui/definition` has the catalog without React or the DOM, so the app's server can validate the agent's response with the same rules as the renderer. A component outside the catalog is rejected with `A2uiValidationError`.
- The release attaches the `@refy-design/a2ui` package and publishes it to npm when its version is not there yet.
- `node scripts/docs-sync.mjs --check` checks the README, docs, plugins, AI catalog, server.json and the site in pt, en and es against numbers and versions computed from the code (families, MCP tools and resources, D3 types, snippets, templates, languages) and rejects promises about the future for what already exists. It runs in check, in CI and in the promotion; in the tree the promotion exports, which has no git, it checks only the facts and ignores `test-results*` and `playwright-report*`.

### Fixed

- README: 524 compiled snippets, not 523.
- `docs/MCP.md`: the `version` example is the previous version the remote server loads; it said 1.2.0.
- REFY_SITE.md, THEMING.md and DESIGN.md: 122 families; they said 117 and 113.
- For AI, in pt, en and es: the MCP resource list includes `refy://theme-probe`.
- PLAYGROUND_CATALOGS.md: Charts has 24 types, not 24 families.

## [1.8.0] - 2026-11-13

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; no new family or property.

### Added

- Each family in the AI catalog carries `mobile`: `igual`, `com-divergencia` or `so-web`, generated from `src/catalog/native-parity.json`. Today the counts are 12, 92 and 18. `refy-agent component` and the MCP `refy_component` return the field.
- `docs/INTERACTION_COVERAGE.md` lists the families with a click, keyboard or typing test: 21 of 122. The check refuses a drop in that number.
- After each release, a workflow renders Button, Input and Card straight from jsDelivr, without a bundler, and checks the theme and the console.

### Changed

- GOVERNANCE.md and CONTRIBUTING.md describe only the checks the promotion runs, and a test compares that list with the script.

## [1.7.0] - 2026-11-12

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; no new family or property.

### Added

- Each family in the AI catalog carries `maturity`, one of the four QUALITY.md states (`nao-avaliado`, `experimental`, `estavel`, `depreciado`), read from `src/catalog/maturity.json`. Today all 122 families are `nao-avaliado`. `refy-agent catalog`, `refy-agent component` and the MCP `refy_component` return the field (#16).
- The check refuses a promoted family without the evidence its state requires, with an unknown state, an extra field or a name outside the catalog.

## [1.6.2] - 2026-11-12

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; no new family or property.

### Fixed

- The site catalog shows each component's description, and the menu search finds a component by its description (#14).
- `AvatarGroup` announces the group in the page language, and the "+N" without a button is read by screen readers (#15).
- **Behavior change:** a screen without `LocaleProvider` now reads the `AvatarGroup` group in English ("3 people"), like every other message. Anyone passing a full messages object gets the new `avatarGroup.people` key.

## [1.6.1] - 2026-11-12

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; no new family or property.

### Fixed

- 1.6.0 never reached npm: a repository test failed in the public CI, which runs in a container where git refuses the checkout. The test now reads the folder when git does not answer. The package is the same as 1.6.0, with the fixes for issues #6 to #13.

## [1.6.0] - 2026-11-12

Fixes for issues #6 to #13, opened by @iosbilario. Thank you.

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; web only: `Command.search`.

### Added

- `Command` accepts `search(items, query)`: whoever uses the palette decides which items show and in what order. Without the prop, search works as before ([#7](https://github.com/viniciuscoimbra/refy-design/issues/7)).

### Fixed

- Search on the site, in the Playground and in `refy-agent catalog` finds Portuguese and Spanish terms: "tabela" brings Table, "botao" brings Button and "senha" brings Input ([#7](https://github.com/viniciuscoimbra/refy-design/issues/7)).
- The home page downloads 274 KB of compressed JavaScript instead of 436 KB. Component docs and examples download when a page needs them or when the browser is idle, and never with data saver on ([#6](https://github.com/viniciuscoimbra/refy-design/issues/6)).
- On mobile, the hero title, text and buttons show in the first frame instead of appearing after about 2 seconds ([#9](https://github.com/viniciuscoimbra/refy-design/issues/9)).
- The theme editor warns in the field itself when the main color loses contrast with the text, and offers black text ([#8](https://github.com/viniciuscoimbra/refy-design/issues/8)).
- The theme validator no longer rounds the contrast ratio before comparing it with the minimum, and shows the ratio rounded down ([#8](https://github.com/viniciuscoimbra/refy-design/issues/8)).
- The theme picked on the home page also applies in the Playground, and the other way around ([#10](https://github.com/viniciuscoimbra/refy-design/issues/10)).
- `AvatarGroup` announces each person's name to screen readers, with or without a photo ([#10](https://github.com/viniciuscoimbra/refy-design/issues/10)).
- The /contribuir page, the CLI, the skills and the issue template now say `npx -p @refy-design/web refy contribute`, which does not download a third-party `refy` package ([#11](https://github.com/viniciuscoimbra/refy-design/issues/11)).
- The `gap` label, used by the "Falta no refy" template, now exists in the repository ([#12](https://github.com/viniciuscoimbra/refy-design/issues/12)).
- CONTRIBUTING.md opens with the path to propose a component: the questions to ask first, the "Falta no refy" issue, the `refy-extensions/` folder and the safe command ([#13](https://github.com/viniciuscoimbra/refy-design/issues/13)).

## [1.5.2] - 2026-11-12

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; no new family or property.

### Added

- `refy-local` plugin in the same marketplace: runs `refy-mcp` on your machine with `npx` (`@refy-design/web@1.5.2`) and brings `refy-tela`, `refy-tema-de-site` and `refy-reproduzir-tela`, which uses `refy_compare`.

### Changed

- The `refy` plugin connects the remote server `https://refy.design/mcp` instead of running `refy-mcp` with `npx`. The Claude plugin directory only accepts servers that run on the user's machine from verified organizations. With nothing to install, the plugin brings `refy-tela` and `refy-tema-de-site`.

### Removed

- The `refy` plugin no longer brings `refy-reproduzir-tela`, checking by `files` or the project's Playwright in `refy_theme_extract`, which need the server on your machine. To keep them, install `refy-local@refy` instead of `refy@refy`.

## [1.5.1] - 2026-11-11

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; no new family or property.

### Added

- `PRIVACY.md`: what the package, the plugin and the local and remote MCP servers read, send and keep (nothing is kept).
- `server.json` describes the remote server for the official MCP server registry.

### Changed

- The plugin pins the exact package version (`@refy-design/web@1.5.1`) instead of `^1.5.0`. The Claude and OpenAI plugin directories refuse `npx` with a version range; each release bumps the plugin with the package.
- The plugin README says what it runs and what it sends, with privacy and support. The Codex manifest gets an icon, privacy, terms and support.

## [1.5.0] - 2026-11-11

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; no new family or property.

### Added

- `refy search <need>`: the same search as `refy_search` on the command line, in Portuguese, English or Spanish.

### Changed

- `refy catalog` answers the need as well as the name: `catalog tabela` and `catalog login` used to come back empty and now bring Table and GoogleButton first. An exact family name or API member still answers through the literal match.
- Search (`refy_search` and `refy catalog`) no longer ranks a family that mentions the term only to rule it out ("no nested submenus", "instead of hiding the table"), gives weight to the family name and reads "data table" and "tabela de dados" as table.
- Each component ships only its own built-in text. Before, Tabs, Pagination, Callout, Table and 65 others shipped the English text of every component: the median gzip JS per family drops from 6.5 KB to 1.8 KB. `LocaleProvider` still brings all three languages.
- `tokens.css` declares once what is the same in the light, dark and editorial modes: from 98 KB to 54 KB (8.0 KB to 6.8 KB gzip), with the same computed values.

### Fixed

- `Modal`: footer actions wrap when they don't fit side by side, instead of being cut off in a phone-width dialog.
- The README said 118 families, six MCP tools and React Native "coming soon". There are 122 families, eight tools, and `@refy-design/mobile` is on npm.

## [1.4.0] - 2026-11-10

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; web only: `PlanCard.ctaPosition` and `PlanCard.description`.

### Changed

- **Behavior change:** a `ThemeProvider` inside another inherits what the outer scope computed and applies only its own theme. It paints no background and does not change font, size, line height or word breaking. With a `mode` different from its parent, it applies that mode's roles and text color, and reapplies the outer themes in the new mode. Before, every nested provider went back to the whole foundation: it became a box with `--bg`, reset text to the theme size and erased what the outer scope had overridden. A derived token (`--field-radius: var(--control-radius)`) resolves with the nested token; if the outer theme fixed the derived token with a value, that value still applies. To keep the old behavior in a showcase, a preview of another theme or a whole identity switch, pass `isolate`.
- **Behavior change:** the Refy scope uses `overflow-wrap: normal`; it used to be `anywhere`, which broke words between letters in a narrow bar. To go back, set `--scope-overflow-wrap: anywhere` in the theme.
- **Behavior change:** in `Hero`, the bottom value of `--hero-title-margin` now applies and `--hero-align` also applies below 720 px. A theme that declared the margin without meaning the bottom one uses `calc(var(--hero-title-descender, 0.12em) * -1)` as the third value, like the bundled themes.
- `--site-footer-columns` is now the whole grid template of `SiteFooter`; the column count the component used to write became `--site-footer-column-count`.
- `refy check` accepts a hook or theme token declared in the screen CSS with `var(--token)`, in any selector, media query or pseudo-class. With a literal value, it is still an error.
- `refy check` gives one `unverified-token` warning per token, with the number of uses, and treats what the project theme declares as verified (`--theme <file>` or `theme.json` at the root). `refy_validate` accepts `theme`.
- The Cobalto and Terracota themes declare the light primary color in `modes.light`, with no change in appearance.

### Added

- `isolate` in `ThemeProvider`.
- `refy check` warns `class-override` when a class passed to a Refy component changes color, background, border, radius, shadow or font, and suggests the family's hook. The catalog carries the hooks each family's CSS reads.
- `refy_theme_validate` warns `token-shadowed-by-mode` when the same token is in `tokens` and in a mode. `docs/THEMING.md` explains precedence, nested scopes and derived themes.
- Measure hooks: `--chip-padding-inline`, `--chip-gap`, `--chip-icon-size`, `--badge-height`, `--badge-padding-inline`, `--badge-radius`, `--bubble-padding`, `--bubble-max-width`, `--bubble-radius`, `--bubble-tail-radius`, `--bubble-end-border-width`, `--icon-button-icon-md`, `--icon-button-icon-lg`, `--switch-thumb-inset`, `--switch-track-off`, `--input-prefix-color`, `--field-font-family`, `--hero-lead-leading`.
- `Button`: border per variant (`--button-primary-border-width`, `--button-secondary-border-width`, `--button-ghost-border-width`, `--button-danger-border-width`) and `--button-white-space`.
- `PlanCard`: `description`, `ctaPosition` and `--plan-card-tag-inset-inline`. `SiteFooter`: `--site-footer-heading-weight` and `--site-footer-link-gap`.

### Fixed

- The `Switch` thumb travels what is left of the width, thumb and inset; it used to travel a fixed 16 px.

## [1.3.4] - 2026-11-10

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; no new family or property.

### Fixed

- 1.3.3 stayed in the repository without a tag or release, because GitHub refused to create the tag through the API. The release now creates the annotated tag with git and, if that is refused, publishes with a lightweight tag, and 1.3.4 takes the content of 1.3.1 through 1.3.3 to npm.

## [1.3.3] - 2026-11-10

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; no new family or property.

### Fixed

- 1.3.2 stayed in the repository without a tag or release: the tag the release creates is now annotated by the maintainer and checked by the commit it points to, and 1.3.3 takes the content of 1.3.1 and 1.3.2 to npm.

## [1.3.2] - 2026-11-10

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; no new family or property.

### Added

- Each component's doc says since which version the family and each property exist, and marks a deprecated property with its replacement. The history comes from the release tags (`src/catalog/versions.json`), and the check refuses to remove a family or property within the same major version.

### Fixed

- 1.3.1 stayed in the GitHub release only and did not reach npm. 1.3.2 brings its content to npm.

## [1.3.1] - 2026-11-10

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; web only: `ChipGroup`.

### Added

- `ChipGroup`: label, arrow keys, Home and End, and a single focus stop for single- or multi-choice Chips. A Chip with `selectionMode="radio"` outside the group warns in development.
- The MCP server reports the version npm installs today (`publishedVersion`) and warns when the docs it read belong to another one. Tools accept `version` to read the API of an earlier version and declare `annotations` (read-only).
- `refy check` flags deprecated props (`deprecated-prop`) with the replacement, and every literal color, font, radius or shadow finding carries a `suggestion` with the token or component to use.

### Changed

- `Range` and `Slider` labels use the theme's field label, same as `Input`.
- README and `docs/THEMING.md` explain that esbuild pulls the whole stylesheet through the package root and show the direct per-component import.

### Fixed

- The value suffix in `ContentCard` wraps as a whole when it doesn't fit, without breaking the number.

## [1.3.0] - 2026-11-09

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; web only: `BrandLogo.height` and `SiteFooter.externalIcon`.

### Added

- Refy plugin for Claude Code, the Claude app, Cowork and Codex, installed from the repository (`/plugin marketplace add viniciuscoimbra/refy-design`, `codex plugin marketplace add viniciuscoimbra/refy-design`), with the `refy-tela`, `refy-tema-de-site` and `refy-reproduzir-tela` shortcuts. `refy.mcpb` extension for Claude Desktop chat in the release.
- `refy_theme_extract`: light and dark theme from a site's colors, fonts and radii, with the reason for each choice and AA contrast checked. The `refy://theme-probe` probe reads sites built by JavaScript in the agent's browser. The look of buttons, cards, fields and badges becomes tokens, and what Refy doesn't take comes back as a gap with the extension route.
- `refy_compare`: compares the capture of the original with the Refy screen and shows where they differ.

### Security

- `refy_theme_extract` with `url` only talks to public addresses: it checks the IP the name points to, every redirect and every request the page makes in the browser, and connects to the checked IP.

## [1.2.0] - 2026-11-09

Mobile: `@refy-design/mobile` does not follow and stays at 1.1.0; no new family or property.

### Added

- MCP server in the `@refy-design/web` package (`npx --no-install refy-mcp`). The agent finds the family from a need written in Portuguese, English or Spanish, reads the API, checks the code against the component contract and generates a light and dark theme with AA contrast from one color. Setup in `docs/MCP.md`.

## [1.1.0] - 2026-11-07

Mobile: debuts in this version, with `@refy-design/mobile` 1.1.0.

### Added

- New package `@refy-design/mobile`: the Refy components in React Native, with the same props contract as the web (`npx expo install @refy-design/mobile react-native-svg`).

## [1.0.0] - 2026-11-07

First public version.

### Added

- 118 React and TypeScript component families in atoms, molecules and organisms, with API, examples and keyboard documented.
- Theme as a file: one JSON sets color, font, shape, spacing and motion. Refy, Fluido, Terracota and Cobalto themes included.
- Kit for coding agents (`refy-agent catalog`, `component`, `inspect`, `check`) installed with the package.
- Package `@refy-design/web` on npm (`npm install @refy-design/web`), with the `.tgz` also attached to the `v1.0.0` release.
- [refy.design](https://refy.design) site with static pages per route, sitemap, `llms.txt` and `llms-full.txt`.
- Browser tests on Chromium, Firefox and WebKit in the public CI, and publishing runs a secret scan over the code and the package.
- Code of conduct, governance and maintainers published.

### Deprecated

- `ContentCard` (and its old name `PropertyCard`): `address`, `price` and `priceSuffix` still work and may be removed from 2.0.0 on. Use `subtitle`, `value` and `valueSuffix`.

[Unreleased]: https://github.com/viniciuscoimbra/refy-design/compare/v1.14.1...HEAD
[1.14.1]: https://github.com/viniciuscoimbra/refy-design/compare/v1.14.0...v1.14.1
[1.14.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.13.0...v1.14.0
[1.13.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.12.0...v1.13.0
[1.12.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.11.0...v1.12.0
[1.11.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.10.0...v1.11.0
[1.10.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.9.5...v1.10.0
[1.9.5]: https://github.com/viniciuscoimbra/refy-design/compare/v1.9.4...v1.9.5
[1.9.4]: https://github.com/viniciuscoimbra/refy-design/compare/v1.9.3...v1.9.4
[1.9.3]: https://github.com/viniciuscoimbra/refy-design/compare/v1.9.2...v1.9.3
[1.9.2]: https://github.com/viniciuscoimbra/refy-design/compare/v1.9.1...v1.9.2
[1.9.1]: https://github.com/viniciuscoimbra/refy-design/compare/v1.9.0...v1.9.1
[1.9.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.8.0...v1.9.0
[1.8.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.6.2...v1.7.0
[1.6.2]: https://github.com/viniciuscoimbra/refy-design/compare/v1.6.1...v1.6.2
[1.6.1]: https://github.com/viniciuscoimbra/refy-design/compare/v1.6.0...v1.6.1
[1.6.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.5.2...v1.6.0
[1.5.2]: https://github.com/viniciuscoimbra/refy-design/compare/v1.5.1...v1.5.2
[1.5.1]: https://github.com/viniciuscoimbra/refy-design/compare/v1.5.0...v1.5.1
[1.5.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.3.4...v1.4.0
[1.3.4]: https://github.com/viniciuscoimbra/refy-design/compare/v1.3.1...v1.3.4
[1.3.1]: https://github.com/viniciuscoimbra/refy-design/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/viniciuscoimbra/refy-design/releases/tag/v1.0.0
