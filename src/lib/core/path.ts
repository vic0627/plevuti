import { readdir } from 'node:fs/promises'
import path from 'node:path'

const VALID_SEGMENT_RE: RegExp = /^[A-Za-z][A-Za-z0-9_]*$/

interface ScanPathsOptions {
  root: string
  source: string
}

const toPosix = (value: string): string => value.split(path.sep).join('/')

const isValidSegment = (segment: string): boolean => VALID_SEGMENT_RE.test(segment)

const scanDirectory = async (directory: string): Promise<string[]> => {
  try {
    const entries = await readdir(directory, { withFileTypes: true })
    const files = entries
      .filter((entry) => entry.isFile())
      .map((entry) => path.join(directory, entry.name))
    const nested = await Promise.all(
      entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => scanDirectory(path.join(directory, entry.name))),
    )
    return [...files, ...nested.flat()]
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return []
    }
    throw error
  }
}

const fileToPath = (file: string, sourceDirectory: string): string | undefined => {
  if (path.basename(file) !== 'index.vue') {
    return undefined
  }

  const relativeDirectory = path.relative(sourceDirectory, path.dirname(file))
  if (!relativeDirectory) {
    return '/'
  }

  const segments = toPosix(relativeDirectory).split('/')
  if (!segments.every((segment) => isValidSegment(segment))) {
    return undefined
  }

  return `/${segments.join('/')}`
}

const scanPaths = async ({ root, source }: ScanPathsOptions): Promise<string[]> => {
  const sourceDirectory = path.resolve(root, source)
  const files = await scanDirectory(sourceDirectory)
  return files
    .map((file) => fileToPath(file, sourceDirectory))
    .filter((routePath): routePath is string => Boolean(routePath))
    .toSorted((left, right) => left.localeCompare(right))
}

export { VALID_SEGMENT_RE, isValidSegment, scanPaths, type ScanPathsOptions }
