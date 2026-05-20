import type { Locale, Path, RouteMode, Variant } from '~/types.js'

interface RenderRoutesInput {
  paths: Path[]
  locales: Locale[]
  mode: RouteMode
  variant?: Variant
}

interface RenderedRoute {
  path: Path
  locale?: Locale
  variant?: Variant
  routePath: string
}

const trimPath = (routePath: string): string => routePath.replaceAll(/^\/|\/$/g, '')

const nestedRoutePath = (logicalPath: Path, locale?: Locale): string => {
  const segments = [locale, trimPath(logicalPath)].filter(Boolean)
  return segments.length === 0 ? '/' : `/${segments.join('/')}`
}

const flatBase = (logicalPath: Path): string => {
  const trimmed = trimPath(logicalPath)
  return trimmed ? trimmed.replaceAll('/', '-') : 'index'
}

const flatRoutePath = (logicalPath: Path, locale?: Locale): string => {
  const base = flatBase(logicalPath)
  if (locale) {
    return `/${base}-${locale}`
  }
  return logicalPath === '/' ? '/' : `/${base}`
}

const renderRoutePath = (logicalPath: Path, mode: RouteMode, locale?: Locale): string =>
  mode === 'nested' ? nestedRoutePath(logicalPath, locale) : flatRoutePath(logicalPath, locale)

const renderRoutes = ({ paths, locales, mode, variant }: RenderRoutesInput): RenderedRoute[] => {
  const sortedPaths = paths.toSorted((left, right) => left.localeCompare(right))
  const sortedLocales = locales.toSorted((left, right) => left.localeCompare(right))
  const localeSet = sortedLocales.length > 0 ? sortedLocales : [undefined]

  return sortedPaths.flatMap((logicalPath) =>
    localeSet.map((locale) => ({
      locale,
      path: logicalPath,
      routePath: renderRoutePath(logicalPath, mode, locale),
      variant,
    })),
  )
}

export { renderRoutes, type RenderedRoute, type RenderRoutesInput }
