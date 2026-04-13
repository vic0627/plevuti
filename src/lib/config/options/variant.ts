import { isArray, isPlainObject, isString } from '~/utils.js'
import type { Variant } from '~/types.js'

interface VariantBase {
  name: Variant
  /**
   * The path of the base.
   * must start with and end with a slash `/`.
   */
  path?: string
}

interface VariantOption {
  /**
   * The current variant.+
   */
  current: Variant
  /**
   * The variant bases. at least one base is required.
   */
  bases: VariantBase[]
  hidden?: Variant | Variant[]
}

interface ResolvedVariantOption {
  current: Variant
  bases: VariantBase[]
  hidden: Variant[]
}

const variantOptionResolver = (option?: VariantOption): ResolvedVariantOption => {
  const resolved: ResolvedVariantOption = {
    bases: [],
    current: '',
    hidden: [],
  }

  if (isPlainObject<VariantOption>(option)) {
    resolved.current = option.current
    resolved.bases = option.bases
    if (isString(option.hidden)) {
      resolved.hidden.push(option.hidden)
    } else if (isArray(option.hidden)) {
      resolved.hidden.push(...option.hidden)
    }
  }

  return resolved
}

export { variantOptionResolver, type VariantBase, type VariantOption, type ResolvedVariantOption }
