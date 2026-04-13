const isArray = (value: unknown): value is unknown[] => Array.isArray(value)

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null

const isPlainObject = <PlainObject extends Record<string, any>>(
  value: unknown,
): value is PlainObject => isObject(value) && !isArray(value)

const isString = (value: unknown): value is string => typeof value === 'string'

const isNumber = (value: unknown): value is number => typeof value === 'number'

const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean'

const isFunction = (value: unknown): value is (...args: unknown[]) => unknown =>
  typeof value === 'function'

const isUndefined = (value: unknown): value is undefined => value === undefined

const isNull = (value: unknown): value is null => value === null

const isFalsy = (value: unknown): value is false | 0 | '' | null | undefined => !value

export {
  isArray,
  isObject,
  isPlainObject,
  isString,
  isNumber,
  isBoolean,
  isFunction,
  isUndefined,
  isNull,
  isFalsy,
}
