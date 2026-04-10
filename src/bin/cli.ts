import { hello } from '~/hello.js'

/** Skip `node` binary and this script path; remaining argv are user args. */
const USER_ARG_START = 2
const userArgs = process.argv.slice(USER_ARG_START)
const name = userArgs[0] ?? 'world'
console.log(hello(name))
