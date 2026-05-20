import { describe, expect, test } from 'vitest'
import { injectOptionResolver } from '../../src/lib/config/options/inject.js'
import { localeOptionResolver } from '../../src/lib/config/options/locale.js'
import { routeOptionResolver } from '../../src/lib/config/options/route.js'
import { variantOptionResolver } from '../../src/lib/config/options/variant.js'

describe('config option resolvers', () => {
  test('resolves route defaults', () => {
    expect(routeOptionResolver()).toMatchObject({
      hidden: [],
      mode: 'nested',
      source: 'src/pages',
      stub: true,
    })
  })

  test('resolves locale defaults', () => {
    expect(localeOptionResolver()).toMatchObject({
      hidden: [],
      source: 'src/i18n',
    })
  })

  test('resolves omitted variant as no active variant', () => {
    expect(variantOptionResolver()).toBeUndefined()
  })

  test('validates configured variant current and base', () => {
    expect(variantOptionResolver({ current: 'a', bases: [{ name: 'a', base: '/a/' }] })).toEqual({
      current: 'a',
      bases: [{ name: 'a', base: '/a/' }],
    })
    expect(() => variantOptionResolver({ current: 'b', bases: [{ name: 'a' }] })).toThrow(
      /current variant/i,
    )
    expect(() =>
      variantOptionResolver({ current: 'a', bases: [{ name: 'a', base: 'a/' }] }),
    ).toThrow(/base/i)
  })

  test('normalizes inject options', () => {
    expect(injectOptionResolver({ path: 'src/inject.ts', target: '/foo' })).toEqual([
      {
        path: 'src/inject.ts',
        target: { appendTo: 'head', route: ['/foo'] },
        method: { bundle: true },
      },
    ])
  })
})
