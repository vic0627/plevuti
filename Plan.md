# Plevuti Static Site Generator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Plevuti as a Vite plugin + CLI static site generator that wraps Vite, Vite SSG, Vue, Vue Router, and Vue I18n around convention-based pages, locales, optional variants, and inline HTML script injection.

**Architecture:** Plevuti loads `plevuti.config.ts`, resolves Path/Locale/Variant dimensions, filters hidden rendered routes, generates a ViteSSG app entry from the user's `src/App.vue`, and delegates dev/build to Vite and Vite SSG. Plevuti owns the generated HTML template, router, i18n wiring, route list, optional user setup hook, and HTML injection pipeline.

**Tech Stack:** TypeScript ESM, Vite 6, vite-ssg 28, Vue 3, vue-router 4, vue-i18n 11, Rolldown, Vitest.

---

## Current Decisions

- Public entry style: Vite plugin + CLI.
- Default config file: `plevuti.config.ts`.
- User app contract: user provides `src/App.vue`; user does not provide `index.html`.
- Plevuti generates a fixed minimal HTML template: `<!doctype html><html><head></head><body><div id="app"></div></body></html>`.
- Optional user setup script is configured by `setup?: string`; Plevuti does not auto-detect `src/main.ts`.
- If `setup` is configured, the setup file must export a named `setup` function matching vite-ssg's setup function type.
- Plevuti runs its built-in app setup first, then calls the user's `setup`.
- Route modes use only `'nested' | 'flat'`; existing `'tree'` naming must be removed.
- Public naming uses `Path`; `Route` may remain only as a deprecated alias.
- Path source default: `src/pages`.
- Locale source default: `src/i18n`.
- Locale names use the same validation rule as Path directory segments: `/^[A-Za-z][A-Za-z0-9_]*$/`.
- If locale files exist, output only locale-specific routes; if no locale files exist, output non-locale routes.
- If locale files exist, install vue-i18n in composition mode with `legacy: false`.
- If no locale files exist, do not install vue-i18n.
- `defaultLocale` is used as vue-i18n `locale` and `fallbackLocale`; if omitted, use the first sorted locale.
- Variant is optional. If omitted, the app has no Variant dimension.
- If Variant is omitted, do not inject `import.meta.env.VITE_PLEVUTI_VARIANT`; variant-targeted hidden/inject rules never match.
- If Variant is configured, dev/build process exactly one active variant: `variant.current`.
- If Variant is configured, active variant `base` is used for both Vite `base` and Vue Router history base.
- `variant.hidden` must be removed; users can remove or comment out unused variants from config.
- `route.hidden` and `locale.hidden` are implemented in v1.
- Hidden rules are applied after Path/Locale/Variant candidate rendered routes are created and before dev/build route output.
- Hidden rule string routes are exact logical Path matches; RegExp routes test logical Path; missing locale/variant constraints are wildcards; all specified constraints must match.
- Runtime router paths passed to vite-ssg are clean paths without `.html`, for example `/zh/foo/bar` and `/foo-bar-zh`.
- HTML output filenames are left to vite-ssg default behavior, for example `/zh/foo/bar` -> `/zh/foo/bar/index.html` and `/foo-bar-zh` -> `/foo-bar-zh.html`.
- Dev server previews the same clean route paths that are passed to vite-ssg. Switching `route.mode` in config immediately changes dev route shape.
- Flat-route separator: `-`.
- Vite config is provided via `vite?: InlineConfig`; remove top-level `plugins` and `env`.
- Plevuti merges user Vite config but Plevuti-required values win for base, define, internal plugins, HTML template, and generated entry wiring.
- Missing required files or invalid configured files are hard errors, including missing `src/App.vue`, missing setup file, setup file without named `setup`, missing inject file, invalid locale filename, and invalid variant current/base.
- Inline script injection is a core feature and runs in both dev and build.
- Inject script paths resolve from Vite root, falling back to `process.cwd()`.
- Injects without `target` apply to every generated page for every Path/Locale and the active Variant, or no Variant when Variant is omitted.
- Multiple injects matching the same page and insertion point are applied in config order.
- `route.stub` stays in the public type as deferred/reserved and has no runtime effect in v1.
- `locale.customDetector` is removed from the public API.
- Vite, vite-ssg, Vue, vue-router, and vue-i18n are peer dependencies and dev dependencies, not bundled dependencies.

## Desired Behavior

### Path

- Scan `src/pages/**/index.vue` by default.
- Convert page paths into logical Path values:
  - `src/pages/index.vue` -> `/`
  - `src/pages/foo/index.vue` -> `/foo`
  - `src/pages/foo/bar/index.vue` -> `/foo/bar`
- Ignore any route branch containing an invalid directory name.
- Valid directory segment pattern: `/^[A-Za-z][A-Za-z0-9_]*$/`.
- A segment cannot start with `_` or a digit.
- Path is the internal reference for route processing and hidden/inject matching; it is not the final rendered URL in all route modes.

### Locale

- Scan `src/i18n/*.json` by default.
- Convert valid file stems into locale names:
  - `src/i18n/zh.json` -> `zh`
- Reject invalid locale filenames with a hard error.
- Locale affects final route paths by route mode.
- If locales are present, generated app installs vue-i18n with:
  - `legacy: false`
  - `locale: defaultLocale ?? firstSortedLocale`
  - `fallbackLocale: defaultLocale ?? firstSortedLocale`
  - `messages` from scanned JSON files
- If no locales are present, generated app does not install vue-i18n.

### Variant

- Variant config is optional.
- If absent:
  - no active variant exists
  - no `VITE_PLEVUTI_VARIANT` value is injected
  - variant-targeted hidden/inject rules never match
  - Vite base comes from `vite.base` or `/`
- If present:
  - `current` must match one declared base entry
  - only `current` is used in dev/build
  - active variant `base` defaults to `/`
  - active variant `base` must start and end with `/`
  - active variant name is injected as `import.meta.env.VITE_PLEVUTI_VARIANT`

### Route Rendering

- Plevuti feeds clean route paths to vite-ssg.
- `nested` mode:
  - No locale: `/`, `/foo`, `/foo/bar`
  - With locale `zh`: `/zh`, `/zh/foo`, `/zh/foo/bar`
  - vite-ssg output examples: `/index.html`, `/foo/index.html`, `/foo/bar/index.html`, `/zh/foo/bar/index.html`
- `flat` mode:
  - No locale: `/`, `/foo`, `/foo-bar`
  - With locale `zh`: `/index-zh`, `/foo-zh`, `/foo-bar-zh`
  - vite-ssg output examples: `/index.html`, `/foo.html`, `/foo-bar.html`, `/foo-bar-zh.html`

### Hidden Rules

- `route.hidden` and `locale.hidden` filter rendered route candidates before dev/build route lists are emitted.
- `route.hidden` can match Path and optionally constrain Locale and Variant.
- `locale.hidden` can match Locale and optionally constrain Variant.
- If Variant is absent, hidden rules with a `variant` condition do not match.
- Hidden rules remove pages from final dev routes, build routes, and inject target candidates.

### Inline Script Injection

- Users can provide `injects` in config to inject inline content into generated HTML.
- Each inject points at a script/content file path.
- If `method.bundle !== false`, Plevuti bundles the script with Rolldown before injection:
  - `outputOptions.format` is always forced to `iife`.
  - Other user-provided `outputOptions` are preserved.
  - Plevuti wraps bundled output in an inline `<script>` tag.
  - `method.scriptTagAttrs` is applied only to the generated script tag; `undefined` and `null` attrs are omitted.
- If `method.bundle === false`, Plevuti ignores the whole `method` option:
  - Plevuti reads the file content and injects it exactly as-is.
  - Plevuti does not wrap it in a `<script>` tag.
  - Plevuti does not apply `scriptTagAttrs` or `outputOptions`.
  - Plevuti does not inspect, sanitize, or validate the file content.
- Injection targeting is based on logical Path, Locale, and Variant dimensions, not output HTML filenames.
- `target` can be omitted, a Path shorthand, a Path array shorthand, or an object containing `route`, `locale`, `variant`, and `appendTo`.
- Missing target dimensions are wildcards.
- If Variant is absent, inject targets with a `variant` condition do not match.
- `appendTo` defaults to `head`.
- Insertion points:
  - `pre-head`: immediately after the opening `<head>` tag
  - `head`: immediately before the closing `</head>` tag
  - `pre-body`: immediately after the opening `<body>` tag
  - `body`: immediately before the closing `</body>` tag

## Public API

- Export `defineConfig(config: UserConfig): UserConfig`.
- Export `plevuti(config?: UserConfig): PluginOption`.
- Export public config and resolved-config types.
- `UserConfig` target shape:

```ts
import type { InlineConfig } from 'vite'
import type { OutputOptions as RolldownOutputOptions } from 'rolldown'
import type { ViteSSGContext } from 'vite-ssg'

type Path = string
/** @deprecated Use Path. */
type Route = Path
type Locale = string
type Variant = string
type RouteMode = 'nested' | 'flat'

type SetupFunction = (context: ViteSSGContext<true>) => Promise<void> | void

interface RouteHiddenRule {
  route: Path | RegExp | (Path | RegExp)[]
  locale?: Locale | Locale[]
  variant?: Variant | Variant[]
}

interface RouteOption {
  /** @default 'nested' */
  mode?: RouteMode
  /** @default 'src/pages' */
  source?: string
  hidden?: RouteHiddenRule | RouteHiddenRule[]
  /**
   * Reserved for a future release. No runtime effect in v1.
   * @default true
   */
  stub?: boolean | 'dev' | 'prod'
}

interface LocaleHiddenRule {
  locale: Locale | Locale[]
  variant?: Variant | Variant[]
}

interface LocaleOption {
  /** @default 'src/i18n' */
  source?: string
  defaultLocale?: Locale
  hidden?: LocaleHiddenRule | LocaleHiddenRule[]
}

interface VariantBase {
  name: Variant
  /**
   * Vite and vue-router base path for this variant.
   * Must start and end with `/` when provided.
   * @default '/'
   */
  base?: string
}

interface VariantOption {
  current: Variant
  /**
   * At least one variant base is required when variant is configured.
   */
  bases: VariantBase[]
}

type TemplateAppendTarget = 'head' | 'body' | `pre-${'head' | 'body'}`

interface InjectMethod {
  /**
   * If true, code is bundled via Rolldown and wrapped with a script tag before injection.
   * If false, the file is read and injected as-is, and all other method fields are ignored.
   * @default true
   */
  bundle?: boolean
  scriptTagAttrs?: Record<string, undefined | null | string>
  outputOptions?: RolldownOutputOptions
}

interface InjectTarget {
  route?: Path | Path[]
  locale?: Locale | Locale[]
  variant?: Variant | Variant[]
  /**
   * @default 'head'
   */
  appendTo?: TemplateAppendTarget
}

interface InjectOption {
  path: string
  target?: Path | Path[] | InjectTarget
  method?: InjectMethod
}

interface UserConfig {
  route?: RouteMode | RouteOption
  locale?: LocaleOption
  variant?: VariantOption
  /**
   * Optional user setup file. The file must export a named `setup` function.
   */
  setup?: string
  injects?: InjectOption | InjectOption[]
  vite?: InlineConfig
}
```

## Proposed File Structure

- Modify `src/lib/types.ts`
  - Align public config types with the final API.
  - Export `Path` as the primary type and `Route` as a deprecated alias.
  - Remove `locale.customDetector`, `variant.hidden`, top-level `plugins`, and top-level `env`.
- Modify `src/lib/config/options/route.ts`
  - Change defaults from `tree` to `nested`.
  - Validate route mode.
  - Preserve `stub` as reserved/deferred but do not use it in runtime behavior.
- Modify `src/lib/config/options/locale.ts`
  - Change default source from `src/locales` to `src/i18n`.
  - Validate locale filenames.
  - Resolve `defaultLocale` to first sorted locale when omitted and locales exist.
- Modify `src/lib/config/options/variant.ts`
  - Make variant optional at the config level.
  - Rename `path` to `base` in `VariantBase`.
  - Remove `hidden`.
  - Validate that `current` exists in `bases`.
  - Validate `base` starts and ends with `/` when present.
- Modify `src/lib/config/options/inject.ts`
  - Export inject option types and resolver.
  - Normalize single inject into an array while preserving order.
  - Normalize target shorthand into object form.
  - Default `appendTo` to `head`.
- Create `src/lib/config/define.ts`
  - Export `defineConfig`.
- Create `src/lib/config/load.ts`
  - Load `plevuti.config.ts` for CLI usage.
- Create `src/lib/core/path.ts`
  - Scan pages and derive logical paths.
- Create `src/lib/core/locale.ts`
  - Scan locale JSON files and derive valid locales.
- Create `src/lib/core/variant.ts`
  - Resolve optional active variant and base.
- Create `src/lib/core/render-routes.ts`
  - Render logical Path + Locale + RouteMode into clean vite-ssg route paths and route metadata.
- Create `src/lib/core/hidden.ts`
  - Apply route/locale hidden rules to rendered route candidates.
- Create `src/lib/core/inject.ts`
  - Match inject targets against rendered route metadata.
  - Read raw inject file content.
  - Bundle inject scripts with Rolldown when enabled.
  - Insert resolved content into HTML at the requested insertion point.
- Create `src/lib/vite/template.ts`
  - Provide Plevuti's fixed minimal HTML template.
- Create `src/lib/vite/plugin.ts`
  - Implement `plevuti()` Vite plugin, virtual module resolution, HTML template handling, Vite config merge, and HTML transform injection.
- Create `src/lib/vite/virtual.ts`
  - Centralize virtual module IDs and generated source strings.
- Create `src/lib/vite/setup.ts`
  - Load and validate optional setup files and named `setup` export.
- Modify `src/bin/cli.ts`
  - Replace hello CLI with `plevuti dev` and `plevuti build`.
- Modify `src/index.ts`
  - Export public API.
- Add tests under `tests/`.
- Add minimal fixtures under `tests/fixtures/`.

## Implementation Tasks

### Task 1: Add Test Harness

**Files:**
- Modify: `package.json`
- Create: `vitest.config.ts`
- Create: `tests/core/render-routes.test.ts`

- [ ] Add `vitest` as a dev dependency.
- [ ] Add scripts:

```json
{
  "test": "vitest run",
  "test:watch": "vitest"
}
```

- [ ] Create a minimal Vitest config using Node environment.
- [ ] Add an initial failing test for `renderRoutes`.
- [ ] Run:

```bash
npm run test
```

Expected: fails because `src/lib/core/render-routes.ts` does not exist yet.

### Task 2: Align Package Metadata and Public Config Types

**Files:**
- Modify: `package.json`
- Modify: `src/lib/types.ts`
- Modify: `src/index.ts`
- Test: `tests/config/types.test.ts`

- [ ] Move Vite, vite-ssg, Vue, vue-router, and vue-i18n into `peerDependencies` while keeping them in `devDependencies` for local builds/tests.
- [ ] Export `Path` as the primary public name and `Route` as a deprecated alias.
- [ ] Update `RouteMode` to `'nested' | 'flat'`.
- [ ] Remove `locale.customDetector`, `variant.hidden`, top-level `plugins`, and top-level `env`.
- [ ] Add `setup?: string` and `vite?: InlineConfig` to `UserConfig`.
- [ ] Keep `route.stub` in the type but mark it reserved/deferred with no runtime effect.
- [ ] Export public types and helpers from `src/index.ts`.
- [ ] Run:

```bash
npm run test -- tests/config/types.test.ts
npm run typecheck
```

Expected: public type assertions and typecheck pass.

### Task 3: Implement Config Resolvers

**Files:**
- Modify: `src/lib/config/options/route.ts`
- Modify: `src/lib/config/options/locale.ts`
- Modify: `src/lib/config/options/variant.ts`
- Modify: `src/lib/config/options/inject.ts`
- Create: `src/lib/config/define.ts`
- Test: `tests/config/options.test.ts`

- [ ] Write tests for:
  - default route mode is `nested`
  - default route source is `src/pages`
  - default locale source is `src/i18n`
  - invalid locale filenames throw
  - omitted variant resolves to no active variant
  - configured variant `current` must exist in `bases`
  - configured variant base defaults to `/`
  - configured variant base must start and end with `/`
  - variant hidden is not accepted in the public type
  - single inject config resolves to a one-item array
  - inject target shorthand resolves to a route-only target
  - inject target `appendTo` defaults to `head`
- [ ] Implement route option resolver.
- [ ] Implement locale option resolver.
- [ ] Implement optional variant option resolver.
- [ ] Implement inject option resolver.
- [ ] Add `defineConfig`.
- [ ] Run:

```bash
npm run test -- tests/config/options.test.ts
npm run typecheck
```

Expected: config resolver tests and typecheck pass.

### Task 4: Implement Path Scanner

**Files:**
- Create: `src/lib/core/path.ts`
- Test: `tests/core/path.test.ts`

- [ ] Write fixture files in a temporary test directory:
  - `src/pages/index.vue`
  - `src/pages/foo/index.vue`
  - `src/pages/foo/bar/index.vue`
  - `src/pages/_draft/index.vue`
  - `src/pages/123abc/index.vue`
  - `src/pages/foo-bad/index.vue`
- [ ] Implement page scanning.
- [ ] Return stable sorted paths.
- [ ] Ignore invalid branches.
- [ ] Run:

```bash
npm run test -- tests/core/path.test.ts
```

Expected: paths are exactly `/`, `/foo`, `/foo/bar`.

### Task 5: Implement Locale Scanner

**Files:**
- Create: `src/lib/core/locale.ts`
- Test: `tests/core/locale.test.ts`

- [ ] Write fixture files in a temporary test directory:
  - `src/i18n/zh.json`
  - `src/i18n/en.json`
  - `src/i18n/readme.txt`
  - `src/i18n/zh-TW.json`
- [ ] Implement locale scanning for `*.json`.
- [ ] Return stable sorted locale names.
- [ ] Throw for invalid locale JSON file stems such as `zh-TW`.
- [ ] Run:

```bash
npm run test -- tests/core/locale.test.ts
```

Expected: locales are exactly `en`, `zh`, and invalid locale filenames throw.

### Task 6: Implement Route Rendering

**Files:**
- Create: `src/lib/core/render-routes.ts`
- Test: `tests/core/render-routes.test.ts`

- [ ] Define route render inputs:

```ts
interface RenderRoutesInput {
  paths: string[]
  locales: string[]
  mode: 'nested' | 'flat'
  variant?: string
}
```

- [ ] Define route render output:

```ts
interface RenderedRoute {
  path: string
  locale?: string
  variant?: string
  routePath: string
}
```

- [ ] Implement `nested` clean routes.
- [ ] Implement `flat` clean routes.
- [ ] Add tests for all route examples in this plan.
- [ ] Ensure no routePath includes `.html`.
- [ ] Run:

```bash
npm run test -- tests/core/render-routes.test.ts
```

Expected: clean nested and flat route examples pass.

### Task 7: Implement Hidden Filtering

**Files:**
- Create: `src/lib/core/hidden.ts`
- Test: `tests/core/hidden.test.ts`

- [ ] Apply `route.hidden` and `locale.hidden` after rendered route candidates exist.
- [ ] Match route hidden strings exactly against logical Path.
- [ ] Match route hidden RegExp against logical Path.
- [ ] Treat missing locale/variant constraints as wildcards.
- [ ] Require all specified constraints to match before hiding a route.
- [ ] Ensure rules with `variant` do not match when Variant is absent.
- [ ] Run:

```bash
npm run test -- tests/core/hidden.test.ts
```

Expected: hidden rules remove only matching rendered route candidates.

### Task 8: Implement Optional Variant Resolution

**Files:**
- Create: `src/lib/core/variant.ts`
- Test: `tests/core/variant.test.ts`

- [ ] Return no active variant when config omits `variant`.
- [ ] For configured variants, resolve active variant from `variant.current`.
- [ ] Return `{ name, base }`, where base defaults to `/`.
- [ ] Throw when active variant is missing or not declared.
- [ ] Ensure omitted variant does not inject `VITE_PLEVUTI_VARIANT`.
- [ ] Run:

```bash
npm run test -- tests/core/variant.test.ts
```

Expected: omitted and configured variant behavior is deterministic.

### Task 9: Implement Inline Script Injection

**Files:**
- Create: `src/lib/core/inject.ts`
- Test: `tests/core/inject.test.ts`

- [ ] Define inject matching inputs around rendered route metadata:

```ts
interface InjectPageContext {
  path: string
  locale?: string
  variant?: string
}
```

- [ ] Implement target matching:
  - no target matches every page
  - route shorthand matches only Path
  - missing locale or variant target is a wildcard
  - variant target does not match when page has no variant
  - route, locale, and variant constraints are intersected
- [ ] Implement raw mode:
  - when `method.bundle === false`, read file content and return it unchanged
  - ignore `method.scriptTagAttrs` and `method.outputOptions`
- [ ] Implement bundled mode:
  - bundle the script with Rolldown
  - force `outputOptions.format = 'iife'`
  - wrap bundled content in a generated inline `<script>` tag
  - apply `scriptTagAttrs`, excluding `undefined` and `null`
- [ ] Implement insertion points:
  - `pre-head` after `<head>`
  - `head` before `</head>`
  - `pre-body` after `<body>`
  - `body` before `</body>`
- [ ] Preserve config order when multiple injects match the same insertion point.
- [ ] Cache each bundled or raw inject result by resolved path and bundle mode for the duration of a dev/build run.
- [ ] Throw when an inject file is missing.
- [ ] Run:

```bash
npm run test -- tests/core/inject.test.ts
```

Expected: target matching, raw injection, bundled injection, attrs, IIFE override, insertion points, file errors, and ordering all pass.

### Task 10: Implement Generated App and Optional User Setup

**Files:**
- Create: `src/lib/vite/template.ts`
- Create: `src/lib/vite/setup.ts`
- Create: `src/lib/vite/virtual.ts`
- Test: `tests/vite/generated-app.test.ts`

- [ ] Generate fixed minimal HTML template.
- [ ] Generate ViteSSG app entry using user `src/App.vue`.
- [ ] Generate Vue Router routes from rendered clean route paths.
- [ ] Generate Vue Router history with active variant base, or `vite.base ?? '/'` when no variant exists.
- [ ] Generate vue-i18n setup only when locale messages exist.
- [ ] Use vue-i18n composition mode with `legacy: false`.
- [ ] Import and call user named `setup` after Plevuti built-ins when `setup` is configured.
- [ ] Throw when configured setup file is missing or does not export named `setup`.
- [ ] Run:

```bash
npm run test -- tests/vite/generated-app.test.ts
npm run typecheck
```

Expected: generated app source and setup validation are correct.

### Task 11: Implement Vite Plugin

**Files:**
- Create: `src/lib/vite/plugin.ts`
- Modify: `src/index.ts`
- Test: `tests/vite/plugin.test.ts`

- [ ] Implement `plevuti(config?: UserConfig): PluginOption`.
- [ ] Add virtual module IDs:
  - `virtual:plevuti/app`
  - `virtual:plevuti/routes`
  - `virtual:plevuti/i18n`
  - `virtual:plevuti/variant`
- [ ] Merge user `vite?: InlineConfig` while preserving Plevuti-required base, define, internal plugins, HTML template, and generated entry wiring.
- [ ] Inject `define['import.meta.env.VITE_PLEVUTI_VARIANT']` only when Variant is configured.
- [ ] Apply active variant base to Vite config when Variant is configured.
- [ ] Integrate inline script injection in dev through Vite HTML transform.
- [ ] Integrate inline script injection in build for Vite SSG HTML output.
- [ ] Ensure injection matching uses logical Path/Locale/Variant metadata, not final HTML filenames.
- [ ] Run:

```bash
npm run test -- tests/vite/plugin.test.ts
npm run typecheck
```

Expected: plugin emits expected virtual module source, config merge behavior is correct, and typecheck passes.

### Task 12: Implement CLI

**Files:**
- Modify: `src/bin/cli.ts`
- Create: `src/lib/config/load.ts`
- Test: `tests/cli/cli.test.ts`

- [ ] Implement `plevuti dev`.
- [ ] Implement `plevuti build`.
- [ ] Load `plevuti.config.ts` from project root.
- [ ] For dev, call Vite dev server with the Plevuti plugin and merged `vite` config.
- [ ] For build, call `vite-ssg/node` `build()` for the active route set.
- [ ] Use clean route paths as vite-ssg routes.
- [ ] Let vite-ssg produce default HTML filenames.
- [ ] Return non-zero exit code on unknown command or hard configuration failure.
- [ ] Run:

```bash
npm run test -- tests/cli/cli.test.ts
npm run build
```

Expected: CLI builds and command behavior is covered.

### Task 13: Add Integration Fixtures

**Files:**
- Create: `tests/fixtures/basic/plevuti.config.ts`
- Create: `tests/fixtures/basic/src/App.vue`
- Create: `tests/fixtures/basic/src/setup.ts`
- Create: `tests/fixtures/basic/src/pages/index.vue`
- Create: `tests/fixtures/basic/src/pages/foo/index.vue`
- Create: `tests/fixtures/basic/src/pages/foo/bar/index.vue`
- Create: `tests/fixtures/basic/src/i18n/zh.json`
- Create: `tests/fixtures/basic/src/injects/bundled.ts`
- Create: `tests/fixtures/basic/src/injects/raw.html`
- Create: `tests/fixtures/no-variant/plevuti.config.ts`
- Create: `tests/integration/basic-build.test.ts`

- [ ] Build fixture in `nested` mode and assert output files:
  - `dist/zh/index.html`
  - `dist/zh/foo/index.html`
  - `dist/zh/foo/bar/index.html`
- [ ] Build fixture in `flat` mode and assert output files:
  - `dist/index-zh.html`
  - `dist/foo-zh.html`
  - `dist/foo-bar-zh.html`
- [ ] Assert generated app can read `import.meta.env.VITE_PLEVUTI_VARIANT` only when Variant is configured.
- [ ] Assert no variant env is injected for the no-variant fixture.
- [ ] Assert user setup named export runs after built-ins.
- [ ] Assert hidden routes/locales do not appear in output files.
- [ ] Assert bundled inject output appears only in target-matched pages.
- [ ] Assert raw inject content is injected exactly as file content.
- [ ] Assert injects without target appear in every generated page for the active variant.
- [ ] Run:

```bash
npm run test -- tests/integration/basic-build.test.ts
```

Expected: fixtures build and produce the required output paths and HTML content.

### Task 14: Documentation and Cleanup

**Files:**
- Modify: `README.md`
- Modify: `package.json`

- [ ] Replace scaffold README with:
  - package purpose
  - peer dependency installation
  - required project structure
  - `plevuti.config.ts` example
  - no user `index.html` requirement
  - optional `setup` example with named export
  - `plevuti dev`
  - `plevuti build`
  - nested vs flat clean route examples and vite-ssg output filename examples
  - optional variant examples
  - no-variant behavior
  - `VITE_PLEVUTI_VARIANT` behavior
  - route/locale hidden examples
  - inline script injection examples for bundled and raw modes
  - Path/Locale/Variant target examples
  - deferred `route.stub` note
- [ ] Ensure package exports include the public API.
- [ ] Run final verification:

```bash
npm run format:check
npm run lint
npm run typecheck
npm run test
npm run build
```

Expected: all commands pass.

## Deferred Work

- `route.stub` behavior.
- Building all variants in one command.
- Configurable flat-route separator.
- Custom HTML template configuration.
- Locale detector and automatic client redirects.
- BCP47-style locale names such as `zh-TW`.

## Acceptance Criteria

- A user can create `plevuti.config.ts`, `src/App.vue`, `src/pages/**/index.vue`, and optional `src/i18n/*.json`.
- A user does not need to provide `index.html`.
- A user can optionally configure `setup?: string`; the file must export named `setup`.
- `plevuti dev` starts a Vite dev server using clean route paths.
- `plevuti build` generates static HTML through Vite SSG using clean route paths.
- Nested and flat route paths match the examples in this plan, and vite-ssg output filenames match its default behavior.
- Invalid page directories are ignored.
- Invalid locale filenames throw.
- route/locale hidden rules remove matching rendered route candidates.
- Variant is optional; omitted Variant produces no variant env and no variant-targeted matches.
- Configured Variant injects `import.meta.env.VITE_PLEVUTI_VARIANT` and applies active base.
- vue-i18n is installed only when locale files exist, using composition mode.
- Inline script injection works in dev and build.
- Bundled injects are emitted as inline IIFE script tags with configured script attrs.
- Raw injects are inserted exactly as file content and ignore the whole method option.
- Inject target matching uses logical Path, Locale, and optional active Variant.
- Missing required files or invalid configured files fail with clear errors.
- Typecheck, lint, tests, and package build pass.
