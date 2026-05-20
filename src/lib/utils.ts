const isArray = (value: unknown): value is unknown[] => Array.isArray(value)

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null

const isPlainObject = <PlainObject extends Record<string, any>>(
  value: unknown,
): value is PlainObject => isObject(value) && !isArray(value)

const isString = (value: unknown): value is string => typeof value === 'string'

export { isArray, isObject, isPlainObject, isString }
