import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { rolldown } from 'rolldown'
import type { ResolvedInjectOption, ResolvedInjectTarget } from '~/config/options/inject.js'
import type { TemplateAppendTarget } from '~/types.js'

interface InjectPageContext {
  path: string
  locale?: string
  variant?: string
}

interface HtmlInject {
  appendTo: TemplateAppendTarget
  content: string
}

const matchesArray = (actual: string | undefined, expected: string[] | undefined): boolean =>
  expected === undefined || (actual !== undefined && expected.includes(actual))

const matchesOptionalVariant = (
  actual: string | undefined,
  expected: string[] | undefined,
): boolean => expected === undefined || (actual !== undefined && expected.includes(actual))

const matchesInjectTarget = (
  page: InjectPageContext,
  target: Partial<ResolvedInjectTarget>,
): boolean =>
  matchesArray(page.path, target.route) &&
  matchesArray(page.locale, target.locale) &&
  matchesOptionalVariant(page.variant, target.variant)

const attrsToString = (attrs?: Record<string, undefined | null | string>): string => {
  if (!attrs) {
    return ''
  }
  const rendered = Object.entries(attrs)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) =>
      value === '' ? key : `${key}="${String(value).replaceAll('"', '&quot;')}"`,
    )
  return rendered.length > 0 ? ` ${rendered.join(' ')}` : ''
}

const wrapScript = (code: string, attrs?: Record<string, undefined | null | string>): string =>
  `<script${attrsToString(attrs)}>${code}</script>`

const bundleScript = async (root: string, inject: ResolvedInjectOption): Promise<string> => {
  const input = path.resolve(root, inject.path)
  const bundle = await rolldown({ input })
  try {
    const output = await bundle.generate({
      ...inject.method.outputOptions,
      format: 'iife',
    })
    const chunk = output.output.find((item) => 'code' in item)
    if (!chunk || !('code' in chunk)) {
      throw new Error(`No JavaScript chunk was generated for inject "${inject.path}".`)
    }
    return wrapScript(chunk.code, inject.method.scriptTagAttrs)
  } finally {
    await bundle.close()
  }
}

const resolveInjectContent = async (
  root: string,
  inject: ResolvedInjectOption,
): Promise<string> => {
  const filePath = path.resolve(root, inject.path)
  if (!inject.method.bundle) {
    return readFile(filePath, 'utf8')
  }
  return bundleScript(root, inject)
}

const insertAt = (html: string, marker: RegExp, content: string, before: boolean): string => {
  const match = marker.exec(html)
  if (!match || match.index === undefined) {
    throw new Error(`Unable to find HTML insertion point ${marker}.`)
  }
  const insertionIndex = before ? match.index : match.index + match[0].length
  return `${html.slice(0, insertionIndex)}${content}${html.slice(insertionIndex)}`
}

const applyHtmlInjects = (html: string, injects: HtmlInject[]): string =>
  injects.reduce((currentHtml, inject) => {
    switch (inject.appendTo) {
      case 'pre-head':
        return insertAt(currentHtml, /<head[^>]*>/i, inject.content, false)
      case 'head':
        return insertAt(currentHtml, /<\/head>/i, inject.content, true)
      case 'pre-body':
        return insertAt(currentHtml, /<body[^>]*>/i, inject.content, false)
      case 'body':
        return insertAt(currentHtml, /<\/body>/i, inject.content, true)
    }
  }, html)

export {
  applyHtmlInjects,
  matchesInjectTarget,
  resolveInjectContent,
  type HtmlInject,
  type InjectPageContext,
}
