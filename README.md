# Plevuti

Plevuti is a prototype static site generator for Vue apps. It wraps Vite, Vite SSG,
Vue Router, and Vue I18n around convention-based pages, optional locales, optional
variants, and inline HTML injection.

## Install

```bash
npm install -D plevuti vite vite-ssg vue vue-router vue-i18n
```

## Project Shape

Plevuti owns the generated HTML template and app entry. A project provides Vue app
and page files:

```text
src/App.vue
src/pages/index.vue
src/pages/foo/index.vue
src/i18n/zh.json
plevuti.config.ts
```

Page paths are scanned from `src/pages/**/index.vue`. Directory names must match
`/^[A-Za-z][A-Za-z0-9_]*$/`; invalid branches are ignored.

Locale files are scanned from `src/i18n/*.json`. Locale names use the same segment
rule as page directories.

## Config

```ts
import { defineConfig } from 'plevuti'

export default defineConfig({
  route: { mode: 'nested' },
  locale: { defaultLocale: 'zh' },
  variant: {
    current: 'main',
    bases: [{ name: 'main', base: '/' }],
  },
  setup: 'src/setup.ts',
  injects: [
    {
      path: 'src/injects/analytics.ts',
      target: { route: '/foo', locale: 'zh', appendTo: 'head' },
      method: {
        scriptTagAttrs: { id: 'analytics' },
      },
    },
    {
      path: 'src/injects/raw.html',
      method: { bundle: false },
    },
  ],
  vite: {
    resolve: {
      alias: {
        '@': '/src',
      },
    },
  },
})
```

`setup` is optional. When configured, the file must export a named `setup`
function compatible with the vite-ssg setup callback.

## Routes

Plevuti passes clean route paths to vite-ssg and lets vite-ssg produce HTML
filenames.

- `nested` without locale: `/`, `/foo`, `/foo/bar`
- `nested` with `zh`: `/zh`, `/zh/foo`, `/zh/foo/bar`
- `flat` without locale: `/`, `/foo`, `/foo-bar`
- `flat` with `zh`: `/index-zh`, `/foo-zh`, `/foo-bar-zh`

Example vite-ssg output:

- `/foo/bar` -> `/foo/bar/index.html`
- `/foo-bar-zh` -> `/foo-bar-zh.html`

## CLI

```bash
plevuti dev
plevuti build
```

`variant` is optional. If configured, `variant.current` is the only active variant
for a dev or build run, and `import.meta.env.VITE_PLEVUTI_VARIANT` is injected.
If omitted, there is no Variant dimension and no variant env value.

## Prototype Notes

- Plevuti generates a minimal HTML template; modify document head with plugins,
  `@unhead/vue`, or `injects`.
- `route.hidden` and `locale.hidden` filter rendered route candidates before dev
  and build.
- `route.stub` is reserved for a future release and has no runtime effect in v1.
