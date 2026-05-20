import type { Locale, LocaleHiddenRule, LocaleOption, Variant } from '~/types.js'
import { isArray, isPlainObject } from '~/utils.js'

interface ResolvedLocaleOption {
  source: string
  defaultLocale?: Locale
  hidden: LocaleHiddenRule[]
}

const normalizeLocaleHidden = (hidden: LocaleOption['hidden']): LocaleHiddenRule[] => {
  if (isPlainObject<LocaleHiddenRule>(hidden)) {
    return [hidden]
  }
  if (isArray(hidden)) {
    return hidden as LocaleHiddenRule[]
  }
  return []
}

const localeOptionResolver = (option?: LocaleOption): ResolvedLocaleOption => {
  const resolved: ResolvedLocaleOption = {
    defaultLocale: undefined,
    hidden: [],
    source: 'src/i18n',
  }

  if (isPlainObject<LocaleOption>(option)) {
    resolved.source = option.source || 'src/i18n'
    resolved.defaultLocale = option.defaultLocale
    resolved.hidden = normalizeLocaleHidden(option.hidden)
  }

  return resolved
}

export {
  localeOptionResolver,
  type Locale,
  type LocaleHiddenRule,
  type LocaleOption,
  type ResolvedLocaleOption,
  type Variant,
}
