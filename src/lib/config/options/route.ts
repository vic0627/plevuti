import type { Locale, Path, RouteHiddenRule, RouteMode, RouteOption, Variant } from '~/types.js'
import { isArray, isPlainObject, isString } from '~/utils.js'

interface ResolvedRouteOption {
  mode: RouteMode
  source: string
  hidden: RouteHiddenRule[]
  stub: boolean | 'dev' | 'prod'
}

const normalizeRouteHidden = (hidden: RouteOption['hidden']): RouteHiddenRule[] => {
  if (isPlainObject<RouteHiddenRule>(hidden)) {
    return [hidden]
  }
  if (isArray(hidden)) {
    return hidden as RouteHiddenRule[]
  }
  return []
}

const resolveRouteMode = (mode: unknown): RouteMode => {
  if (mode !== 'nested' && mode !== 'flat') {
    throw new Error(`Invalid route mode: ${String(mode)}`)
  }
  return mode
}

const routeOptionResolver = (option?: RouteMode | RouteOption): ResolvedRouteOption => {
  const resolved: ResolvedRouteOption = {
    hidden: [],
    mode: 'nested',
    source: 'src/pages',
    stub: true,
  }

  if (isString(option)) {
    resolved.mode = resolveRouteMode(option)
  } else if (isPlainObject<RouteOption>(option)) {
    resolved.mode = resolveRouteMode(option.mode ?? 'nested')
    resolved.source = option.source || 'src/pages'
    resolved.stub = option.stub ?? true
    resolved.hidden = normalizeRouteHidden(option.hidden)
  }

  return resolved
}

export {
  routeOptionResolver,
  type Locale,
  type Path,
  type ResolvedRouteOption,
  type RouteHiddenRule,
  type RouteOption,
  type Variant,
}
