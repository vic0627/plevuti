import { describe, expect, test } from 'vitest'
import { applyHiddenRules } from '../../src/lib/core/hidden.js'
import type { RenderedRoute } from '../../src/lib/core/render-routes.js'

describe('applyHiddenRules', () => {
  const routes: RenderedRoute[] = [
    { path: '/', locale: 'zh', routePath: '/zh' },
    { path: '/foo', locale: 'zh', routePath: '/zh/foo' },
    { path: '/foo/bar', locale: 'en', routePath: '/en/foo/bar' },
  ]

  test('hides exact paths and locale matches', () => {
    expect(applyHiddenRules(routes, { routeHidden: [{ route: '/foo' }] })).toEqual([
      routes[0],
      routes[2],
    ])
    expect(applyHiddenRules(routes, { localeHidden: [{ locale: 'zh' }] })).toEqual([routes[2]])
  })

  test('uses all specified constraints and ignores variant constraints when absent', () => {
    expect(applyHiddenRules(routes, { routeHidden: [{ route: /^\/foo/, locale: 'zh' }] })).toEqual([
      routes[0],
      routes[2],
    ])
    expect(applyHiddenRules(routes, { routeHidden: [{ route: '/foo', variant: 'a' }] })).toEqual(
      routes,
    )
  })
})
