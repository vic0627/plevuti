import type { PluginOption } from 'vite'
import type { OutputOptions as RolldownOutputOptions } from 'rolldown'

type Route = string

type Locale = string

type Variant = string

type RouteMode = 'tree' | 'flat'

interface RouteHiddenRule {
  route: Route | RegExp | (Route | RegExp)[]
  locale?: Locale | Locale[]
  variant?: Variant | Variant[]
}

interface RouteOption {
  /** @default 'tree' */
  mode?: RouteMode
  /**  @default 'src/pages' */
  source?: string
  hidden?: RouteHiddenRule | RouteHiddenRule[]
  /**
   * If true, the route will be stubbed.
   * set to "dev" to stub only in development.
   * set to "prod" to stub only in production.
   * @default true
   */
  stub?: boolean | 'dev' | 'prod'
}

interface LocaleHiddenRule {
  locale: Locale | Locale[]
  variant?: Variant | Variant[]
}

interface LocaleOption {
  /** @default 'src/locales' */
  source: string
  defaultLocale: Locale
  hidden?: LocaleHiddenRule | LocaleHiddenRule[]
  customDetector?: string
}

interface VariantBase {
  name: Variant
  /**
   * The path of the base.
   * must start with and end with a slash `/`.
   */
  path?: string
}

interface VariantOption {
  current: Variant
  /**
   * At least one base is required.
   */
  bases: VariantBase[]
  hidden?: Variant | Variant[]
}

interface InjectionTarget {
  route?: Route | Route[]
  locale?: Locale | Locale[]
  variant?: Variant | Variant[]
}

type TemplateAppendTarget = 'head' | 'body' | `pre-${'head' | 'body'}`

interface TemplateInjectMethod {
  /**
   * If true, code will be bundled via rolldown and wrap with script tag before injection.
   * if false, code will remain unprocessed.
   * @default true
   */
  bundle?: boolean
  /**
   * @default 'head'
   */
  appendTo?: TemplateAppendTarget
  scriptTagAttrs?: Record<string, undefined | null | string>
  outputOptions?: RolldownOutputOptions
}

interface TemplateInjectOption {
  path: string
  /**
   * If not provided,
   */
  target?: Route | Route[] | InjectionTarget
  method?: TemplateInjectMethod
}

interface UserConfig {
  route?: RouteMode | RouteOption
  locale?: LocaleOption
  variant?: VariantOption
  injects?: TemplateInjectOption | TemplateInjectOption[]
  plugins?: PluginOption[]
  env?: Record<string, string>
}

export type { Route, Locale, Variant, RouteMode }
