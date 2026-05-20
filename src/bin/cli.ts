import { writeFile, rm, access } from 'node:fs/promises'
import path from 'node:path'
import { createServer, mergeConfig } from 'vite'
import { build as ssgBuild } from 'vite-ssg/node'
import { loadPlevutiConfig } from '~/config/load.js'
import { resolvePlevutiConfig } from '~/config/resolver.js'
import { applyHtmlInjects, matchesInjectTarget, resolveInjectContent } from '~/core/inject.js'
import { plevuti } from '~/vite/plugin.js'
import { minimalHtmlTemplate } from '~/vite/template.js'

const USER_ARG_START = 2

const fileExists = async (filePath: string): Promise<boolean> => {
  try {
    await access(filePath)
    return true
  } catch {
    return false
  }
}

const withGeneratedIndex = async <Result>(
  root: string,
  run: () => Promise<Result>,
): Promise<Result> => {
  const indexPath = path.join(root, 'index.html')
  const existed = await fileExists(indexPath)
  if (!existed) {
    await writeFile(indexPath, minimalHtmlTemplate(), 'utf8')
  }
  try {
    return await run()
  } finally {
    if (!existed) {
      await rm(indexPath, { force: true })
    }
  }
}

const runDev = async (): Promise<void> => {
  const config = await loadPlevutiConfig()
  const resolved = await resolvePlevutiConfig(config)
  await withGeneratedIndex(resolved.root, async () => {
    const server = await createServer(
      mergeConfig(config.vite ?? {}, {
        plugins: [plevuti(config)],
      }),
    )
    await server.listen()
    server.printUrls()
  })
}

const runBuild = async (): Promise<void> => {
  const config = await loadPlevutiConfig()
  const resolved = await resolvePlevutiConfig(config)
  await withGeneratedIndex(resolved.root, async () => {
    await ssgBuild(
      {
        dirStyle:
          config.route === 'flat' ||
          (typeof config.route === 'object' && config.route.mode === 'flat')
            ? 'flat'
            : 'nested',
        entry: 'virtual:plevuti/app',
        includedRoutes: () => resolved.renderedRoutes.map((route) => route.routePath),
        onPageRendered: async (route, html) => {
          const renderedRoute = resolved.renderedRoutes.find(
            (candidate) => candidate.routePath === route,
          )
          if (!renderedRoute) {
            return html
          }
          const injects = []
          for (const inject of resolved.injects) {
            if (matchesInjectTarget(renderedRoute, inject.target)) {
              injects.push({
                appendTo: inject.target.appendTo,
                content: await resolveInjectContent(resolved.root, inject),
              })
            }
          }
          return applyHtmlInjects(html, injects)
        },
      },
      mergeConfig(config.vite ?? {}, {
        plugins: [plevuti(config)],
        root: resolved.root,
      }),
    )
  })
}

const main = async (): Promise<void> => {
  const [command] = process.argv.slice(USER_ARG_START)
  if (command === 'dev') {
    await runDev()
    return
  }
  if (command === 'build') {
    await runBuild()
    return
  }
  throw new Error(`Unknown command "${command ?? ''}". Expected "dev" or "build".`)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
