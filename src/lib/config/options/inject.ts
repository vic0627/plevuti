import type { Locale, Route, Variant } from '~/types.js'
import type { OutputOptions as RolldownOutputOptions } from 'rolldown'

type TemplateAppendTarget = 'head' | 'body' | `pre-${'head' | 'body'}`

interface InjectMethod {
  /**
   * If true, code will be bundled via rolldown and wrap with script tag before injection.
   * if false, code will remain unprocessed.
   * @default true
   */
  bundle?: boolean
  scriptTagAttrs?: Record<string, undefined | null | string>
  outputOptions?: RolldownOutputOptions
}

interface InjectTarget {
  route?: Route | Route[]
  locale?: Locale | Locale[]
  variant?: Variant | Variant[]
  /**
   * @default 'head'
   */
  appendTo?: TemplateAppendTarget
}

interface InjectOption {
  path: string
  /**
   * If not provided,
   */
  target?: Route | Route[] | InjectTarget
  method?: InjectMethod
}
