import path from 'node:path'
import { access } from 'node:fs/promises'
import type { InlineConfig } from 'vite'
import type { UserConfig } from '~/types.js'
import { applyHiddenRules } from '~/core/hidden.js'
import { scanLocales } from '~/core/locale.js'
import { scanPaths } from '~/core/path.js'
import { renderRoutes, type RenderedRoute } from '~/core/render-routes.js'
import { resolveActiveVariant, type ActiveVariant } from '~/core/variant.js'
import { injectOptionResolver, type ResolvedInjectOption } from './options/inject.js'
import { localeOptionResolver, type ResolvedLocaleOption } from './options/locale.js'
import { routeOptionResolver, type ResolvedRouteOption } from './options/route.js'

interface ResolvedPlevutiConfig {
  root: string
  appPath: string
  setupPath?: string
  route: ResolvedRouteOption
  locale: ResolvedLocaleOption
  activeVariant?: ActiveVariant
  paths: string[]
  locales: string[]
  renderedRoutes: RenderedRoute[]
  injects: ResolvedInjectOption[]
  vite: InlineConfig
}

const fileExists = async (filePath: string): Promise<boolean> => {
  try {
    await access(filePath)
    return true
  } catch {
    return false
  }
}

const assertFile = async (filePath: string, label: string): Promise<void> => {
  if (!(await fileExists(filePath))) {
    throw new Error(`Missing ${label}: ${filePath}`)
  }
}

const resolvePlevutiConfig = async (
  userConfig: UserConfig = {},
  cwd: string = process.cwd(),
): Promise<ResolvedPlevutiConfig> => {
  const vite = userConfig.vite ?? {}
  const root = path.resolve(cwd, vite.root ? String(vite.root) : '.')
  const route = routeOptionResolver(userConfig.route)
  const locale = localeOptionResolver(userConfig.locale)
  const activeVariant = resolveActiveVariant(userConfig.variant)
  const appPath = path.resolve(root, 'src/App.vue')
  const setupPath = userConfig.setup ? path.resolve(root, userConfig.setup) : undefined

  await assertFile(appPath, 'src/App.vue')
  if (setupPath) {
    await assertFile(setupPath, 'setup file')
  }

  const [paths, locales] = await Promise.all([
    scanPaths({ root, source: route.source }),
    scanLocales({ root, source: locale.source }),
  ])
  const defaultLocale = locale.defaultLocale ?? locales[0]
  const renderedRoutes = applyHiddenRules(
    renderRoutes({
      locales,
      mode: route.mode,
      paths,
      variant: activeVariant?.name,
    }),
    {
      localeHidden: locale.hidden,
      routeHidden: route.hidden,
    },
  )

  return {
    activeVariant,
    appPath,
    injects: injectOptionResolver(userConfig.injects),
    locale: { ...locale, defaultLocale },
    locales,
    paths,
    renderedRoutes,
    root,
    route,
    setupPath,
    vite,
  }
}

export { resolvePlevutiConfig, type ResolvedPlevutiConfig }
