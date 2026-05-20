import { describe, expect, test } from 'vitest'
import { generateAppEntry, minimalHtmlTemplate } from '../../src/lib/vite/virtual.js'

describe('generated app', () => {
  test('generates the fixed html template', () => {
    expect(minimalHtmlTemplate()).toBe(
      '<!doctype html><html><head></head><body><div id="app"></div><script type="module" src="/@id/virtual:plevuti/app"></script></body></html>',
    )
  })

  test('generates setup import only when configured', () => {
    expect(
      generateAppEntry({
        appPath: '/project/src/App.vue',
        routesModuleId: 'virtual:plevuti/routes',
        i18nModuleId: 'virtual:plevuti/i18n',
        setupPath: '/project/src/setup.ts',
      }),
    ).toContain("import { setup as userSetup } from '/project/src/setup.ts'")
  })
})
