import type { RenderedRoute } from '~/core/render-routes.js'

const VIRTUAL_APP_ID = 'virtual:plevuti/app'
const VIRTUAL_ROUTES_ID = 'virtual:plevuti/routes'
const VIRTUAL_I18N_ID = 'virtual:plevuti/i18n'
const VIRTUAL_VARIANT_ID = 'virtual:plevuti/variant'

interface GenerateAppEntryOptions {
  appPath: string
  routesModuleId: string
  i18nModuleId: string
  setupPath?: string
}

const minimalHtmlTemplate = (): string =>
  '<!doctype html><html><head></head><body><div id="app"></div><script type="module" src="/@id/virtual:plevuti/app"></script></body></html>'

const generateAppEntry = ({
  appPath,
  i18nModuleId,
  routesModuleId,
  setupPath,
}: GenerateAppEntryOptions): string => {
  const setupImport = setupPath ? `import { setup as userSetup } from '${setupPath}'\n` : ''
  const setupCall = setupPath ? '  await userSetup?.(ctx)\n' : ''

  return [
    "import { ViteSSG } from 'vite-ssg'",
    `import App from '${appPath}'`,
    `import { routes, routerOptions } from '${routesModuleId}'`,
    `import { installI18n } from '${i18nModuleId}'`,
    setupImport.trimEnd(),
    '',
    'export const createApp = ViteSSG(App, routerOptions, async (ctx) => {',
    '  installI18n(ctx.app)',
    setupCall.trimEnd(),
    '})',
    '',
  ]
    .filter((line, index, lines) => line !== '' || lines[index - 1] !== '')
    .join('\n')
}

const generateRoutesModule = (
  routes: RenderedRoute[],
  componentByPath: Map<string, string>,
  base: string,
): string => {
  const imports = [...componentByPath.values()]
    .map((componentPath, index) => `import Page${index} from '${componentPath}'`)
    .join('\n')
  const indexByPath = new Map(
    [...componentByPath.keys()].map((logicalPath, index) => [logicalPath, index]),
  )
  const routeRecords = routes
    .map((route) => {
      const componentIndex = indexByPath.get(route.path)
      return `{ path: ${JSON.stringify(route.routePath)}, component: Page${componentIndex} }`
    })
    .join(',\n  ')

  return `${imports}
import { createWebHistory } from 'vue-router'

export const routes = [
  ${routeRecords}
]

export const routerOptions = {
  history: createWebHistory(${JSON.stringify(base)}),
  routes,
}
`
}

const generateI18nModule = (
  locales: string[],
  localeFileByName: Map<string, string>,
  defaultLocale?: string,
): string => {
  if (locales.length === 0) {
    return 'export const installI18n = () => {}\n'
  }

  const imports = locales
    .map((locale, index) => `import messages${index} from '${localeFileByName.get(locale)}'`)
    .join('\n')
  const messages = locales
    .map((locale, index) => `${JSON.stringify(locale)}: messages${index}`)
    .join(',\n  ')
  const resolvedDefault = defaultLocale ?? locales[0]

  return `${imports}
import { createI18n } from 'vue-i18n'

const i18n = createI18n({
  legacy: false,
  locale: ${JSON.stringify(resolvedDefault)},
  fallbackLocale: ${JSON.stringify(resolvedDefault)},
  messages: {
  ${messages}
  },
})

export const installI18n = (app) => {
  app.use(i18n)
}
`
}

export {
  VIRTUAL_APP_ID,
  VIRTUAL_I18N_ID,
  VIRTUAL_ROUTES_ID,
  VIRTUAL_VARIANT_ID,
  generateAppEntry,
  generateI18nModule,
  generateRoutesModule,
  minimalHtmlTemplate,
  type GenerateAppEntryOptions,
}
