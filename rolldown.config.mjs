import { chmodSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'rolldown'
import { dts } from 'rolldown-plugin-dts'

const root = path.dirname(fileURLToPath(import.meta.url))
const EXECUTABLE_MODE = 0o755
const externalPackages = [
  'rolldown',
  'vite',
  'vite-ssg',
  'vite-ssg/node',
  'vue',
  'vue-i18n',
  'vue-router',
]

const isExternal = (id) =>
  id.startsWith('node:') || externalPackages.some((pkg) => id === pkg || id.startsWith(`${pkg}/`))

export default defineConfig({
  external: isExternal,
  resolve: {
    alias: {
      '~': path.join(root, 'src/lib'),
    },
  },
  experimental: {
    attachDebugInfo: 'none',
  },
  input: {
    index: path.join(root, 'src/index.ts'),
    'bin/plevuti': path.join(root, 'src/bin/cli.ts'),
  },
  plugins: [
    dts({
      cwd: root,
      tsconfig: path.join(root, 'tsconfig.json'),
      entry: ['src/**/*.ts', '!src/bin/**'],
    }),
    {
      name: 'plevuti-cli-executable',
      renderChunk(code, chunk) {
        if (chunk.name === 'bin/plevuti') {
          return { code: `#!/usr/bin/env node\n${code}` }
        }
      },
      writeBundle() {
        try {
          chmodSync(path.join(root, 'dist/bin/plevuti'), EXECUTABLE_MODE)
        } catch {
          // Windows or missing file
        }
      },
    },
  ],
  output: {
    dir: path.join(root, 'dist'),
    format: 'esm',
    preserveModules: true,
    preserveModulesRoot: path.join(root, 'src'),
    entryFileNames(chunk) {
      if (chunk.name === 'bin/plevuti') {
        return 'bin/plevuti'
      }
      return '[name].js'
    },
    chunkFileNames: '[name].js',
  },
})
