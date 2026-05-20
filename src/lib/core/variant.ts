import type { VariantOption } from '~/types.js'
import { variantOptionResolver, type ResolvedVariantOption } from '~/config/options/variant.js'

interface ActiveVariant {
  name: string
  base: string
}

const resolveActiveVariant = (option?: VariantOption): ActiveVariant | undefined => {
  const resolved = variantOptionResolver(option)
  if (!resolved) {
    return undefined
  }
  const activeBase = resolved.bases.find((base) => base.name === resolved.current)
  if (!activeBase) {
    throw new Error(`Invalid current variant "${resolved.current}".`)
  }
  return {
    base: activeBase.base,
    name: activeBase.name,
  }
}

export { resolveActiveVariant, type ActiveVariant, type ResolvedVariantOption }
