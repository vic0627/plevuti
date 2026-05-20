import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtempSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { scanLocales } from '../../src/lib/core/locale.js'
import { scanPaths } from '../../src/lib/core/path.js'

const makeTempRoot = (): string => mkdtempSync(join(tmpdir(), 'plevuti-'))

const touch = async (path: string): Promise<void> => {
  await mkdir(join(path, '..'), { recursive: true })
  await writeFile(path, '')
}

describe('path and locale scanners', () => {
  test('scans valid page paths and ignores invalid branches', async () => {
    const root = makeTempRoot()
    await touch(join(root, 'src/pages/index.vue'))
    await touch(join(root, 'src/pages/foo/index.vue'))
    await touch(join(root, 'src/pages/foo/bar/index.vue'))
    await touch(join(root, 'src/pages/_draft/index.vue'))
    await touch(join(root, 'src/pages/123abc/index.vue'))
    await touch(join(root, 'src/pages/foo-bad/index.vue'))

    await expect(scanPaths({ root, source: 'src/pages' })).resolves.toEqual([
      '/',
      '/foo',
      '/foo/bar',
    ])
  })

  test('scans valid locales and rejects invalid locale names', async () => {
    const root = makeTempRoot()
    await touch(join(root, 'src/i18n/zh.json'))
    await touch(join(root, 'src/i18n/en.json'))
    await touch(join(root, 'src/i18n/readme.txt'))

    await expect(scanLocales({ root, source: 'src/i18n' })).resolves.toEqual(['en', 'zh'])

    await touch(join(root, 'src/i18n/zh-TW.json'))
    await expect(scanLocales({ root, source: 'src/i18n' })).rejects.toThrow(/invalid locale/i)
  })
})
