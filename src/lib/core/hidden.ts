import type { LocaleHiddenRule, RouteHiddenRule } from '~/types.js'
import type { RenderedRoute } from './render-routes.js'

interface ApplyHiddenRulesOptions {
  routeHidden?: RouteHiddenRule[]
  localeHidden?: LocaleHiddenRule[]
}

const toArray = <Value>(value: Value | Value[] | undefined): Value[] =>
  value === undefined ? [] : Array.isArray(value) ? value : [value]

const matchesString = (
  actual: string | undefined,
  expected: string | string[] | undefined,
): boolean => {
  const expectedValues = toArray(expected)
  return expectedValues.length === 0 || (actual !== undefined && expectedValues.includes(actual))
}

const matchesVariant = (
  actual: string | undefined,
  expected: string | string[] | undefined,
): boolean => {
  const expectedValues = toArray(expected)
  if (expectedValues.length === 0) {
    return true
  }
  return actual !== undefined && expectedValues.includes(actual)
}

const matchesPath = (actual: string, expected: RouteHiddenRule['route']): boolean =>
  toArray(expected).some((matcher) =>
    matcher instanceof RegExp ? matcher.test(actual) : matcher === actual,
  )

const isRouteHidden = (route: RenderedRoute, rules: RouteHiddenRule[] = []): boolean =>
  rules.some(
    (rule) =>
      matchesPath(route.path, rule.route) &&
      matchesString(route.locale, rule.locale) &&
      matchesVariant(route.variant, rule.variant),
  )

const isLocaleHidden = (route: RenderedRoute, rules: LocaleHiddenRule[] = []): boolean =>
  rules.some(
    (rule) =>
      matchesString(route.locale, rule.locale) && matchesVariant(route.variant, rule.variant),
  )

const applyHiddenRules = (
  routes: RenderedRoute[],
  { localeHidden = [], routeHidden = [] }: ApplyHiddenRulesOptions,
): RenderedRoute[] =>
  routes.filter(
    (route) => !isRouteHidden(route, routeHidden) && !isLocaleHidden(route, localeHidden),
  )

export { applyHiddenRules, type ApplyHiddenRulesOptions }
