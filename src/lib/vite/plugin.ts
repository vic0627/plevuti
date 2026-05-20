import path from 'node:path'
import type { PluginOption, UserConfig as ViteUserConfig } from 'vite'
import {
  applyHtmlInjects,
  matchesInjectTarget,
  resolveInjectContent,
  type HtmlInject,
} from '~/core/inject.js'
import { resolvePlevutiConfig, type ResolvedPlevutiConfig } from '~/config/resolver.js'
import {
  VIRTUAL_APP_ID,
  VIRTUAL_I18N_ID,
  VIRTUAL_ROUTES_ID,
  VIRTUAL_VARIANT_ID,
  generateAppEntry,
  generateI18nModule,
  generateRoutesModule,
  minimalHtmlTemplate,
} from './virtual.js'
import type { UserConfig } from '~/types.js'
import type { RenderedRoute } from '~/core/render-routes.js'

const resolvedVirtualId = (id: string): string => `\0${id}`

const normalizeVirtualId = (id: string): string =>
  id.startsWith('/@id/') ? id.slice('/@id/'.length) : id

const componentPathFor = (root: string, source: string, logicalPath: string): string => {
  const relative = logicalPath === '/' ? 'index.vue' : `${logicalPath.slice(1)}/index.vue`
  return path.resolve(root, source, relative)
}

const localePathFor = (root: string, source: string, locale: string): string =>
  path.resolve(root, source, `${locale}.json`)

const activeBase = (resolved: ResolvedPlevutiConfig): string =>
  resolved.activeVariant?.base ??
  (typeof resolved.vite.base === 'string' ? resolved.vite.base : '/')

const matchingRouteForUrl = (routes: RenderedRoute[], url?: string): RenderedRoute | undefined => {
  const pathname = (url ?? '/').split('?')[0] || '/'
  return (
    routes.find((route) => route.routePath === pathname) ??
    routes.find((route) => route.routePath === '/')
  )
}

const htmlInjectsForRoute = async (
  resolved: ResolvedPlevutiConfig,
  route: RenderedRoute,
): Promise<HtmlInject[]> => {
  const injects: HtmlInject[] = []
  for (const inject of resolved.injects) {
    if (matchesInjectTarget(route, inject.target)) {
      injects.push({
        appendTo: inject.target.appendTo,
        content: await resolveInjectContent(resolved.root, inject),
      })
    }
  }
  return injects
}

const plevuti = (userConfig: UserConfig = {}): PluginOption => {
  let resolved: ResolvedPlevutiConfig | undefined

  const ensureResolved = async (): Promise<ResolvedPlevutiConfig> => {
    if (!resolved) {
      resolved = await resolvePlevutiConfig(userConfig)
    }
    return resolved
  }

  return {
    name: 'plevuti',
    async config(): Promise<ViteUserConfig> {
      const current = await ensureResolved()
      return {
        ...current.vite,
        base: activeBase(current),
        define: {
          ...current.vite.define,
          ...(current.activeVariant
            ? {
                'import.meta.env.VITE_PLEVUTI_VARIANT': JSON.stringify(current.activeVariant.name),
              }
            : {}),
        },
      }
    },
    configureServer(server): void {
      server.middlewares.use(async (request, response, next) => {
        if (!request.url || request.url.includes('.') || request.url.startsWith('/@')) {
          next()
          return
        }
        const current = await ensureResolved()
        const route = matchingRouteForUrl(current.renderedRoutes, request.url)
        if (!route) {
          next()
          return
        }
        const html = await server.transformIndexHtml(request.url, minimalHtmlTemplate())
        response.setHeader('Content-Type', 'text/html')
        response.end(html)
      })
    },
    resolveId(id): string | undefined {
      const normalized = normalizeVirtualId(id)
      if (
        [VIRTUAL_APP_ID, VIRTUAL_ROUTES_ID, VIRTUAL_I18N_ID, VIRTUAL_VARIANT_ID].includes(
          normalized,
        )
      ) {
        return resolvedVirtualId(normalized)
      }
      return undefined
    },
    async load(id): Promise<string | undefined> {
      const virtualId = id.startsWith('\0') ? id.slice(1) : normalizeVirtualId(id)
      const current = await ensureResolved()
      if (virtualId === VIRTUAL_APP_ID) {
        return generateAppEntry({
          appPath: current.appPath,
          i18nModuleId: VIRTUAL_I18N_ID,
          routesModuleId: VIRTUAL_ROUTES_ID,
          setupPath: current.setupPath,
        })
      }
      if (virtualId === VIRTUAL_ROUTES_ID) {
        const componentByPath = new Map(
          current.paths.map((logicalPath) => [
            logicalPath,
            componentPathFor(current.root, current.route.source, logicalPath),
          ]),
        )
        return generateRoutesModule(current.renderedRoutes, componentByPath, activeBase(current))
      }
      if (virtualId === VIRTUAL_I18N_ID) {
        const localeFileByName = new Map(
          current.locales.map((locale) => [
            locale,
            localePathFor(current.root, current.locale.source, locale),
          ]),
        )
        return generateI18nModule(current.locales, localeFileByName, current.locale.defaultLocale)
      }
      if (virtualId === VIRTUAL_VARIANT_ID) {
        return `export const variant = ${
          current.activeVariant ? JSON.stringify(current.activeVariant) : 'undefined'
        }\n`
      }
      return undefined
    },
    async transformIndexHtml(html, context): Promise<string> {
      const current = await ensureResolved()
      const route = matchingRouteForUrl(current.renderedRoutes, context.path)
      if (!route) {
        return html
      }
      return applyHtmlInjects(html, await htmlInjectsForRoute(current, route))
    },
  }
}

export { plevuti }
