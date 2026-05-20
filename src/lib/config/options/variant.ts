import type { Variant, VariantBase, VariantOption } from '~/types.js'
import { isPlainObject } from '~/utils.js'

interface ResolvedVariantOption {
  current: Variant
  bases: Required<VariantBase>[]
}

const normalizeBase = (base?: string): string => base ?? '/'

const assertBase = (base: string, variant: string): void => {
  if (!base.startsWith('/') || !base.endsWith('/')) {
    throw new Error(`Invalid base for variant "${variant}": base must start and end with "/".`)
  }
}

const variantOptionResolver = (option?: VariantOption): ResolvedVariantOption | undefined => {
  if (!isPlainObject<VariantOption>(option)) {
    return undefined
  }

  const bases = option.bases.map((base) => {
    const resolvedBase = normalizeBase(base.base)
    assertBase(resolvedBase, base.name)
    return { base: resolvedBase, name: base.name }
  })

  if (!bases.some((base) => base.name === option.current)) {
    throw new Error(
      `Invalid current variant "${option.current}": current variant must exist in bases.`,
    )
  }

  return {
    bases,
    current: option.current,
  }
}

export {
  variantOptionResolver,
  type ResolvedVariantOption,
  type Variant,
  type VariantBase,
  type VariantOption,
}
