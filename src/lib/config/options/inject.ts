import type {
  InjectMethod,
  InjectOption,
  InjectTarget,
  Locale,
  Path,
  TemplateAppendTarget,
  Variant,
} from '~/types.js'
import { isArray, isPlainObject, isString } from '~/utils.js'

interface ResolvedInjectTarget {
  route?: Path[]
  locale?: Locale[]
  variant?: Variant[]
  appendTo: TemplateAppendTarget
}

interface ResolvedInjectMethod {
  bundle: boolean
  scriptTagAttrs?: Record<string, undefined | null | string>
  outputOptions?: InjectMethod['outputOptions']
}

interface ResolvedInjectOption {
  path: string
  target: ResolvedInjectTarget
  method: ResolvedInjectMethod
}

const toStringArray = <Value extends string>(
  value: Value | Value[] | undefined,
): Value[] | undefined => {
  if (isString(value)) {
    return [value as Value]
  }
  if (isArray(value)) {
    return value as Value[]
  }
  return undefined
}

const normalizeTarget = (target: InjectOption['target']): ResolvedInjectTarget => {
  if (isString(target) || isArray(target)) {
    return { appendTo: 'head', route: toStringArray(target as Path | Path[]) }
  }

  if (isPlainObject<InjectTarget>(target)) {
    return {
      appendTo: target.appendTo ?? 'head',
      locale: toStringArray(target.locale),
      route: toStringArray(target.route),
      variant: toStringArray(target.variant),
    }
  }

  return { appendTo: 'head' }
}

const normalizeMethod = (method?: InjectMethod): ResolvedInjectMethod => ({
  bundle: method?.bundle ?? true,
  outputOptions: method?.outputOptions,
  scriptTagAttrs: method?.scriptTagAttrs,
})

const injectOptionResolver = (option?: InjectOption | InjectOption[]): ResolvedInjectOption[] => {
  if (!option) {
    return []
  }
  const options = isArray(option) ? (option as InjectOption[]) : [option]
  return options.map((inject) => ({
    method: normalizeMethod(inject.method),
    path: inject.path,
    target: normalizeTarget(inject.target),
  }))
}

export {
  injectOptionResolver,
  type InjectMethod,
  type InjectOption,
  type InjectTarget,
  type ResolvedInjectMethod,
  type ResolvedInjectOption,
  type ResolvedInjectTarget,
  type TemplateAppendTarget,
}
