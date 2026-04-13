import type { Locale, Route, RouteMode, Variant } from '~/types.js'
import { isArray, isPlainObject, isString } from '~/utils.js'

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
   * If set to "dev", the route will be stubbed only in development.
   * If set to "prod", the route will be stubbed only in production.
   * @default true
   */
  stub?: boolean | 'dev' | 'prod'
}

interface ResolvedRouteOption {
  mode: RouteMode
  source: string
  hidden: RouteHiddenRule[]
  stub: boolean | 'dev' | 'prod'
}

const routeOptionResolver = (option?: RouteMode | RouteOption): ResolvedRouteOption => {
  const resolved: ResolvedRouteOption = {
    hidden: [],
    mode: 'tree',
    source: 'src/pages',
    stub: true,
  }

  if (isString(option)) {
    resolved.mode = option as RouteMode
  } else if (isPlainObject<RouteOption>(option)) {
    resolved.mode = option.mode || 'tree'
    resolved.source = option.source || 'src/pages'
    resolved.stub = option.stub || true
    if (isPlainObject<RouteHiddenRule>(option.hidden)) {
      resolved.hidden.push(option.hidden)
    } else if (isArray(option.hidden)) {
      resolved.hidden.push(...option.hidden)
    }
  }

  return resolved
}

export { routeOptionResolver, type RouteHiddenRule, type RouteOption, type ResolvedRouteOption }
