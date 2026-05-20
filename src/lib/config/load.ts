import { pathToFileURL } from 'node:url'
import path from 'node:path'
import { loadConfigFromFile } from 'vite'
import type { UserConfig } from '~/types.js'

const loadPlevutiConfig = async (cwd: string = process.cwd()): Promise<UserConfig> => {
  const configFile = path.resolve(cwd, 'plevuti.config.ts')
  const loaded = await loadConfigFromFile({ command: 'build', mode: 'production' }, configFile, cwd)

  if (loaded?.config) {
    return loaded.config as UserConfig
  }

  try {
    const imported = await import(pathToFileURL(configFile).href)
    return (imported.default ?? imported.config ?? {}) as UserConfig
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ERR_MODULE_NOT_FOUND') {
      throw new Error(`Missing plevuti.config.ts at ${configFile}`, { cause: error })
    }
    throw error
  }
}

export { loadPlevutiConfig }
