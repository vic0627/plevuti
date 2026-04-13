import type { Locale, Variant } from '~/types.js'
import { isArray, isPlainObject } from '~/utils.js'

interface LocaleHiddenRule {
  locale: Locale | Locale[]
  variant?: Variant | Variant[]
}

interface LocaleOption {
  /** @default 'src/locales' */
  source?: string
  defaultLocale?: Locale
  hidden?: LocaleHiddenRule | LocaleHiddenRule[]
  customDetector?: string
}

interface ResolvedLocaleOption {
  source: string
  defaultLocale?: Locale
  hidden: LocaleHiddenRule[]
  customDetector?: string
}

const localeOptionResolver = (option?: LocaleOption): ResolvedLocaleOption => {
  const resolved: ResolvedLocaleOption = {
    customDetector: undefined,
    defaultLocale: undefined,
    hidden: [],
    source: 'src/locales',
  }

  if (isPlainObject<LocaleOption>(option)) {
    resolved.source = option.source || 'src/locales'
    resolved.defaultLocale = option.defaultLocale || 'en'
    resolved.customDetector = option.customDetector
    if (isPlainObject<LocaleHiddenRule>(option.hidden)) {
      resolved.hidden.push(option.hidden)
    } else if (isArray(option.hidden)) {
      resolved.hidden.push(...option.hidden)
    }
  }

  return resolved
}

export { localeOptionResolver, type LocaleHiddenRule, type LocaleOption, type ResolvedLocaleOption }
