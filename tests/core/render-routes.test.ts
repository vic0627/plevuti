import { describe, expect, test } from 'vitest'
import { renderRoutes } from '../../src/lib/core/render-routes.js'

describe('renderRoutes', () => {
  const paths = ['/', '/foo', '/foo/bar']

  test('renders nested clean routes without locales', () => {
    expect(
      renderRoutes({ paths, locales: [], mode: 'nested' }).map((route) => route.routePath),
    ).toEqual(['/', '/foo', '/foo/bar'])
  })

  test('renders nested clean routes with locales', () => {
    expect(
      renderRoutes({ paths, locales: ['zh'], mode: 'nested' }).map((route) => route.routePath),
    ).toEqual(['/zh', '/zh/foo', '/zh/foo/bar'])
  })

  test('renders flat clean routes without locales', () => {
    expect(
      renderRoutes({ paths, locales: [], mode: 'flat' }).map((route) => route.routePath),
    ).toEqual(['/', '/foo', '/foo-bar'])
  })

  test('renders flat clean routes with locales', () => {
    expect(
      renderRoutes({ paths, locales: ['zh'], mode: 'flat' }).map((route) => route.routePath),
    ).toEqual(['/index-zh', '/foo-zh', '/foo-bar-zh'])
  })

  test('does not include html extensions in route paths', () => {
    expect(
      renderRoutes({ paths, locales: ['zh'], mode: 'flat' }).every(
        (route) => !route.routePath.endsWith('.html'),
      ),
    ).toBe(true)
  })
})
