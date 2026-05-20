import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtempSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import {
  applyHtmlInjects,
  matchesInjectTarget,
  resolveInjectContent,
} from '../../src/lib/core/inject.js'

const makeTempRoot = (): string => mkdtempSync(join(tmpdir(), 'plevuti-inject-'))

describe('inline script injection', () => {
  test('matches targets by path locale and optional variant', () => {
    expect(matchesInjectTarget({ path: '/foo', locale: 'zh' }, { route: ['/foo'] })).toBe(true)
    expect(
      matchesInjectTarget({ path: '/foo', locale: 'zh' }, { route: ['/foo'], locale: ['en'] }),
    ).toBe(false)
    expect(matchesInjectTarget({ path: '/foo', locale: 'zh' }, { variant: ['a'] })).toBe(false)
  })

  test('injects raw content exactly as-is', async () => {
    const root = makeTempRoot()
    await mkdir(join(root, 'src'), { recursive: true })
    await writeFile(join(root, 'src/raw.html'), '<script>window.raw = true</script>')

    await expect(
      resolveInjectContent(root, {
        path: 'src/raw.html',
        target: { appendTo: 'head' },
        method: { bundle: false, scriptTagAttrs: { id: 'ignored' } },
      }),
    ).resolves.toBe('<script>window.raw = true</script>')
  })

  test('applies insertion points in config order', () => {
    const html = '<!doctype html><html><head></head><body><div id="app"></div></body></html>'
    expect(
      applyHtmlInjects(html, [
        { appendTo: 'head', content: '<script>one</script>' },
        { appendTo: 'head', content: '<script>two</script>' },
        { appendTo: 'pre-body', content: '<script>three</script>' },
      ]),
    ).toBe(
      '<!doctype html><html><head><script>one</script><script>two</script></head><body><script>three</script><div id="app"></div></body></html>',
    )
  })
})
