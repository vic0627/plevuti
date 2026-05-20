import type { InlineConfig, PluginOption } from 'vite'
import type { OutputOptions as RolldownOutputOptions } from 'rolldown'
import type { ViteSSGContext } from 'vite-ssg'

type Path = string

type Locale = string

type Variant = string

type RouteMode = 'nested' | 'flat'

type SetupFunction = (context: ViteSSGContext<true>) => Promise<void> | void

interface RouteHiddenRule {
  route: Path | RegExp | (Path | RegExp)[]
  locale?: Locale | Locale[]
  variant?: Variant | Variant[]
}

interface RouteOption {
  /** @default 'nested' */
  mode?: RouteMode
  /** @default 'src/pages' */
  source?: string
  hidden?: RouteHiddenRule | RouteHiddenRule[]
  /**
   * Reserved for a future release. No runtime effect in v1.
   * @default true
   */
  stub?: boolean | 'dev' | 'prod'
}

interface LocaleHiddenRule {
  locale: Locale | Locale[]
  variant?: Variant | Variant[]
}

interface LocaleOption {
  /** @default 'src/i18n' */
  source?: string
  defaultLocale?: Locale
  hidden?: LocaleHiddenRule | LocaleHiddenRule[]
}

interface VariantBase {
  name: Variant
  /**
   * Vite and vue-router base path for this variant.
   * Must start and end with `/` when provided.
   * @default '/'
   */
  base?: string
}

interface VariantOption {
  current: Variant
  /**
   * At least one variant base is required when variant is configured.
   */
  bases: VariantBase[]
}

type TemplateAppendTarget = 'head' | 'body' | `pre-${'head' | 'body'}`

interface InjectMethod {
  /**
   * If true, code is bundled via Rolldown and wrapped with a script tag before injection.
   * If false, the file is read and injected as-is, and all other method fields are ignored.
   * @default true
   */
  bundle?: boolean
  scriptTagAttrs?: Record<string, undefined | null | string>
  outputOptions?: RolldownOutputOptions
}

interface InjectTarget {
  route?: Path | Path[]
  locale?: Locale | Locale[]
  variant?: Variant | Variant[]
  /** @default 'head' */
  appendTo?: TemplateAppendTarget
}

interface InjectOption {
  path: string
  target?: Path | Path[] | InjectTarget
  method?: InjectMethod
}

interface UserConfig {
  route?: RouteMode | RouteOption
  locale?: LocaleOption
  variant?: VariantOption
  /**
   * Optional user setup file. The file must export a named `setup` function.
   */
  setup?: string
  injects?: InjectOption | InjectOption[]
  vite?: InlineConfig
}

export type {
  InjectMethod,
  InjectOption,
  InjectTarget,
  Locale,
  LocaleHiddenRule,
  LocaleOption,
  Path,
  PluginOption,
  RouteHiddenRule,
  RouteMode,
  RouteOption,
  SetupFunction,
  TemplateAppendTarget,
  UserConfig,
  Variant,
  VariantBase,
  VariantOption,
}
