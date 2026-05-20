import { readdir } from 'node:fs/promises'
import type { Dirent } from 'node:fs'
import path from 'node:path'
import { isValidSegment } from './path.js'

interface ScanLocalesOptions {
  root: string
  source: string
}

const scanLocales = async ({ root, source }: ScanLocalesOptions): Promise<string[]> => {
  const sourceDirectory = path.resolve(root, source)
  let entries: Dirent<string>[]
  try {
    entries = await readdir(sourceDirectory, { withFileTypes: true })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return []
    }
    throw error
  }

  const locales = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => path.basename(entry.name, '.json'))

  const invalid = locales.find((locale) => !isValidSegment(locale))
  if (invalid) {
    throw new Error(`Invalid locale filename "${invalid}.json".`)
  }

  return locales.toSorted((left, right) => left.localeCompare(right))
}

export { scanLocales, type ScanLocalesOptions }
